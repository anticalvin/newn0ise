"""Export an evaluated, portable Blender mesh scene for n0ise 3D.

This add-on runs only in Blender. It does not install, fetch or execute other add-ons.
Use your separately installed and trusted add-ons to generate geometry, then export.
"""
bl_info = {
    "name": "n0ise 3D Bridge",
    "author": "n0ise",
    "version": (1, 0, 0),
    "blender": (4, 3, 0),
    "location": "File > Export > n0ise 3D (.n0blender.glb)",
    "description": "Export evaluated mesh geometry, relative transforms and glTF materials to n0ise 3D",
    "category": "Import-Export",
}

import json
import os
from pathlib import Path
import struct
import tempfile

import bpy
from bpy.props import BoolProperty, StringProperty
from bpy_extras.io_utils import ExportHelper

MAX_BYTES = 64 * 1024 * 1024
SUFFIX = ".n0blender.glb"


def bridge_destination(filepath):
    path = Path(filepath)
    if not path.name.lower().endswith(SUFFIX):
        if path.suffix.lower() == ".glb":
            path = path.with_suffix("")
        path = path.with_name(path.name + SUFFIX)
    return path


def inspect_portable_glb(path):
    """Reject external dependencies and oversized output before replacing destination."""
    size = path.stat().st_size
    if not 20 <= size <= MAX_BYTES:
        raise ValueError("Export exceeds 64 MiB or is empty. Reduce geometry or textures.")
    with path.open("rb") as source:
        magic, version, declared = struct.unpack("<4sII", source.read(12))
        json_length, json_type = struct.unpack("<I4s", source.read(8))
        if magic != b"glTF" or version != 2 or declared != size or json_type != b"JSON":
            raise ValueError("Expected a valid glTF 2.0 binary file.")
        if not 0 < json_length <= min(size - 20, 4 * 1024 * 1024):
            raise ValueError("Scene metadata exceeds the browser bridge budget.")
        doc = json.loads(source.read(json_length))
    if not doc.get("meshes"):
        raise ValueError("No mesh geometry in the exported selection.")
    if any("uri" in value for key in ("buffers", "images") for value in doc.get(key, [])):
        raise ValueError("The bridge requires a self-contained binary GLB.")
    return doc


class N0ISE_OT_export_bridge(bpy.types.Operator, ExportHelper):
    bl_idname = "export_scene.n0ise_bridge"
    bl_label = "Export to n0ise 3D"
    filename_ext = SUFFIX
    filter_glob: StringProperty(default="*.n0blender.glb", options={"HIDDEN"})
    selected_only: BoolProperty(
        name="Selected objects only",
        description="Export only selected objects instead of all exportable scene objects",
        default=True,
    )

    def execute(self, context):
        destination = bridge_destination(self.filepath)
        if self.selected_only and not any(obj.type == "MESH" for obj in context.selected_objects):
            self.report({"ERROR"}, "Select at least one mesh object. Apply/realize unsupported procedural output in Blender first.")
            return {"CANCELLED"}
        tmp = None
        try:
            # Exporter evaluates modifiers and supported Geometry Nodes output; use the native
            # Khronos glTF exporter. Keep the .blend, modifier stack and user selection intact.
            with tempfile.NamedTemporaryFile(prefix=".n0ise-", suffix=".glb", dir=destination.parent, delete=False) as file:
                tmp = Path(file.name)
            result = bpy.ops.export_scene.gltf(
                filepath=str(tmp),
                export_format="GLB",
                use_selection=self.selected_only,
                export_apply=True,
                export_animations=False,
                export_skins=False,
                export_morph=False,
                export_cameras=False,
                export_lights=False,
                export_yup=True,
                export_extras=False,
                export_materials="EXPORT",
            )
            if "FINISHED" not in result:
                raise ValueError("Blender cancelled the GLB export.")
            doc = inspect_portable_glb(tmp)
            os.replace(tmp, destination)
            self.report({"INFO"}, f"Exported {len(doc['meshes'])} mesh definitions: {destination.name}")
            return {"FINISHED"}
        except Exception as error:
            self.report({"ERROR"}, f"n0ise export failed: {error}")
            return {"CANCELLED"}
        finally:
            if tmp and tmp.exists():
                tmp.unlink()


def menu_export(self, context):
    self.layout.operator(N0ISE_OT_export_bridge.bl_idname, text="n0ise 3D (.n0blender.glb)")


def register():
    bpy.utils.register_class(N0ISE_OT_export_bridge)
    bpy.types.TOPBAR_MT_file_export.append(menu_export)


def unregister():
    bpy.types.TOPBAR_MT_file_export.remove(menu_export)
    bpy.utils.unregister_class(N0ISE_OT_export_bridge)


if __name__ == "__main__":
    register()

"""Runs in real Blender (not a bpy stub) to prove add-on-generated and procedural geometry survives."""
import bpy
import importlib.util
import json
import sys
from pathlib import Path

args = sys.argv[sys.argv.index("--") + 1:]
src, output = map(Path, args)
spec = importlib.util.spec_from_file_location("n0ise_bridge", src)
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)
bridge.register()
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# An original miniature plug-in operator plus an evaluated modifier/Geometry Nodes chain.
class N0ISE_TEST_OT_generator(bpy.types.Operator):
    bl_idname = "object.n0ise_test_generator"
    bl_label = "Generate model fixture"
    def execute(self, _context):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(1, 0, 0))
        ob = bpy.context.object
        ob.name = "Addon bevel"
        green = bpy.data.materials.new("Fixture green")
        green.diffuse_color = (0.06, 0.7, 0.12, 1)
        green.use_nodes = True
        image = bpy.data.images.new("Fixture pixels", width=4, height=4)
        image.pixels = [0.1, 0.7, 0.2, 1.0] * 16
        image.pack()
        tex = green.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = image
        green.node_tree.links.new(tex.outputs["Color"], green.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
        ob.data.materials.append(green)
        bevel = ob.modifiers.new("Rounded output", "BEVEL")
        bevel.width = 0.12
        bevel.segments = 3
        nodes = bpy.data.node_groups.new("Addon Geometry", "GeometryNodeTree")
        nodes.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
        nodes.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
        source = nodes.nodes.new("NodeGroupInput")
        target = nodes.nodes.new("NodeGroupOutput")
        transform = nodes.nodes.new("GeometryNodeTransform")
        transform.inputs["Scale"].default_value = (2, 1, 1)
        nodes.links.new(source.outputs["Geometry"], transform.inputs["Geometry"])
        nodes.links.new(transform.outputs["Geometry"], target.inputs["Geometry"])
        g = ob.modifiers.new("Geometry output", "NODES")
        g.node_group = nodes
        return {"FINISHED"}

bpy.utils.register_class(N0ISE_TEST_OT_generator)
assert bpy.ops.object.n0ise_test_generator() == {"FINISHED"}
ob = bpy.context.object
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, location=(-1,0,0))
sphere = bpy.context.object
sphere.name = "Second part"
sphere.select_set(True)
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
selection = sorted(x.name for x in bpy.context.selected_objects)
assert bpy.ops.export_scene.n0ise_bridge(filepath=str(output), selected_only=True) == {"FINISHED"}
doc = bridge.inspect_portable_glb(output)
assert len(doc["meshes"]) == 2, doc
assert len(ob.modifiers) == 2 and len(ob.data.vertices) == 8
assert sorted(x.name for x in bpy.context.selected_objects) == selection
assert any(x.get("name") == "Addon bevel" for x in doc["nodes"])
assert any(x.get("name") == "Second part" for x in doc["nodes"])
assert any(x.get("name") == "Fixture green" for x in doc["materials"])
assert doc["images"] and doc["textures"] and "baseColorTexture" in doc["materials"][0]["pbrMetallicRoughness"]
bevel_node = next(x for x in doc["nodes"] if x.get("name") == "Addon bevel")
p = doc["meshes"][bevel_node["mesh"]]["primitives"][0]
acc = doc["accessors"][p["attributes"]["POSITION"]]
assert acc["count"] > 8
assert acc["max"][0] - acc["min"][0] > 1.8, acc
assert not any("uri" in x for k in ("images", "buffers") for x in doc.get(k, []))
# No selection must not overwrite a good output.
original = output.read_bytes()
bpy.ops.object.select_all(action="DESELECT")
try:
    rejected = bpy.ops.export_scene.n0ise_bridge(filepath=str(output), selected_only=True)
    assert rejected == {"CANCELLED"}, rejected
except RuntimeError as err:
    assert "Select at least one mesh" in str(err), err
assert output.read_bytes() == original
bpy.utils.unregister_class(N0ISE_TEST_OT_generator)
bridge.unregister()
print("N0ISE BLENDER PASS", json.dumps({"blender": bpy.app.version_string, "meshes":len(doc["meshes"]), "bevel_vertices":acc["count"], "evaluated_x_extent":acc["max"][0]-acc["min"][0],"bytes":len(original)}))

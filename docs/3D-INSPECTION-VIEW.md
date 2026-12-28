# 3D temporary inspection and explicit subset export

When detailing a complicated assembly, isolate an object with the Scene tools or Shift+F. Imported-model part tools can isolate a part within an assembly. Inspection is a temporary view, not an edit to the authored visibility toggles. End inspection to reveal the previous authored scene; deliberately hidden objects stay hidden.

- Use the existing Detail surface picker for close inspection and Back view to restore the previous camera.
- Full Scene GLB remains a normal full-scene export, even while looking at one part. Native project visibility and undo history remain authored. PNG/render preview may intentionally show the current inspection view.
- Use Selected GLB or Inspection GLB when a deliberate subset is intended; this distinction prevents inadvertently losing the rest of a complex model.
- Inspection-hidden surface branches are excluded from interactive picking, paint, sculpt and mesh edit hit selection. Escape/end, deletion, selection changes or authored hiding clear invalid inspection targets.
- Parents which themselves contain geometry may remain visible around nested children. This retains existing part-hierarchy behavior; inspection is not a Boolean cutting tool.

The regression tests use real Three raycasts and GLTFExporter to compare full-scene output byte-for-byte before/while/after solo, and check deliberate selected-part exports, native visibility and exact restoration after render exceptions. The browser fixture exercises the real editor with scratch models; it is not a physical device performance claim.

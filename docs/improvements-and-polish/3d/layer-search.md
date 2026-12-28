# Find and inspect any part

Large authored assets may have hundreds or thousands of named mesh parts, e.g. wheel trim, window rubber, seams and upholstery. Previously Layers only expanded/collapsed the hierarchy, so a deep part could be impossible to find and a broad import could create many DOM rows.

In 3D, select the object and open **Layers**. Find a part by any combination of node name, containing group name, material or type. Search traverses the complete hierarchy, including collapsed nodes. A result shows its breadcrumb, material(s) and unambiguous tree path: type `#0.2.5` to select that exact path instead of relying on a potentially duplicated name. Type and case are flexible; spaces, dashes, underscores, dots and diacritics normalize for ordinary searches. Hidden authored parts remain discoverable but cannot be temporarily soloed until shown.

Search and expanded tree render at most 48 rows per page; Previous/Next walk every result. Clearing the search returns to the prior fold/page state. Enter in the search focuses the first matching result; Enter on a result selects it. The existing ◎ control isolates a part and **Fit view to part** frames the selected part. Touch targets remain at least 44 CSS px. Search, part selection and temporary isolation do not author visibility or consume undo operations. Existing explicit eyes, rename/transform/material changes and Reset layers are still document edits.

Part selection previously kept reset snapshots in Three node and material `userData`, which may become GLB extras. Those editor-only baselines now live in WeakMaps and read-only tree rendering doesn't allocate empty authored layer metadata. The pure regression uses the real GLTFExporter to verify exact identical full GLB bytes after storing these baselines, and verifies the initial values survive a subsequent edit.

## Evidence

Baseline #621 candidate `4227285106e052e0defedb6b35bc60a7c8b5eaba`. Four focused Node tests: deep collapsed group/material and diacritic lookup, duplicate name/exact path, 623-part bounded pagination with complete results and visibility unchanged, and source/native/GLB bytes plus baseline retention. Five existing scene/inspection tests pass, including real geometry and Full GLB invariance. Build succeeds.

The browser fixture `tools/layer-search-browser.mjs` imports a generated 63-mesh nested GLB in the actual 3D editor, searches from desktop keyboard/mouse and emulated handset touch, verifies 48/14 pagination, selects and isolates the exact deep part, asserts native items and full GLB bytes unchanged, ends inspection and preserves collapse state. Fixture is wired into the existing WebGL 2 CI gate. Local browser execution was blocked by missing actual Chromium binary (wrapper present; no GPU/browser pass claimed). A successful workflow is required before publishing.

# Studio plugins: authoring guide

A Studio plugin adds one **adjustment**. It shows up in three places from one file:

- Studio, as an adjustment layer: Image, Adjustments, Plugins (with live sliders, reset, compare, undo)
- Graph, as a node of type `plugin:<id>` in the Plugins group
- File, Plugins: install, turn on or off, export, remove

A plugin is a `.n0fx` JSON file, the same container the Effects app uses. Studio only runs plugins of `"kind": "adjustment"`.

## Start in two minutes

1. File, Plugins, **Load starter template** (or copy `plugins/templates/studio-adjustment.n0fx`).
2. Change `id`, `name`, `author`, the parameters and the three formulas.
3. Press **Install**. Errors say which formula or field is wrong and how to fix it.
4. Check it from the command line too: `node tools/n0fx-validate.mjs my-plugin.n0fx`.

A finished example is `plugins/examples/studio.mattewarm.n0fx` (matte, warmth, vignette).

## The file

```json
{"n0fx":1, "id":"me.myadjustment", "name":"My adjustment", "version":"1.0.0", "apiVersion":1,
 "author":"me", "licence":"CC0-1.0", "kind":"adjustment",
 "description":"One sentence.",
 "params":[{"k":"amt","t":"r","label":"Strength","min":0,"max":100,"def":50,"unit":"%"}],
 "adjustment":{"pixel":{"r":"mix(r, 1-r, amt/100)", "g":"mix(g, 1-g, amt/100)", "b":"mix(b, 1-b, amt/100)"}}}
```

| Field | Rule |
| --- | --- |
| `n0fx`, `apiVersion` | both `1`. A plugin with another `apiVersion` is refused with a message, not half loaded. |
| `id` | `author.name`, lower case, letters, digits, `-` and `_`, one dot. It is the adjustment's identity inside saved projects, so never change it after release. |
| `version` | your own version string. Installing a file with the same `id` replaces the old one. |
| `params` | up to 16 sliders (`"t":"r"`) with `k`, `label`, `min`, `max`, `def`, optional `step` and `unit`. `k` is 1 to 12 lower-case letters or digits. `r g b l x y` are reserved. |
| `adjustment.pixel` | formulas for `r`, `g`, `b`. A missing channel is left unchanged. |

## Formulas

Each formula is up to 240 characters and 80 operations.

- Values: numbers, the pixel (`r g b`, 0 to 1), luma `l`, position across the layer `x y` (0 to 1), and your parameter keys (with the slider's own units, so `amt/100` for a percentage).
- Operators: `+ - * /` and brackets. Division by zero gives 0.
- Functions: `min max abs clamp mix pow sqrt floor fract sin cos sign step smoothstep`.
- Results are clamped to 0 to 1. Transparent pixels are skipped. The Graph node's Amount blends the result with the original.

The same definition runs the adjustment layer and the Graph node, so both give the same pixels.

## Registration API (for code that embeds Studio)

Plugins themselves never contain code. Hosts register definitions through two calls; `StudioPlugins` (studio-app/plugins.js) makes them for each installed file:

```js
StudioAdjust.register(id, {label, params:[{k,label,min,max,def,step,unit}], apply(rgbaBytes, params, {w,h,scale}) {}});
StudioAdjust.unregister(id);
StudioProc.registerAdjustment(id);       // adds the Graph node "plugin:<id>"
StudioProc.unregisterAdjustment(id);
```

`apply` edits an 8-bit sRGB RGBA array in place. Built-in ids are protected: `register` refuses an id a built-in already uses.

## Trust boundary

- **No plugin code runs.** Formulas are parsed into a small tree and evaluated by `src/adjexpr.js`. There is no `eval`, no `Function`, no property access, no loops and no strings; anything other than arithmetic is rejected at install.
- A plugin sees pixels, its own slider values and the layer size. It cannot read the project, other layers, files, the network, storage or the page.
- Importing needs an explicit press on **Install** after you can see the plugin's name, author, licence, version and a short content hash. Nothing installs on open, and a project file cannot install a plugin.
- `?safe=1` starts Studio with every plugin off.
- Limits: 200 KB per file, 16 parameters, 240 characters and 80 operations per formula.

## Projects that use a plugin you do not have

Layers and Graph nodes keep the plugin's id and every saved setting. Nothing is lost on open, save or export of the project:

- the adjustment layer passes the picture through unchanged;
- the inspector says which plugin is missing and whether it is not installed, installed but off, or blocked by safe mode;
- File, Plugins lists what is missing from the open project;
- install or enable the plugin and the layer and nodes work again with their old settings, with no reopen needed.

## Not supported yet

Plugins cannot add tools, filters that look at neighbouring pixels (blur, sharpen), colour or curve parameters, or panels. Studio's `register` accepts colour parameters, but the file format does not expose them yet.

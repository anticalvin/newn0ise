/* The one-page guide an agent reads before writing a recipe (n0 guide, and n0ise_list_tools with domain "make"). */
import {MODS} from '../../src/modstack.js';
import {GENS} from '../../src/meshgen.js';
export const GUIDE = `n0ise recipes: one JSON object makes a picture, a movie or an editable design.

{ "size": "4:5", "seed": 7, "steps": [ … ], "layout": [ … ], "seconds": 4 }

size     1:1, 4:5, 3:4, 9:16, 16:9, 4:3 or [width,height] (even, up to 2160)
seconds  leave out for a still. 1-20 makes an MP4: sketches play, models turn, effects move. fps defaults to 24
steps    drawn in order. Each has an id and exactly one of these:

  {"id":"a","sketch":"flow","params":{"hue":20,"density":120}}
      A Lab sketch by name, or your own p5.js code with setup() and draw().
      params are speed, density, scale, hue, sat, bright and trail. frames is how far it runs before the first picture (90).
      "on":"other step" lets it read that picture with lum(u,v) and px(u,v).
  {"id":"b","model":"torus(1, 0.32) | rot(x=60)","look":"chrome","yaw":35,"pitch":18,"zoom":1.15}
      A 3D part by name, or a model script. Lit, with a soft shadow and a transparent background unless background is set.
      look: own, clay, chrome, gold, black, plastic, glass, rubber. color, fov, exposure, shadow and turns (in a movie) are optional.
  {"id":"s","scene":[ … ],"yaw":35,"pitch":18}
      A lit 3D scene. Each object is one of:
        {"make":"text","params":{"text":"RAW","font":"Black","depth":0.4}}      make: ${Object.keys(GENS).join(', ')}
        {"shape":"cube","size":[2,1,1]}                                        cube, sphere, cylinder, cone, torus, plane
        {"model":"torus(1,0.3)"}                                               a 3D part or a model script
        {"scatter":{"on":"rock","item":"leaf","count":200,"scale":0.1}}        copies of one earlier object over another
      Any object can add name, at [x,y,z] (its base; y 0 is the floor), turn [deg], scale, color, look, roughness, metalness, shade (auto, flat, smooth), hidden, and
        "modify":[{"t":"bend","angle":90,"axis":"x"},{"t":"noise","amount":0.05}]   steps run in order: ${Object.keys(MODS).join(', ')}
        "animate":{"0.angle":[0,360],"depth":[0.1,1,"loop"]}                        in a movie: "0.angle" is modifier 0, "depth" a setting of the made shape
      Settings: ${Object.entries(MODS).map(([k,m]) => k+'('+m.params.map(p => p.type === 'num' ? `${p.k} ${p.min}..${p.max}` : p.k).join(', ')+')').join('; ')}.
      Shapes: ${Object.entries(GENS).map(([k,m]) => k+'('+[...(k === 'path' || k === 'lathe' ? ['points'] : k === 'logo' ? ['rings'] : []),...m.params.map(p => p.type === 'num' ? `${p.k} ${p.min}..${p.max}` : p.type === 'pick' ? `${p.k} ${p.options.join('|')}` : p.k)].join(', ')+')').join('; ')}.
  {"id":"c","picture":"photo.jpg","fit":"cover"}
  {"id":"f","film":"scene.json","shot":"hero"}
      A path-traced shot of a whole world: city, forest, moon base, cars, people, weather. Repository command line only.
      Write "film":{"place":"street","time":"night","weather":"rain"} directly, or see: node tools/n0.mjs film guide
  {"id":"d","stack":["a",{"from":"b","scale":0.9,"x":0.5,"y":0.55,"blend":"screen","opacity":90}]}
      Puts earlier steps on top of each other, bottom first. x and y go from 0 to 1.
  {"id":"e","effect":["newsprint",{"id":"grain","strength":50}],"on":"d"}
      One or more Effects looks. Without "on" it uses the step before it. A single effect can carry params and strength.
      Transparent pictures stay cut out.

layout   optional: Studio commands on top, with step ids as image assets. The result is an editable design with live text.
  [{"tool":"image.add","args":{"asset":"e","width":1080}},{"tool":"text.add","args":{"text":"RINGS","font":"Anton","fontSize":300,"y":180}}]

Find ids first (find, or n0ise_list_tools with domain "make"). Look at the picture you get back, then change one thing at a time.`;

/* width and height from the first bytes of a PNG, JPEG or WebP */
export function inspect(b) {
  if (b.readUInt32BE(0) === 0x89504e47) return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
  if (b.toString('latin1',8,12) === 'WEBP') { const t = b.toString('latin1',12,16); if (t === 'VP8X') return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)}; if (t === 'VP8 ') return {width:b.readUInt16LE(26)&16383,height:b.readUInt16LE(28)&16383}; return null; }
  if (b.readUInt16BE(0) === 0xffd8) for (let i = 2; i < b.length-9;) { if (b[i] !== 255) { i++; continue; } const m = b[i+1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4,0xc8,0xcc].includes(m)) return {width:b.readUInt16BE(i+7),height:b.readUInt16BE(i+5)}; if (m === 255) { i++; continue; } i += 2+(m >= 0xd0 && m <= 0xd9 ? 0 : b.readUInt16BE(i+2)); }
  return null;
}

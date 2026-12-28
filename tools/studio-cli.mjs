import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {surface,writePack} from './studio-material.mjs';

const help = `n0 studio — render editable Studio projects, build maps and design artwork
  studio render project.n0studio.json --out preview.png
  studio render recipe.json --out preview.png
  studio texture project.n0studio.json --out brass --size 1024 --metal .9 --roughness .35
  studio texture source.png --out tiles --tile --height-map relief.png --rough-map rough.png --metal-map metal.png
  studio make spec.json --out draft    Editable designs, plus templates, revise, list and serve
  studio guide                        Full recipe vocabulary
  studio tools                        Machine-readable Studio catalogue
Inputs can also be recipes with sketches, models, images, effects and layout.
Texture writes a new folder. --variation 0.25 controls roughness variation and --relief 2 controls normals.
Use model stage scene.json --out set.glb or model trace file.pipe --surface brass --out hero.png.`;

export async function studioMain([cmd,...args]) {
  if(!cmd || cmd==='help'||cmd==='--help') return console.log(help);
  if(cmd==='guide') return console.log((await import('./design/guide.mjs')).GUIDE);
  if(cmd==='tools') return console.log(fs.readFileSync(new URL('../.well-known/n0ise-tools.json',import.meta.url),'utf8'));
  if(!['render','texture'].includes(cmd)) throw Error(help);
  const options={out:{type:'string'},json:{type:'boolean'}};
  if(cmd==='texture'){
    options.tile={type:'boolean'};
    for(const k of ['size','roughness','metal','variation','relief','height-map','rough-map','metal-map']) options[k]={type:'string'};
  }
  const {positionals,values:v}=parseArgs({args,options,allowPositionals:true});
  const [file]=positionals, out=v.out;
  if(!out||positionals.length!==1||cmd==='render'&&!/\.png$/i.test(out)) throw Error(help);
  if(fs.existsSync(out)) throw Error('Output already exists: '+out);
  let maker,size;
  const warnings=[];
  async function raster(source) {
    const bytes=fs.readFileSync(source==='-'?0:source);
    if(/\.png$/i.test(source)) return bytes;
    const doc=JSON.parse(bytes), {createMaker,runRecipe}=await import('./design/make.mjs');
    maker??=createMaker();
    let result;
    if(doc.format==='n0ise-studio') result=await maker.studio(doc);
    else {
      if(doc.seconds) throw Error('A material needs a still recipe. For movies use n0 make.');
      const pictures=Object.create(null);
      for(const step of doc.steps||[]) if(typeof step.picture==='string'&&!step.picture.startsWith('data:')){
        const f=path.resolve(path.dirname(source),step.picture), ext=path.extname(f).toLowerCase().slice(1);
        if(!['jpg','jpeg','png','webp'].includes(ext)) throw Error('Unsupported picture: '+f);
        pictures[f]='data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+fs.readFileSync(f).toString('base64');
        step.picture=f;
      }
      const {createAgent}=await import('./design/agent.mjs');
      const agent=createAgent({maker,render:(p,o)=>maker.studio(p,o)});
      result=await runRecipe(doc,{maker,pictures,agent});
    }
    warnings.push(...(result.warnings||[]));
    return result.png;
  }
  const opts={tile:v.tile};
  let png;
  try {
    png=await raster(file);
    for(const k of ['height','rough','metal']) if(v[k+'-map']) opts[k+'Map']=await raster(v[k+'-map']);
  } finally { maker?.close(); }
  if(cmd==='texture'){
    for(const k of ['size','metal','roughness','variation','relief']) if(v[k]!=null) opts[k]=Number(v[k]);
    const maps=surface(png,opts); size=maps.size;
    writePack(out,maps);
  } else {
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,png,{flag:'wx'});
  }
  console.log(JSON.stringify({ok:true,out,size,warnings}));
}

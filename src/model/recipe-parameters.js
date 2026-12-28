// Opt-in numeric authoring controls. Metadata is a comment, not a new pipe grammar.
// The parser checks that each control names one literal top-level binding, never a
// formula, nested function/assembly assignment, duplicate binding or pipe stage.
import { parse } from './lang.js';

export const RECIPE_PARAMETER_LIMIT = 32;
const number = '-?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?';
const literal = new RegExp('^'+number+'$');
const binding = new RegExp('^([ \\t]*([A-Za-z_][A-Za-z0-9_]*)[ \\t]*=[ \\t]*)('+number+')[ \\t]*$');
const meta = new RegExp('^(?:#|//)[ \\t]*@param[ \\t]+('+number+')[ \\t]+('+number+')[ \\t]+('+number+')[ \\t]*$');
const marker = /^(?:#|\/\/)[ \t]*@param(?:[ \t]|$)/;

export function recipeNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !literal.test(value.trim())) return null;
  const n = Number(value.trim());
  return Number.isFinite(n) ? n : null;
}

// Decimal increment at the represented number's full precision. In particular,
// don't snap an off-grid value or round away 15th+ digit macro-scale edits.
export function stepRecipeValue(value, step, direction, min, max) {
  const v=recipeNumber(value);
  if(v===null || !Number.isFinite(step) || step<=0 || ![-1,1].includes(direction)) return null;
  const dec=x=>{
    const [m,e='0']=String(x).split('e'),dot=m.indexOf('.');
    return [BigInt(m.replace('.','')),Number(e)-(dot<0?0:m.length-dot-1)];
  };
  const [a,ae]=dec(v),[b,be]=dec(step),e=Math.min(ae,be);
  const sum=a*10n**BigInt(ae-e)+BigInt(direction)*b*10n**BigInt(be-e);
  const next=Number(sum+'e'+e);
  return Math.max(min,Math.min(max,next));
}

// The native lexer has no escaping or multiline strings. Match real comments,
// not "# @param ..." inside a material name or artwork string.
function commentAt(line) {
  let quote = null;
  for (let i=0;i<line.length;i++) {
    const c=line[i];
    if (quote) { if (c===quote) quote=null; }
    else if (c==='"' || c==="'") quote=c;
    else if (c==='#' || (c==='/' && line[i+1]==='/')) return i;
  }
  return -1;
}

export function recipeParameters(source) {
  if (typeof source !== 'string') throw new TypeError('Recipe source must be text.');
  const lines=source.split('\n'), marked=[];
  let offset=0;
  for (let i=0;i<lines.length;i++) {
    const l=lines[i].replace(/\r$/,'');
    const at=commentAt(l);
    if (at>=0 && marker.test(l.slice(at))) marked.push({line:i+1,offset,text:l.slice(0,at),comment:l.slice(at)});
    offset+=lines[i].length+1;
  }
  if (!marked.length) return {ok:true,parameters:[],errors:[]};
  if (marked.length>RECIPE_PARAMETER_LIMIT) return {ok:false,parameters:[],errors:[{line:marked[RECIPE_PARAMETER_LIMIT].line,message:'Expose at most '+RECIPE_PARAMETER_LIMIT+' recipe parameters.'}]};
  let ast;
  try { ast=parse(source); }
  catch (e) { return {ok:false,parameters:[],errors:[{line:e.line||1,message:e.message}]}; }
  const assignments=new Map(), names=new Map(), parameters=[], errors=[];
  for (const s of ast) {
    if (s.t==='assign') assignments.set(s.line,s);
    if (s.name) names.set(s.name,(names.get(s.name)||0)+1);
  }
  for (const m of marked) {
    const fail=message=>errors.push({line:m.line,message});
    const b=binding.exec(m.text), a=assignments.get(m.line), mm=meta.exec(m.comment);
    if (!b || !a || a.name!==b[2] || !(a.value.t==='num'||(a.value.t==='neg'&&a.value.v.t==='num'))) { fail('@param must follow a top-level numeric literal assignment, e.g. width = 0.6 # @param 0.3 1.2 0.01.'); continue; }
    if (names.get(a.name)!==1) { fail('The parameter '+a.name+' must have exactly one top-level binding.'); continue; }
    if (!mm) { fail('@param needs three numbers: minimum maximum step.'); continue; }
    const [value,min,max,step]=[b[3],mm[1],mm[2],mm[3]].map(recipeNumber);
    if ([value,min,max,step].includes(null)||!(min<max)||!Number.isFinite(max-min)||!(step>0&&step<=max-min)) { fail('@param needs finite minimum < maximum and a positive step no larger than the range.'); continue; }
    if (value<min||value>max) { fail('The current '+a.name+' is outside its declared range.'); continue; }
    const start=m.offset+b[1].length;
    parameters.push({name:a.name,line:m.line,value,min,max,step,start,end:start+b[3].length});
  }
  return {ok:errors.length===0,parameters:errors.length?[]:parameters,errors};
}

// Validate every requested value first, then splice only changed literal spans.
// Equal values retain their original formatting, including exponent and -0.
export function rewriteRecipeParameters(source, changes) {
  const report=recipeParameters(source);
  if (!report.ok) return {ok:false,source,errors:report.errors};
  if (!changes || typeof changes!=='object' || Array.isArray(changes)) return {ok:false,source,errors:[{message:'Supply a record of name/value pairs.'}]};
  const lookup=new Map(report.parameters.map(p=>[p.name,p])), edits=[],errors=[];
  for (const [name,input] of Object.entries(changes)) {
    const p=lookup.get(name), value=recipeNumber(input);
    if (!p) { errors.push({message:'No exposed recipe parameter named '+name+'.'}); continue; }
    if (value===null||value<p.min||value>p.max) { errors.push({line:p.line,message:name+' needs a number between '+p.min+' and '+p.max+'.'}); continue; }
    if (!Object.is(value,p.value)) edits.push({start:p.start,end:p.end,text:Object.is(value,-0)?'-0':String(value),name});
  }
  if (errors.length) return {ok:false,source,errors};
  let next=source;
  for (const e of edits.sort((a,b)=>b.start-a.start)) next=next.slice(0,e.start)+e.text+next.slice(e.end);
  return {ok:true,source:next,changed:edits.map(e=>e.name).reverse(),errors:[]};
}

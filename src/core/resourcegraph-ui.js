// Compact, scrollable diagram of the dependency graph. Real buttons remain available
// to keyboard, touch and assistive technology; connectors are decorative.
import { esc } from './inspector.js';
export function pipelineView(g) {
  if (!g?.ok) return '<p class="ws-err">'+esc(g?.msg || 'Could not read dependencies.')+'</p>';
  const columns = new Map();
  for (const n of g.nodes) { if (!columns.has(n.depth)) columns.set(n.depth, []); columns.get(n.depth).push(n); }
  const cols = [...columns].sort((a,b)=>a[0]-b[0]), pos=new Map(), W=188,H=78,X=26,Y=12;
  let height=H+2*Y;
  cols.forEach(([depth, nodes],i)=>{ height=Math.max(height,nodes.length*H+2*Y); nodes.forEach((n,j)=>pos.set(n.guid,{x:X+i*W,y:Y+j*H,n})); });
  const width=cols.length*W+2*X, lines=g.edges.map(e=>{
    const a=pos.get(e.from), b=pos.get(e.to); if(!a||!b)return '';
    const x=a.x+155,y=a.y+27,u=b.x,v=b.y+27,m=(x+u)/2;
    return '<path d="M '+x+' '+y+' C '+m+' '+y+' '+m+' '+v+' '+u+' '+v+'"/>';
  }).join('');
  const nodes=[...pos.values()].map(({x,y,n})=>'<button type="button" class="ws-pipeline-node'+(n.guid===g.root?' selected':'')+(n.missing?' missing':'')+'" style="left:'+x+'px;top:'+y+'px" '+(n.kind==='missing'?'disabled':'data-res="'+esc(n.guid)+'"')+' title="'+esc(n.path)+'"><small>'+esc(n.kind)+(n.missing?' · missing':'')+'</small><b>'+esc(n.path.split('/').pop())+'</b><small>'+esc(n.rev?'Revision '+n.rev:'Missing input')+'</small></button>').join('');
  return '<div class="ws-pipeline"><div class="ws-pipeline-summary"><b>Asset pipeline</b><span>'+g.inputs+' inputs · '+g.consumers+' consumers</span></div><p class="ws-hint">Inputs → selected resource → consumers. Select a node to inspect it.</p><div class="ws-pipeline-scroll" role="region" aria-label="Resource dependency graph" tabindex="0"><div class="ws-pipeline-canvas" style="width:'+width+'px;height:'+height+'px"><svg width="'+width+'" height="'+height+'" aria-hidden="true">'+lines+'</svg>'+nodes+'</div></div>'+
    (g.omitted?'<p class="ws-hint">'+g.omitted+' additional resources not drawn; select a closer node to explore.</p>':'')+
    (g.issues.length?'<h4 class="warn">DEPENDENCY ISSUES</h4>'+g.issues.slice(0,16).map(i=>'<p class="warn">'+esc(i.msg)+'</p>').join('')+'<p class="ws-hint">'+g.issues.length+' total issues in this graph.</p>':'<p class="ws-hint">No missing inputs or dependency cycles detected in this graph.</p>')+
    '<p class="ws-hint">Registry inspection only. Asset cooking and target compatibility are separate checks.</p></div>';
}

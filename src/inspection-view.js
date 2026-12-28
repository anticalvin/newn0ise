/* A temporary view, not a document edit. Never write o.vis or authored node
   visibility. Hide sibling branches only during one synchronous render, and
   always restore even if a GPU pass throws. Geometry exports and autosave run
   outside this scope; explicit eye toggles remain ordinary authored state. */
const noop=()=>{};
const inside=(node,parent)=>{for(let n=node;n;n=n.parent)if(n===parent)return true;return false;};
const authoredObject=o=>!!(o&&o.vis!==false&&o.holder&&o.holder.visible!==false);
function authoredNode(o,node){
  if(!authoredObject(o)||!node)return false;
  for(let n=node;n;n=n.parent){if(n.visible===false)return false;if(n===o.holder)return true;}
  return false;
}
export function createInspectionView(){
  let object=null,part=null,activeDepth=0;
  function prune(objects){
    if(activeDepth)return false;
    let changed=false;
    if(object&&(!objects.includes(object)||!authoredObject(object))){object=null;changed=true;}
    if(part&&(!objects.includes(part.object)||!authoredNode(part.object,part.node))){part=null;changed=true;}
    return changed;
  }
  function clearObject(){const was=!!object;object=null;return was;}
  function clearPart(){const was=!!part;part=null;return was;}
  function clear(){const a=clearObject(),b=clearPart();return a||b;}
  function solo(o){
    if(!authoredObject(o))return false;
    if(object===o){object=null;return false;}
    object=o;if(part&&part.object!==o)part=null;return true;
  }
  function soloPart(o,node){
    if(!authoredNode(o,node))return false;
    if(part&&part.object===o&&part.node===node){part=null;return false;}
    if(object&&object!==o)object=null;
    part={object:o,node};return true;
  }
  function selection(o){
    // A different explicit object selection exits its predecessor's solo.
    // Clicking empty space is harmless: the temporary view stays until ended.
    if(!o)return false;
    const a=object&&object!==o?clearObject():false,b=part&&part.object!==o?clearPart():false;return a||b;
  }
  function objectVisible(o){return authoredObject(o)&&(!object||object===o);}
  function nodeVisible(o,node){
    if(!objectVisible(o)||!authoredNode(o,node))return false;
    return !part||part.object!==o||inside(node,part.node)||inside(part.node,node);
  }
  function pickables(objects){
    prune(objects);
    const out=[];
    for(const o of objects)if(objectVisible(o))o.holder.traverseVisible(n=>{if(nodeVisible(o,n))out.push(n);});
    return out;
  }
  function begin(objects){
    if(activeDepth){activeDepth++;let done=false;return ()=>{if(!done){done=true;activeDepth--;}};}
    prune(objects);if(!object&&!part)return noop;
    const hidden=[],hide=n=>{if(n.visible!==false){hidden.push([n,n.visible]);n.visible=false;}};
    activeDepth=1;
    try{
      if(object)for(const o of objects)if(o!==object&&o.holder)hide(o.holder);
      if(part&&(!object||part.object===object)){
        // Only walk the selected node's ancestor chain. Sibling subtrees are
        // excluded by Three's visibility traversal, no per-vertex scan.
        for(let n=part.node;n!==part.object.holder;n=n.parent)for(const s of n.parent.children)if(s!==n)hide(s);
      }
    }catch(e){for(const [n,v] of hidden)n.visible=v;activeDepth=0;throw e;}
    let done=false;
    return ()=>{if(done)return;done=true;for(let i=hidden.length-1;i>=0;i--){const [n,v]=hidden[i];n.visible=v;}activeDepth--;};
  }
  function withView(objects,draw){const end=begin(objects);try{return draw();}finally{end();}}
  return {solo,soloPart,clear,clearObject,clearPart,prune,selection,objectVisible,nodeVisible,pickables,begin,withView,
    get object(){return object;},get part(){return part;},get active(){return !!(object||part);}};
}

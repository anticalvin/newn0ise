/* Character pose library, authored as anatomical joint values (degrees, see joints.js for the DOF table and sign conventions) instead of raw rest-world Eulers.
   Values count from the rig's A-pose rest. Every pose is plain data so it can be mirrored, blended, tested and shown as a thumbnail from the real renderer.
   The default pose is "Normal": the relaxed upright stand that the living layer breathes on top of. A-pose, T-pose and Bind are the accurate TECHNICAL poses (fit, export, rigging).

   Pose fields:  j     anatomical joints {'shoulder.L':{flex,abd,rot},'elbow.L':{flex},...}. An L entry with no R twin is mirrored to R (the joint table flips the signs).
                 root  [x,y,z] radians, rest-world Euler of the pelvis (weight shift, turn)
                 hand  {curl,thumb} finger curl, 1 = the relaxed curl of the Normal pose
                 prop  contact prop the pose needs: 'chair' | 'wall' (never an invisible support)
   Order of work every frame (docs/CHARACTER_CLIPS.md): morph/fit -> base pose (this file) -> retarget -> additive living -> contact/IK -> skeleton/attachments -> hair -> render. */
export const GROUPS={
  Technical:['A-pose','T-pose','Bind'],
  'Natural standing':['Normal','Relaxed','Weight left','Weight right','Casual','Pockets','Arms crossed','Hands behind back','Hands on hips','Attentive','Contrapposto'],
  Portraits:['At ease','Portrait','Candid','Listening','Editorial','Hands in hair'],
  Lifestyle:['Seated','Lean on wall','Over shoulder','Walking snapshot','Natural crouch','Thinker','Kneel','Cross-legged'],
  Athletic:['Ready','Walk','Jog','Run','Sprint','Turn','Fighter','Lunge','Jump','Kick','Punch'],
  Expressive:['Power','Hero','Superhero','Hips','Sassy','Lean','Catwalk','Shrug','Bow','Salute','Point','Reach','Hands up','Wave','Cheer','Flex','Stretch','Tree','Dance','Arabesque','Sneak','Crouch']
};
/* the shared relaxed base. Mild asymmetry is deliberate (one elbow a little more bent, one shoulder a degree lower): a perfectly mirrored pose reads as a mannequin. */
const SH={flex:-11,abd:-24,rot:5};
export const NORMAL={
  j:{
    'shoulder.L':{...SH,flex:-17},'shoulder.R':{...SH,flex:-18,abd:-24},
    'elbow.L':{flex:7},'elbow.R':{flex:6},
    'forearm.L':{pron:21},'forearm.R':{pron:23},
    'wrist.L':{flex:2,dev:-3},'wrist.R':{flex:3,dev:3},
    'clavicle.L':{elev:-4,protract:2},'clavicle.R':{elev:-5,protract:2},
    'hip.L':{flex:-1,abd:-2,rot:-7},'hip.R':{flex:-2,abd:-2,rot:-9},
    'knee.L':{flex:3},'knee.R':{flex:2},
    'ankle.L':{dorsi:1,evert:0},'ankle.R':{dorsi:1,evert:0},
    spine:{flex:2,lat:.6,rot:.8},neck:{flex:5,lat:-.5,rot:0},head:{flex:-2,lat:0,rot:0}
  },
  root:[0,.02,-.012],hand:{curl:1.32,thumb:1.05}
};
const merge=(a,b)=>{const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]={...(a[k]||{}),...(b[k]||{})};return o;};
const both=j=>{const o={};for(const [k,v] of Object.entries(j)){o[k]=v;if(/\.L$/.test(k)){const r=k.replace(/\.L$/,'.R');if(!j[r])o[r]={...v};}}return o;};
const P=(j,extra={})=>({j:merge(NORMAL.j,both(j)),root:NORMAL.root,hand:NORMAL.hand,...extra});

// Split the turn between torso and neck. Keep the far shoulder low.
function portrait(turn,yaw,tilt,pitch){
  return P({spine:{flex:1,rot:turn,lat:tilt?-tilt*.24:0},
    neck:{flex:3,rot:yaw*.55,lat:tilt*.6},head:{flex:pitch,rot:yaw*.45,lat:tilt*.4},
    'clavicle.L':{elev:-4+turn*.12},'clavicle.R':{elev:-4-turn*.12},
    'elbow.L':{flex:12+turn*.28},'elbow.R':{flex:12-turn*.28}},
    {hand:{curl:1.34,thumb:1.12}});
}
export const ANAT={
  'At ease':portrait(0,0,0,0),Portrait:portrait(9,-16,-5,3),
  Candid:portrait(-12,21,3,6),Listening:portrait(4,11,8,-4),
  Relaxed:P({spine:{flex:3,rot:3,lat:-2},neck:{flex:4,lat:2},
    'clavicle.L':{elev:-6},'clavicle.R':{elev:-3},
    'hip.R':{flex:3},'knee.R':{flex:7},'ankle.R':{dorsi:3},
    'elbow.L':{flex:13},'elbow.R':{flex:8}},{hand:{curl:1.36,thumb:1.12}}),
  Normal:{...NORMAL,desc:'Upright and relaxed, arms hanging with a little clearance'},
  Bind:{j:{},root:[0,0,0],hand:{curl:0,thumb:0},technical:true,desc:'The rig rest pose (fit and export)'},
  'Weight left':P({'hip.L':{flex:-2,abd:-3},'knee.L':{flex:2},'hip.R':{flex:11,abd:5,rot:-9},'knee.R':{flex:20},'ankle.R':{dorsi:-5},spine:{lat:-3.5,rot:2.5,flex:2},neck:{lat:2.5},head:{lat:1.5},'clavicle.L':{elev:-2},'clavicle.R':{elev:-6}},{root:[0,-.05,.055]}),
  'Weight right':P({'hip.R':{flex:-2,abd:-3},'knee.R':{flex:2},'hip.L':{flex:11,abd:5,rot:-9},'knee.L':{flex:20},'ankle.L':{dorsi:-5},spine:{lat:3.5,rot:-2.5,flex:2},neck:{lat:-2.5},head:{lat:-1.5},'clavicle.R':{elev:-2},'clavicle.L':{elev:-6}},{root:[0,.05,-.055]}),
  Casual:P({'shoulder.L':{flex:-9,abd:-25,rot:5},'shoulder.R':{flex:-13,abd:-24},'elbow.L':{flex:21},'elbow.R':{flex:9},'forearm.L':{pron:40},'wrist.L':{flex:8},'hip.L':{flex:-2},'hip.R':{flex:9,abd:3,rot:-7},'knee.R':{flex:15},spine:{flex:3,lat:2.5,rot:-4},neck:{flex:5,rot:5,lat:-2},head:{rot:4,lat:1.5}},{root:[0,-.07,-.04]}),
  Pockets:P({'elbow.R':{flex:22},'wrist.R':{flex:5,dev:-3},'shoulder.L':{flex:-10,abd:-32,rot:19},'elbow.L':{flex:24},'forearm.L':{pron:50},'wrist.L':{flex:6,dev:-4},'hip.L':{flex:-2},'hip.R':{flex:6,abd:2,rot:-5},'knee.R':{flex:10},spine:{flex:3,lat:1.5},neck:{flex:7}},{hand:{curl:.88,thumb:.68}}),
  'Arms crossed':P({'elbow.R':{flex:85},'shoulder.R':{flex:24,abd:-48,rot:90},'clavicle.L':{protract:7},'clavicle.R':{protract:9},'shoulder.L':{flex:19,abd:-48,rot:90},'elbow.L':{flex:78},'forearm.L':{pron:30},'wrist.L':{flex:0,dev:0},'hip.L':{flex:-2},'hip.R':{flex:7,abd:3,rot:-5},'knee.R':{flex:12},spine:{flex:3,rot:1},neck:{flex:5}},{root:[0,-.02,-.03],hand:{curl:1.42,thumb:1.1}}),
  'Hands behind back':P({'shoulder.L':{flex:-48,abd:-42,rot:40},'elbow.L':{flex:22},'forearm.L':{pron:30},'hip.L':{flex:-1},'hip.R':{flex:-1},spine:{flex:-2},neck:{flex:3},head:{flex:-1}},{hand:{curl:.5,thumb:.5}}),
  'Hands on hips':P({'shoulder.L':{flex:-45,abd:-5,rot:70},'elbow.L':{flex:60},'forearm.L':{pron:20},'hip.L':{flex:-1},'hip.R':{flex:5,abd:2,rot:-4},'knee.R':{flex:8},spine:{flex:1},neck:{flex:4}},{hand:{curl:.6,thumb:.6}}),
  Attentive:P({'shoulder.L':{flex:10,abd:-30,rot:60},'elbow.L':{flex:75},'forearm.L':{pron:55},'hip.L':{flex:-1},'hip.R':{flex:-1},'knee.L':{flex:1},'knee.R':{flex:1},spine:{flex:-1},neck:{flex:2},head:{flex:-2}},{root:[0,0,0],hand:{curl:.5,thumb:.5}}),
  'Over shoulder':P({spine:{flex:2,rot:-22,lat:1},neck:{flex:4,rot:-30},head:{rot:-14,flex:-3,lat:-2}},{root:[0,.18,-.02]}),
  'Walking snapshot':P({'hip.L':{flex:24,abd:-1},'knee.L':{flex:18},'ankle.L':{dorsi:-3},'hip.R':{flex:-13,abd:-1},'knee.R':{flex:6},'ankle.R':{dorsi:7},'shoulder.L':{flex:-20,abd:-24},'elbow.L':{flex:12},'shoulder.R':{flex:20,abd:-22},'elbow.R':{flex:26},spine:{flex:3,rot:5},neck:{flex:4},head:{flex:-2}},{root:[0,-.06,0]}),
  'Natural crouch':P({'hip.L':{flex:88,abd:5},'hip.R':{flex:92,abd:5},'knee.L':{flex:120},'knee.R':{flex:124},'ankle.L':{dorsi:20},'ankle.R':{dorsi:20},'shoulder.L':{flex:38,abd:-20,rot:10},'shoulder.R':{flex:34,abd:-20},'elbow.L':{flex:60},'elbow.R':{flex:70},spine:{flex:22},neck:{flex:-14},head:{flex:-6}},{root:[0,0,0]}),
  Seated:P({'hip.L':{flex:90,abd:2},'hip.R':{flex:90,abd:2},'knee.L':{flex:92},'knee.R':{flex:92},'ankle.L':{dorsi:0},'ankle.R':{dorsi:0},'shoulder.L':{flex:-2,abd:-22,rot:20},'shoulder.R':{flex:-4,abd:-24,rot:20},'elbow.L':{flex:52},'elbow.R':{flex:56},'forearm.L':{pron:80},'forearm.R':{pron:80},'wrist.L':{flex:-6},'wrist.R':{flex:-6},spine:{flex:-3},neck:{flex:6}},{prop:'chair',root:[0,.02,0]}),
  'Lean on wall':P({'hip.L':{flex:-3},'hip.R':{flex:6,abd:2,rot:-6},'knee.R':{flex:12},spine:{flex:-3,lat:1},neck:{flex:10},head:{flex:-6}},{prop:'wall',root:[-.2,.02,0]}),
  Ready:P({'hip.L':{flex:24,abd:10},'hip.R':{flex:24,abd:10},'knee.L':{flex:32},'knee.R':{flex:32},'ankle.L':{dorsi:10},'ankle.R':{dorsi:10},'shoulder.L':{flex:34,abd:-18,rot:12},'shoulder.R':{flex:34,abd:-18,rot:12},'elbow.L':{flex:80},'elbow.R':{flex:80},spine:{flex:14},neck:{flex:-6},head:{flex:-4}},{hand:{curl:1.4,thumb:1}}),
  Jog:P({'hip.L':{flex:40},'knee.L':{flex:38},'ankle.L':{dorsi:-6},'hip.R':{flex:-16},'knee.R':{flex:44},'ankle.R':{dorsi:-10},'shoulder.L':{flex:-30,abd:-22},'elbow.L':{flex:78},'shoulder.R':{flex:30,abd:-22},'elbow.R':{flex:88},spine:{flex:8,rot:6},neck:{flex:-4},head:{flex:-3}},{root:[0,-.08,0],hand:{curl:1.2,thumb:1}}),
  Turn:P({'hip.L':{flex:4,rot:12},'hip.R':{flex:-6,rot:-14},'knee.L':{flex:8},'knee.R':{flex:4},'shoulder.L':{flex:8,abd:-25},'shoulder.R':{flex:-2,abd:-25},'elbow.L':{flex:18},'elbow.R':{flex:20},spine:{rot:-28,flex:2},neck:{rot:-12,flex:3},head:{rot:-8,flex:-2}},{root:[0,.5,0]})

};
/* Action, sport and expressive poses. b() is an arm: shoulder flex, abduction, rotation (plus = turned in), elbow bend, forearm pronation, wrist flex. */
const arm=(sd,flex,abd,rot,bend,pron=20,wrist=2,dev=0)=>({['shoulder.'+sd]:{flex,abd,rot},['elbow.'+sd]:{flex:0,bend},['forearm.'+sd]:{pron},['wrist.'+sd]:{flex:wrist,dev}});
const leg=(sd,flex,abd,rot,knee,dorsi=0)=>({['hip.'+sd]:{flex,abd,rot},['knee.'+sd]:{flex:knee},['ankle.'+sd]:{dorsi,evert:0}});
const Q=(...parts)=>{const x=parts.pop();return P(Object.assign({},...parts),x);};
Object.assign(ANAT,{
  Contrapposto:Q(arm('L',-14,-26,10,16),arm('R',-4,-26,8,28,30),leg('L',-3,-7,-6,1,1),leg('R',13,3,-16,27,-6),{spine:{flex:1,lat:-7,rot:5},neck:{flex:4,lat:5,rot:-9},head:{lat:3,rot:-6,flex:-2},'clavicle.L':{elev:-8},'clavicle.R':{elev:0}},{root:[0,-.1,.1],hand:'relaxed'}),
  Editorial:Q(arm('L',-30,2,34,82,34,14),arm('R',-8,-28,6,14),leg('L',-4,-8,-4,1,2),leg('R',18,8,-22,30,-10),{spine:{flex:-2,lat:-9,rot:12},neck:{flex:2,rot:14,lat:4},head:{rot:10,flex:4,lat:3}},{root:[0,-.42,.1],hand:'grace'}),
  'Hands in hair':Q(arm('L',22,92,-58,128,10,14),arm('R',18,86,-52,132,10,14),leg('L',-3,-6,-5,2,1),leg('R',12,4,-14,24,-6),{spine:{flex:-6,lat:-4},neck:{flex:-4,lat:4},head:{flex:-6,lat:4},'clavicle.L':{elev:20},'clavicle.R':{elev:18}},{root:[0,-.08,.07],hand:'soft'}),
  Hero:Q(arm('L',-30,4,34,82,34,14),arm('R',-30,4,34,82,34,14),leg('L',0,12,-12,1,0),leg('R',0,12,-12,1,0),{spine:{flex:-6},neck:{flex:1},head:{flex:-4,rot:8},'clavicle.L':{elev:-6,protract:-8},'clavicle.R':{elev:-6,protract:-8}},{root:[0,.06,0],hand:'fist'}),
  Superhero:Q(arm('L',150,-30,0,4,60,0),arm('R',-30,4,34,80,34,14),leg('L',-6,-4,0,2,-30),leg('R',34,0,0,62,-30),{spine:{flex:-12,lat:4},neck:{flex:-14},head:{flex:-8}},{root:[.06,.2,0],hand:'fist',lift:.16}),
  Power:Q(arm('L',4,-20,30,46,40),arm('R',4,-20,30,46,40),leg('L',2,17,-14,6,2),leg('R',2,17,-14,6,2),{spine:{flex:3},neck:{flex:2},head:{flex:2},'clavicle.L':{elev:4,protract:6},'clavicle.R':{elev:4,protract:6}},{root:[0,0,0],hand:'fist'}),
  Hips:Q(arm('L',-30,2,34,82,34,14),arm('R',-30,2,34,82,34,14),leg('L',-3,-7,-5,1,1),leg('R',12,5,-14,24,-6),{spine:{flex:-2,lat:-6,rot:3},neck:{flex:3,lat:4},head:{lat:3}},{root:[0,-.1,.09],hand:'soft'}),
  Sassy:Q(arm('L',-30,4,34,82,34,14),arm('R',12,-28,10,112,60,-28),leg('L',-4,-9,-4,1,2),leg('R',18,7,-20,34,-10),{spine:{flex:-3,lat:-11,rot:8},neck:{flex:3,lat:9,rot:-10},head:{lat:7,rot:-8,flex:-3},'clavicle.R':{elev:6}},{root:[0,-.24,.13],hand:'grace'}),
  Lean:Q(arm('L',-10,-26,8,14),arm('R',-4,-27,8,22),leg('L',-2,-10,-6,1,3),leg('R',24,2,-10,44,-16),{spine:{flex:4,lat:-10},neck:{flex:5,lat:7,rot:-6},head:{lat:4}},{root:[0,-.12,.13],hand:'relaxed'}),
  Catwalk:Q(arm('L',-30,-26,4,12),arm('R',12,-27,4,18),leg('L',25,-9,-4,7,4),leg('R',-16,-6,-4,26,-24),{spine:{flex:-3,rot:-9,lat:4},neck:{flex:2,rot:6},head:{flex:-3,rot:3}},{root:[0,.13,-.06],hand:'grace'}),
  Shrug:Q(arm('L',14,-16,-42,88,-62,-24),arm('R',14,-16,-42,88,-62,-24),{'clavicle.L':{elev:28},'clavicle.R':{elev:28},spine:{flex:2},neck:{flex:-2,lat:7},head:{lat:6,flex:-3},'hip.R':{flex:6,abd:3},'knee.R':{flex:10}},{hand:'open'}),
  Bow:Q(arm('L',-14,-30,10,18),arm('R',52,-46,70,92,20,4),leg('L',42,0,-4,3,2),leg('R',30,0,-4,3,2),{spine:{flex:24},neck:{flex:16},head:{flex:10}},{root:[.62,0,0],hand:'soft'}),
  Salute:Q(arm('L',-14,-30,4,4,10),arm('R',34,46,-30,138,24,-2),leg('L',0,-3,-6,0,1),leg('R',0,-3,-6,0,1),{spine:{flex:-3},neck:{flex:1},head:{flex:-3},'clavicle.L':{elev:-4,protract:-6},'clavicle.R':{elev:4,protract:-4}},{root:[0,0,0],hand:'flat'}),
  Point:{...Q(arm('L',-14,-26,8,16),arm('R',84,-14,10,5,40,0),leg('L',10,3,-8,10,2),leg('R',-6,4,-12,4,3),{spine:{flex:2,rot:12},neck:{rot:-10,flex:2},head:{rot:-6},'clavicle.R':{elev:6,protract:12}},{root:[0,.12,0],hand:'relaxed',handR:'point'})},
  Reach:Q(arm('L',-16,-20,8,16),arm('R',160,-22,0,6,20,-6),leg('L',-4,2,-6,2,-14),leg('R',-6,2,-6,2,-32),{spine:{flex:-8,lat:-10},neck:{flex:-20,rot:-8},head:{flex:-12},'clavicle.R':{elev:36},'clavicle.L':{elev:-8}},{root:[0,0,-.05],hand:'soft',handR:'open'}),
  'Hands up':Q(arm('L',12,38,-88,78,0,-6),arm('R',12,38,-88,78,0,-6),leg('L',0,2,-7,3,1),leg('R',2,3,-8,6,2),{spine:{flex:-3},neck:{flex:2},head:{flex:-4},'clavicle.L':{elev:12},'clavicle.R':{elev:12}},{root:[0,0,0],hand:'open'}),
  Wave:Q(arm('L',-12,-25,6,14),arm('R',14,34,-88,84,0,-12),leg('L',-3,-5,-6,1,1),leg('R',9,4,-12,18,-4),{spine:{flex:0,lat:4},neck:{flex:2,lat:-5,rot:-4},head:{lat:-5,flex:-3},'clavicle.R':{elev:12}},{root:[0,-.05,.05],hand:'relaxed',handR:'open'}),
  Cheer:Q(arm('L',22,112,-20,26,0,0),arm('R',26,104,-24,34,0,0),leg('L',-2,8,-10,4,-6),leg('R',14,8,-14,30,-22),{spine:{flex:-10,lat:-4},neck:{flex:-14},head:{flex:-10},'clavicle.L':{elev:30},'clavicle.R':{elev:28}},{root:[0,0,.04],hand:'fist'}),
  Flex:Q(arm('L',10,48,-90,104,-40,34),arm('R',10,48,-90,104,-40,34),leg('L',0,8,-12,3,1),leg('R',6,9,-16,12,-2),{spine:{flex:-5,rot:4},neck:{flex:3,rot:16},head:{rot:10,flex:2},'clavicle.L':{elev:12},'clavicle.R':{elev:12}},{root:[0,0,0],hand:'fist'}),
  Stretch:Q(arm('L',30,122,-10,30,0,-20),arm('R',30,122,-10,30,0,-20),leg('L',-6,0,-6,1,-26),leg('R',-6,0,-6,1,-26),{spine:{flex:-14,lat:8},neck:{flex:-22},head:{flex:-10},'clavicle.L':{elev:36},'clavicle.R':{elev:36}},{root:[0,0,0],hand:'soft'}),
  Tree:Q(arm('L',34,118,-20,42,0,-6),arm('R',34,118,-20,42,0,-6),leg('L',-1,-4,-4,1,2),leg('R',62,45,-40,128,-20),{spine:{flex:-4},neck:{flex:0},head:{flex:-3},'clavicle.L':{elev:32},'clavicle.R':{elev:32}},{root:[0,0,.03],hand:'flat'}),
  Dance:Q(arm('L',30,74,-40,52,0,-18),arm('R',26,-10,30,84,30,-22),leg('L',8,-8,-8,16,6),leg('R',30,14,-24,58,-34),{spine:{flex:-4,lat:-14,rot:14},neck:{flex:2,lat:10,rot:-14},head:{lat:7,rot:-8},'clavicle.L':{elev:18}},{root:[0,-.3,.16],hand:'grace'}),
  Arabesque:Q(arm('L',74,8,-10,14,20,-8),arm('R',-24,34,0,12,20,-8),leg('L',12,-2,-10,2,-26),leg('R',-20,4,-34,8,-46),{spine:{flex:-18,rot:-6},neck:{flex:-8},head:{flex:-6,rot:6},'clavicle.L':{elev:10}},{root:[.42,.5,0],hand:'grace'}),
  Sneak:Q(arm('L',34,-20,24,86,40,-10),arm('R',20,-24,26,98,40,-10),leg('L',66,2,-6,72,4),leg('R',30,4,-10,66,-12),{spine:{flex:26,rot:-10},neck:{flex:-12,rot:10},head:{flex:-10,rot:8}},{root:[.2,.1,0],hand:'soft'}),
  Crouch:Q(arm('L',62,-34,10,34,30),arm('R',62,-34,10,34,30),leg('L',112,24,-14,134,18),leg('R',112,24,-14,134,18),{spine:{flex:30},neck:{flex:-16},head:{flex:-10}},{root:[.16,0,0],hand:'relaxed'}),
  Sit:{...ANAT.Seated},
  Thinker:{...Q(arm('L',22,-34,26,62,60,-4),arm('R',44,-40,16,132,40,-30),leg('L',88,4,-6,90,0),leg('R',94,2,-6,84,2),{spine:{flex:26,rot:-6},neck:{flex:14},head:{flex:10,rot:-4}},{prop:'chair',root:[0,.02,0],hand:'relaxed',handR:'grip'})},
  Kneel:Q(arm('L',26,-32,20,50,40),arm('R',-10,-26,8,20),leg('L',88,6,-6,92,2),leg('R',-4,2,-4,92,-44),{spine:{flex:6},neck:{flex:4},head:{flex:-3}},{root:[.02,0,0],hand:'relaxed'}),
  'Cross-legged':Q(arm('L',34,-20,-6,46,-30),arm('R',34,-20,-6,46,-30),leg('L',84,38,-40,126,-26),leg('R',84,38,-40,126,-26),{spine:{flex:5},neck:{flex:4},head:{flex:-3}},{root:[.02,0,0],hand:'soft'}),
  Walk:Q(arm('L',-28,-26,5,14),arm('R',14,-27,8,26),leg('L',26,-2,-6,5,2),leg('R',-12,-1,-7,24,-14),{spine:{flex:3,rot:-7,lat:1},neck:{flex:2,rot:4},head:{flex:-3,rot:2}},{root:[0,.09,-.02],hand:'relaxed'}),
  Run:Q(arm('L',-48,-20,8,88,20),arm('R',38,-26,26,96,20),leg('L',58,-1,-4,66,4),leg('R',-18,0,-6,22,-38),{spine:{flex:10,rot:-14},neck:{flex:-5,rot:8},head:{flex:-5,rot:5}},{root:[.12,.14,0],hand:'grip',lift:.03}),
  Sprint:Q(arm('L',-50,-14,4,92,20),arm('R',66,-28,24,92,20),leg('L',88,0,-4,88,8),leg('R',-20,0,-4,14,-46),{spine:{flex:14,rot:-18},neck:{flex:-10,rot:10},head:{flex:-6,rot:7}},{root:[.26,.16,0],hand:'flat',lift:.04}),
  Jump:Q(arm('L',50,72,-30,40,0,-6),arm('R',40,66,-30,48,0,-6),leg('L',64,14,-12,96,-34),leg('R',20,14,-14,82,-40),{spine:{flex:-8,lat:-4},neck:{flex:-10},head:{flex:-8},'clavicle.L':{elev:20},'clavicle.R':{elev:20}},{root:[0,.12,.04],hand:'open',lift:.34}),
  Kick:Q(arm('L',30,-10,30,92,20),arm('R',-30,6,10,40,20),leg('L',4,2,-18,12,6),leg('R',98,18,-6,8,-34),{spine:{flex:-10,lat:12,rot:-10},neck:{flex:12,rot:10},head:{flex:6}},{root:[-.26,.3,.1],hand:'fist'}),
  Fighter:Q(arm('L',46,-30,36,116,30,4),arm('R',30,-36,40,132,20,4),leg('L',30,8,-6,32,6),leg('R',0,14,-30,28,-8),{spine:{flex:12,rot:-14},neck:{flex:2,rot:14},head:{flex:6,rot:10},'clavicle.L':{elev:10,protract:12},'clavicle.R':{elev:10,protract:8}},{root:[.02,-.42,0],hand:'fist'}),
  Punch:Q(arm('L',34,-34,40,130,20,4),arm('R',86,-32,40,6,76,0),leg('L',44,4,-6,48,6),leg('R',-14,8,-24,14,-26),{spine:{flex:10,rot:28,lat:2},neck:{rot:-22,flex:2},head:{rot:-10},'clavicle.R':{protract:22,elev:10},'clavicle.L':{elev:10}},{root:[.06,.22,0],hand:'fist'}),
  Lunge:Q(arm('L',-30,2,34,82,34,14),arm('R',-30,2,34,82,34,14),leg('L',84,0,-4,88,4),leg('R',-20,0,-2,42,-32),{spine:{flex:-3},neck:{flex:3},head:{flex:-3}},{root:[.02,0,0],hand:'relaxed'})
});
/* arms that touch the body, solved against the real skeleton so the hand lands on the hip, brow, chin or knee (shoulder flex, abd, rot, elbow bend, forearm pron, wrist flex, dev, clavicle elev, protract) */
const CONTACT={
  'Hero':{"L":[-49,18,28,67,38,-13,10,-6,-12],"R":[-49,18,28,67,38,-13,10,-6,-12]},
  'Hips':{"L":[-19,31,68,61,-11,-24,4,-9,-2],"R":[-19,31,68,61,-11,-24,4,-9,-2]},
  'Lunge':{"L":[-50,16,34,63,37,-24,6,-4,1],"R":[-50,16,34,63,37,-24,6,-4,1]},
  'Hands on hips':{"L":[-24,-25,56,41,9,-6,-20,28,-7],"R":[-24,-25,56,41,9,-6,-20,28,-7]},
  'Sassy':{"L":[-49,12,25,55,17,-12,-1,-10,-3]},
  'Editorial':{"L":[-46,12,27,62,19,-19,24,-8,-8]},
  'Superhero':{"R":[-36,9,55,54,-2,-35,-16,1,-12]},
  'Salute':{"R":[66,22,3,102,60,5,27,23,-9]},
  'Hands in hair':{"L":[10,49,-85,88,32,-32,28,22,5],"R":[10,49,-85,88,32,-32,28,22,5]},
  'Thinker':{"L":[-18,-6,3,70,13,-22,9,-10,5],"R":[-18,-6,3,70,13,-22,9,-10,5]},
  'Seated':{"L":[-18,-7,1,42,-5,34,-3,-10,18],"R":[-18,-7,1,42,-5,34,-3,-10,18]},
  'Cross-legged':{"L":[-10,15,16,26,-43,-37,13,-7,13],"R":[-10,15,16,26,-43,-37,13,-7,13]},
  'Kneel':{"L":[4,-7,7,26,-69,10,-15,-10,20]},
  'Crouch':{"L":[18,-10,-2,45,-8,23,25,26,20],"R":[18,-10,-2,45,-8,23,25,26,20]},
  'Bow':{"R":[41,10,90,94,48,24,6,-10,13]}
};
for(const [n,x] of Object.entries(CONTACT))for(const [s,v] of Object.entries(x)){const j=ANAT[n].j=structuredClone(ANAT[n].j);Object.assign(j,arm(s,...v.slice(0,7)));j['clavicle.'+s]={elev:v[7],protract:v[8]};}
ANAT.Sit={...ANAT.Seated};
/* finger curl, rest-world X radians: each phalanx a few degrees more than the one before, thumb less (the Normal hand) */
/* staggered: index loosest, pinky most curled; the rest hand of the rig fans the fingers, so each root is brought back toward the middle finger (adduction, Euler Z) */
const CURL=[0,.1,.12,.145,.16,.17];
export function fingerCurl(f,j,scale,side){const a=(side==='R'?.93:1);return (f===1?CURL[1]*.6:CURL[f])*(j===1?1:j===2?1.5:1.1)*scale*a;}
export function fingerSpread(f,j,side,scale=1){if(j!==1||f<2)return f===1&&j===1?(side==='L'?.14:-.14)*scale:0;return (side==='L'?1:-1)*-.034*(f-3.5)*scale;}
export const POSE_META=Object.fromEntries(Object.entries(ANAT).map(([k,v])=>[k,{prop:v.prop||null,technical:!!v.technical,desc:v.desc||''}]));

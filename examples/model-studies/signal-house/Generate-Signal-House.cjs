
const fs=require('node:fs');
const l=['# SIGNAL HOUSE / 01 — a compact Cape Town apartment','# 10.4 x 7.2 m interior, Y up; front and east opened for the dollhouse view.','# All geometry and materials evaluated by the n0ise modelling CLI.','units("m")'];
const M={slab:'#38343e',oak:'#b38662',wood:'#6c4636',plaster:'#e2d5bf',dark:'#242a30',brass:'#9f7247',sea:'#3d615e',clay:'#ae553a',linen:'#e8d7ba',white:'#f0e8d5',olive:'#85936a',pale:'#adc0ba',ink:'#1e333b',tile:'#b7a395',soil:'#5f4036',amber:'#f7c586',rust:'#733f39'};
for(const [m,c] of Object.entries(M))l.push(m+' = material("'+m+'", "'+c+'", '+(['dark','brass'].includes(m)?0.62:0)+', '+(['dark','brass','tile'].includes(m)?0.32:0.75)+', emit='+ (m==='amber'?0.38:0)+')');
const f=n=>String(+n.toFixed(4)); const a=(...p)=>p.map(f).join(', ');
const part=(n,s,m,x=0,y=0,z=0,rot=0)=>l.push(n+' = '+s+(rot?' | rot(0, '+f(rot)+', 0)':'')+' | move('+a(x,y,z)+') | mat('+m+')');
const box=(n,m,x,y,z,w,h,d,edge=0,rot=0)=>part(n,'box('+a(w,h,d)+')'+(edge?' | bevel('+f(edge)+', sharp)':''),m,x,y,z,rot);
const round=(n,m,x,y,z,w,h,d,r,rot=0)=>part(n,'rrect('+a(w,d,r)+') | extrude('+f(h)+')',m,x,y,z,rot);
const cyl=(n,m,x,y,z,r,h)=>part(n,'cyl('+a(r,h,24)+')',m,x,y,z);
const shape=(n,m,s,x,y,z)=>part(n,s,m,x,y,z);
const repeat=(n,m,expr,x,y,z,k,dx,dy,dz)=>l.push(n+' = '+expr+' | move('+a(x,y,z)+') | mat('+m+') | pattern_linear('+k+', ('+a(dx,dy,dz)+'))');
const note=s=>l.push('','# '+s);
note('Architecture: porcelain kitchen, timber living floor, a real punched window and thin mullions');
box('foundation','slab',0,-.18,0,10.65,.34,7.45,.035);
box('oak_deck','oak',0,-.022,0,10.4,.05,7.2);
repeat('timber_joints','wood','box(.011,.004,7.15)',-4.94,.005,0,27,.38,0,0);
box('kitchen_tile','tile',-3.3,.012,-2.53,3.65,.028,2.1);
repeat('tile_grout_x','linen','box(.009,.002,2.06)',-4.82,.027,-2.53,10,.34,0,0);
repeat('tile_grout_z','linen','box(3.61,.002,.009)',-3.3,.027,-3.42,6,0,0,.35);
l.push('back_wall = box(10.4, 2.72, .17) | move(0, 1.36, -3.55) | cut(box(3.8, 1.56, .43) | move(-.4, 1.59, -3.55)) | cut(box(2.12, 1.28, .43) | move(3.39, 1.67, -3.55)) | mat(plaster)');
box('west_wall','plaster',-5.13,1.36,-1.25,.16,2.72,4.55);
box('east_bedroom_return','plaster',5.11,.9,-2.58,.16,1.8,1.95);
box('bedroom_divider','plaster',1.75,1.33,-2.64,.13,2.66,1.7);
box('entry_screen_base','wood',1.75,.12,-.97,.25,.24,1.61);
repeat('entry_screen_slats','wood','box(.064,2.30,.055)',1.75,1.37,-1.68,11,0,0,.14);
for(const [n,x,w,y,h] of [['living',-.4,3.8,1.59,1.56],['bedroom',3.39,2.12,1.67,1.28]]) {
 for(const s of [-1,1]){box(n+'_jamb_'+(s+1),'dark',x+s*(w/2-.025),y,-3.54,.05,h,.11);box(n+'_rail_'+(s+1),'dark',x,y+s*(h/2-.024),-3.54,w,.048,.11);}
 for(const s of [-1,0,1])box(n+'_mullion_'+(s+1),'dark',x+s*w/4,y,-3.54,.028,h,.075);
 box(n+'_meeting_rail','dark',x,y-.28,-3.54,w,.026,.072);
 box(n+'_sill','wood',x,y-h/2-.012,-3.47,w+.12,.027,.31);
}
note('Kitchen: integrated oven, ribbed walnut island, recessed sink, curved brass faucet and open shelves');
box('base_cabinets','wood',-4.78,.465,-1.99,.59,.878,2.52,.018);
box('kitchen_worktop','white',-4.78,.938,-1.99,.67,.07,2.64,.018);
box('tile_splash','sea',-5.034,1.224,-1.99,.029,.506,2.62);
repeat('splash_grout','linen','box(.004,.47,.008)',-5.018,1.22,-3.24,13,0,0,.21);
repeat('cabinet_pulls','brass','box(.024,.017,.224)',-4.462,.744,-2.99,5,0,0,.49);
box('oven_face','dark',-4.476,.448,-2.7,.023,.546,.59,.012);
box('oven_window','ink',-4.46,.427,-2.7,.014,.302,.48,.012);
box('oven_handle','brass',-4.437,.624,-2.7,.025,.021,.49,.005);
box('cooktop','dark',-4.78,.979,-2.7,.52,.013,.544,.005);
for(const x of [-4.899,-4.663])for(const z of [-2.81,-2.58])shape('burner_'+l.length,'brass','torus(.079, .0035, 24, 6)',x,.989,z);
box('shelf_lower','wood',-4.861,1.54,-1.51,.36,.044,1.49,.008);
box('shelf_upper','wood',-4.861,1.91,-1.51,.36,.042,1.49,.008);
for(let i=0;i<5;i++){cyl('tea_cup_'+i,i%2?'clay':'linen',-4.82,1.606,-2.03+i*.23,.062,.086);cyl('jar_'+i,i%2?'pale':'olive',-4.87,2.01,-2.03+i*.23,.073,.156);}
box('island_plinth','dark',-3.07,.064,-2.34,1.71,.126,.67,.016);
box('island_cases','wood',-3.07,.497,-2.34,1.86,.775,.81,.021);
repeat('island_reeds','oak','box(.028,.717,.02)',-3.952,.474,-1.927,43,.042,0,0);
l.push('island_stone = box(2.03, .09, 1.03) | move(-3.07, .929, -2.34) | cut(box(.52, .15, .40) | move(-3.36, .947, -2.34)) | bevel(.009, top_rim) | mat(white)');
box('sink_basin','dark',-3.36,.856,-2.34,.515,.017,.393,.006);
shape('gooseneck_faucet','brass','circle(.017, 12) | sweep(path([0,0,0], [0,.29,0], [0,.35,.17], [0,.245,.225], bend=.038))',-3.36,.974,-2.646);
box('cutting_board','oak',-2.58,.986,-2.34,.41,.022,.31,.009,12);
for(let i=0;i<4;i++)shape('citrus_'+i,i===2?'olive':'amber','sphere(.038, 12)',-2.66+i*.057,1.032+(i===2?.014:0),-2.34+Math.sin(i)*.06);
for(let i=0;i<2;i++){let x=-3.62+i*1.06;cyl('stool_foot_'+i,'dark',x,.047,-1.32,.182,.065);cyl('stool_post_'+i,'dark',x,.29,-1.32,.027,.47);cyl('stool_seat_'+i,'clay',x,.565,-1.32,.17,.079);}
note('Living: low channel sofa, custom rug, nested stone drums, record shelf and translucent-light sculpture');
box('rug_underlay','ink',-3,.019,1.54,3.64,.025,3.06,.013);
box('rug_field','linen',-3,.033,1.54,3.54,.01,2.96);
for(let i=0;i<11;i++)box('rug_band_'+i,i%3===0?'clay':'sea',-3,.041,.23+i*.262,3.47,.006,i%3===0?.052:.021);
box('sofa_frame','wood',-4.49,.216,1.69,.99,.32,2.61,.042);
for(let i=0;i<3;i++){
 round('sofa_seat_'+i,'sea',-4.4,.342,.861+i*.82,.85,.177,.792,.12);
 box('sofa_back_'+i,'sea',-4.893,.63,.86+i*.82,.25,.631,.783,.067);
 box('bolster_'+i,i%2?'linen':'clay',-4.711,.632,.89+i*.82,.20,.274,.315,.057,5-i*8);
}
for(const z of [.365,2.994])box('sofa_arm_'+l.length,'sea',-4.48,.52,z,.96,.41,.16,.055);
for(const [i,x,y,z,r] of [[0,-2.86,.166,1.635,.47],[1,-2.24,.122,1.74,.305]]){
 shape('drum_table_'+i,i?'clay':'tile','revolve([[.57,.0],[.76,.15],[.80,.82],[1,.85],[1,1],[.95,1.03]], 32) | scale('+a(r,y*2,r)+')',x,.046,z);
}
box('art_book','ink',-2.95,.411,1.61,.30,.034,.24,.009,-14);
box('art_book_paper','linen',-2.95,.422,1.61,.286,.014,.229,.005,-14);
shape('stone_bowl','white','revolve([[.056,0],[.09,.016],[.13,.052],[.123,.054],[.088,.026],[.055,.009]], 32, ring=true)',-2.69,.389,1.71);
box('record_console','wood',-.94,.287,2.77,1.68,.526,.44,.025);
repeat('record_front_panels','oak','box(.389,.39,.026)',-1.55,.31,3.0,4,.405,0,0);
box('record_player','dark',-1.27,.579,2.77,.55,.053,.34,.009);
cyl('vinyl','ink',-1.337,.615,2.77,.122,.008);
cyl('vinyl_label','clay',-1.337,.622,2.77,.028,.003);
box('turntable_arm','brass',-1.064,.623,2.770,.012,.014,.219,.003,-9);
shape('table_lamp','amber','revolve([[.085,0],[.101,.035],[.075,.14],[.040,.18]], 32)',-.38,.55,2.775);
note('Dining: oval terrazzo table, spindle chairs, squat ceramics, pendant mockup');
shape('table_top','white','ellipse(.8,.49,40) | extrude(.07)',-.46,.72,-.70);
for(const d of [-1,1])box('table_trestle_'+(d+1),'wood',-.46+d*.405,.36,-.70,.16,.72,.59,.025,0);
for(let i=0;i<4;i++){
 const x=-.81+(i%2)*.71,z=i<2?-1.43:.02,sg=i<2?-1:1;
 round('dining_seat_'+i,'clay',x,.43,z,.40,.064,.398,.075);
 for(const dx of [-1,1])for(const dz of [-1,1])cyl('chair_leg_'+l.length,'wood',x+dx*.141,.222,z+dz*.132,.018,.437);
 for(const dx of [-1,1])cyl('chair_post_'+l.length,'wood',x+dx*.143,.655,z+sg*.157,.020,.38);
 box('chair_back_'+i,'wood',x,.794,z+sg*.157,.382,.094,.049,.02);
}
for(let i=0;i<3;i++)shape('ceramic_'+i,['sea','clay','white'][i],'revolve([[.061,0],[.082,.036],[.068,.11],[.032,.15],[.035,.16],[.026,.16],[.024,.127],[.050,.04],[.047,.012]],24,ring=true)',-.77+i*.297,.79,-.71);
for(let i=0;i<2;i++){let x=-.78+i*.62;shape('pendant_'+i,'brass','revolve([[.175,0],[.156,.045],[.072,.19],[.018,.22],[.013,.22],[.064,.177],[.146,.041],[.168,0]], 36, ring=true)',x,1.94,-.71);shape('pendant_diffuser_'+i,'amber','sphere(.083,16) | scale(1,.45,1)',x,1.981,-.71);cyl('pendant_cord_'+i,'dark',x,2.44,-.71,.004,.56);}
note('Bedroom: textured slats, bed frame, woven blanket folds, desk nook and art');
box('bed_rug','pale',3.47,.018,-.58,2.9,.024,3.23,.008);
box('platform','wood',3.47,.213,-1.43,1.81,.33,2.24,.055);
box('headboard','wood',3.47,.661,-2.578,1.96,1.18,.11,.035);
repeat('headboard_reeds','oak','box(.033,1.06,.036)',2.555,.666,-2.504,40,.047,0,0);
round('mattress','linen',3.47,.357,-1.42,1.71,.225,2.09,.16);
box('duvet','white',3.47,.600,-1.07,1.66,.148,1.49,.068);
box('bed_throw','olive',3.48,.669,-.638,1.735,.076,.678,.026);
repeat('blanket_weave','sea','box(1.63,.007,.013)',3.48,.709,-.931,19,0,0,.031);
for(const [i,x] of [[0,3.07],[1,3.87]])box('linen_pillow_'+i,'white',x,.674,-2.191,.695,.195,.438,.083,i===0?-8:8);
for(const [i,x] of [[0,2.20],[1,4.73]]){
box('nightstand_'+i,'wood',x,.26,-2.31,.45,.51,.45,.033);box('drawer_pull_'+i,'brass',x,.382,-2.077,.174,.017,.021,.004);
cyl('bed_lamp_foot_'+i,'brass',x,.537,-2.31,.104,.044);
cyl('bed_lamp_neck_'+i,'brass',x,.636,-2.31,.014,.18);
shape('bed_lamp_shade_'+i,'amber','cyl(.113,.17,28,.074)',x,.772,-2.31);
}
box('desk_top','wood',4.27,.77,1.42,1.55,.077,.60,.028);
for(const x of [3.64,4.9])for(const z of [1.19,1.65])box('desk_leg_'+l.length,'dark',x,.366,z,.043,.73,.043,.007);
box('monitor','dark',4.49,1.053,1.585,.531,.304,.045,.019);
box('monitor_glass','pale',4.49,1.055,1.555,.484,.251,.018,.012);
box('keyboard','ink',4.43,.822,1.328,.39,.02,.13,.008);
box('desk_bench','sea',4.06,.435,.862,.63,.14,.38,.065);
for(const x of [3.83,4.29])box('bench_leg_'+l.length,'wood',x,.204,.86,.051,.403,.28,.005);
for(let i=0;i<3;i++){box('bedroom_print_frame_'+i,'wood',4.98,1.33+i*.32,-2.40,.034,.271,.45,.005);box('bedroom_print_'+i,['clay','white','sea'][i],4.958,1.33+i*.32,-2.4,.011,.221,.39);}
note('Plantings and entry key tray');
for(const [i,x,z,s] of [[0,-1.68,2.62,1],[1,4.53,-1.025,.64],[2,1.13,2.78,1.16]]){
shape('terracotta_pot_'+i,'clay','revolve([[.15,0],[.16,.03],[.21,.31],[.19,.31],[.14,.06],[.13,.04]], 28, ring=true) | scale('+f(s)+')',x,.009,z);
cyl('pot_soil_'+i,'soil',x,.265*s,z,.177*s,.027*s);
for(let j=0;j<8;j++){
 const ang=j*137.5*Math.PI/180, xx=x+Math.cos(ang)*(.15+j*.011)*s,zz=z+Math.sin(ang)*(.15+j*.011)*s, yy=.48+j*.038;
 l.push('plant_leaf_'+i+'_'+j+' = sphere(.1, 12) | scale('+a((.62+j*.042)*s,1.32*s,.24*s)+') | rot('+a((j%2?48:-48),j*137.5,24)+') | move('+a(xx,yy*s,zz)+') | mat('+(j%3?'olive':'sea')+')');
 shape('plant_stem_'+i+'_'+j,'sea','circle(.007, 8) | sweep(path([0,0,0], ['+a((xx-x)*.55,(yy-.30)*s*.64,(zz-z)*.55)+'], ['+a(xx-x,(yy-.30)*s,zz-z)+'], bend=.02))',x,.3*s,z);
}
}
box('shoe_console','wood',1.02,.28,1.57,.52,.485,1.02,.025);
round('key_tray','clay',1.02,.526,1.56,.27,.033,.48,.056);
shape('key_ring','brass','torus(.041,.006,20,8)',1.06,.568,1.54);
fs.writeFileSync('signal-house.pipe',l.join('\n')+'\n');


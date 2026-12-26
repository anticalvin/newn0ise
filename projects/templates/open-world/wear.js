// How a building has been kept, 0 to 1: from what it is used for, what it is made of, how old it is and its own number. Never from which neighbourhood it stands in or who lives there.
const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const KEPT = /^(church|cathedral|chapel|mosque|temple|synagogue|school|kindergarten|university|college|hospital|clinic|hotel|civic|public|government|museum|library|embassy)$/;
export function insideRing(p, x, z) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }
/* style: the façade kind (finish.js). land: 'industrial', 'commercial', 'railway' or nothing. h: height in metres. */
export function wearOf(b, style, h = b.h || 4, land = '') {
  if (style === 1 || h > 34) return 0; const r = h2(b.id % 2147483647, 97);
  let w = r < .5 ? r * .3 : r < .82 ? .15 + (r - .5) * .8 : .41 + (r - .82) * 2.6;
  if (land === 'industrial' || land === 'railway' || /^(industrial|warehouse|hangar|garages)$/.test(b.k)) w += .26; else if (land === 'commercial' && h < 14) w += .1;
  const born = parseInt(b.sd, 10); if (born > 1500 && born < 1940) w += .1;
  if (style === 6) w *= .7; if (b.n || b.hr || KEPT.test(b.k || '') || style === 8) w = Math.min(w, .2);   // a place with a name on the map belongs to somebody real, and is kept
  return Math.max(0, Math.min(.96, w));
}
/* which of the mapped areas (in tenths of a metre) a building stands on, of those that matter here */
export const working = areas => (areas || []).filter(a => /^(industrial|commercial|railway)$/.test(a.k)).map(a => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.p.length; i += 2) { x0 = Math.min(x0, a.p[i]); x1 = Math.max(x1, a.p[i]); z0 = Math.min(z0, a.p[i + 1]); z1 = Math.max(z1, a.p[i + 1]); } return { k: a.k, p: a.p, x0, x1, z0, z1 }; });
export const landOf = (list, x, z) => list.find(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && insideRing(a.p, x, z))?.k || '';
/* the shader reads the style and the wear out of one number, so no vertex gets any bigger */
export const pack = (style, w) => style + (w > 0 ? .01 + .46 * w : 0);

/* on the wall: m is metres along it and up, top the metres left to the roof, wr the wear. Runs before the windows are cut in, so a reveal is the colour of its own wall. */
export const WEAR_GLSL = `
    float wr=clamp((vStyle.x-float(st)-.01)/.46,0.,1.), wide=1.-smoothstep(.05,.30,px);
    if(wr>.05&&st!=1){
      vec2 m=vec2(uv.x*BW+sd*83.,height); float n1=gn(m*vec2(.42,.55)), n2=gn(m*vec2(1.9,1.6)+7.), n3=gn(m*7.3+3.); vec3 was=diffuseColor.rgb; float lum=dot(was,vec3(.3,.6,.1));
      // sun and soot take the colour out of it, unevenly
      diffuseColor.rgb=mix(was,vec3(lum)*vec3(1.,.96,.88),wr*(.20+.25*n1)); diffuseColor.rgb*=1.-wr*(.10+.20*n1*n2);
      // somebody painted out a part of it, not quite the same colour
      vec2 pc=floor(vec2(m.x/3.7,height/2.3)), pf=fract(vec2(m.x/3.7,height/2.3)); float ph=gh(pc+sd*31.); if(ph<wr*.20&&height<2.3&&st!=7){ float ed=min(min(pf.x-.08,.86-pf.x)*3.7,(.74+.12*gh(pc+5.)-pf.y)*2.3)+(n3-.5)*.05; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.50,.49,.45),was*1.12,ph*5.),.72*smoothstep(-.02,.03,ed)); }
      // rain running off the parapet and out of the gutters
      float run=gn(vec2(m.x*3.1,height*.16)), run2=gn(vec2(m.x*9.,height*.3+4.)); diffuseColor.rgb*=1.-wr*.62*smoothstep(.52,.86,run*.7+run2*.3)*smoothstep(7.,0.,top)*(.55+.45*n2);
      // damp coming up out of the ground
      float rise=(.25+1.5*wr)*(.45+.9*n1); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.51,.42),smoothstep(rise,rise*.35,height)*(.35+.55*wr));
      if(st==7){ float ru=gn(vec2(m.x*5.7,height*.22))*.42+gn(vec2(m.x*1.1,height*.5+9.))*.36+n3*.22; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.13,.055),vec3(.17,.075,.04),n3),smoothstep(.76-.30*wr,.90-.24*wr,ru)*.86); }
      else if(st==3){ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.56,.50),wr*.42*smoothstep(.60,.80,n1*.6+n2*.4)*(.5+.5*n3)); }
      else {
        // plaster that has let go: brick under it, a pale broken edge, and the line of shade the edge throws
        float low=1.+.35*smoothstep(2.6,0.,height)+.22*smoothstep(1.6,0.,top), gone=(n1*.52+n2*.34+n3*.14)*low, cut=1.06-.50*wr, off=smoothstep(cut,cut+.018+px,gone)*step(.30,wr);
        if(off>0.){ vec2 b=vec2(m.x*4.4,height*12.5); b.x+=.5*mod(floor(b.y),2.); vec2 bf=abs(fract(b)-.5); float k=smoothstep(.38,.47,max(bf.x*.92,bf.y)), tone=gh(floor(b)); vec3 brick=mix(vec3(.36,.155,.095),vec3(.25,.115,.08),tone); brick=mix(brick,vec3(.36,.33,.28),mix(.35,k*.8,1.-smoothstep(.010,.045,px))); brick*=.78+.3*n3; float lip=1.-smoothstep(cut+.018,cut+.055,gone); diffuseColor.rgb=mix(diffuseColor.rgb,mix(brick,brick*.52,lip*wide),off); }
        else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.63,.57),wide*wr*.55*smoothstep(cut-.035,cut-.004,gone)*step(.30,wr));
      }
    }`;
/* a window nobody has fixed: boards over it, or a pane gone */
export const BOARD_GLSL = `
        bool boarded=!door&&!shop&&hw<5.&&wr>.5&&fract(seed*7.77+sd*3.1)<(wr-.5)*.62;
        if(boarded){ float pl=g.y*4.6+(gh(vec2(id.x,floor(g.y*4.6)))-.5)*.12+g.x*(seed-.5)*.25, pr=fract(pl), pn=gh(vec2(floor(pl),id.x+id.y*7.)); vec3 wood=mix(vec3(.30,.22,.14),vec3(.42,.36,.28),pn)*(.78+.30*gn(vec2(g.x*3.,pl*11.))); diffuseColor.rgb=wood*mix(1.,.25,smoothstep(.40,.47,abs(pr-.5))*(1.-smoothstep(.02,.08,px)))*mix(.72,1.,shade); }
        else`;

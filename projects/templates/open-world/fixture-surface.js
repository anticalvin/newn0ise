// Semantic finish tags, not guessed from a pigment. Native roof and explicitly
// homogeneous packed surfaces use the same existing world texture array.
// Unknown packed/mixed assets retain their original finish.
export const FIXTURE=Object.freeze({PAINT:4,METAL:5,RECESS:6,MASONRY:7,BRICK:8,PLASTER:9,WOOD:10,WOOD_H:11});
export function packedSurface(name){
  if(name==='clearfence')return FIXTURE.PAINT;
  if(name==='tyres')return FIXTURE.RECESS;
  if(name==='patio')return FIXTURE.MASONRY;
  // Existing normal-length masonry tags are interpreted by the material shader.
  return 0;
}
export const FIXTURE_GLSL=`
void fixtureSurface(float code,vec3 pos,vec3 N,float quality,vec2 seed,inout vec3 pigment,inout vec3 relief,out float rough,out float metal,out float strength){
  rough=.8;metal=0.;strength=0.;
  if(code<3.5||quality<.01)return;
  N=normalize(N+vec3(0.,1e-6,0.));vec3 T=abs(N.y)>.7?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x));
  vec3 B=normalize(cross(N,T));vec2 p=vec2(dot(pos,T),dot(pos,B))+seed;
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  strength=quality*(1.-smoothstep(.065,.32,footprint));
  if(strength<.01)return;
  if(code>9.5){
    // Timber fibres follow the long upright face. The fine bands fade in
    // metre-scale screen footprint instead of shimmering as fences recede.
    if(code>10.5)p=p.yx;
    float fine=1.-smoothstep(.004,.022,footprint),q=p.x*86.+sin(p.y*2.3+p.x*9.)*1.6;
    float fibre=sin(q)*.6+sin(q*1.81+p.y*.9)*.4, wide=sin(p.x*17.+sin(p.y*.9)*1.4);
    pigment*=1.+strength*(wide*.075+fibre*.11*fine);
    rough=.76+wide*.045; metal=0.;relief+=(code>10.5?B:T)*fibre*.12*strength*fine;return;
  }
  bool casing=code<4.5, bare=code>=4.5&&code<5.5, recess=code>=5.5&&code<6.5;
  float layer=casing||bare?3.:recess||code<7.5?2.:code<8.5?1.:0., scale=casing?1.8:bare?.9:recess?1.1:code<7.5?2.7:code<8.5?1.5:2.3;
  vec3 tx=cityAt(layer,p,scale);
  // Brushed anisotropic sampling along the panel's horizontal direction.
  vec3 brush=bare?cityAt(3.,p*vec2(.36,2.8),.42):tx;
  float close=1.-smoothstep(.012,.055,footprint);
  float fine=bare?mix(tx.z,brush.z,.65):tx.z;
  float amount=casing?.34:bare?.48:recess?.16:.52;
  pigment*=mix(1.,clamp(fine,.57,1.38),amount*strength);
  rough=casing?.49:bare?.40:recess?.88:.79;
  rough=clamp(rough+(clamp(fine,.6,1.4)-1.)*(bare?.20:.32),.19,.95);
  metal=casing?.06:bare?.42:0.;
  vec2 slopes=mix(tx.xy,brush.xy,bare?.65:0.);
  relief+=(T*slopes.x+B*slopes.y)*strength*close*(casing?.30:bare?.32:recess?.08:.52);
}
`;

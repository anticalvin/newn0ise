// PROBE=tools/fitted-hair.probe.js node tools/char-shots.mjs /tmp/fitted check female
(async()=>{
  const S=window.__strands,H=window.__hum;
  const check=(v,msg)=>{if(!v)throw new Error(msg);};
  const cards=H.root.getObjectByName(H.S.hair.style),fibres=S.hair;
  check(cards?.visible&&fibres?.visible&&S.mode==='cards','missing fitted hair');
  check(fibres.userData.hairLiveOrig&&cards.userData.hairLiveOrig,'missing joint binding');
  const {position,skinIndex,skinWeight}=fibres.geometry.attributes;
  check(position.count>0&&position.array.every(Number.isFinite),'invalid strand positions');
  check(skinIndex.array.every(i=>i<fibres.skeleton.bones.length),'missing hair bones');
  let moving=0;
  for(let i=0;i<skinIndex.array.length;i++){
    if(skinIndex.array[i]>=H.bones.length&&skinWeight.array[i]>0)moving++;
  }
  check(moving,'no simulated vertices');
  await S.asCards(()=>check(cards.visible&&!fibres.visible,'fibres included in export'));
  check(cards.visible&&fibres.visible,'preview was not restored');
  return {style:H.S.hair.style,strands:S.stats.strands,babies:S.stats.babies,moving};
})()

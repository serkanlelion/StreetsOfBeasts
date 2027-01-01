'use strict';
// Protocole 1. Colonnes fixes, scalaires uniquement. Les profils et les zones restent locaux.
const duoWire=(()=>{
 const fields=s=>s.split(' ');
 const scene=fields('chapter stage wave mode pick p2 time elapsed cam score hits shake opening clear entrance next bonus dark filmHeld sceneAge notice noticeTime recovered chain pass levelTicks speedBonus healthBonus');
 const actor=fields('id kind x y face hp mode age walk clock flash grace cool delay maxHp z step fired fury kick link down stun dazed turn targetX targetY tech prep rest recoil bounced scout reverse airTool airThrow tool weapon wear coco contact dx dy dash picking pickupDX pickupDY roll pair backfist charged two offscreen fromSeatX fromSeatY tauntMotion flank attached credits joinAge');
 const path=fields('x y dx dy duration solo');
 const object=fields('x y age dir kind z life face weapon pickup seal content broken wait rx ry power color heavy size ground duration arrived beat type hit flash wobble a skin fired hp');
 const lists=['enemies','items','props','shots','traps','fx'];
 const valid=v=>v==null||typeof v==='boolean'||Number.isFinite(v)&&Math.abs(v)<1e9||typeof v==='string'&&v.length<110;
 const pack=(o,keys)=>keys.map(k=>typeof o[k]==='number'?Math.round(o[k]*1000)/1000:valid(o[k])?o[k]:null);
 function unpack(a,keys){
  if(!Array.isArray(a)||a.length!==keys.length||!a.every(valid))throw Error('Champs invalides');
  const o={};keys.forEach((k,i)=>{if(a[i]!=null)o[k]=a[i]});return o;
 }
 // La marche de retrait est une pose de marche sur le réseau. L'hôte conserve le délai de riposte.
 const person=f=>[pack(f.retreat&&f.mode==='rest'?{...f,mode:'walk'}:f,actor),f.path?pack(f.path,path):null];
 const body=([a,p])=>{
  const f=unpack(a.length===actor.length-2?[...a,3,0]:a,actor);
  if(!Object.hasOwn(types,f.kind)||!Number.isFinite(f.x)||!Number.isFinite(f.y)||typeof f.mode!=='string')throw Error('Acteur');
  for(const k of ['weapon','tool','airTool'])if(f[k]&&!Object.hasOwn(gear,f[k]))throw Error('Arme');
  if(p)f.path=unpack(p,path);
  if(types[f.kind].twin&&['signal','dash'].includes(f.mode)&&!f.path?.dx)throw Error('Trajectoire');
  return f;
 };
 const ids=g=>[g.held?.id,g.second?.id];
 function encode(g,n,epoch){
  const visible=o=>o.x>g.cam-200&&o.x<g.cam+W+200;
  return [1,n,epoch,pack(g,scene),person(g.hero),person(g.partner.hero),
   ...lists.map(k=>(k==='props'||k==='items'?g[k].filter(visible):g[k]).slice(0,64).map(o=>k==='enemies'?person(o):pack(o,object))),
   g.ride&&pack(g.ride,object),g.rider&&pack(g.rider,object),g.point.stage,ids(g),ids(g.partner),g.partner.notice||'',g.partner.noticeTime||0];
 }
 function decode(d){
  if(!Array.isArray(d)||d.length!==19||d[0]!==1||!Number.isSafeInteger(d[1])||!Number.isSafeInteger(d[2]))throw Error('Version');
  const g=unpack(d[3].length===scene.length-3?[...d[3],Math.round((d[3][6]||0)*120),0,Math.max(0,(d[3][16]||1000)-1000)]:d[3],scene);
  if(!['play','fall','lose','pause','win','choice','showdown','ending'].includes(g.mode)||
   ![g.chapter,g.stage,g.wave,g.pick,g.p2,d[14]].every(Number.isInteger)||!campaign[g.chapter-1]?.zones[g.stage]||
   !roster[g.pick]||!roster[g.p2]||g.pick===g.p2||!Number.isFinite(g.cam)||!Number.isFinite(g.time))throw Error('Scène');
  g.zones=campaign[g.chapter-1].zones;g.practice=g.duo=true;g.point={stage:d[14]};
  g.hero=body(d[4]);g.hero.profile=roster[g.pick];
  g.partner={hero:body(d[5]),pick:g.p2,notice:String(d[17]).slice(0,90),noticeTime:Number(d[18])};
  g.partner.hero.profile=roster[g.p2];
  lists.forEach((k,i)=>{
   const a=d[i+6];if(!Array.isArray(a)||a.length>(i?64:16))throw Error('Taille');
   g[k]=a.map(o=>i?unpack(o,object):body(o));
  });
  g.ride=d[12]&&unpack(d[12],object);g.rider=d[13]&&unpack(d[13],object);
  for(const [i,p] of [g,g.partner].entries()){
   [p.held,p.second]=d[15+i].map(id=>g.enemies.find(f=>f.id===id)||null);
  }
  return g;
 }
 // Une trame de retard. Les décisions et impacts sont discrets, les appuis interpolés.
 function present(game,prev,next,t){
  const b=next.g,a=prev?.g;
  const smooth=a&&prev.epoch===next.epoch&&t<1&&Math.abs(a.cam-b.cam)<130;
  const mix=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?x+(y-x)*t:y;
  function actorAt(f,old){
   if(!smooth||!old||old.kind!==f.kind||Math.abs(old.x-f.x)>145)return f;
   const o={...f};
   const samePose=old.mode===f.mode&&old.step===f.step&&old.fired===f.fired&&old.age<=f.age;
   for(const k of ['x','y','z','clock','walk','age'])if((k!=='age'||samePose)&&Math.abs(f[k]-old[k])<(k==='walk'?1:150))o[k]=mix(old[k],f[k]);
   return o;
  }
  Object.assign(game,b);
  if(!smooth)return;
  for(const k of ['cam','time','elapsed','sceneAge'])if(Math.abs(a[k]-b[k])<(k==='cam'?130:.2))game[k]=mix(a[k],b[k]);
  game.hero=actorAt(b.hero,a.hero);
  game.partner={...b.partner,hero:actorAt(b.partner.hero,a.partner.hero)};
  game.enemies=b.enemies.map(f=>actorAt(f,a.enemies.find(e=>e.id===f.id)));
 }
 return {encode,decode,present};
})();

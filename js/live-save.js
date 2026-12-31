'use strict';
// Exact local checkpoint, preserving object identity (grabs, thrown enemies and contact Sets).
const liveModes=new Set(['play','pause','fall','lose','win','choice','showdown','ending']);
const LIVE_FORMAT=1,liveKey='sob-live-game-v1',livePracticeKey='sob-live-practice-v1',liveActiveKey='sob-live-active-v1';
const liveCodec={
 encode(root){
  const nodes=[],seen=new Map(),skip=new Set(['__proto__','constructor','prototype']);
  function value(v){
   if(v===undefined||typeof v==='function')return ['u'];
   if(typeof v==='number')return Number.isFinite(v)?v:['n',String(v)];
   if(v===null||typeof v==='string'||typeof v==='boolean')return v;
   if(typeof v!=='object')throw Error('État non sauvegardable');
   const p=roster.indexOf(v);if(p>=0)return ['p',p];
   const z=campaign.findIndex(c=>c.zones===v);if(z>=0)return ['z',z];
   if(seen.has(v))return ['r',seen.get(v)];
   const i=nodes.length;seen.set(v,i);nodes.push(null);if(i>12000)throw Error('État trop grand');
   if(Array.isArray(v))nodes[i]=['a',v.map(value)];
   else if(v instanceof Set)nodes[i]=['s',[...v].map(value)];
   else if(v instanceof Map)nodes[i]=['m',[...v].map(([k,x])=>[value(k),value(x)])];
   else nodes[i]=[v instanceof Game?'g':'o',Object.entries(v).filter(([k,x])=>!skip.has(k)&&typeof x!=='function').map(([k,x])=>[k,value(x)])];
   return ['r',i];
  }
  return {root:value(root),nodes};
 },
 decode(w){
  if(!w||!Array.isArray(w.nodes)||!w.nodes.length||w.nodes.length>12001)throw Error('Sauvegarde invalide');
  const nodes=w.nodes.map(n=>{
   if(!Array.isArray(n)||n.length!==2||!Array.isArray(n[1])||n[1].length>12000)throw Error('Sauvegarde invalide');
   if(n[0]==='a')return [];
   if(n[0]==='s')return new Set();
   if(n[0]==='m')return new Map();
   if(n[0]==='g')return Object.create(Game.prototype);
   if(n[0]==='o')return {};
   throw Error('Type de sauvegarde');
  });
  const val=v=>{
   if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number')return v;
   if(!Array.isArray(v)||v.length>2)throw Error('Valeur invalide');
   if(v[0]==='u'&&v.length===1)return undefined;
   if(v[0]==='n'&&['NaN','Infinity','-Infinity'].includes(v[1]))return Number(v[1]);
   if(v[0]==='r'&&Number.isInteger(v[1])&&nodes[v[1]])return nodes[v[1]];
   if(v[0]==='p'&&Number.isInteger(v[1])&&roster[v[1]])return roster[v[1]];
   if(v[0]==='z'&&Number.isInteger(v[1])&&campaign[v[1]])return campaign[v[1]].zones;
   throw Error('Référence invalide');
  };
  w.nodes.forEach(([kind,data],i)=>{
   const o=nodes[i];
   if(kind==='a')data.forEach(v=>o.push(val(v)));
   else if(kind==='s')data.forEach(v=>o.add(val(v)));
   else if(kind==='m')data.forEach(([k,v])=>o.set(val(k),val(v)));
   else for(const pair of data){
    if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||['__proto__','constructor','prototype'].includes(pair[0]))throw Error('Clé invalide');
    Object.defineProperty(o,pair[0],{value:val(pair[1]),writable:true,configurable:true,enumerable:true});
   }
  });
  const g=val(w.root);
  if(!(g instanceof Game)||!liveModes.has(g.mode)||!campaign[g.chapter-1]?.zones[g.stage]||!roster[g.pick]||
    typeof g.runId!=='string'||!Number.isFinite(g.score)||!Array.isArray(g.enemies)||!Array.isArray(g.items)||!g.hero||g.hero.profile!==roster[g.pick]||
    g.duo&&(!(g.partner instanceof Game)||!roster[g.p2]||g.partner.hero.profile!==roster[g.p2]||g.pick===g.p2))throw Error('Partie invalide');
  return g;
 }
};
let liveRecord=null,liveLastWrite=-Infinity,liveRestoring=false;
function readLive(store,key){
 try{
  const raw=store.getItem(key);if(!raw||raw.length>4500000)return null;
  const r=JSON.parse(raw);
  if(r?.format===LIVE_FORMAT&&typeof r.runId==='string'&&liveModes.has(r.mode)&&Number.isInteger(r.chapter)&&Number.isInteger(r.stage)&&r.graph&&Number.isFinite(r.savedAt))return r;
 }catch{}return null;
}
function liveMarker(){try{return JSON.parse(sessionStorage.getItem(liveActiveKey))}catch{return null}}
function chooseLive(){
 const mark=liveMarker(),practice=readLive(sessionStorage,livePracticeKey),campaignSave=readLive(localStorage,liveKey);
 return mark?.practice&&practice?.runId===mark.runId?practice:campaignSave||practice;
}
try{liveRecord=chooseLive()}catch{}
function liveWasActive(){const m=liveMarker();return !!liveRecord&&m?.runId===liveRecord.runId}
function noteLiveInactive(){try{sessionStorage.removeItem(liveActiveKey)}catch{}}
function clearLive(g=game){
 try{(g.practice?sessionStorage:localStorage).removeItem(g.practice?livePracticeKey:liveKey)}catch{}
 noteLiveInactive();try{liveRecord=chooseLive()}catch{liveRecord=null}
 liveLastWrite=-Infinity;lastMenu='';
}
function saveLive(force=false){
 if(!ready||liveRestoring||online.guest||!liveModes.has(game.mode))return false;
 const now=performance.now();if(!force&&now-liveLastWrite<3500)return false;liveLastWrite=now;
 try{
  const g=game,store=g.practice?sessionStorage:localStorage,key=g.practice?livePracticeKey:liveKey;
  const proof=rankReplay.data&&rankReplay.runId===g.runId?{data:rankReplay.data,ticks:rankReplay.ticks,closed:rankReplay.closed,runId:rankReplay.runId}:null;
  const r={format:LIVE_FORMAT,engine:RANK_VERSION,runId:g.runId,chapter:g.chapter,stage:g.stage,mode:g.mode,pick:g.pick,p2:g.duo?g.p2:null,score:g.score,practice:!!g.practice,savedAt:Date.now(),graph:liveCodec.encode(g),proof,
   network:online.active&&online.host&&online.running?{code:online.link?.code}:null,
   phones:phoneHost.active?{code:phoneHost.code,expected:[...phoneHost.expected]}:null};
  let raw=JSON.stringify(r);
  if(raw.length>4200000){r.proof=null;raw=JSON.stringify(r)}
  try{store.setItem(key,raw)}catch(e){if(!r.proof)throw e;r.proof=null;store.setItem(key,JSON.stringify(r))}
  liveRecord=r;
  try{sessionStorage.setItem(liveActiveKey,JSON.stringify({runId:g.runId,practice:!!g.practice}))}catch{}
  phoneHost.rememberHost?.();
  return true;
 }catch(e){console.warn('Sauvegarde instantanée indisponible',e);return false}
}
function restoreLive(automatic=false){
 if(!liveRecord||liveRestoring)return false;
 const record=liveRecord;let g;
 try{g=liveCodec.decode(record.graph);if(g.runId!==record.runId)throw Error('Identifiant de sauvegarde')}
 catch(e){console.warn('Sauvegarde instantanée illisible',e);return false}
 liveRestoring=true;
 try{
  // Graph is restored as a whole; sets and enemy references remain intact.
  for(const k of Object.keys(game))if(!Object.hasOwn(g,k))delete game[k];
  Object.assign(game,g);
  if(!Number.isInteger(game.scoring))game.scoring=2;
  game.chainDamage??=0;
  rankReplay.reset();
  const proof=record.proof;
  if(record.engine===RANK_VERSION&&proof?.runId===game.runId&&proof.data?.v===RANK_VERSION&&
    Array.isArray(proof.data.ops)&&proof.data.ops.length<=replayMaxOps&&Number.isInteger(proof.ticks)&&proof.ticks<=replayMaxTicks&&proof.ticks>=0)
   Object.assign(rankReplay,{data:proof.data,runId:proof.runId,ticks:proof.ticks,closed:!!proof.closed});
  if(game.mode==='play'){game.mode='pause';game.closeJoin()}
  if(readingScene(game))game.filmHeld=true;
  game.brassTime=null;keys.clear();cancelTouches();lastMenu='';focusPad(null);
  if(!automatic){sobLandscape.clearStartHold();sound.init();allowMusic()}
  if(record.phones&&phoneHost.active&&phoneHost.code===record.phones.code)phoneHost.expected=record.phones.expected.map(Boolean);
  if(record.network?.code&&/^\d{4}$/.test(record.network.code)&&!online.active)online.restoreHost?.(record.network.code);
  return true;
 }finally{liveRestoring=false;liveLastWrite=-Infinity}
}
function exactResumeLabel(){
 if(!liveRecord)return '';
 return 'Reprendre • Niveau '+liveRecord.chapter+' / Zone '+(liveRecord.stage+1);
}
function resumeOrCheckpoint(automatic=false){
 if(restoreLive(automatic))return true;
 const c=checkpoint();if(c){rankReplay.reset();game.resume(c);return true}
 return false;
}
addEventListener('pagehide',()=>saveLive(true));
addEventListener('beforeunload',()=>saveLive(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveLive(true)});

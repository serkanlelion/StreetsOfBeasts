'use strict';
// A ranked run is only a list of player inputs, never a client-supplied state.
const RANK_VERSION=typeof rankEngineVersion==='string'?rankEngineVersion:'sob-replay-1';
const replayFields=['buffer','jump','evade','use','ultimate'];
const replayKeys={buffer:0,jump:1,evade:2,use:3,ultimate:4};
const replayMaxTicks=720000,replayMaxOps=100000;
function replayAction(g,seat,field,source=1,dir=0){
 if(g.mode!=='play'||!Number.isInteger(seat)||seat<0||seat>1||!replayFields.includes(field)||![0,1].includes(source)||![-1,0,1].includes(dir)||source===0&&seat!==0||source===1&&dir!==0)return false;
 const slot=seat?g.partner:g;if(!slot)return false;
 slot[field]=source===1?.18:({buffer:.19,jump:.17,evade:.14,use:.19,ultimate:.2})[field];
 if(source===0&&field==='buffer'){
  const h=g.hero,face=h.link?h.lastFace:h.face;
  if(dir*face<0&&['attack','idle','walk'].includes(h.mode)){g.rear=.27;h.rearFacing=face}
 }
 return true;
}
function replayClear(g){for(const slot of [g,g.partner])if(slot)for(const k of ['buffer','evade','jump','use','rear','ultimate'])slot[k]=0}
function replayAxes(c){
 const q=x=>Math.round(clamp(Number(x)||0,-1,1)*1000);
 return [q(c.x),q(c.y),+!!c.punch,q(c.p2?.x),q(c.p2?.y),+!!c.p2?.punch];
}
function replayControls(a){return {x:a[0]/1000,y:a[1]/1000,punch:!!a[2],p2:{x:a[3]/1000,y:a[4]/1000,punch:!!a[5]}}}
const replayTerminal=g=>g.mode==='win'&&g.chapter===8||g.mode==='lose'&&!g.team.some(h=>h.credits>0);
class ReplayTape{
 constructor(){this.reset()}
 reset(){this.data=null;this.ticks=0;this.closed=false;this.runId=null}
 start(g){
  this.reset();
  if(g.practice||g.chapter!==1||g.stage!==0||g.score!==0||g.mode!=='play')return;
  this.runId=g.runId;this.data={v:RANK_VERSION,pick:g.pick,p2:g.duo?g.p2:null,back:!!g.backfist,ops:[]};
 }
 event(code,...args){
  if(!this.data||this.closed)return;
  this.data.ops.push([code,...args]);this.bounds();
 }
 bounds(){
  if(this.ticks>replayMaxTicks||this.data.ops.length>replayMaxOps)this.reset();
 }
 tick(g,input){
  if(!this.data||this.closed||g.runId!==this.runId||!['play','fall','lose'].includes(g.mode))return input;
  if(replayTerminal(g)){this.closed=true;return input}
  const a=replayAxes(input),ops=this.data.ops,last=ops.at(-1);
  if(last?.[0]>0&&last.slice(1).every((v,i)=>v===a[i]))last[0]++;
  else ops.push([1,...a]);
  this.ticks++;this.bounds();return replayControls(a);
 }
 after(g){if(this.data&&g.runId===this.runId&&replayTerminal(g))this.closed=true}
 proof(g){
  return this.data&&this.closed&&g.runId===this.runId&&this.ticks>0?this.data:null;
 }
}
const rankReplay=new ReplayTape();
function recordRankAction(seat,field,source=1,dir=0){
 if(replayAction(game,seat,field,source,dir))rankReplay.event(-1,seat,replayKeys[field],source,dir);
}
function replayRank(tape){
 const fail=reason=>{throw Error(reason)};
 if(!tape||tape.v!==RANK_VERSION||!Number.isInteger(tape.pick)||!roster[tape.pick]||typeof tape.back!=='boolean'||tape.p2!==null&&(!Number.isInteger(tape.p2)||!roster[tape.p2]||tape.p2===tape.pick)||!Array.isArray(tape.ops)||!tape.ops.length||tape.ops.length>replayMaxOps)fail('Format invalide');
 const g=new Game(tape.pick);g.practice=true;g.backfist=tape.back;
 if(tape.p2!==null){g.duo=true;g.p2=tape.p2}
 g.start(1,0,0,true);let ticks=0,commands=0,atTick=0;
 for(const op of tape.ops){
  if(!Array.isArray(op)||!Number.isSafeInteger(op[0]))fail('Commande invalide');
  if(replayTerminal(g))fail('Partie déjà terminée');
  const code=op[0];
  if(code>0){
   if(op.length!==7||!['play','fall','lose'].includes(g.mode)||code>replayMaxTicks-ticks||
     ![1,2,4,5].every(i=>Number.isInteger(op[i])&&Math.abs(op[i])<=1000)||
     ![3,6].every(i=>[0,1].includes(op[i])))fail('Axes ou durée invalides');
   const c=replayControls(op.slice(1));commands=0;
   for(let i=0;i<code;i++){
    if(!['play','fall','lose'].includes(g.mode)||replayTerminal(g))fail('Simulation hors jeu');
    g.update(1/120,c);ticks++;
   }
  }else{
   if(atTick!==ticks){atTick=ticks;commands=0}
   if(++commands>128)fail('Trop de commandes entre deux images');
   if(code===-1&&op.length===5&&Number.isInteger(op[2])&&replayFields[op[2]]){
    if(!replayAction(g,op[1],replayFields[op[2]],op[3],op[4]))fail('Action interdite');
   }else if(code===-2&&op.length===2&&Number.isInteger(op[1])&&[0,1].includes(op[1])){
    if(!g.continuePlayer(op[1]))fail('Crédit ou KO invalide');
   }else if(code===-3&&op.length===2&&Number.isInteger(op[1])&&roster[op[1]]&&op[1]!==g.pick){
    if(!g.openJoin())fail('Arrivée J2 interdite');g.joinPick=op[1];
    if(!g.joinPlayer())fail('Personnage J2 invalide');
   }else if(code===-4&&op.length===1&&g.mode==='win'&&g.chapter<8){
    g.start(g.chapter+1,0,g.score,true,g.continuation());
   }else if(code===-5&&op.length===1&&g.mode==='showdown'){
    g.fightBlizzard();
   }else if(code===-6&&op.length===1&&['play','fall','lose','win'].includes(g.mode)){
    replayClear(g);
   }else if(code===-7&&op.length===2&&typeof op[1]==='boolean'&&g.mode==='play'&&(!g.pick||g.duo&&!g.p2)){
    g.backfist=op[1];
   }else fail('Transition interdite');
  }
 }
 if(!replayTerminal(g)||ticks<120||!Number.isSafeInteger(g.score)||g.score<=0)fail('Partie incomplète');
 return {score:g.score,mode:g.duo?'duo':'solo',heroes:g.team.map(h=>h.profile.name).join(' + '),stage:g.chapter,completed:g.mode==='win',ticks,scoring:SCORING_RULE};
}

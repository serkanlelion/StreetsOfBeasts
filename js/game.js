'use strict';
const END_DURATION=22.5;
const ARCADE_CREDITS=3;
const SCORING_RULE=3;
const TIME_TARGETS=[180,180,180,195,195,210,225,240];
const TIME_POINTS_PER_SECOND=50;
const timeTarget=chapter=>TIME_TARGETS[chapter-1]??180;
const levelSpeedBonus=(chapter,ticks)=>Math.max(0,timeTarget(chapter)-Math.floor(Math.max(0,ticks)/120))*TIME_POINTS_PER_SECOND;
function levelClock(ticks){
 const seconds=Math.floor(Math.max(0,ticks||0)/120);
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
const inEpilogue=g=>g.mode==='ending'&&g.time<END_DURATION;
const readingScene=g=>g.mode==='showdown'||inEpilogue(g);
const showdownCuts={trigger:7.94,coffre:9.16,reveal:14.28,duel:18.46,end:21.085};
const showdownSounds=[[.16,'voice/polar/laugh/0'],[1.66,'grab'],[2.74,'land'],[3.64,'land'],[4.56,'land'],[5.48,'land'],[6.4,'land'],
 [7.77,'swish'],[showdownCuts.trigger,'heavy'],[8.12,'metal'],[9.52,'charge'],
 [10.98,'metal'],[11.9,'metal'],[14.08,'swish'],[14.64,'beast7'],[14.7,'quake'],[18.4,'dash']];
function fighter(kind,x,y,id=0){
 const hero=kind==='lion';
 return {kind,x,y,id,face:hero?1:-1,hp:types[kind].hp,mode:'idle',age:0,walk:0,vx:0,
  clock:id*2,flash:0,grace:0,cool:0,delay:hero?0:.45+id*.25,turn:0,step:0};
}
function act(f,mode){
 f.mode=mode;f.age=0;
 if(mode==='hurt'||mode==='ko'||mode==='thrown')f.groundSfx=false;
}
const floorHeavy=f=>isBoss(f)||f.profile?.skin==='hippo'||f.kind==='brown'||f.kind==='black';
function floorContact(f){
 if(f.groundSfx)return;f.groundSfx=true;
 sound.play(floorHeavy(f)?'bodyHeavy':'bodyFall');
}
function move(f,dx,dy){
 const oldY=f.y;
 f.x+=dx;f.y=clamp(f.y+dy,TOP,BOTTOM);
 if(Math.hypot(dx,f.y-oldY)>.01){
  if(f.mode!=='walk')act(f,'walk');
  f.walk+=Math.hypot(dx,(f.y-oldY)*1.28)/(isBoss(f)?254:f.kind==='hyena'?182:222);
 }else if(f.mode!=='idle')act(f,'idle');
}
function tickFighter(f,dt){
 f.clock+=dt;f.age+=dt;
 // Impact occurs when the KO pose reaches the floor, not when HP hits zero.
 if(!(f.z>3)&&!f.groundSfx&&(
   f.mode==='ko'&&f.age>=(f.profile?.31:isBoss(f)?.73:.45)||
   f.mode==='hurt'&&f.down&&f.age>=.25&&f.stun>=.5
 ))floorContact(f);
 for(const k of ['flash','grace','cool','delay'])f[k]=Math.max(0,f[k]-dt);
 f.x+=f.vx*dt; f.vx*=Math.exp(-12*dt);
}
class Game extends District{
 constructor(pick=0){
  super();
  this.filmHeld=false;this.sceneAge=0;this.brassTime=null;
  this.duo=false;this.p2=1;this.partner=null;this.joinPick=null;this.joinPending=0;this.primaryPad=false;this.runId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);this.practice=false;this.point=null;this.traps=[];this.props=[];this.rider=null;this.elapsed=0;this.dark=false;this.bonus=0;this.levelTicks=0;this.runTicks=0;this.speedBonus=0;this.healthBonus=0;
  this.held=null;this.items=[];this.shots=[];this.jump=0;this.use=0;this.noticeTime=0;
  this.mode='title';this.time=0;this.stage=0;this.cam=0;this.hero=fighter('lion',225,550);
  this.chapter=1;this.zones=level;this.pick=pick;const h=this.hero;h.profile=roster[pick];h.hp=h.maxHp=h.profile.hp;h.fury=0;h.credits=ARCADE_CREDITS;this.ultimate=0;this.rear=0;this.second=null;
  this.enemies=[];this.fx=[];this.shake=0;this.freeze=0;this.score=0;this.scoring=SCORING_RULE;this.hits=0;this.chain=0;this.chainDamage=0;
  this.wave=0;this.next=0;this.clear=false;this.buffer=0;this.evade=0;this.lock=0;this.kills=0;
 }
 start(chapter=this.chapter,stage=0,score=0,walkIn=stage===0,carry=null){
  const {duo,p2,practice,primaryPad}=this;
  Object.assign(this,new Game(this.pick),{duo,p2,practice,primaryPad,score});this.mode='play';
  this.chapter=chapter;this.zones=campaign[chapter-1].zones;
  this.hero.x+=stage*W;
  if(duo){
   this.partner=new Game(p2);const h=this.partner.hero;
   h.x=this.hero.x-105;h.y=612;h.two=true;
  }
  this.items=this.zones.flatMap((zone,i)=>zone.items.map(([pickup,x,y])=>({pickup,x:i*W+x,y})));
  this.props=this.zones.flatMap((zone,i)=>zone.props.map(o=>({...o,x:i*W+o.x})));
  if(carry){this.runTicks=Number.isSafeInteger(carry.runTicks)?carry.runTicks:null;this.scoring=Number.isInteger(carry.scoring)?carry.scoring:2;this.runId=carry.runId||this.runId;for(const [i,h] of this.team.entries()){h.credits=clamp(Number.isInteger(carry.credits?.[i])?carry.credits[i]:ARCADE_CREDITS,0,ARCADE_CREDITS);if(carry.alive?.[i]===false){h.hp=0;act(h,'ko');h.age=1.2}}}
  this.enter(stage);
  this.entrance=walkIn?1.12:0;
  if(this.entrance)for(const h of this.team)if(h.hp){h.x-=340;act(h,'walk')}
 }
 resume(c){
  this.pick=c.pick;this.p2=c.p2;this.duo=c.duo;this.practice=c.practice;
  this.start(c.chapter,c.stage,c.score,c.stage===0,c);
  this.levelTicks=Number.isSafeInteger(c.levelTicks)&&c.levelTicks>=0?c.levelTicks:c.stage>0?timeTarget(c.chapter)*120:0;
  if(c.choice){this.mode='choice';this.save(true)}
  else if(c.officeCleared&&c.chapter===8&&c.stage===7){
   this.wave=1;this.save();this.spawn(true);
  }else this.save();
 }
 continuation(){
  return {runId:this.runId,scoring:this.scoring,runTicks:this.runTicks,credits:this.team.map(h=>h.credits),alive:this.team.map(h=>!!h.hp)};
 }
 openJoin(){
  if(this.mode!=='play'||this.duo||this.partner||this.joinPick!==null)return false;
  this.joinPick=(this.pick+1)%roster.length;this.joinPending=12;sound.play('pickup');return true;
 }
 chooseJoin(delta){
  if(this.joinPick===null)return;
  do{this.joinPick=(this.joinPick+delta+roster.length)%roster.length}while(this.joinPick===this.pick);
  this.joinPending=12;sound.play('pickup');
 }
 closeJoin(){this.joinPick=null;this.joinPending=0}
 joinPlayer(){
  if(this.mode!=='play'||this.duo||this.joinPick===null||this.joinPick===this.pick)return false;
  const pick=this.joinPick;this.closeJoin();this.duo=true;this.p2=pick;
  if(typeof game!=='undefined'&&this===game&&typeof rankReplay!=='undefined')rankReplay.event(-3,pick);
  this.partner=new Game(pick);const h=this.partner.hero,other=this.hero;
  h.two=true;h.x=clamp(other.x-145,this.cam+90,this.cam+W-90);
  h.y=clamp(other.y+65,TOP,BOTTOM);h.face=other.face;
  h.grace=2;h.joinAge=.7;act(h,'walk');
  if(this.entrance)h.x-=340*this.entrance/1.12;
  // Preserve every active enemy, item, health value and camera position.
  // Additional waves scale for two only after joining.
  this.save();sound.play('go');return true;
 }
 canContinue(i){
  const h=this.team[i];return !!h&&!h.hp&&h.credits>0&&(this.mode==='play'||this.mode==='fall'||this.mode==='lose');
 }
 continuePlayer(i){
  if(!this.canContinue(i))return false;
  if(typeof game!=='undefined'&&this===game&&typeof rankReplay!=='undefined')rankReplay.event(-2,i);
  const slot=i?this.partner:this,h=slot.hero,other=this.team[1-i];
  h.credits--;h.hp=h.maxHp;h.fury=0;h.grace=2.1;h.z=h.vx=h.delay=h.flash=h.link=h.step=0;h.down=false;h.kick=false;h.joinAge=.7;h.x=clamp(other?.hp?other.x-105:this.cam+170,this.cam+90,this.cam+W-90);h.y=clamp(other?.hp?other.y+60:550,TOP,BOTTOM);
  for(const k of ['buffer','evade','jump','use','rear','ultimate'])slot[k]=0;
  act(h,'idle');this.mode='play';this.fallen=0;this.save();sound.play('go');return true;
 }
 confront(){this.closeJoin();
  this.sceneAge=0;this.filmHeld=false;this.mode='showdown';
  this.shots=[];this.fx=[];this.traps=[];this.shake=0;this.save();
  for(const slot of [this,this.partner])if(slot){
   for(const action of ['buffer','evade','jump','use','rear','ultimate'])slot[action]=0;
   const h=slot.hero;
   h.fromSeatX=h.x;h.fromSeatY=h.y;
   h.vx=h.z=h.delay=h.link=h.grace=h.flash=0;h.face=1;h.airTool=null;h.reverse=0;
   if(h.hp)act(h,'idle');
  }
 }
 fightBlizzard(){
  if(this.mode!=='showdown')return;
  if(typeof game!=='undefined'&&this===game&&typeof rankReplay!=='undefined')rankReplay.event(-5);
  for(const h of this.team)if(h.hp){
   h.x=this.cam+(h.two?290:461);h.y=h.two?607:546;
  }
  this.mode='play';this.filmHeld=false;this.spawn(true);
 }
 spawn(inOffice=false){
  if(this.entrance){
   for(const h of this.team){h.x+=340*this.entrance/1.12;act(h,'idle')}
   this.entrance=0;
  }
  this.opening=false;
  if(inOffice)this.wave=1;
  this.next=0;this.clear=false;
  const group=[...this.zones[this.stage].waves[this.wave]];
  if(this.duo&&group.length&&!types[group[0][0]].boss)group.push([this.chapter>3?'black':'hyena',-1,593,1.35]);
  this.enemies=group.map(([kind,side,y,wait,weapon],i)=>{
   if(kind==='gorilla')side=this.hero.x>this.cam+W/2?-1:1;
   const edge=this.cam+(side>0?W:0);
   const f=fighter(kind,edge+side*(types[kind].boss?195:142),y,i+1);
   if(types[kind].twin){f.flank=side;f.lane=y;f.pursuit=0}
   if(kind==='tiger'&&this.zones[this.stage].scout){f.scout=true;f.hp=150}
   if(weapon){f.weapon=weapon;f.wear=gear[weapon].uses}
   if(this.duo&&isBoss(f))f.hp=Math.ceil(f.hp*1.52);
   f.maxHp=f.hp;
   f.face=-side;f.arrival={side,edge,wait};f.offscreen=true;
   return f;
  });
  if(inOffice){
   const boss=this.enemies[0];
   boss.x=this.cam+W-265;boss.offscreen=false;boss.arrival=null;
   this.lock=boss.delay=1;return;
  }
  this.lock=.4;sound.play('bell');
  if(this.enemies.some(isBoss))sound.play(this.zones[this.stage].scout?'beast5':this.chapter===1?'titanEntry':this.chapter===2?'bakoEntry':'beast'+(this.chapter-1));
 }
 burst(x,y,dir,heavy,color,size=1,ticks=heavy?10:6){
  this.fx.push({x,y,dir,age:0,heavy,color,size,life:size<.51?.115:heavy?.285:.19});
  // Deux coups sur le même pas de simulation gardent l'impact le plus marqué.
  this.shake=Math.max(this.shake,heavy?10:4);
  this.freeze=Math.max(this.freeze,(ticks-.01)/120);
 }
 breakGlass(x,y,ground,dir=1){
  this.fx.push({kind:'glass',x,y,ground,dir:dir||1,age:0,life:.68});sound.play('glass');
 }
 damageHero(f,power){
  const h=this.hero;
  const protectedByFury=h.mode==='fury'&&h.age<(this.pick===2?.94:h.profile.style.duration);
  if(protectedByFury||h.grace||!h.hp||h.z>(isBoss(f)?95:61))return;
  h.z=0;h.kick=false;this.release();this.gain(10);this.rear=0;h.link=0;
  h.hp=Math.max(0,h.hp-power);h.grace=1.05;h.flash=.12;h.vx=f.face*(power>=15?960:565);
  h.step=0;h.delay=0;this.hits=0;this.chainDamage=0;this.buffer=0;
  this.burst(h.x-f.face*36,h.y-110,f.face,true,'#ff496e');sound.play('ouch');
  act(h,h.hp?'hurt':'ko');sound.voice?.(h,h.hp?'hurt':'ko');
  // A taunt follows a real successful hit, never an arrival or a missed attack.
  // Certain cocky armed thugs and heavyweight bears have this personality.
  if(f.hp>0&&!f.offscreen&&(f.kind==='hyena'&&f.weapon==='knife'||
      ['brown','grizzly','polar'].includes(f.kind)&&power>=12)){
   if(f.tauntPending===undefined)f.tauntPending=.51;
  }
  if(power>=12||!h.hp)this.drop(h);
  if(!this.team.some(hero=>hero.hp)){this.mode='fall';this.fallen=0}
 }
 player(dt,input){
  const h=this.hero;
  if(this.power(dt,input))return;
  if(h.mode==='hurt'){if(h.age<.29)return;act(h,'idle')}
  const x=input.x,y=input.y, n=Math.max(1,Math.hypot(x,y));
  if(h.mode==='dodge'){
   h.x+=h.dx*dt*860*(1.32-2.55*h.age);h.y=clamp(h.y+h.dy*dt*695*(1.32-2.55*h.age),TOP,BOTTOM);
   if(h.age<.243)return;
   act(h,'idle');
  }
  if(this.armed(input)||!h.weapon&&this.technique(dt,input)||this.special(dt,input))return;
  if(h.mode==='attack'&&h.fired&&h.hit&&h.step<h.profile.style.blows.length-1&&h.age>h.profile.style.blows[h.step][0]+.052){
   // Kiya peut décoller après un coup placé. Tamo prolonge sa claque par une saisie.
   if(this.pick===1&&this.jump||this.pick===2&&this.use&&this.target()?.kind){
    act(h,'idle');this.buffer=this.rear=h.delay=h.link=0;
    if(this.special(dt,input))return;
   }
  }
  if(this.evade&&!h.cool&&(h.mode!=='attack'||h.age>h.profile.style.blows[h.step][0]+.055)){
   this.perfectDodge();this.evade=0;h.dx=x||y?x/n:h.face;h.dy=y/n;h.grace=Math.max(h.grace,.34);
   h.cool=h.profile.cool;h.delay=0;act(h,'dodge');sound.play('dash');return;
  }
  if(!h.weapon&&this.boxing(dt,input))return;
  if(h.weapon&&Math.abs(x)>.15)h.face=sign(x);
  move(h,x/n*dt*h.profile.speed,y/n*dt*h.profile.speed*.703);
 }
 // Bako fixe sa cible dès le premier roulement, puis laisse une fenêtre de riposte.
 bako(f){
  const h=this.hero;
  if(f.mode==='aim'){
   if(f.age>=.66){act(f,'leap');f.recoil=0;f.vx=0;f.fromX=f.x;f.fromY=f.y;sound.play('bakoJump')}
   return true;
  }
  if(f.mode==='leap'){
   const t=Math.min(1,f.age/.61),u=t*t*(3-2*t);
   f.x=f.fromX+(f.targetX-f.fromX)*u;f.y=f.fromY+(f.targetY-f.fromY)*u;f.z=4*Math.min(180,f.y-423)*t*(1-t);
   if(t===1){
    f.face=sign(h.x-f.x);act(f,'rest');f.rest=f.hp>170?1.39:1.04;
    this.shake=16;this.freeze=.067;sound.play('quake');
    for(const dir of [-1,1])this.burst(f.x+dir*94,f.y-14,dir,true,'#ff954c',.68);
    if(Math.hypot((h.x-f.x)/208,(h.y-f.y)/74)<=1)this.damageHero(f,21);
   }
   return true;
  }
  if((f.mode==='idle'||f.mode==='walk')&&!this.lock&&!f.delay&&f.turn%2===0){
   f.targetX=clamp(h.x,this.cam+136,this.cam+W-136);f.targetY=h.y;
   f.face=sign(h.x-f.x);act(f,'aim');f.turn++;sound.play('bakoWarn');return true;
  }
  return false;
 }
 enemy(f,dt){
  const h=this.hero, boss=isBoss(f),quick=f.kind==='hyena'&&!f.weapon&&!(f.mode==='strike'&&f.tool),t=types[f.kind];
  const reach=gear[f.mode==='strike'?f.tool:f.weapon]?.reach||t.reach;
  const dx=h.x-f.x,dy=h.y-f.y,ax=Math.abs(dx),ay=Math.abs(dy);
  if(f.arrival){
   const a=f.arrival;
   if(a.wait>0){a.wait-=dt;return}
   const depth=(a.edge-f.x)*a.side;
   const limit=t.twin?176:boss?265:quick?272:310;
   if(depth<(boss?128:70)||depth<limit&&ax>205){
    const speed=boss?268:quick?399:335;
    move(f,-a.side*speed*dt,0);
    f.offscreen=(a.edge-f.x)*a.side<(boss?128:70);
    return;
   }
   f.arrival=null;f.offscreen=false;f.delay=Math.max(.15,f.delay);
  }
  f.voiceDelay=Math.max(0,(f.voiceDelay||0)-dt);
  f.recoil=Math.max(0,(f.recoil||0)-dt);
  if(f.tauntPending!==undefined){
   f.tauntPending-=dt;
   if(!f.hp||['hurt','held','thrown','ko'].includes(f.mode)||f.tauntPending<-.7)delete f.tauntPending;
   else if(f.tauntPending<=0&&['rest','idle','walk'].includes(f.mode)){
    sound.voice?.(f,'laugh');f.tauntMotion=.36;delete f.tauntPending;
   }
  }
  if(f.tauntMotion)f.tauntMotion=Math.max(0,f.tauntMotion-dt);
  if(f.kind==='gorilla'&&this.bako(f)||this.skill(f,dt))return;
  switch(f.mode){
   case 'held':return;
   case 'thrown':this.flight(f,dt);return;
   case 'ko':return;
   case 'hurt':
    if(f.age>=f.stun){act(f,'idle');f.down=f.dazed=false;f.delay=.16}return;
   case 'rest':
    // La renarde ramène la lanière en reculant. Fenêtre de riposte inchangée.
    if(f.kind==='fox'){
     f.retreat=f.age>.19&&f.age<.49&&ax<190&&dx*f.face>0&&f.x>this.cam+73&&f.x<this.cam+W-73;
     if(f.retreat){const step=dt*145;f.x-=f.face*step;f.walk=(f.walk+1-step/222)%1}
    }
    if(f.age>=f.rest){f.picking=false;act(f,'idle');f.delay=.12}return;
   case 'warn':
    if(f.age>=.94){act(f,'rush');sound.play('titanRush');f.connected=false;sound.play('dash')}return;
   case 'rush':{
    f.x+=f.face*dt*884;
    const edge=this.cam+(f.face>0?W-100:100);
    if(!f.connected&&dx*f.face<148&&dx*f.face> -36&&ay<48){
     this.damageHero(f,20);f.connected=true;
    }
    if((f.x-edge)*f.face>=0){
     f.x=edge;this.shake=11;act(f,'rest');f.rest=1.62;f.face*=-1;sound.play('crash');sound.play('titanWall');
    }return;
   }
   case 'wind':
    if(f.age>=t.wait){f.tool=f.weapon;f.cracked=false;if(boss)sound.play(t.height?'beast'+(f.scout?5:this.chapter-1):f.kind==='gorilla'?'bakoHit':'titanStrike');act(f,'strike');f.connected=false;sound.play('swish');if(!boss&&(f.weapon||quick))sound.voice?.(f,'effort')}return;
   case 'strike':
    if(quick&&f.age<.18)f.x+=f.face*dt*668;
    if(f.kind==='fox'&&!f.cracked&&f.age>=contactTime(f)){sound.play('crack');f.cracked=true}
    if(!f.connected&&f.age>=contactTime(f)&&f.age<(f.kind==='fox'?.167:f.tool?contactTime(f)+.098:.205)&&ay<(boss?50:37)&&dx*f.face> -22&&dx*f.face<(quick?103:reach+16)){
     this.damageHero(f,f.scout?10:t.power+(f.weapon?5:0));f.connected=true;
     if(f.weapon){
      if(f.tool==='glass')this.breakGlass(h.x-f.face*23,h.y-110,h.y,f.face);
      else sound.play(f.tool==='bat'?'heavy':'metal');
     }
     if(f.weapon&&!--f.wear){f.weapon=null}
    }
    if(f.age>.265){
     act(f,'rest');f.rest=boss?.68:quick?.48:f.kind==='fox'?1.17:.73;
     if(quick)f.vx=-f.face*910;
    }return;
  }
  if(!boss&&!f.weapon&&f.kind!=='fox'){
   const o=this.items.find(o=>gear[o.pickup]&&!(o.unlock>this.time)&&Math.abs(o.x-f.x)<78&&Math.abs(o.y-f.y)<40);
   if(o){f.face=sign(o.x-f.x);f.picking=true;this.equip(f,o);act(f,'rest');f.rest=.31;return}
  }
  f.face=sign(dx);
  const charge=f.kind==='rhino'&&f.turn%2===0;
  if(!this.lock&&!f.delay&&ay<29&&(charge||ax<reach)){
   if(charge){act(f,'warn');sound.play('titanWarn');sound.play('charge')}
   else{f.picking=false;act(f,'wind')}
   this.lock=quick?.56:.7;f.turn++;return;
  }
  // Les hyènes contournent par le haut ou le bas puis bondissent en ligne droite.
  const flank=f.kind==='black'&&!f.weapon&&ax>185&&ax<490&&this.enemies.some(o=>
   o!==f&&o.hp&&!o.offscreen&&o.mode!=='held'&&(o.x-h.x)*dx<0&&Math.abs(o.x-h.x)<195);
  const orbit=flank?(h.y<560?72:-72):quick&&ax>295?(f.id%2?66:-66):0;
  const target=clamp(h.y+orbit,TOP,BOTTOM);
  const dirX=ax>reach-17?f.face:ax<(boss?100:67)?-f.face:0;
  const dirY=Math.abs(target-f.y)>9?sign(target-f.y):0;
  const speed=t.speed*dt*(dirX&&dirY?.8:1);
  move(f,dirX*speed,dirY*speed*.79);
 }
 update(dt,input){
  if(this.mode==='pause'||(readingScene(this)&&this.filmHeld))return;
  if(this.joinPick!==null&&(this.mode!=='play'||(this.joinPending-=dt)<=0))this.closeJoin();
  if(this.mode==='showdown'){
   const previous=this.sceneAge;
   this.sceneAge=Math.max(previous,this.brassTime?.()??previous+dt);
   for(const [at,key] of showdownSounds)if(previous<at&&this.sceneAge>=at)sound.play(key);
   if(this.sceneAge>=showdownCuts.end)this.fightBlizzard();
   return;
  }
  const previous=this.time;
  this.time+=dt;
  if(['play','fall','lose'].includes(this.mode)&&!(this.mode==='lose'&&!this.team.some(h=>h.credits>0))){const ticks=Math.round(dt*120);this.levelTicks+=ticks;if(Number.isSafeInteger(this.runTicks))this.runTicks+=ticks;}
  if(this.mode==='intro'||this.mode==='ending'){
   const cues=this.mode==='intro'?introSounds:endingSounds[this.dark?'bad':'good'];
   for(const [at,key] of cues)if(this.time>=at&&previous<at)sound.play(key);
   if(this.mode==='ending')return;
   if(this.time>=INTRO_DURATION){this.mode='title';this.time=0}
   return;
  }
  if(this.mode!=='play'&&this.mode!=='fall')return;
  if(this.freeze>0){this.freeze-=dt;return}
  this.shake=Math.max(0,this.shake-51*dt);
  for(const e of this.fx)e.age+=dt;
  this.fx=this.fx.filter(e=>e.age<e.life);
  this.chain=Math.max(0,this.chain-dt);if(!this.chain){this.hits=0;this.chainDamage=0;}
  const left=this.stage*W,group=this.team;
  if(this.mode==='fall'){
   for(const h of group)tickFighter(h,dt);
   if((this.fallen+=dt)>1.17)this.mode='lose';
   return;
  }
  if(this.entrance){
   const step=Math.min(this.entrance,dt);
   this.entrance-=step;
   for(const h of group){
    tickFighter(h,dt);if(!h.hp)continue;move(h,340*step/1.12,0);
    if(!this.entrance)act(h,'idle');
   }
   return;
  }
  this.lock=Math.max(0,this.lock-dt);
  const scrollFrom=this.clear&&this.duo?group.map(h=>({x:h.x,y:h.y,walk:h.walk,age:h.age,mode:h.mode})):null;
  for(const member of group){
   const other=member!==group[0];if(other)this.swap();
   const h=this.hero;tickFighter(h,dt);h.joinAge=Math.max(0,(h.joinAge||0)-dt);
   if(h.mode==='attack')h.age+=dt*(h.profile.rate-1);
   for(const k of ['buffer','evade','use','jump','noticeTime','ultimate','rear'])this[k]=Math.max(0,this[k]-dt);
   h.link=Math.max(0,(h.link||0)-dt);
   if(h.hp)this.player(dt,other?input.p2||quiet:input);
   h.x=clamp(h.x,left+70,left+(this.clear?W+260:W-72));
   if(other)this.swap();
  }
  this.projectiles(dt);
  const lead=()=>Math.max(...group.filter(h=>h.hp).map(h=>h.x));
  if(this.opening){
   if(lead()>=left+this.zones[this.stage].gate&&(input.x>.1||input.p2?.x>.1)){
    this.spawn();
   }
   return;
  }
  this.environment(dt);
  if(this.mode==='fall')return;
  for(const f of this.enemies){
   const distance=h=>h.hp?Math.abs(f.x-h.x)+2*Math.abs(f.y-h.y):Infinity;
   const split=types[f.kind].twin&&this.partner&&group.every(p=>p.hp)&&
    this.enemies.some(b=>b!==f&&b.hp&&types[b.kind].twin);
   const other=split?(group[1].x===group[0].x?f.flank>0:(group[1].x-group[0].x)*f.flank>0):
    this.partner&&distance(group[1])<distance(group[0]);
   if(other)this.swap();
   const h=this.hero;
   tickFighter(f,dt);this.liftStep(f,dt);this.enemy(f,dt);
   if(other)this.swap();
   if(this.mode==='fall')return;
   if(f.hp&&!f.offscreen&&!['rush','leap','held','thrown','signal','dash'].includes(f.mode)){
    // Éviter les piles d'adversaires tout en laissant passer l'esquive.
    for(const g of this.enemies){
     if(g===f||g.mode==='held'||g.offscreen||!g.hp||g.mode==='thrown'||f.mode==='strike')continue;
     if(Math.abs(f.x-g.x)<114&&Math.abs(f.y-g.y)<55&&f.mode!=='wind'){
      f.y=clamp(f.y+sign(f.y-g.y||f.id-g.id)*dt*84,TOP,BOTTOM);
      f.x+=sign(f.x-g.x||f.id-g.id)*dt*60;
     }
    }
    const forming=types[f.kind].twin&&f.turn%2===0&&['idle','walk'].includes(f.mode)&&
     this.enemies.some(b=>b!==f&&b.hp&&types[b.kind].twin);
    if(!forming&&h.mode!=='dodge'&&h.mode!=='fury'&&h.mode!=='wrestle'&&!(h.z>46)&&Math.abs(h.y-f.y)<33&&Math.abs(h.x-f.x)<(isBoss(f)?102:72)){
     const diff=(isBoss(f)?102:72)-Math.abs(h.x-f.x),d=sign(f.x-h.x||h.face);
     f.x+=d*diff*.55;h.x-=d*diff*.45;
    }
    f.x=clamp(f.x,left+70,left+W-70);
   }
  }
  for(const h of group)h.x=clamp(h.x,left+70,left+(this.clear?W+260:W-72));
  this.enemies=this.enemies.filter(f=>f.hp||f.age<(isBoss(f)?1.15:.66));
  if(!this.enemies.length&&!this.clear&&!this.rider&&(!this.zones[this.stage].rest||this.elapsed>1.3)){
   if(this.ride&&!this.ride.arrived&&this.wave===this.zones[this.stage].waves.length-1)return;
   if(this.stage===this.zones.length-1&&this.wave===this.zones[this.stage].waves.length-1){this.healthBonus=Math.round(group.reduce((sum,h)=>sum+h.hp/h.maxHp,0)*1000/group.length);
    this.speedBonus=levelSpeedBonus(this.chapter,this.levelTicks);this.bonus=1000+this.healthBonus+this.speedBonus;
    this.score+=this.bonus;this.closeJoin();this.save(true);this.mode='win';this.traps=[];return}
   if(this.wave+1<this.zones[this.stage].waves.length){
    this.next+=dt;
    if(this.next>=.78){
     this.wave++;
     if(this.chapter===8&&this.stage===7)this.confront();
     else this.spawn();
    }
   }else{
    this.clear=true;this.traps=[];for(const h of group)if(h.hp)h.hp=Math.min(h.maxHp,h.hp+12);sound.play('go');
   }
  }
  if(this.clear){
   const goal=clamp((lead()-left-640)*1.5,0,W)+left;
   let scroll=clamp(goal-this.cam,-700*dt,700*dt);
   // A living partner at the trailing edge follows at their own walking pace.
   // The leading player never has to wait for the other controller to move.
   if(scroll>0&&scrollFrom)for(const [i,h] of group.entries()){
    if(!h.hp)continue;
    const allowance=Math.max(0,scrollFrom[i].x-(this.cam+70))+h.profile.speed*dt;
    scroll=Math.min(scroll,allowance);
   }
   this.cam+=scroll;
   for(const [i,h] of group.entries()){
    if(!h.hp)continue;
    const x=clamp(h.x,this.cam+70,this.cam+W-72),forced=x-h.x;
    h.x=x;
    // Use real world displacement rather than adding the attempted leftward
    // walk and the screen correction together. Keep attack/jump poses intact.
    if(forced>.001&&scrollFrom&&['idle','walk'].includes(h.mode)&&!(h.z>3)){
     const old=scrollFrom[i],dx=h.x-old.x,dy=h.y-old.y;
     if(Math.hypot(dx,dy)>.01){
      if(h.mode!=='walk')act(h,'walk');
      if(old.mode==='walk')h.age=old.age+dt;
      if(Math.abs(dx)>.01)h.face=sign(dx);
      h.walk=old.walk+Math.hypot(dx,dy*1.28)/222;
     }else{act(h,'idle');h.walk=old.walk}
    }
   }
   if(lead()>=left+W+192&&this.cam>=left+W)this.enter(this.stage+1)
  }
 }
}

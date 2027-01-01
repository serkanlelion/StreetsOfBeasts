'use strict';
// L'élévation z est indépendante de la ligne de combat y. Les ombres restent au sol.
// Damage-based combo tiers: dividing identical damage into many hits cannot manufacture points.
const chainValue=d=>2*d+Math.max(0,d-60)+2*Math.max(0,d-120);
class Actions {
 target(){
  const h=this.hero;
  const near=(o,x,y)=>Math.abs(o.x-h.x)<=x&&Math.abs(o.y-h.y)<=y;
  const rank=o=>Math.abs(o.x-h.x)+2*Math.abs(o.y-h.y);
  const closest=list=>list.sort((a,b)=>rank(a)-rank(b))[0];
  const foe=closest(this.enemies.filter(f=>f.hp&&!f.offscreen&&!isBoss(f)&&f.mode!=='held'&&f.mode!=='thrown'&&near(f,h.profile.grab,h.profile.skin==='hippo'?54:42)));
  const item=closest(this.items.filter(o=>near(o,85,40)));
  return foe||item;
 }
 // Les coups normaux, le pied sauté, les chocs entre adversaires et les
 // projectiles passent tous par la même attribution des dégâts et du score.
 strike(f,dmg,dir,big){
  if(!f.hp||f.offscreen||f.mode==='leap')return;
  f.arrival=null;f.down=false;f.dazed=false;f.retreat=false;
  const boss=isBoss(f),armored=boss&&['warn','rush','wind','strike','signal','dash'].includes(f.mode);
  const potential=armored?Math.ceil(dmg*.48):dmg,actual=Math.min(f.hp,potential);
  f.hp=Math.max(0,f.hp-actual);f.flash=.095;
  if(!f.hp||big&&!boss)this.drop(f);
  if(this.hero.mode!=='fury')this.gain(4);
  this.chain=1.4;this.hits++;
  if(this.scoring===3){
   const before=this.chainDamage||0;this.chainDamage=before+actual;
   this.score+=actual*5+chainValue(this.chainDamage)-chainValue(before);
  }else this.score+=potential*5+Math.min(15,this.hits)*10;
  if(boss&&(!f.hp||!f.voiceDelay)){
   // Titan already has his own animal hurt and KO voice; keep it.
   if(f.kind==='rhino'||!sound.voice?.(f,f.hp?'hurt':'ko'))
    sound.play(types[f.kind].height?'beast'+(f.scout?5:this.chapter-1):f.kind==='gorilla'?(f.hp?'bakoHurt':'bakoKO'):(f.hp?'titanHurt':'titanKO'));
   f.voiceDelay=.49;
  }else if(!boss&&(!f.hp||big||actual>=19))sound.voice?.(f,f.hp?'hurt':'ko');
  if(!f.hp){
   this.kills++;this.gain(8);act(f,'ko');f.vx=dir*(boss?400:1000);this.score+=boss?2000:300;
  }else if(!boss){
   act(f,'hurt');f.face=-dir;f.vx=dir*(big?1150:185);f.stun=big?.55:.32;
  }else if(!armored){
   f.vx=dir*(big?245:60);f.recoil=.15;
  }
 }
 interact(input){
  const h=this.hero, o=this.target();
  this.use=0;
  if(h.weapon){
   if(input.x)h.face=sign(input.x);
   h.tool=h.weapon;h.fired=false;act(h,'launchItem');h.delay=0;return;
  }
  if(h.coco){
   if(Math.abs(input.x)>.2)h.face=sign(input.x);
   h.coco=false;act(h,'toss');h.delay=0;
   this.shots.push({x:h.x+h.face*73,y:h.y,z:145,age:0,dir:h.face});
   sound.play('dash');return;
  }
  if(!o){
   const boss=this.enemies.find(f=>isBoss(f)&&Math.abs(f.x-h.x)<175);
   this.notice=boss?types[boss.kind].boss+' EST TROP LOURD !':'RAPPROCHE-TOI';this.noticeTime=.65;
   return;
  }
  if(!o.pickup)h.face=sign(o.x-h.x);h.delay=0;
  if(o.pickup){
   if(o.pickup==='bol'&&h.hp===h.maxHp){
    this.notice='VIE AU MAXIMUM';this.noticeTime=.7;return;
   }
   if(gear[o.pickup]){
    if(Math.abs(o.x-h.x)>12)h.face=sign(o.x-h.x);
    h.pickupDX=(o.x-h.x)*h.face;h.pickupDY=o.y-h.y;this.equip(h,o);h.tool=h.weapon;this.notice=gear[o.pickup].name;this.noticeTime=.65;act(h,'pickup');return;
   }
   this.items.splice(this.items.indexOf(o),1);
   if(o.pickup==='bol'){
    const gain=Math.min(25,h.maxHp-h.hp);h.hp+=gain;this.notice='+'+gain+' PV';
   }else{h.coco=true;this.notice='NOIX DE COCO'}
   this.noticeTime=.74;act(h,'pickup');sound.play('pickup');
  }else{
   this.drop(o);this.held=o;h.gripFace=h.face;h.delay=0;o.arrival=null;o.lift=null;o.z=0;act(o,'held');act(h,'grab');o.vx=h.vx=0;
   this.doubleGrab();this.alignGrab();h.grace=Math.max(h.grace,.3);sound.play('grab');
  }
 }
 special(dt,input){
  const h=this.hero,{x}=input;
  if(h.mode==='grab'||h.mode==='wrestle'){this.grappling(input);return true}
  if(['pickup','toss','land'].includes(h.mode)){
   if(h.age<({pickup:.2,toss:.26,land:.075})[h.mode])return true;
   act(h,'idle');
  }
  if(h.mode==='jump'){this.airMove(dt,input);return true}
  if(h.mode==='attack')return false;
  if(this.use){this.interact(input);return true}
  if(this.jump){
   this.jump=0;h.delay=0;h.airTool=null;h.bounced=false;h.fromBounce=false;h.kick=false;h.contacts=new Set();h.z=0;
   if(Math.abs(x)>.2)h.face=sign(x);
   act(h,'jump');sound.play('jump');return true;
  }
  return false;
 }
 flight(f,dt){
  const t=Math.min(1,f.age/.54),left=this.stage*W;
  f.x=clamp(f.x+f.dir*dt*(f.force>50?930:743),left+80,left+W-80);
  f.z=4*123*t*(1-t);
  for(const other of this.enemies){
   if(!other.hp||other.mode==='held'||other.offscreen||other.mode==='thrown'||f.contacts.has(other)||Math.abs(other.x-f.x)>96||Math.abs(other.y-f.y)>52)continue;
   f.contacts.add(other);this.strike(other,f.force>50?50:32,f.dir,true);
   this.burst(other.x,other.y-102,f.dir,true,'#5bfcee');sound.play('heavy');
  }
  if(t===1){
   f.z=0;this.strike(f,f.force||42,f.dir,true);f.vx=f.dir*166;
   this.burst(f.x,f.y-26,f.dir,true,'#ffb030');floorContact(f);
  }
 }
 projectiles(dt){
  for(const o of this.shots){
   o.age+=dt;
   const straight=o.weapon==='knife';
   o.x+=o.dir*dt*(straight?940:790);
   o.z=(o.originZ||145)+((straight?36:95)-(o.fall||0))*o.age-(straight?113:235)*o.age*o.age;
   const hit=this.enemies.find(f=>f.hp&&!f.offscreen&&f.mode!=='leap'&&f.mode!=='held'&&f.mode!=='thrown'&&o.z<=(isBoss(f)?265:188)+(f.z||0)&&Math.abs(f.x-o.x)<73&&Math.abs(f.y-o.y)<47);
   if(hit||o.z<=0){
    if(hit)this.strike(hit,gear[o.weapon]?.toss||45,o.dir,true);
    if(o.weapon==='glass')this.breakGlass(o.x,o.y-Math.max(0,o.z),o.y,o.dir);
    this.burst(o.x,o.y-o.z,o.dir,true,'#78ff9a');sound.play('crash');o.dead=true;
   }
  }
  this.shots=this.shots.filter(o=>!o.dead&&o.x>=this.cam-42&&o.x<this.cam+W+42);
 }
}

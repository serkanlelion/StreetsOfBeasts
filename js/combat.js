'use strict';
// Distance et hauteur de l'extrémité du geste au contact, inclinaison sur l'appui.
// Les mêmes mesures servent à la portée, à l'animation et à la gerbe d'impact.
const blowMarks=[
 [[110,119,0],[114,133,.075],[98,185,.115]],
 [[108,32,0],[82,103,.14],[117,162,.112],[139,112,0]],
 [[130,131,0],[133,136,0],[148,127,0]]
];
const backMarks=[[97,127],[144,106],[116,87]];
function strikeLane(f){
 const tool=f.mode==='strike'?f.tool:f.weapon;
 if(f.kind==='hyena'&&!tool){
  const left=f.mode==='strike'?Math.max(0,.18-f.age):.18;
  return 103+left*668;
 }
 return (gear[tool]?.reach||types[f.kind].reach)+16;
}
// Mécaniques communes, puis techniques propres à chaque combattant.
// Les durées sont exprimées en secondes du moteur, hors arrêts sur impact.
class Combat extends Actions {
 gain(points){
  const h=this.hero;
  if(h.fury>=100||!h.hp)return;
  h.fury=Math.min(100,h.fury+points*h.profile.style.rate);
  if(h.fury===100)sound.play('ready');
 }
 perfectDodge(){
  const h=this.hero;
  const lucky=this.enemies.some(f=>{
   if(!f.hp||f.offscreen||Math.abs(h.y-f.y)>=(isBoss(f)?50:37))return false;
   const d=(h.x-f.x)*f.face,t=types[f.kind];
   if(d<0)return false;
   if(f.mode==='rush')return !f.connected&&d<255;
   if(d>=strikeLane(f))return false;
   const contact=contactTime(f);
   return f.mode==='wind'&&t.wait-f.age+contact<=.155||
    f.mode==='strike'&&!f.connected&&f.age<=contact;
  });
  if(lucky){this.gain(15);this.notice='ESQUIVE PARFAITE';this.noticeTime=.65;sound.play('perfect')}
 }
 launch(f,height,span){
  f.lift={height,span,time:0};f.z=0;f.groundSfx=false;
 }
 liftStep(f,dt){
  if(!f.lift)return;
  const a=f.lift,t=Math.min(1,(a.time+=dt)/a.span);
  f.z=4*a.height*t*(1-t);
  if(t===1){f.lift=null;floorContact(f)}
 }
 // La Furie peut briser un enchaînement adverse, même pendant le recul.
 power(dt,input){
  const h=this.hero,s=h.profile.style;
  if(this.ultimate){
   this.ultimate=0;
   if(h.mode!=='fury'&&h.fury===100){
    this.release();this.buffer=this.use=this.jump=this.evade=this.rear=this.noticeTime=0;
    h.fury=h.z=h.vx=h.delay=h.flash=h.link=h.pulses=0;h.kick=false;
    act(h,'fury');sound.play('ignite');if(this.pick!==0)sound.voice?.(h,'effort');
   }else if(h.mode!=='fury'){
    this.notice='FURIE   '+Math.floor(h.fury)+' %';this.noticeTime=.48;
   }
  }
  if(h.mode!=='fury')return false;
  const a=h.age;
  if(this.pick===1&&a>.12&&a<1.04){
   const n=Math.max(1,Math.hypot(input.x,input.y));
   h.x+=input.x/n*dt*158;h.y=clamp(h.y+input.y/n*dt*115,TOP,BOTTOM);
  }
  if(this.pick===2){
   const t=clamp((a-.16)/.55,0,1);
   h.z=213*(1-Math.pow(2*t-1,4));
  }
  const limit=this.pick===1?8:1;
  if(h.pulses<limit&&a>=s.impact+h.pulses*.117){
   h.pulses++;
   this.pulse(h.pulses===limit);
  }
  // Après le dernier balayage, on peut sauter sans attendre la pose finale.
  if(this.pick===1&&h.pulses>=4&&h.pulses<8&&this.jump){h.pulses=8;this.pulse(true)}
  if(this.pick===1&&h.pulses===8&&(this.jump||this.buffer||input.punch)){
   this.jump=.13;h.grace=Math.max(h.grace,.21);act(h,'idle');return false;
  }
  if(a>=s.duration){h.z=0;act(h,'idle')}
  return true;
 }
 pulse(last){
  const h=this.hero,s=h.profile.style,i=this.pick;
  this.smash(0,s.range,s.depth);
  let hit=false;
  for(const f of this.enemies){
   if(!f.hp||f.offscreen||f.mode==='held'||f.mode==='leap'||f.mode==='thrown')continue;
   const dx=f.x-h.x,dy=f.y-h.y,d=sign(dx);
   if(Math.hypot(dx/s.range,dy/s.depth)>1)continue;
   hit=true;
   const damage=i===1&&!last?Math.min(8,f.hp-1):[55,8,80][i];
   if(damage)this.strike(f,damage,d,last);
   if(i===1&&!last){
    f.vx=-d*Math.max(0,Math.abs(dx)-126)*2.8;
    if(f.hp&&!isBoss(f))f.stun=.38;
   }else{
    if(i===0){
     f.vx=d*1710;
     if(f.hp){act(f,'hurt');f.stun=2;f.dazed=true}
    }else if(i===1){
     this.launch(f,143,.74);f.vx=d*245;
     if(f.hp){act(f,'hurt');f.stun=.78}
    }else{
     this.launch(f,113,.52);f.vx=d*2050;
     if(f.hp){act(f,'hurt');f.stun=1.15;f.down=true}
    }
   }
   this.burst(f.x,f.y-(i===2?43:91)-(f.z||0),d,last,s.color,i===1&&!last?.44:.64,last?6:2);
  }
  if(last){
   this.freeze=Math.max(this.freeze,[.085,.057,.105][i]);this.shake=Math.max(this.shake,[13,9,20][i]);
   sound.play(['roar','heavy','quake'][i]);
  }else{
   if(hit)this.freeze=Math.max(this.freeze,.016);
   sound.play(hit?'spinHit':'spin');
  }
 }
 // Frapper en sens opposé pendant le direct met le coup arrière en attente.
 // Conserver l'orientation initiale même si le stick revient au centre.
 technique(dt,input){
  const h=this.hero,s=h.profile.style,a=h.age;
  const front=h.mode==='attack',free=h.mode==='idle'||h.mode==='walk';
  if((free||front)&&(input.punch||this.buffer)&&input.x*(h.link?h.lastFace:h.face)<-.38){
   this.rear=.27;h.rearFacing=h.link?h.lastFace:h.face;
  }
  if(this.rear&&(free||front&&h.fired&&a>s.blows[h.step][0]+.026)){
   h.face=h.rearFacing;h.backfist=this.pick===0&&!!this.backfist;h.fired=false;this.buffer=this.rear=h.delay=h.link=0;
   act(h,'back');sound.play('swish');return true;
  }
  if(h.mode==='back'){
   const [start,end,dmg,reach,push]=s.back;
   if(a<=start)h.x-=h.face*push*dt/start;
   if(!h.fired&&a>=start){
    h.fired=true;this.connect(-h.face,dmg,h.backfist?173:reach,true,h.backfist?149:[125,103,84][this.pick],true);
   }
   if(a<end)return true;
   act(h,'idle');return false;
  }
  if(h.mode==='charge'){
   if(a>.32&&!h.charged){sound.play('perfect');h.charged=true}
   if(!input.punch||a>=.74){
    h.fired=false;act(h,'hook');sound.play('swish');
   }
   return true;
  }
  if(h.mode==='hook'){
   if(a<.105)h.x+=h.face*dt*(h.charged?762:374);
   if(a>=.09&&!h.fired){h.fired=true;this.connect(h.face,h.charged?54:22,168,true,127)}
   if(a<.372)return true;
   act(h,'idle');
  }
  return false;
 }
 connect(dir,damage,reach,big,height,back=false,blade=null){
  const h=this.hero;
  const mark=back?(h.backfist?[146,149]:backMarks[this.pick]):
   h.mode==='attack'?blowMarks[this.pick][h.step]:null;
  const k=1+(h.y-550)*.00057;
  const extension=mark?mark[0]*k:reach;
  if(mark)height=mark[1]*k;
  const armed=h.mode==='swing'||h.mode==='jump'&&h.airTool;
  this.smash(dir,reach);
  if(big)sound.voice?.(h,'effort');
  let hit=false;
  for(const f of this.enemies){
   if(f.mode==='held')continue;
   const dx=(f.x-h.x)*dir,boss=isBoss(f);
   if(!f.hp||f.offscreen||f.mode==='leap'||f.mode==='thrown'||dx<(back?0:-19)||Math.abs(h.y-f.y)>(boss?55:44))continue;
   if(blade){
    const target=knifeTargetSize(f);
    if(dx>blade.tip+target.radius||blade.zMax<target.bottom||blade.zMin>target.top)continue;
   }else{
    const radius=(boss?88:f.kind==='brown'?65:53)*(1+(f.y-550)*.00057);
    if(dx>reach+(boss?37:0)||dx>extension+radius)continue;
    // Un balayage ne touche pas une cible déjà propulsée au-dessus de la chaussure.
    const bounds=knifeTargetSize(f);
    if(height+27<bounds.bottom||height-27>bounds.top)continue;
   }
   this.strike(f,damage,dir,big);hit=true;
   if(!back&&big&&!boss&&this.pick===0)this.launch(f,78,.47);
   if(back&&this.pick===2)f.vx=dir*1880;
   const tip=blade?blade.tip:extension;
   const contact=clamp(dx-14,Math.min(60,tip),tip);
   const ticks=big||!f.hp?(this.pick===2?11:9):[5,3,6][this.pick];
   this.burst(h.x+dir*contact,h.y-height,dir,big||!f.hp,h.profile.style.color,back?.62:.83,ticks);
  }
  if(hit&&!armed)sound.play(this.pick===2?(big?'palm':'slap'):this.pick===1?(big?'heel':'kick'):big?'heavy':h.step===0?'hit':'cross');
  return hit;
 }
 boxing(dt,input){
  const h=this.hero,{x,punch}=input,blows=h.profile.style.blows;
  if(h.mode==='attack'){
   const [start,end,dmg,reach,push]=blows[h.step];
   if(h.age<=start)h.x+=h.face*push*dt*h.profile.rate/start;
   if(!h.fired&&h.age>=start){
    h.fired=true;
    h.hit=this.connect(h.face,Math.round(dmg*h.profile.power),reach,h.step===blows.length-1,blowMarks[this.pick][h.step][1]);
   }
   // Mémoriser une seule frappe pendant l'impact, même avec la récupération de Tamo.
   if(h.fired&&h.hit&&h.step<blows.length-1&&this.buffer>0)
    this.buffer=Math.max(this.buffer,(end-h.age)/h.profile.rate+.017);
   if(h.age<end)return true;
   if(this.pick===0&&punch&&!h.hit&&!this.evade&&!this.jump&&!this.use){
    h.charged=false;h.delay=0;act(h,'charge');sound.play('grab');return true;
   }
   act(h,'idle');h.delay=.35;h.lastFace=h.face;h.link=.29;
  }
  if(this.buffer||punch){
   const close=this.enemies.filter(f=>f.hp&&!f.offscreen&&Math.abs(f.y-h.y)<50&&Math.abs(f.x-h.x)<172)
    .sort((a,b)=>Math.abs(a.x-h.x)-Math.abs(b.x-h.x));
   if(Math.abs(x)>.2)h.face=sign(x);
   else if(close.length)h.face=sign(close[0].x-h.x);
   h.step=h.delay?(h.step+1)%blows.length:0;this.buffer=h.link=0;h.fired=false;
   act(h,'attack');sound.play('swish');return true;
  }
  if(Math.abs(x)>.15)h.face=sign(x);
  return false;
 }
 airMove(dt,{x,y,punch}){
  const h=this.hero,t=Math.min(1,h.age/.69),n=Math.max(1,Math.hypot(x,y));
  h.z=4*128*t*(1-t)+(h.fromBounce?h.bounceZ*(1-t):0);
  h.x+=dt*h.profile.speed*.95*x/n;h.y=clamp(h.y+dt*h.profile.speed*.56*y/n,TOP,BOTTOM);
  if(h.weapon||h.airTool){
   this.airWeapon(x,punch);
   if(t===1){h.z=0;h.airTool=null;act(h,'land');sound.play('land')}
   return;
  }
  if(!h.kick&&Math.abs(x)>.2)h.face=sign(x);
  if(!h.kick&&t>.09&&(this.buffer||punch)){h.kick=true;this.buffer=0;sound.play('swish');sound.voice?.(h,'effort')}
  if(h.kick){
   for(const f of this.enemies){
    const dist=(f.x-h.x)*h.face;
    if(!f.hp||f.offscreen||f.mode==='leap'||f.mode==='held'||f.mode==='thrown'||h.contacts.has(f)||Math.abs(f.y-h.y)>48)continue;
    if(this.pick===2?t<.69||Math.abs(dist)>157:dist<0||dist>166)continue;
    if(h.z-(f.z||0)>116&&!isBoss(f))continue;
    this.strike(f,[26,22,39][this.pick],h.face,true);h.contacts.add(f);
    this.burst(f.x,f.y-(f.z||0)-94,h.face,true,h.profile.style.color);sound.play('heavy');
    if(this.pick===1&&!h.bounced){
     h.bounceZ=h.z;f.vx*=.24;if(f.hp){this.launch(f,116,.58);if(!isBoss(f))f.stun=.62}
     h.bounced=h.fromBounce=true;h.kick=false;h.age=0;h.contacts.clear();sound.play('jump');return;
    }
   }
  }
  if(t===1){act(h,'land');h.z=0;h.kick=false;sound.play('land')}
 }
 doubleGrab(){
  if(this.pick!==2)return;
  const h=this.hero;
  this.second=this.enemies.find(f=>f!==this.held&&f.hp&&!f.offscreen&&!isBoss(f)&&f.mode!=='held'&&f.mode!=='thrown'&&
   (f.x-h.x)*h.face<0&&Math.abs(f.x-h.x)<167&&Math.abs(f.y-h.y)<55)||null;
  h.pair=!!this.second;
  if(this.second){
   const f=this.second;this.drop(f);f.arrival=f.lift=null;f.vx=f.z=0;act(f,'held');
  }
 }
 alignGrab(){
  const h=this.hero;
  for(const [f,d] of [[this.held,h.gripFace],[this.second,-h.gripFace]]){
   if(!f)continue;
   f.x=h.x+d*(this.second?123:104);f.y=h.y-2;f.face=-d;
  }
 }
 release(){
  for(const f of [this.held,this.second])if(f){
   f.z=f.roll=0;
   if(f.hp){act(f,'hurt');f.stun=.26}
  }
  this.held=this.second=null;this.hero.z=0;
 }
 project(f,dir,power){
  const h=this.hero;
  f.roll=0;f.z=0;f.force=power;f.dir=dir;f.face=-dir;f.contacts=new Set();act(f,'thrown');
  this.held=null;h.face=dir;h.z=0;act(h,'toss');h.grace=Math.max(.24,h.grace);sound.play('dash');sound.voice?.(h,'effort');
 }
 grappling(input){
  const h=this.hero,f=this.held,b=this.second,d=h.gripFace,a=h.age;
  if(!f){act(h,'idle');return}
  if(h.mode==='grab'){
   this.alignGrab();
   if(a<.09||!(this.buffer||this.use||input.punch||a>1.55))return;
   const rear=input.x*d<-.3,dir=rear?-d:d;
   const spin=this.pick===2&&this.use;
   this.buffer=this.use=0;
   if(!this.pick&&rear){this.project(f,dir,h.profile.throw);return}
   h.tech=b?'clash':this.pick===0?'body':this.pick===1?'scissor':spin?'swing':rear?'suplex':'bomb';
   h.dir=dir;h.beat=0;h.contacts=new Set();h.grace=.55;
   act(h,'wrestle');sound.play('swish');sound.voice?.(h,'effort');return;
  }
  const u=clamp(a/({body:.4,scissor:.52,bomb:.62,suplex:.56,swing:.94,clash:.37})[h.tech],0,1);
  const arc=Math.sin(Math.PI*u);
  switch(h.tech){
   case 'body':
    if(h.beat<2&&a>=.085+h.beat*.164){
     h.beat++;
     // Les deux directs préparent la projection même sur une cible affaiblie.
     const dmg=Math.min(f.hp-1,6);
     if(dmg>0){this.strike(f,dmg,d,false);act(f,'held');f.vx=0}
     this.burst(f.x-d*23,f.y-93,d,false,'#ffcf32');sound.play('hit');
    }
    if(u===1)this.project(f,d,h.profile.throw);
    return;
   case 'scissor':
    h.z=153*arc;f.roll=.86*arc;f.z=43*arc;
    if(u===1)this.project(f,h.dir,48);
    return;
   case 'swing':{
    const theta=u*Math.PI*4;
    f.x=h.x+d*(116+42*arc)*Math.cos(theta);f.y=clamp(h.y+48*Math.sin(theta),TOP,BOTTOM);
    f.z=arc*36;f.roll=Math.cos(theta)*1.46;
    for(const other of this.enemies){
     if(other===f||other.mode==='held'||!other.hp||other.offscreen||h.contacts.has(other)||other.mode==='thrown'||
        Math.abs(other.x-f.x)>112||Math.abs(other.y-f.y)>58)continue;
     h.contacts.add(other);const dir=sign(other.x-h.x);
     this.strike(other,44,dir,true);sound.play('slap');this.burst(other.x,other.y-106,dir,true,'#ff9348');
    }
    if(u===1){f.y=h.y;this.project(f,h.dir,62);f.contacts=h.contacts}
    return;
   }
   case 'clash':
    for(const [o,side] of [[f,d],[b,-d]]){
     o.x=h.x+side*(125-88*u*u);o.y=h.y+4;o.roll=-u*.25;o.z=arc*41;
    }
    break;
   case 'bomb':
    f.z=arc*222;f.roll=Math.PI*u;f.x=h.x+d*(109-70*arc);
    break;
   case 'suplex':
    f.x=h.x+d*121*Math.cos(u*Math.PI);f.z=arc*157;f.roll=Math.PI*u;
    break;
  }
  if(u===1){
   const pair=b?[f,b]:[f];
   this.release();act(h,'land');h.grace=.22;
   for(const o of pair){
    const dir=sign(o.x-h.x);
    this.strike(o,b?54:h.tech==='bomb'?68:72,dir,true);
    this.burst(o.x,o.y-(b?142:23),dir,true,'#ff9348');this.launch(o,69,.39);
   }
   sound.play(b?'slap':'crash');
  }
 }
}


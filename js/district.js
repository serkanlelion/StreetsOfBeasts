'use strict';
const localFields=['hero','pick','held','second','jump','buffer','use','evade','ultimate','rear','notice','noticeTime'];
const saveKey='streetsOfBeasts-parcours-v1';
function checkpoint(){
 try{
  const c=JSON.parse(localStorage.getItem(saveKey));
  if(c&&campaign[c.chapter-1]?.zones[c.stage]&&roster[c.pick]&&(!c.duo||roster[c.p2])&&Number.isFinite(c.score))return c;
 }catch{}
}
const quiet={x:0,y:0,punch:false};
const specials={
 flamingo:['vol','vol','balayage'],elephant:['séisme','séisme'],shark:['charge','retour'],
 grizzly:['étau','séisme'],polar:['gel','charge','étau','séisme']
};
class District extends Combat{
 get team(){return this.partner?[this.hero,this.partner.hero]:[this.hero]}
 swap(){
  const p=this.partner;
  for(const k of localFields)[this[k],p[k]]=[p[k],this[k]];
 }
 save(won=false){
  this.point={chapter:this.chapter,stage:this.stage,pick:this.pick,p2:this.p2,duo:this.duo,score:this.score,practice:this.practice,levelTicks:won?0:this.levelTicks,...this.continuation()};
  if(this.chapter===8&&this.stage===7&&this.wave===1&&!won)this.point.officeCleared=true;
  if(won){
   if(this.chapter<campaign.length){this.point.chapter++;this.point.stage=0}
   else this.point.choice=true;
  }
  if(!this.practice)try{localStorage.setItem(saveKey,JSON.stringify(this.point))}catch{}
 }
 enter(stage){
  const crossed=this.clear&&stage===this.stage+1;
  this.stage=stage;this.cam=stage*W;this.wave=0;this.next=0;this.clear=false;this.opening=true;
  this.elapsed=0;this.recovered=false;this.traps=[];this.rider=null;this.pass=0;this.nextTrap=1.2;
  this.ride=this.zones[stage].hazard==='^'?{duration:stage===7?13:10,arrived:false,beat:0}:null;
  for(const h of this.team){
   if(!h.hp){act(h,'ko');h.age=1.2}
   h.x=clamp(h.x,this.cam+(crossed?70:90),this.cam+W-90);
  }
  if([0,4,7].includes(stage))this.save();
 }
 drop(f){
  if(!f.weapon)return;
  this.items.push({pickup:f.weapon,uses:f.wear,x:clamp(f.x+f.face*48,this.cam+70,this.cam+W-70),y:f.y,unlock:this.time+.7});
  f.weapon=null;sound.play('metal');
 }
 equip(h,o){
  h.weapon=o.pickup;h.wear=o.uses||gear[o.pickup].uses;
  this.items.splice(this.items.indexOf(o),1);sound.play('pickup');
 }
 smash(dir,reach,depth=50){
  const h=this.hero;
  for(const o of this.props){
   const dx=(o.x-h.x)*(dir||1);
   if(o.broken||Math.floor(o.x/W)!==this.stage||Math.abs(o.y-h.y)>depth||dx<-(dir?32:reach)||dx>reach+30)continue;
   o.broken=true;this.score+=100;
   if(o.seal&&!this.recovered){
    this.recovered=true;this.score+=750;this.gain(18);
    if(o.seal==='valve')this.traps=this.traps.filter(p=>p.kind!=='vapeur');
    this.notice=o.seal==='valve'?'VAPEUR COUPÉE • +750':'RECETTE SAUVÉE • +750';
    this.noticeTime=1.35;sound.play('perfect');
   }
   const valve=o.seal==='valve';
   if(o.content)this.items.push({x:o.x+(valve?106:0),y:o.y,pickup:o.content,unlock:this.time+.9});
   sound.play(valve?'metal':'crash');this.burst(o.x,o.y-53,dir||1,true,'#ffb32a');
  }
  const r=this.rider;
  if(r&&r.age>1&&Math.abs(h.y-r.y)<depth&&Math.abs(h.x-r.x)<reach+45&&(!dir||dir*(r.x-h.x)>-45)){
   this.burst(r.x,r.y-73,dir||1,true,'#ffb030');this.rider=null;this.score+=600;sound.play('crash');
  }
 }
 useTool(throwing,air=false){
  const h=this.hero,tool=gear[h.tool];
  h.fired=true;
  if(throwing){
   const hand=handAtRelease(h);
   this.shots.push({...hand,originZ:hand.z,weapon:h.tool,age:0,dir:h.face});
   h.weapon=null;sound.play('swish');return;
  }
  const blade=h.tool==='knife'?knifeContact(h,air):null;
  const height=blade?(blade.z+blade.tipZ)/2:air?h.z+airGrip[h.profile.skin][1]:h.tool==='bat'?106:releaseGrip[h.profile.skin][1];
  if(this.connect(h.face,tool.power,blade?blade.tip:tool.reach,true,height,false,blade)){
   if(h.tool==='glass'){
    const hand=handAtRelease(h);
    this.breakGlass(h.x+h.face*Math.min(tool.reach-12,106),h.y-hand.z,h.y,h.face);
   }else sound.play(h.tool==='knife'?'metal':'heavy');
   if(--h.wear===0)h.weapon=null;
  }
 }
 airWeapon(x,punch){
  const h=this.hero;
  if(!h.airTool){
   if(Math.abs(x)>.2)h.face=sign(x);
   if(!(punch||this.use||this.buffer)||h.age>.645)return;
   h.tool=h.airTool=h.weapon;h.airThrow=!!this.use;h.fired=false;
   // Une frappe demandée au décollage reste armée jusqu'au sommet du saut.
   const tool=gear[h.tool];
   h.contact=Math.min(.666,Math.max(h.airThrow?.21:.413,h.age+(h.airThrow?tool.release:tool.impact)));
   this.buffer=this.use=this.rear=0;
  }
  if(!h.fired&&h.age>=h.contact){sound.play('swish');this.useTool(h.airThrow,true)}
 }
 armed(input){
  const h=this.hero;
  if(h.mode==='launchItem'||h.mode==='swing'){
   const throwing=h.mode==='launchItem',tool=gear[h.tool];
   if(!h.fired&&h.age>=(throwing?tool.release:tool.impact))this.useTool(throwing);
   if(h.age<(throwing?.33:h.tool==='knife'?.345:.42))return true;
   if(!throwing&&h.reverse)h.face=h.reverse;
   h.reverse=0;act(h,'idle');
  }
  if(h.weapon&&['pickup','land'].includes(h.mode)&&h.age>=(h.mode==='land'?.075:.2))act(h,'idle');
  if(h.weapon&&(this.buffer||input.punch)&&['idle','walk'].includes(h.mode)&&!this.jump&&!this.use&&!this.evade){
   h.reverse=input.x*h.face<-.38?h.face:0;this.rear=0;
   if(Math.abs(input.x)>.2)h.face=sign(input.x);
   else{
    const reach=h.weapon==='knife'?knifeContact(h,false).tip+28:gear[h.weapon].reach;
    const near=this.enemies.filter(f=>f.hp&&!f.offscreen&&f.mode!=='held'&&f.mode!=='thrown'&&Math.abs(f.y-h.y)<44&&Math.abs(f.x-h.x)<reach)
     .sort((a,b)=>Math.hypot(a.x-h.x,2*(a.y-h.y))-Math.hypot(b.x-h.x,2*(b.y-h.y)))[0];
    if(near)h.face=sign(near.x-h.x);
   }
   h.fired=false;h.tool=h.weapon;this.buffer=h.delay=0;act(h,'swing');sound.play('swish');return true;
  }
  return false;
 }
 // Les zones signalées conservent leurs coordonnées, même si la cible esquive.
 trap(x,y,rx,ry,wait,power,kind,owner){
  this.traps.push({x,y,rx,ry,age:0,wait,power,kind,owner});
 }
 environment(dt){
  const zone=this.zones[this.stage],type=zone.hazard;
  if(!this.opening&&!this.clear){
   this.elapsed+=dt;
   const ride=this.ride;
   if(ride&&!ride.arrived){
    if(this.elapsed>=ride.duration){
     ride.arrived=true;sound.play('liftStop');
    }else if(this.elapsed>=ride.beat){
     sound.play(!ride.beat?'liftStart':this.elapsed>ride.duration-1.6?'liftBrake':'liftMotor');
     ride.beat+=.8;
    }
   }
   if(type==='m'&&this.elapsed>=this.nextTrap&&!this.rider&&this.pass<2){
    const face=this.pass++?-1:1;
    this.rider={age:0,face,x:this.cam+(face===1?-150:W+150),y:(this.team.find(h=>h.hp)||this.hero).y};
    sound.play('motor');this.nextTrap+=5;
   }
   if(type==='!'&&!this.recovered&&this.elapsed>=this.nextTrap){
    const target=this.team.find(h=>h.hp)||this.hero;
    this.trap(target.x,target.y,112,52,1.1,10,'vapeur');this.nextTrap+=4.4;sound.play('charge');
   }
   const drift=type==='>'?-99:type==='~'?Math.sin(this.elapsed*1.6)*69:0;
   if(drift)for(const f of [...this.team,...this.enemies]){
    if(!(f.z>0)&&!f.offscreen&&['idle','walk','rest'].includes(f.mode)&&(type==='~'||f.y>550))f.x+=drift*dt;
   }
  }
  for(const t of this.traps){
   t.age+=dt;
   if(t.age<t.wait||t.fired)continue;
   t.fired=true;sound.play(t.kind==='gel'?'glass':'quake');this.shake=11;
   this.area(t.x,t.y,t.rx,t.ry,t.power);
  }
  this.traps=this.traps.filter(t=>t.age<t.wait+.4);
  const r=this.rider;
  if(r){
   r.age+=dt;
   if(r.age>1){
    r.x+=r.face*dt*827;
    this.area(r.x,r.y,106,38,12,r.face);
    if(r.age>2.95)this.rider=null;
   }
  }
 }
 area(x,y,rx,ry,power,face){
  for(const h of this.team){
   if(Math.hypot((h.x-x)/rx,(h.y-y)/ry)>1)continue;
   const other=h!==this.hero;if(other)this.swap();
   this.damageHero({kind:'croc',face:face||sign(h.x-x)},power);
   if(other)this.swap();
  }
 }
 // Se replacer à pied avant de verrouiller les deux trajectoires. Une fois
 // l'annonce lancée, le joueur peut traverser le dispositif sans être suivi.
 flankPoint(f){
  const xs=this.team.filter(h=>h.hp).map(h=>h.x-this.cam);
  const inset=f.flank<0?Math.min(...xs):W-Math.max(...xs);
  const edge=clamp(inset-195,70,178);
  return this.cam+(f.flank<0?edge:W-edge);
 }
 preparePounce(f,dx,dy,solo){
  f.path={x:f.x,y:f.y,dx,dy,solo,duration:Math.abs(dx)/(f.scout?1120:solo?1780:1510),tagged:new Set()};
  f.face=sign(dx);f.turn++;f.vx=0;f.pursuit=0;
  // Réserver la sortie dès le départ. Une Furie peut interrompre un seul trajet.
  if(!solo){f.flank=sign(dx);f.lane=f.y+dy}
  f.prep=f.scout?1.05:solo?.65:f.kind==='ash'?1.16:.81;
  f.detour=null;
  act(f,'signal');
 }
 regroup(f,mate,dt){
  const dx=this.flankPoint(f)-f.x,dy=f.lane-f.y;
  f.face=-f.flank;
  const dist=Math.hypot(dx,dy);
  if(dist>1){
   const step=Math.min(1,dt*315/dist);
   f.face=Math.abs(dx)>20?sign(dx):-f.flank;
   move(f,dx*step,dy*step);return;
  }
  if(f.mode!=='idle')act(f,'idle');
  if(this.lock||f.delay||mate.delay||mate.arrival||mate.turn%2||
     !['idle','walk'].includes(mate.mode)||Math.abs(mate.x-this.flankPoint(mate))>1||
     Math.abs(mate.y-mate.lane)>1)return;
  const endY=f.lane<550?BOTTOM-12:TOP+12;
  const span=mate.x-f.x;
  this.preparePounce(f,span,endY-f.y,false);
  this.preparePounce(mate,-span,endY-mate.y,false);
  sound.play('swish');
 }
 pounce(f,dt){
  const h=this.hero;
  if(f.mode==='signal'){
   if(f.age>=f.prep){act(f,'dash');sound.play('dash')}
   return true;
  }
  if(f.mode==='dash'){
   const p=f.path,u=Math.min(1,f.age/p.duration);
   f.x=p.x+p.dx*u;f.y=p.y+p.dy*u;
   for(const hero of this.team){
    if(!hero.hp||p.tagged.has(hero))continue;
    const dx=(hero.x-f.x)*f.face;
    if(dx< -42||dx>121||Math.abs(hero.y-f.y)>37)continue;
    p.tagged.add(hero);
    if(hero!==h)this.swap();
    this.damageHero(f,f.scout?11:types[f.kind].power);
    if(hero!==h)this.swap();
   }
   if(u===1){
    act(f,'rest');f.rest=f.scout?1.55:p.solo?1.08:1.42;f.face=sign(h.x-f.x);
   }
   return true;
  }
  if(!['idle','walk'].includes(f.mode))return false;
  const mate=this.enemies.find(b=>b!==f&&b.hp&&types[b.kind].twin);
  if(mate){
   // Un coup de proximité entre deux croisements. Limiter la poursuite si
   // le héros s'échappe ou si une Furie interrompt un des jumeaux.
   if(f.turn%2){
    f.pursuit+=dt;
    // Une fois sur deux, Cendre déborde un héros isolé ou une équipe groupée.
    // Il passe sur une autre ligne sans frapper, puis doit armer son coup.
    if(f.kind==='ash'&&f.turn%4===1&&f.detour==null){
     const to=h.x-f.flank*138;
     const grouped=this.team.every(o=>!o.hp||Math.abs(o.x-h.x)<214);
     f.detour=grouped&&to>this.cam+90&&to<this.cam+W-90?
      {x:to,y:h.y<560?BOTTOM-9:TOP+9}:false;
    }
    if(f.detour&&!f.detour.done){
     const d=f.detour,dy=d.y-f.y,dx=d.x-f.x;
     if(Math.abs(dx)>5&&f.pursuit<2.1){
      f.face=sign(dx);
      move(f,dt*411*f.face,clamp(dy,-dt*254,dt*254));return true;
     }
     d.done=true;
    }
    if(f.pursuit<(f.detour?3.9:3.25)&&(f.detour||(h.x-f.x)*f.flank<42))return false;
    f.turn++;
   }
   this.regroup(f,mate,dt);return true;
  }
  if(f.delay||this.lock||f.turn%2)return false;
  const x=f.x,y=f.y,dir=x>this.cam+W/2?-1:1;
  const dx=this.cam+(dir<0?115:W-115)-x;
  const dy=(y>555?TOP+10:BOTTOM-10)-y;
  this.preparePounce(f,dx,dy,true);sound.play('swish');return true;
 }
 skill(f,dt){
  if(types[f.kind].twin)return this.pounce(f,dt);
  const h=this.hero,book=specials[f.kind];
  if(!book)return false;
  const mode=f.mode;
  if(mode==='signal'){
   if(f.age>=f.prep){
    if(f.dash){act(f,'dash');sound.play('dash')}
    else{act(f,'rest');f.rest=f.kind==='polar'?1.04:1.28}
   }
   return true;
  }
  if(mode==='dash'){
   f.x+=f.face*dt*f.speed;
   if(f.tech==='vol')f.z=74*Math.sin(Math.PI*f.age/.46);
   if(!f.connected&&Math.abs(f.x-h.x)<148&&Math.abs(f.y-h.y)<47){
    this.damageHero(f,f.tech==='étau'?23:16);f.connected=true;
    if(f.tech==='étau'&&h.mode==='hurt'){this.drop(h);h.vx=f.face*2080}
   }
   if(f.age>.46||f.x<=this.cam+73||f.x>=this.cam+W-73){
    f.z=0;act(f,'rest');f.rest=1.12;
    if(f.kind==='flamingo'&&f.turn%6===1){f.rest=.14;f.turn++}
    if(f.kind==='shark'&&f.tech==='charge'){f.rest=.24;f.turn++}
   }
   return true;
  }
  if(!['idle','walk'].includes(mode)||f.delay||this.lock||f.turn%2)return false;
  f.tech=book[(f.turn/2)%book.length];f.turn++;f.connected=false;f.face=sign(h.x-f.x);
  f.dash=['vol','étau','charge','retour'].includes(f.tech);
  f.speed=f.tech==='vol'?1110:f.tech==='étau'?773:1590;
  f.prep=f.tech==='retour'?.39:f.hp<types[f.kind].hp*.38?.65:.86;
  act(f,'signal');sound.play('beast'+(this.chapter-1));
  if(!f.dash){
   if(f.kind==='elephant'){
    // Dumar abat ses deux poings. Deux ondes décalées laissent les côtés libres au premier choc.
    this.trap(f.x,f.y,288,91,f.prep,19,'séisme',f);
    for(const dir of [-1,1])this.trap(f.x+dir*399,f.y,168,77,f.prep+.43,14,'séisme',f);
    return true;
   }
   const quake=f.tech==='séisme',n=quake||f.tech==='balayage'?1:3;
   for(let i=0;i<n;i++){
    const x=clamp(h.x+(i===0?0:i===1?238:-238),this.cam+47,this.cam+W-47);
    this.trap(x,h.y,quake?263:n===1?182:132,quake?71:53,f.prep+i*.21,quake?19:14,f.tech,f);
   }
  }
  return true;
 }
}


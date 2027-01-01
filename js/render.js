'use strict';
const canvas=document.querySelector('#jeu');let ctx=canvas.getContext('2d',{alpha:false});
const art={};
atlas.gorilla=[
 [433,440,333,371,166,277],null,null,null,[414,954,388,298,188,209],
 [50,823,336,424,172,297],[814,444,440,375,154,270],[818,854,424,399,217,282]];
const strides={
 gorilla:[[72,9,487,598,226,271],[720,5,414,602,205,276],[48,638,540,616,256,271],[712,637,389,616,212,276]],
 panther:[[125,31,420,558,200,192],[777,29,306,571,140,196],[93,646,441,570,236,192],[795,650,288,563,133,196]],
 hippo:[[96,25,456,580,207,228],[775,24,339,582,151,233],[72,638,486,584,241,228],[776,639,339,584,155,233]],
 lion:[[136,9,410,579,195,205],[773,9,341,585,171,210],[116,640,410,577,210,205],[776,639,339,575,164,210]],
 croc:[[137,22,427,571,182,201],[777,22,344,578,138,206],[103,634,459,584,208,201],[779,634,345,581,138,206]],
 hyena:[[122,8,438,580,207,184],[765,8,276,581,133,189],[96,639,449,587,224,184],[776,638,273,584,130,189]],
 rhino:[[104,13,494,575,241,274],[748,13,355,576,165,280],[83,645,491,581,251,274],[772,645,339,577,147,280]]
};
async function loadArt(){
 const names=['acier','tour','port','lion','moves','panther','hippo','pantherWalk','hippoWalk','croc','hyena','rhino','walk','crocWalk','hyenaWalk','rhinoWalk','market','alley','garage','title','raid','resolve','leoFury','kiyaFury','tamoFury','roar','leoRear','rail','gorilla','gorillaWalk','brigade','capitaines','sommet','quartiers','usines','citadelle','rues','fetes','moto','batte','gestes','arsenal','griffes','voltige'];
 const phone=matchMedia('(pointer: coarse)').matches, packed=phone||/^https?:$/.test(location.protocol);
 const info=document.getElementById('info');
 let next=0,loaded=0;
 const readImage=async url=>{
  const image=new Image();image.src=url;await image.decode();return image;
 };
 async function worker(){
  while(next<names.length){
   const name=names[next++],file=name==='hyena'?'punk':name;
   if(packed)try{art[name]=await readImage('art/web/'+file+'.webp')}catch{}
   if(!art[name])art[name]=await readImage('art/'+file+'.png');
   if(info)info.textContent='Chargement de San Barlo... '+Math.round(++loaded/names.length*100)+' %';
  }
 }
 await Promise.all(Array.from({length:phone?4:8},worker));
 ctx.imageSmoothingQuality='high';
}
const ink='#100c27',gold='#ffcf32',ice='#56fff0',red='#ff3866',paper='#fff9e7';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function oval(x,y,w,h,c){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function poly(points,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
 ctx.closePath();ctx.fill();
}
function slab(x,y,w,h,c,s=10){poly([x+s,y,x+w+s,y,x+w,y+h,x,y+h],c)}
function label(str,x,y,size,color=paper,align='left',stroke=0,style='italic 1000'){
 ctx.font=style+' '+size+'px "Arial Black", "Segoe UI", sans-serif';ctx.textAlign=align;
 ctx.textBaseline='middle';ctx.lineJoin='round';
 if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=ink;ctx.strokeText(str,x,y)}
 ctx.fillStyle=color;ctx.fillText(str,x,y);
}
// Reuse a natural radial-light texture instead of rebuilding a GPU
 // gradient for each item, lamp, impact and aura on every frame.
const glowTextures=new Map();
function glow(x,y,r,c){
 if(!(r>0))return;
 const dynamic=/^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(c);
 const alpha=dynamic?clamp(Number(dynamic[4]),0,1):1;
 if(dynamic)c='rgb('+dynamic.slice(1,4).join(',')+')';
 let texture=glowTextures.get(c);
 if(!texture){
  texture=document.createElement('canvas');texture.width=texture.height=256;
  const p=texture.getContext('2d'),g=p.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,c);g.addColorStop(1,'transparent');p.fillStyle=g;p.fillRect(0,0,256,256);
  if(glowTextures.size>=48)glowTextures.delete(glowTextures.keys().next().value);
  glowTextures.set(c,texture);
 }
 if(alpha!==1){ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(texture,x-r,y-r,r*2,r*2);ctx.restore()}
 else ctx.drawImage(texture,x-r,y-r,r*2,r*2);
}
function pose(f){
 const hero=f.kind==='lion';
 if(f.profile){const frame=combatPose(f);if(frame!==null)return frame}
 switch(f.mode){
  case 'swing':case 'launchItem':return 0;
  case 'signal':return 4;
  case 'dash':return 6;
  case 'jump':return f.kick?12:9;
  case 'grab':return 13;
  case 'held':case 'thrown':return 7;
  case 'toss':return 14;
  case 'pickup':return 15;
  case 'land':return 8;
  case 'walk':return -1-Math.floor((f.walk%1)*4);
  case 'attack':return f.age<combo[f.step][0]?4:f.age<f.profile.style.blows[f.step][1]*.83?5+f.step:0;
  case 'dodge':return 8;
  case 'hurt':return hero?10:7;
  case 'ko':return hero?(f.age>.31?11:10):7;
  case 'aim':case 'wind':case 'warn':return 4;
  case 'leap':return 5;
  case 'strike':return isBoss(f)?6:f.turn%2?5:6;
  case 'rush':return 5;
  case 'rest':return f.kind==='fox'&&f.retreat?-1-Math.floor((f.walk%1)*4):f.rest>1?4:0;
  default:return 0;
 }
}
function sprite(kind,i,x,y,face=1,scale=1,angle=0,sy=1){
 if(types[kind]?.twin)return twinCel(kind,i,x,y,face,scale,angle,sy);
 if(crew[kind])return crewCel(kind,i,x,y,face,scale,angle,sy);
 if(i>=16)return drawCel(kind,i-16,x,y,face,scale,angle,sy);
 const frame=i<0?strides[kind][-i-1]:atlas[kind][i];
 const [sx,sy0,sw,sh,axis,H0]=frame,k=H0/sh;
 const img=art[i>=12&&kind==='lion'?'moves':i<0?(kind==='lion'?'walk':kind+'Walk'):kind];
 ctx.save();ctx.translate(x,y);ctx.scale(face*scale,scale*sy);ctx.rotate(angle);
 ctx.drawImage(img,sx,sy0,sw,sh,-axis*k,-H0,sw*k,H0);
 ctx.restore();
}
function paintFighter(f){
 const hero=f.kind==='lion',boss=isBoss(f),i=f.recoil>0&&f.hp?7:types[f.kind].twin&&f.mode==='dash'?(Math.floor(f.age*12)%2?5:6):pose(f);
 const k=(1+(f.y-550)*.00057)*(f.mode==='leap'?.90:1);
 let x=f.x,y=f.y-(f.z||0),angle=0,sy=1;
 ctx.save();if(f.joinAge>.4)ctx.globalAlpha=clamp((.7-f.joinAge)/.3,.12,1);
 if(f.mode==='thrown'){
  angle=-Math.PI*.53*Math.sin(Math.PI*f.age/.54);
  x-=f.face*90*Math.sin(angle);y-=90*(1-Math.cos(angle));
 }
 if(f.mode==='held'){
  angle=f.roll??.13;y-=9+Math.sin(f.age*24)*2;
  x-=f.face*90*Math.sin(angle);y-=90*(1-Math.cos(angle));
 }
 if(f.down&&f.mode==='hurt'){
  const q=floorPose(f);
  angle=-1.52*q;y+=q*72;x+=f.face*q*95;
 }
 if(hero){
  if(f.mode==='attack'&&hitting(f)){
   const mark=blowMarks[roster.indexOf(f.profile)][f.step];
   angle=mark[2];
  }
  if(f.mode==='back')x-=f.face*Math.sin(Math.PI*f.age/f.profile.style.back[1])*19;
  if(f.mode==='charge')x+=Math.sin(f.age*63)*2;
  if(f.mode==='fury'){
   if(f.profile.skin==='hippo'&&f.age>.71)sy=1-.19*Math.exp(-6*(f.age-.71))*Math.cos((f.age-.71)*37);
   if(f.profile.skin==='lion'&&f.age>.21&&f.age<.61)x+=2*Math.sin(f.age*84);
  }
  if(f.mode==='jump'&&f.kick&&f.profile.skin==='hippo')angle=(f.age-.32)*.56;
 }
 if(f.mode==='idle'||i===0)sy=1+.016*Math.sin(f.clock*6.6);
 if(f.tauntMotion&&['rest','idle'].includes(f.mode)){
  const a=.36-f.tauntMotion;
  sy*=1-.045*Math.sin(a*24)**2;x+=Math.sin(a*21)*2.5;
 }
 if(i<0){const t=f.walk*4%1;sy=1-.009*Math.cos(f.walk*4*Math.PI);x+=f.face*(.5-t)*10}
 if(f.mode==='rush'){y-=Math.abs(Math.sin(f.age*24))*9;angle=Math.cos(f.age*24)*.027}
 if(f.mode==='signal'){
  sy=1-.075*clamp(f.age/f.prep,0,1);x+=Math.sin(f.age*49)*2;
 }
 if(f.mode==='dash'){angle=types[f.kind].twin?0:.115;sy=.96}
 if(f.mode==='aim')sy=1-.065*Math.abs(Math.sin(19*f.age));
 if(f.mode==='warn')x+=Math.sin(f.age*70)*4;
 if(f.mode==='strike'&&f.kind==='hyena'&&!f.tool&&i===6)y-=37*Math.sin(Math.PI*f.age/.27);
 if(f.mode==='attack'&&f.profile.skin==='lion'&&hitting(f)&&f.step===2)y-=23*Math.sin(Math.PI*(f.age-.142)/.23);
 if(f.mode==='dodge'&&!f.weapon||f.mode==='rush'||f.mode==='dash'){
  for(let n=1;n<4;n++){
   ctx.globalAlpha=.24/n;
   sprite(f.profile?.skin||f.kind,i,x-(f.dx??f.face)*n*33,y-(types[f.kind].twin&&f.mode==='dash'?f.face*33*f.path.dy/f.path.dx:(f.dy||0)*28)*n,f.face,k);
  }
  ctx.globalAlpha=1;
 }
 if(f.mode==='ko'){
  if(hero){if(i===10){angle=-f.age*2;y-=Math.sin(f.age*10)*45}}
  else{
   const progress=Math.min(1,f.age/(boss?.73:.45));
   angle=-progress*1.48;
   y+=progress*(boss?90:65)-Math.sin(progress*Math.PI)*85;
   x+=f.face*progress*(boss?110:74);
   // Keep the defeated character visible on the floor before a short fade.
   const fadeAt=boss?.94:.51,end=boss?1.15:.66;
   ctx.globalAlpha=1-clamp((f.age-fadeAt)/(end-fadeAt),0,1);
  }
 }
 if(f.flash>0)ctx.filter='brightness(1.32) saturate(1.18)';
 const armed=hero?armedCel(f,x,y,k,sy):enemyCel(f,x,y,k,sy,i);
 if(!armed)sprite(f.profile?.skin||f.kind,i,x,y,hero&&flipCel(f)?-f.face:f.face,k,angle,sy);
 ctx.restore();
 if(!armed&&hero&&f.weapon&&['walk','idle'].includes(f.mode))carried(f,x,y,k,f.face,sy);
 if(!f.hp||f.mode==='thrown'||f.mode==='held')return;
 const raised=f.mode==='wind'||f.mode==='strike'&&f.age<contactTime(f);
 const spacing=raised&&f.kind==='fox'?108:raised&&f.weapon==='glass'?65:f.weapon==='bat'?24:0;
 if(hero){
  if(f.mode==='fury'||f.mode==='wrestle')return;
  const Y=y-(f.mode==='dodge'?185:((f.profile?.skin==='hippo'?260:235)+(f.mode==='attack'&&f.step===2?18:0)))*k;
  poly([x-12,Y,x+12,Y,x,Y+13],ink);poly([x-8,Y+2,x+8,Y+2,x,Y+10],f.grace>0?gold:f.two?'#ff7ac4':ice);
 }else if(!boss){
  const u=y-((types[f.kind].height?types[f.kind].height+19:f.kind==='hyena'?202:221)+spacing)*k;
  slab(x-38,u,73,10,ink,4);slab(x-35,u+2,67*f.hp/types[f.kind].hp,6,f.kind==='croc'?'#adf641':'#ff699f',3);
 }
 if(['wind','warn','signal'].includes(f.mode)){
  const yc=y-((types[f.kind].height?types[f.kind].height+48:boss?269:245)+spacing)*k;
  label('!',x,yc,45+5*Math.sin(f.age*22),gold,'center',8);
 }
 if((f.mode==='hurt'&&f.dazed)||(f.mode==='rest'&&boss&&f.rest>1)){
  for(let n=0;n<3;n++)label('★',x+Math.sin(f.age*7+n*2.094)*53,y-252+Math.cos(f.age*7+n*2.094)*9,22,gold,'center',3);
 }
}
function hitting(f){return f.fired&&f.age<f.profile.style.blows[f.step][1]*.83}
// Indiquer la ligne engagée pendant la préparation, avec un repère à portée réelle.
function showReach(f){
 if(f.mode!=='wind'||isBoss(f)||f.offscreen||!(f.weapon||f.kind==='fox'||f.kind==='hyena'))return;
 const u=clamp(f.age/types[f.kind].wait,0,1),r=strikeLane(f);
 const c=f.kind==='fox'?'#ff62b3':f.weapon?'#ff983a':'#ffe05c';
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.face,1);
 ctx.globalAlpha=.22+.48*u;
 poly([25,0,r,-37,r,37],c+'60');
 for(const side of [-1,1]){
  const y=side*37;
  poly([22,y+3,r,y+3,r-10,y-1,22,y-1],ink);
  rect(23,y-1,(r-23)*u,3,c);
 }
 ctx.globalAlpha=.85;
 for(let j=0;j<2;j++){
  const x=r-16-j*13;
  poly([x,16,x+12,26,x,36,x+6,36,x+18,26,x+6,16],c);
 }
 ctx.restore();
}
function motionInk(f){
 if(f.mode==='thrown'){
  const t=clamp(f.age/.54,0,1);
  ctx.save();ctx.translate(f.x,f.y-f.z-85);ctx.scale(-f.face,1);
  ctx.rotate(Math.atan((t*2-1)*1.1));ctx.globalAlpha=.8*Math.sin(t*Math.PI);
  for(const [offset,len] of [[-36,143],[-16,189],[27,130]])
   poly([-42,offset-2,-len,offset,-48,offset+3],paper);
  ctx.restore();return;
 }
 if(f.mode!=='attack'||!f.fired||!hitting(f))return;
 const p=roster.indexOf(f.profile),[start]=f.profile.style.blows[f.step],t=(f.age-start)/.142;
 if(t<0||t>=1)return;
 const [x,y]=blowMarks[p][f.step],s=1+(f.y-550)*.00057;
 const curve=p===1?(f.step===0?-38:51):p===0&&f.step===2?84:p===2?36:0;
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.face*s,s);
 ctx.globalAlpha=.75*(1-t);ctx.lineCap='round';
 for(const [width,tint,dy] of [[10,f.profile.style.color,0],[3,paper,0],[2,paper,-11]]){
  ctx.beginPath();ctx.moveTo(-14+34*t,-y+curve+dy);
  ctx.quadraticCurveTo(x*.74,-y+curve*.85+dy+9,x-3,-y+dy);
  ctx.lineWidth=width*(1-.65*t);ctx.strokeStyle=tint;ctx.stroke();
 }
 ctx.restore();
}
function impact(e){
 if(e.kind==='glass'){
  const t=e.age;ctx.save();ctx.globalAlpha=Math.min(1,(e.life-t)/.19);
  for(let i=0;i<12;i++){
   const vx=(i%2?1:-1)*(65+(i*137)%210)+e.dir*45,vy=90+(i*81)%230;
   const x=e.x+vx*Math.min(t,.52),y=Math.min(e.ground-3,e.y-vy*t+610*t*t);
   ctx.save();ctx.translate(x,y);ctx.rotate(i*2.7+t*(i%2?10:-12));
   const r=4+(i*3)%8;
   poly([-r,r,r,-r*.8,r*.4,r*.9],i%3?'#98dbcb':'#eafff6');
   poly([-r,r,r,-r*.8,-r*.3,r*.25],'#d7fff4');
   ctx.restore();
  }
  ctx.restore();return;
 }
 ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.dir,1);
 const t=e.age/e.life,R=e.size*(e.heavy?96:62)*(.63+t*.58);
 if(e.heavy&&(e.color==='#ffb030'||e.color==='#ff9348')){
  ctx.save();ctx.globalAlpha=(1-t)*.85;
  ellipseLine(0,19,44+96*t,8+14*t,0,Math.PI*2,e.color,5*(1-t));
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const u=side*(21+i*12+(47+16*i)*t),v=17-(i%3+1)*20*Math.sin(t*Math.PI);
   poly([u-7,v,u+side*9,v-7,u+5,v+4,u-4,v+5],i%2?paper:e.color);
  }
  ctx.restore();
 }
 ctx.globalAlpha=Math.min(1,1.5-t*1.55);
 for(let i=0;i<13;i++){
  ctx.rotate(2*Math.PI/13);let s=R*(.56+.48*Math.sin(i*37)**2);
  poly([t*s*.96,0,s*.47+t*s*.61,-5,s*1.4+t*s*.23,0,s*.45+t*s*.61,4],i%3?e.color:paper);
 }
 for(let n=0;n<2;n++){
  let a=[];
  for(let j=0;j<20;j++){
   const r=(j%2?.28:.68+Math.sin(j*25)*.21)*R*(1-t)*(n?.74:1);
   a.push(Math.cos(j*Math.PI/10)*r,Math.sin(j*Math.PI/10)*r);
  }
  poly(a,n?paper:e.color);
 }
 ctx.restore();
}
function sceneryRaw(g){
 streets(g);
 const shade=ctx.createLinearGradient(0,0,0,H);
 shade.addColorStop(0,'#090726b3');shade.addColorStop(.3,'#14082217');shade.addColorStop(.59,'#14082230');shade.addColorStop(.89,'#14082217');shade.addColorStop(1,'#080617ed');
 rect(g.cam,0,W,H,shade);
}
// Cache the stationary environment, not the combatants or animated scenery.
 // All fighting, hit effects, weather and animated machinery retain their original timing.
let sceneryCache=null;
let sceneryKey='',lastSceneryKey='';
function scenery(g){
 const cam=Math.round(g.cam);
 const visible=g.zones.filter((z,j)=>j*W+W>g.cam&&j*W<g.cam+W);
 const animated=visible.some(z=>z.hazard==='^'||['citadelle2','tunnel','cast','four','usines2','fetes3'].includes(z.scene));
 if(animated||!['play','pause','fall','win','lose'].includes(g.mode)){
  lastSceneryKey='';sceneryRaw(g);return;
 }
 const key=g.chapter+':'+cam;
 if(key===sceneryKey){ctx.drawImage(sceneryCache,cam,0);lastSceneryKey=key;return}
 // While scrolling, draw normally; only build the cached layer once the view stops.
 if(key!==lastSceneryKey){lastSceneryKey=key;sceneryRaw(g);return}
 const original=ctx;
 try{
  sceneryCache??=surface(W,H);ctx=sceneryCache.getContext('2d',{alpha:false});ctx.setTransform(1,0,0,1,-cam,0);ctx.imageSmoothingQuality='high';
  sceneryRaw(g);sceneryKey=key;
 }finally{ctx=original}
 ctx.drawImage(sceneryCache,cam,0);
}
function danger(f){
 const x=f.face>0?f.x:f.x-1280,y=f.y;
 rect(x,y-46,1280,92,'#ff224951');
 for(const dy of [-46,46])rect(x,y+dy,1280,3,'#ff585c');
 ctx.save();ctx.translate(f.x,y);ctx.scale(f.face,1);
 for(let j=0;j<16;j++){
  const u=j*88+(f.age*176)%88;
  poly([u,-26,u+19,0,u,26,u+13,26,u+32,0,u+13,-26],'#ffd093c9');
 }
 ctx.restore();
}
function meter(x,y,w,value,color){
 slab(x-5,y-5,w+10,33,ink,10);slab(x,y,w,23,'#4e2945',7);
 if(value>0){slab(x,y,w*value,23,color,7);slab(x+5,y+2,w*value,5,'#ffffff60',2)}
 for(let i=1;i<10;i++)slab(x+w*i/10,y,2,23,'#100c2755',7);
}
function hud(g,pad){
 furyMeter(g,pad);
 const h=g.hero;
 slab(41,23,345,74,ink,19);
 label(h.profile.name,117,43,24,h.profile.color);
 label(String(g.score).padStart(6,'0'),374,44,21,paper,'right');
 meter(110,62,256,h.hp/h.maxHp,h.hp>25?ice:red);
 oval(69,63,52,52,ink);oval(69,63,47,47,gold);
 ctx.save();ctx.beginPath();ctx.arc(69,63,44,0,Math.PI*2);ctx.clip();
 const portrait=[[73,10,178,161],[76,12,158,146],[74,12,160,135]][g.pick];
 ctx.drawImage(art[h.profile.skin],...portrait,18,19,99,89);ctx.restore();
 slab(116,98,93,6,ink,2);slab(116,98,93*(1-h.cool/h.profile.cool),6,h.cool?'#8f96b7':gold,2);
 if(g.hits>=2){
  ctx.save();ctx.translate(38,202);ctx.rotate(-.11);
  label(g.hits+' COUPS',0,0,41,gold,'left',9);ctx.restore();
 }
 if(g.partner){
  const p=g.partner.hero;
  if(!touchDeck.hidden){
   // Laisser libre le bouton START physique au centre, y compris en paysage simulé.
   slab(410,23,126,74,ink,10);slab(744,23,85,74,ink,10);
   label('J2 '+p.profile.name,473,43,21,p.profile.color,'center');
   meter(417,61,107,p.hp/p.maxHp,p.hp>25?'#ff7ac4':red);
   label('FURIE',787,43,17,paper,'center');
   label(Math.floor(p.fury)+' %',787,71,21,gold,'center');
   slab(745,88,78*p.fury/100,5,gold);
  }else{
   slab(470,22,319,76,ink);label('J2   '+p.profile.name,493,42,19,p.profile.color);
   label(Math.floor(p.fury)+' %',776,42,16,gold,'right');
   meter(485,60,283,p.hp/p.maxHp,'#ff7ac4');
   slab(493,88,272*p.fury/100,5,gold);
  }
 }
 const b=g.enemies.find(f=>isBoss(f));
 if(b?.scout){
  slab(846,23,377,74,ink,20);
  label('EMBUSCADE',875,44,18,ice);label('BRAISE',1212,42,27,gold,'right');
  meter(865,62,335,b.hp/b.maxHp,gold);
 }else if(b&&types[b.kind].twin){
  slab(829,17,394,100,ink,18);
  for(const [j,key] of ['tiger','ash'].entries()){
   const twin=g.enemies.find(a=>a.kind===key),c=j?ice:gold;
   label(types[key].boss,858,41+43*j,18,c);
   meter(972,30+j*43,219,twin?twin.hp/twin.maxHp:0,c);
  }
 }else if(b){
  slab(846,23,377,74,ink,20);
  label('BOSS',875,44,19,red);label(types[b.kind].boss,1212,42,27,paper,'right');
  meter(865,62,335,b.hp/(b.maxHp||types[b.kind].hp),'#ff395a');
  if(b.mode==='signal')label(b.tech.toUpperCase()+' !',640,149,32,gold,'center',8);
  if(b.mode==='aim'||b.mode==='leap')label('SORS DU CERCLE !',640,148,32,gold,'center',8);
  if(b.mode==='warn')label('CHARGE !',640,146,38,gold,'center',8);
 }else{
  slab(902,23,325,69,ink,19);
  label(g.zones[g.stage].name,1209,46,23,paper,'right');
  const total=g.zones[g.stage].waves.length;
  const sub=g.opening?'VERS LA DROITE':g.mode==='win'?'LIBÉRÉ':g.clear?'ZONE LIBRE':g.zones[g.stage].rest?'HALTE':'VAGUE   0'+(g.wave+1)+' / 0'+total;
  label(sub,1205,74,16,gold,'right');
  for(let j=0;j<g.zones.length;j++)slab(924+j*16,67,11,10,j<=g.stage?ice:'#514666',4);
 }
 if(g.mode==='play')label('TEMPS  '+levelClock(g.levelTicks)+'  •  BONUS +'+levelSpeedBonus(g.chapter,g.levelTicks||0),1206,117,16,gold,'right',4);
 if(g.opening&&g.stage===7&&g.chapter===8){
  label('LA GARDE DU CLAN',640,180,33,gold,'center',8);
 }else if(g.opening&&g.stage===7){
  label('DERNIER COMBAT    •    '+(g.chapter===6?'BRAISE & CENDRE':types[campaign[g.chapter-1].boss].boss),640,180,33,gold,'center',8);
 }
 if(g.mode==='play'&&!g.clear&&!g.opening&&!b&&g.elapsed<2.1){
  const tip=g.zones[g.stage].rest?'RAVITAILLEMENT':g.chapter===1&&g.stage===0?(g.props.some(o=>!o.broken&&o.x<W)?'FRAPPE LE CONTENEUR':''):g.zones[g.stage].hazard==='!'?(g.recovered?'VAPEUR COUPÉE':g.zones[g.stage].props.length?'BRISE LA VANNE':'ATTENTION AUX SOUFFLES'):g.zones[g.stage].hazard==='m'?'MOTOS EN APPROCHE':g.zones[g.stage].hazard==='>'?'TAPIS ROULANT':'';
  if(tip)label(tip,640,168,24,gold,'center',7);
 }
 if(g.clear||g.opening&&!g.entrance){
  const x=(touchDeck.hidden?1110:970)+Math.sin(g.time*7)*9;
  poly([x-71,315,x+38,315,x+38,295,x+110,341,x+38,387,x+38,367,x-86,367],ink);
  label('AVANCE',x-11,342,25,gold,'center');label('➜',x+62,341,36,ice,'center');
 }
}
function promptBar(txt,x,y,w,time){
 slab(x-w/2-5,y-35,w+10,75,ink,18);
 slab(x-w/2,y-31,w,65,'#dd4564',16);slab(x-w/2,y-31,w,58,gold,16);
 label(txt,x-6,y-2,24,ink,'center');label('▶',x+w/2-33+4*Math.sin(time*6),y-2,22,ink,'center');
}
function draw(g,pad){
 if(g.mode==='scores'){drawScores(g);return}
 if(g.mode==='showdown'){drawShowdown(g);return}
 if(g.mode==='choice'||g.mode==='ending'){outcome(g);return}
 if(g.mode==='start'){drawStart(g.time);return}
 if(g.mode==='intro'){drawIntro(g.time,pad);return}
 ctx.save();
 // Même impulsion à 30, 60 ou 120 Hz, immobile pendant l'arrêt sur image.
 const lastHit=g.fx.findLast(e=>e.heavy&&e.age<.24)||g.fx.at(-1);
 const phase=(lastHit?.age??g.elapsed)*80,dir=lastHit?.dir||1;
 const sx=Math.round(g.shake*.47*dir*Math.cos(phase)),sy=Math.round(g.shake*.29*Math.sin(phase*1.3-.6));
 if(sx||sy)rect(0,0,W,H,ink);
 ctx.translate(-Math.round(g.cam)+sx,sy);
 scenery(g);ambientScenery(g);
 if(g.mode==='title'){
  rect(0,0,W,H,'#0e0828a1');
  glow(912,379,446,'#fc433080');
  if(mobileUI){ctx.drawImage(art.title,126,0,500,334);label('Take back the city.',376,348,30,paper,'center',7)}
  else{ctx.drawImage(art.title,88,0,571,381);label('Take back the city.',372,393,30,paper,'center',7)}
  oval(966,612,205,27,'#0a0324ac');
  sprite('lion',0,951,611,1,2.52,0,1+Math.sin(g.time*5)*.014);
  label('SAN BARLO    /    8 NIVEAUX',376,mobileUI?388:444,21,ice,'center',6);
  ctx.restore();return;
 }
 if(g.mode==='select'){
  rect(0,0,W,H,'#0e0828bc');
  label('CHOISIS TON COMBATTANT',640,69,46,paper,'center',8);
  label('0'+g.chapter+'    •    '+campaign[g.chapter-1].name+(g.practice?'   /   LIBRE':''),640,120,mobileUI?24:20,ice,'center',4);
  roster.forEach((p,i)=>{
   const x=254+i*386,on=g.pick===i||g.duo&&g.p2===i,accent=on?p.color:'#514771';
   slab(x-180,164,340,369,accent,20);slab(x-175,169,330,359,'#120d2d',20);
   glow(x,267,154,p.color+(on?'86':'32'));
   if(!on)ctx.globalAlpha=.82;
   oval(x,339,78,10,'#080620a9');
   sprite(p.skin,0,x,340,1,(on?166:156)/atlas[p.skin][0][5],0,1+.012*Math.sin(g.time*5+i));
   ctx.globalAlpha=1;
   label(p.name,x,362,27,on?p.color:paper,'center',4);
   label(p.role,x,385,mobileUI?19:17,paper,'center',0,'700');
   // Attribute bars use the real roster values; the maximum is the strongest
   // of the current playable characters in each category, not an arbitrary score.
   const stats=[['VIE','hp'],['VITESSE','speed'],['FORCE','power'],['CADENCE','rate'],['PRISES','throw']];
   for(const [row,[title,key]] of stats.entries()){
    const y=409+row*23,ratio=p[key]/Math.max(...roster.map(hero=>hero[key]));
    label(title,x-129,y,mobileUI?20:17,paper,'left',0,'800');
    const start=x-19,width=mobileUI?21:23,gap=4;
    for(let j=0;j<5;j++){
     const sx=start+j*(width+gap);
     rect(sx,y-6,width,12,'#30284b');
     const filled=clamp(ratio*5-j,0,1)*width;
     if(filled>0)rect(sx,y-6,filled,12,p.color);
    }
    if(key==='hp')label(String(p.hp),x+147,y,mobileUI?19:16,paper,'right',0,'800');
   }
   if(on)slab(x-65,158,128,11,p.color);
   if(on&&g.duo)label(g.pick===i?'J1':'J2',x-115,207,24,p.color,'center');
  });
  if(mobileUI&&!pad){ctx.restore();return}
  label(pad?'◀    STICK    ▶':'◀    CHOISIR    ▶',256,601,21,ice,'center',5);
  promptBar((pad?padLabel('ok'):'ENTRÉE')+'   •   VALIDER',635,604,374,g.time);
  label((pad?padLabel('cancel'):'ÉCHAP')+'    •    RETOUR',1025,601,20,paper,'center',5);
  ctx.restore();return;
 }
 terrain(g);
 const list=[...g.team.filter(h=>h.hp||h.age<1.15),...g.enemies].sort((a,b)=>a.y-b.y);
 energy(g,false);if(g.partner)energy({...g,hero:g.partner.hero,pick:g.p2},false);
 for(const f of list)if(f.mode==='aim'||f.mode==='leap'){
  const t=f.mode==='aim'?f.age/1.27:(.66+f.age)/1.27;
  ctx.save();ctx.translate(f.targetX,f.targetY);
  oval(0,0,208,74,'#ff143f66');ctx.strokeStyle='#ff4149';ctx.lineWidth=5;
  ctx.beginPath();ctx.ellipse(0,0,208,74,0,0,2*Math.PI);ctx.stroke();
  ctx.strokeStyle=gold;ctx.lineWidth=6;
  ctx.beginPath();ctx.ellipse(0,0,208,74,0,-Math.PI/2,2*Math.PI*t-Math.PI/2);ctx.stroke();
  for(let n=0;n<4;n++){ctx.rotate(Math.PI/2);poly([-10,-54,0,-34,10,-54],paper)}
  ctx.restore();
 }
 for(const f of list)if(['warn','rush'].includes(f.mode))danger(f);
 for(const f of list)showReach(f);
 for(const o of g.items)if(Math.abs(o.x-g.cam-W/2)<W/2+68)paintItem(o,g.time,g.hero);
 for(const f of list){
  const r=(isBoss(f)?116:78)-(f.z||0)*.24;
  oval(f.x,f.y-3,r+10,18,'#0c072766');oval(f.x,f.y-3,r,13,'#0c042bac');
  if(f===g.hero&&f.hp)oval(f.x,f.y-1,36,5,'#42fdef65');
 }
 const layers=[...list,...g.props.filter(o=>(!o.broken||o.seal==='valve')&&o.x>g.cam-100&&o.x<g.cam+W+100)];
 if(g.rider?.age>1)layers.push(g.rider);
 for(const f of layers.sort((a,b)=>a.y-b.y)){
  if(f===g.rider)bike(f);else if(f.seal||f.content)prop(f);else{motionInk(f);paintFighter(f)}
 }
 for(const o of g.shots){
  oval(o.x,o.y,18,6,'#090625a0');
  if(o.weapon)weapon(o.weapon,o.x,o.y-o.z,o.weapon==='knife'?-.08+o.age*.23:o.age*(o.weapon==='glass'?10:15),o.dir);else coconut(o.x,o.y-o.z,o.age*15*o.dir,.92);
 }
 energy(g,true);if(g.partner)energy({...g,hero:g.partner.hero,pick:g.p2},true);
 for(const o of g.traps)if(o.kind==='vapeur'&&o.fired)steamTrap(o,true);
 for(const e of g.fx)impact(e);
 ctx.restore();
 hud(g,pad);drawArcadeHUD(g);
 if(g.mode==='play'){
  actionHints(g,pad);
  if(g.partner)actionHints({...g,hero:g.partner.hero,noticeTime:g.partner.noticeTime,notice:g.partner.notice,target:Game.prototype.target},pad);
 }
 if(['pause','win','lose'].includes(g.mode)){
  rect(0,0,W,H,'#0b0726b6');
  if(g.mode==='pause')return;
  const win=g.mode==='win';
  if(win){
   for(let j=0;j<84;j++)slab(j*119%1280,(j*87.27+g.time*(98+26*Math.sin(j)))%664,5,12,[ice,gold,red][j%3],Math.sin(j+g.time*6)*7);
  }
  ctx.save();ctx.translate(640,312);ctx.rotate(-.057);
  slab(-408,-94,790,171,ink,41);slab(-339,50,680,33,win?ice:red);
  label(win?'NIVEAU TERMINÉ !':g.team.some(h=>h.credits>0)?'K.O. !':'GAME OVER',0,-23,win?69:87,gold,'center');
  label(win?'BONUS +'+g.bonus+'    •    '+g.score+' POINTS':(g.duo?'ÉQUIPE':g.hero.profile.name)+' AU TAPIS    •    '+g.score+' POINTS',0,67,20,win?ink:paper,'center');
  ctx.restore();
  if(win){
   label('NIVEAU +1000    •    VIE +'+(g.healthBonus||0)+'    •    TEMPS '+levelClock(g.levelTicks)+'  +'+(g.speedBonus||0),640,421,21,gold,'center',4);
   label(campaign[g.chapter-1].clue,640,461,23,paper,'center',6,'800');
  }

 }
}

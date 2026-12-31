'use strict';
// Horloge commune des acteurs, accessoires et sons. Aucun dialogue.
const introCuts={mambo:4.65,trio:12.8,title:21.9};
const INTRO_DURATION=25.5;
// Repères locaux. Les pauses se placent entre les gestes, sans étirer les frappes.
const raidBeat={hit:3.97,smash:5.19,escape:6.04};
const trioBeat={leap:.68,land:1.4,tamoCrouch:1.21,tamoLeap:1.38,stomp:2.06,jab:2.99,run:7.9};
const introSounds=[
 [.68,'motor'],
 ...[[2.33,'titanWarn'],[raidBeat.hit-.25,'swish'],[raidBeat.hit,'crash'],
     [raidBeat.smash-.07,'titanStrike'],[raidBeat.smash,'glass'],[raidBeat.escape-.06,'pickup']]
    .map(([t,key])=>[introCuts.mambo+t,key]),
 ...[[trioBeat.leap,'jump'],[trioBeat.land,'land'],[trioBeat.stomp,'heavy'],
     [trioBeat.jab,'swish'],[trioBeat.run,'dash']].map(([t,key])=>[introCuts.trio+t,key]),
 [introCuts.title+.12,'heavy']
];
const introLayers={};
// Native-resolution opaque layers are composed once, not resampled every frame.
// Prepare them before starting the film, outside its animation clock.
function prepareIntro(){
 const capture=(key,paint)=>{
  ctx.save();ctx.setTransform(1,0,0,1,0,0);rect(0,0,W,H,ink);paint();
  const layer=document.createElement('canvas');layer.width=W;layer.height=H;
  layer.getContext('2d',{alpha:false}).drawImage(canvas,0,0);introLayers[key]=layer;
  ctx.restore();
 };
 capture('street',()=>{backdrop('rues1',0);rect(0,0,W,H,'#0e124654')});
 capture('raid',()=>backdrop('market',0));
 capture('aftermath',()=>{restaurant(introCuts.trio-introCuts.mambo);rect(0,0,W,H,'#09052759')});
 capture('title',()=>{backdrop('alley',0);rect(0,0,W,H,'#0c061edd')});
 const layer=document.createElement('canvas');layer.width=W;layer.height=H;
 const g=layer.getContext('2d'),light=g.createRadialGradient(640,300,0,640,300,510);
 light.addColorStop(0,'#f530595a');light.addColorStop(1,'transparent');
 g.fillStyle=light;g.fillRect(0,0,W,H);introLayers.titleLight=layer;
}
function drawStart(t){
 ctx.drawImage(art.alley,0,0,W,H);rect(0,0,W,H,'#0b0625ad');
 glow(640,239,453,'#ff315644');
 ctx.drawImage(art.title,315,4,650,434);
 label('Take back the city.',640,437,28,paper,'center',7);
 label(liveRecord?'Partie sauvegardée • reprends quand tu veux':mobileUI?'Pour démarrer avec le son':'Entrée   /   Start',640,627,21,ice,'center',5);
}
const unit=t=>clamp(t,0,1);
function actor(kind,x,y,k,face,t,pose=0,z=0,sy=1){
 const shrink=1-Math.min(.42,z/360);
 oval(x,y,82*k*shrink,12*k*shrink,'#0d092999');
 sprite(kind,pose,x,y-z,face,k,0,sy*(pose?1:1+.018*Math.sin(t*7+x)));
}
function stride(d,k=1){return -1-Math.floor(Math.abs(d)/(52*k))%4}
function panorama(t){
 ctx.drawImage(introLayers.street,0,0);
 for(let n=0;n<65;n++){
  const x=(199*n+1300-90*t)%1320,y=(23*n+530*t)%720;
  poly([x,y,x+1,y,x-5,y+24],'#9cdcff7d');
 }
 const d=t*152;
 actor('croc',965-d,496,.8,-1,t,stride(d,.8));
 actor('hyena',1094-d,529,.91,-1,t,stride(d,.91));
 const x=77-705*(1-unit(t/.42))**3;
 slab(x-22,149,534,104,ink,26);slab(x-25,142,534,95,gold,26);
 label('SAN BARLO',x+20,190,69,ink);
 slab(x+16,237,381,51,ink);label('LE PORT    /    23 H 48',x+44,261,27,ice);
 ctx.save();ctx.translate(1900-t*1060,670);ctx.scale(1.86,1.86);bike({x:0,y:0,face:-1,age:t});ctx.restore();
}
function lootBag(x,y,k,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(k,k);
 oval(0,7,41,38,ink);oval(0,6,36,33,'#8e3f24');oval(-6,1,29,28,'#d4883a');
 poly([-13,-23,-25,-51,20,-45,10,-23],ink);poly([-9,-21,-18,-46,14,-42,6,-20],gold);
 rect(-15,-29,30,7,'#e73552');label("$",-4,6,31,gold,'center',5);ctx.restore();
}
function terrace(a){
 const t=unit(a/.73),x=576-t*239,y=522-123*Math.sin(Math.PI*t)-10*t;
 oval(x,610,137,19,'#11092ca0');
 ctx.save();ctx.translate(x,y);ctx.rotate(-1.69*t);
 for(const d of [-1,1]){
  ctx.save();ctx.translate(62*d,0);ctx.rotate(d*(.15+t*.26));
  rect(-11,0,22,82,ink);rect(-7,0,14,78,'#ab5735');ctx.restore();
 }
 oval(0,-6,133,26,ink);oval(0,-10,127,19,'#8d3940');oval(0,-16,125,18,'#ffb457');
 oval(0,-16,119,14,'#de7541');ctx.restore();
 const q=unit(a/.92);
 ctx.save();ctx.translate(508-q*356,479-213*Math.sin(q*Math.PI)+106*q);ctx.rotate(q*-8);noodles(0,0);ctx.restore();
 weapon('glass',560-q*377,453-178*Math.sin(Math.PI*q)+136*q,1.58+q*4.75);
 // Le présentoir prend le coup de Titan avant de basculer.
 ctx.save();ctx.translate(635-t*415,443-151*Math.sin(Math.PI*t)+134*t);ctx.rotate(-2.87*t);
 rect(-58,-57,116,112,ink);rect(-53,-52,106,103,'#77342e');rect(-49,-48,98,94,'#301934');
 for(let i=0;i<3;i++){rect(-48,12+i*9,88-i*14,3,'#ea9271')}
 label('MAMBO',0,-24,18,gold,'center');ctx.restore();
}
function scatter(t,x,y,count,coins){
 if(t<0)return;
 for(let j=0;j<count;j++){
  const a=t*(.8+.05*(j%7)),vx=120+((j*193)%354),vy=169+(j*67)%395;
  const h=628-(j*41)%98,px=x+(j%3===0?1:-1)*vx*Math.min(a,1.13),py=Math.min(h,y-vy*a+591*a*a);
  ctx.save();ctx.translate(px,py);ctx.rotate(j+Math.min(1.1,a)*12);
  if(coins){
   const w=Math.abs(Math.cos(a*13+j))*9+1;
   oval(0,0,w+2,12,ink);oval(0,0,w,10,'#ff9828');oval(-1,-2,w*.78,7,gold);
  }else poly([-6,-7,11,0,-9,12],j%3?'#9cf8ffc7':paper);
  ctx.restore();
 }
}
function restaurant(t){
 // Bris du comptoir extérieur, ramassage puis fuite vers le dépôt.
 const hit=t-raidBeat.hit,smash=t-raidBeat.smash,exit=Math.max(0,t-raidBeat.escape);
 const gang=t<introCuts.trio-introCuts.mambo;
 const jolt=Math.max(0,1-Math.abs(hit)*5,1-Math.abs(smash)*5);
 ctx.save();ctx.translate(640,360+jolt*12*Math.sin(t*115));ctx.scale(1.04,1.04);ctx.translate(-640,-360);
 ctx.drawImage(introLayers.raid,0,0);
 if(hit>=0){
  rect(599,232,288,100,'#0b0b29ac');
  for(let n=0;n<12;n++){
   const x=599+n*24;
   poly([x,232,x+23,232,x+12,245+(n*113)%48],'#b0e6f4a8');
  }
  if(hit<.23||smash>0&&smash<.2)rect(0,0,W,H,'#ffecb960');
 }
 glow(739,137,160,hit>0&&Math.sin(t*19)>0?'#200a39aa':'#ff2b615a');
 if(gang){
  const walk=Math.min(t,1.83),dx=walk*310;
  const cx=1350-dx+Math.max(0,hit-.32)*308;
  const swing=hit>=-.4&&hit<.32;
  if(swing){
   oval(cx,474,100,14,'#110924b0');
   ctx.save();ctx.translate(cx,474);ctx.scale(-1.14,1.14);
   slashTrail('bat',hit);celAt('arsenal',foes.croc[hit<0?0:1]);ctx.restore();
  }else{
   const move=walk<1.83||hit>=.32;
   const f={kind:'croc',face:hit<.32?-1:1,hp:50,weapon:'bat',age:t,walk:cx/235,mode:move?'walk':'idle'};
   oval(cx,474,90,11,'#110924b0');enemyCel(f,cx,474,1.12,1,move?stride(cx,1.12):0);
  }
  const run=unit((t-1.65)/2.38),tx=1460-596*run+Math.max(0,smash-.4)*263;
  const pose=run<1?stride(tx,1.38):smash<-.43?0:smash<0?4:smash<.4?6:stride(tx,1.38);
  actor('rhino',tx,602,1.38,smash<.4?-1:1,t,pose);
  if(t>=.35&&t<3.66){
   slab(58,85,472,50,ink);label('LE CLAN RÉCLAME SA PART',82,109,25,gold);
  }
 }
 terrace(smash);scatter(hit,654,320,31,false);scatter(smash,626,390,21,true);
 if(gang){
  const hx=1420-645*unit((smash+.84)/1.44)+exit*397;
  const bend=smash>=.6&&exit===0;
  if(bend){
   ctx.save();ctx.translate(hx,624);ctx.scale(-1.12,1.12);celAt('arsenal',foes.hyena[3]);ctx.restore();
  }else actor('hyena',hx,624,1.12,exit?1:-1,t,stride(hx,1.12));
  if(!exit)lootBag(634,357+237*unit(smash/.48)**2,1,0);
  else lootBag(hx+31,597-57*unit(exit/.17)+Math.sin(exit*21)*6,1,.28*Math.sin(exit*10));
 }
 ctx.restore();
}
function tamoIntroPose(t){
 const b=trioBeat,sprint=Math.max(0,t-b.run);
 // The jump runs from a planted crouch to a low, heavy hop.
 // At exactly b.stomp the feet meet the ground and the impact begins.
 const approach=unit(t/b.tamoCrouch), flight=unit((t-b.tamoLeap)/(b.stomp-b.tamoLeap));
 const x=-245+350*approach+214*flight+388*sprint,z=4*flight*(1-flight)*113;
 const impact=t-b.stomp;
 let pose=0,sy=1;
 if(sprint>0||t<b.tamoCrouch)pose=stride(x,1.65);
 else if(t<b.tamoLeap)pose=8;
 else if(t<b.stomp)pose=9;
 else if(impact<.29){pose=8;sy=1-.12*Math.exp(-12*impact)}
 return {x,z,pose,sy};
}
function pursuit(t){
 ctx.drawImage(introLayers.aftermath,0,0);
 const sprint=Math.max(0,t-trioBeat.run);
 const pan=unit((t-trioBeat.leap)/(trioBeat.land-trioBeat.leap)),jump=4*pan*(1-pan)*264;
 const charge=unit((t-1.83)/1.09);
 const kx=45+896*pan+542*sprint,lx=-184+814*charge+616*sprint;const tamo=tamoIntroPose(t),tx=tamo.x;
 const stomp=t-trioBeat.stomp;
 actor('hippo',tx,557,1.65,1,t,tamo.pose,tamo.z,tamo.sy);
 if(stomp>=0&&stomp<.44){
  ctx.save();ctx.globalAlpha=1-stomp/.44;
  ellipseLine(tx,560,95+stomp*388,20+stomp*55,0,Math.PI*2,gold,8);ctx.restore();
 }
 if(pan)actor('panther',kx,564,1.68,1,t,pan<1?9:t<trioBeat.land+.2?8:sprint?stride(kx,1.68):0,jump);
 const jab=t-trioBeat.jab;
 actor('lion',lx,651,1.95,1,t,charge<1||sprint?stride(lx,1.95):jab<.12?4:jab<.29?5:0);
 if(t>=3.46&&t<7.66){
  slab(355,76,571,60,ink);label('ON REPREND LE QUARTIER',642,105,33,gold,'center');
 }
}
function drawIntro(time,pad){
 ctx.save();ctx.imageSmoothingQuality='medium';
 if(time<introCuts.mambo)panorama(time);
 else if(time<introCuts.trio)restaurant(time-introCuts.mambo);
 else if(time<introCuts.title)pursuit(time-introCuts.trio);
 else{
  ctx.drawImage(introLayers.title,0,0);
  const a=time-introCuts.title,u=unit(a/.16),r=1-u;
  for(let j=0;j<68;j++){
   const x=640+Math.cos(j*2.4)*a*(180+j*9),y=300+Math.sin(j*2.4)*a*(180+j*7)+a*a*85;
   if(x>-20&&x<W+20&&y>-20&&y<H+20)slab(x,y,6,11,j%2?red:gold,6);
  }
  ctx.drawImage(introLayers.titleLight,0,0);
  ctx.drawImage(art.title,215-r*410,14-r*482,850+r*820,567+r*548);
  if(a>.28)label('Take back the city.',640,590,39,paper,'center',7);
 }
 rect(0,0,W,43,ink);rect(0,H-43,W,43,ink);
 for(const cut of Object.values(introCuts)){
  const dist=(time-cut)/.18;
  if(Math.abs(dist)<1)slab(640-834-dist*1600,0,1520,H,ink,164);
 }
 rect(0,H-3,W*time/INTRO_DURATION,3,gold);
 ctx.restore();
}

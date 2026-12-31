'use strict';
// Le mur s'arrête à la même plinthe partout. Le sol, la perspective et les seuils
// sont dessinés en coordonnées continues, indépendamment du découpage des combats.
const sill=430,plates=new Map(),pavements=new Map();
const facade={
 four:['usines2',.05,.11,.52,.89],cast:['usines2',.58,.04,.42,.96],
 cables:['usines1',0,.02,.69,.98],pier:['acier6',.08,0,.7,1],
 ocean:['port7',.38,0,.61,.92],hangar:['quartiers3',.24,.03,.76,.97],
 etals:['quartiers0',0,.23,.62,.77],lockdock:['acier4',.16,.22,.71,.78],
 barrier:['quartiers2',.12,.02,.81,.98],tunnel:['rues3',0,.06,.47,.94],
 gallery:['citadelle1',0,.1,.325,.9]
};
function wallSource(scene){
 const [base,l=0,t=0,w=1,h=1]=facade[scene]||[scene],match=base.match(/^([a-z]+)(\d)$/);
 if(!match){const img=art[base];return [img,0,0,img.width,img.height*.609]}
 const key=match[1],img=art[key],i=Number(match[2]),wide=['acier','tour','port'].includes(key);
 const sw=key==='rail'?img.width:img.width/2,sh=img.height/(wide?4:2);
 const x=key==='rail'?0:i%2*sw,y=(key==='rail'?i:Math.floor(i/2))*sh;
 const v=wide?sh-10:sh*({usines:.592,rail:.625,citadelle:.61,rues:.617,quartiers:.616,fetes:.619}[key])-4;
 return [img,x+5+(sw-10)*l,y+5+v*t,(sw-10)*w,v*h];
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function wallPlate(scene){
 if(plates.has(scene))return plates.get(scene);
 const c=surface(W,H),p=c.getContext('2d');
 const base=surface(W,sill),baseCtx=base.getContext('2d');
 baseCtx.drawImage(...wallSource(scene),0,0,W,sill);p.drawImage(base,0,0);
 // Reflet brisé sur les dalles, estompé en profondeur et près des embrasures.
 p.save();p.translate(0,sill);p.scale(1,-1);
 for(let i=0;i<145;i++){
  const y=i*2,offset=4*Math.sin(i*21.6)+2*Math.sin(i*1.71);
  p.globalAlpha=.28*(1-y/345);
  p.drawImage(base,0,sill-3-y,1280,2,offset,-y-2,W,2);
 }
 p.restore();p.beginPath();p.rect(0,sill,W,H-sill);p.clip();p.globalCompositeOperation='destination-in';
 const mask=p.createLinearGradient(0,0,W,0);
 for(const [x,a] of [[0,0],[.085,1],[.915,1],[1,0]])mask.addColorStop(x,'rgba(0,0,0,'+a+')');
 p.fillStyle=mask;p.fillRect(0,sill,W,H-sill);
 if(plates.size>=10)plates.delete(plates.keys().next().value);
 plates.set(scene,c);return c;
}
function pavement(n){
 if(pavements.has(n))return pavements.get(n);
 const c=surface(W,H-sill),p=c.getContext('2d'),g=p.createLinearGradient(0,0,0,290);
 const [a,b]=['','352049 271646','27445c 151b33','884139 371b33','41415a 21203b','39516a 231c32','503635 201f31','433452 1d1630','482938 170e28'][n].split(' ');
 g.addColorStop(0,'#'+a);g.addColorStop(1,'#'+b);
 p.fillStyle=g;p.fillRect(0,0,W,290);
 if(n===1){
  const img=art.market;p.globalAlpha=.72;
  for(let i=0;i<2;i++){
   p.save();p.translate(i*W,0);p.scale(i?-1:1,1);
   p.drawImage(img,40,img.height*.62,img.width*.64,img.height*.29,0,0,W/2,290);p.restore();
  }
 }
 let seed=n+45;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<19600;j++){
  p.globalAlpha=rnd()*.16;p.fillStyle=j%2?'#ffcd92':'#050520';
  p.fillRect(rnd()*W,rnd()*290,n===3?rnd()*98:1+rnd()*6,1+rnd()*1.4);
 }
 if(n>=7)for(let j=0;j<70;j++){
  p.strokeStyle=j%2?'#fcc07d':'#111030';p.globalAlpha=.065;p.lineWidth=1+rnd();
  let x=rnd()*W,y=rnd()*290;p.beginPath();p.moveTo(x,y);
  for(let i=0;i<23;i++){x+=rnd()*12;y+=rnd()*13-5;p.lineTo(x,y)}
  p.stroke();
 }
 pavements.set(n,c);return c;
}
function floorLinesRaw(g){
 const n=g.chapter,x0=Math.round(g.cam);
 ctx.save();ctx.translate(x0,sill);
 if(n!==1){
  const steel=n===6||n===4||n===5,wood=n===3;
  const lines=wood?[8,27,51,82,123,173,237]:[8,48,105,182,284];
  for(const y of lines){
   rect(0,y,W,3,'#0a0a22a1');rect(0,y+3,W,1,'#ffecb359');
  }
  const pitch=steel?256:n>=7?160:128;
  for(let i=Math.floor(x0/pitch)-1;i<=(x0+W)/pitch+1;i++){
   const x=i*pitch-x0,dx=(x-640)*.43;
   if(wood){
    const j=(i+3)%6;
    poly([x,lines[j],x+4,lines[j],x+8,lines[j+1],x+4,lines[j+1]],'#180d2c99');continue;
   }
   poly([x,0,x+2,0,x+dx+4,290,x+dx,290],'#06091f91');
   poly([x+2,0,x+3,0,x+dx+6,290,x+dx+4,290],'#ffd9a32d');
   if(steel)for(const y of [16,97,190,275]){
    const r=x+dx*y/290;
    for(const d of [-11,11]){oval(r+d,y,3.8,2.9,ink);oval(r+d,y-1,2.5,1.5,'#928189')}
   }
  }
  if(n>=7)for(const y of [18,23,244,251])rect(0,y,W,2,'#d7aa699c');
  if(steel){
   rect(0,27,W,15,'#0c1022');rect(0,42,W,2,'#9891a5');
   for(let x=-x0%16;x<W;x+=16)slab(x,28,5,13,'#635875',5);
   if(n===6)for(let x=-x0%40;x<W;x+=40)slab(x,240,20,13,'#f9a4289c',10);
  }
 }else{
  for(let x=-x0%275;x<W;x+=275)slab(x,239,124,7,'#ffc16780',-3);
 }
 rect(0,0,W,6,'#09051cd4');rect(0,6,W,2,'#dfba8e94');
 ctx.restore();
}
let floorCache=null,floorKey='',floorLastCam=null;
function floorLines(g){
 const cam=Math.round(g.cam),key=g.chapter+':'+cam;
 if(key===floorKey){ctx.drawImage(floorCache,cam,sill);return}
 // A changing camera has no reusable perspective; avoid allocating a new canvas for each pixel.
 if(g.cam!==floorLastCam){floorLastCam=g.cam;floorLinesRaw(g);return}
 const original=ctx;
 try{
  floorCache??=surface(W,H-sill);ctx=floorCache.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H-sill);
  ctx.translate(-cam,-sill);floorLinesRaw(g);floorKey=key;
 }finally{ctx=original}
 ctx.drawImage(floorCache,cam,sill);
}
function metalBar(x,y,w,h,brass=false){
 const v=ctx.createLinearGradient(x,y,x+w,y);
 const colors=brass?['#361a27','#eda748','#fff0ad','#ae6437','#572333','#e69943']:['#0b0b20','#485477','#92bad1','#52617d','#191d36','#626886'];
 colors.forEach((c,i)=>v.addColorStop([0,.14,.24,.46,.86,1][i],c));
 rect(x-2,y-2,w+4,h+4,ink);rect(x,y,w,h,v);
}
function pressureValve(o){
 const off=o.broken,c=off?'#46506b':'#f13039';
 ctx.save();ctx.translate(o.x,o.y);
 for(const x of [-55,55]){
  oval(x,-3,26,8,ink);oval(x,-5,23,6,'#627496');
  metalBar(x-14,-65,28,57);metalBar(x-19,-22,38,10,true);
 }
 ctx.save();ctx.translate(-70,-50);ctx.rotate(-Math.PI/2);metalBar(0,0,31,140);
 for(const y of [14,112])metalBar(-6,y,43,12,true);ctx.restore();
 metalBar(-15,-113,30,50,true);
 oval(0,-115,24,24,ink);oval(0,-115,19,19,paper);
 ellipseLine(0,-115,14,14,-2.8,-.4,off?ice:red,4);
 poly([-2,-113,off?-12:12,-125,3,-114],ink);
 ctx.translate(0,-65);ctx.rotate(off?.54:0);
 for(const [width,col] of [[14,ink],[9,c],[3,off?'#8790ac':'#ffb04b']]){
  for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);rect(-width/2,-38,width,38,col)}
  ellipseLine(0,0,36,36,0,Math.PI*2,col,width+3);
 }
 oval(0,0,15,15,ink);oval(0,0,11,11,gold);oval(0,0,6,6,'#67203a');
 ctx.restore();
 if(!off)label('▼',o.x,o.y-159,20,ice,'center',5);
}
// Les étages défilent derrière la cabine, entre les guides et la ville.
const machineryLayers=new Map();
function machineryLayer(key,w,h,paint){
 if(machineryLayers.has(key))return machineryLayers.get(key);
 const layer=surface(w,h),original=ctx;
 try{ctx=layer.getContext('2d');paint()}finally{ctx=original}
 if(machineryLayers.size>=18)machineryLayers.delete(machineryLayers.keys().next().value);
 machineryLayers.set(key,layer);return layer;
}
function elevator(g,j,x){
 const variant=g.zones[j].scene,active=g.stage===j&&g.ride;
 const [from,to]=({liftA:[1,38],liftB:[38,80],liftC:[80,88],liftD:[88,99]})[variant];
 const u=active?unit(g.elapsed/g.ride.duration):g.stage>j?1:0;
 const q=u*u*(3-2*u),height=q*(to-from),travel=height*354;
 ctx.save();ctx.translate(x,0);ctx.beginPath();ctx.rect(0,0,W,sill);ctx.clip();
 const bg=variant==='liftD'?'gallery':variant==='liftC'?'citadelle1':variant==='liftB'?'tour1':'rues1';
 const bgLayer=machineryLayer('lift-view-'+variant,W,540,()=>{
  const [img,sx,sy,sw,sh]=wallSource(bg);
  const crop=variant==='liftB'?[.28,.65,.56]:variant==='liftC'?[.69,.31,.98]:[0,1,.8];
  ctx.drawImage(img,sx+sw*crop[0],sy,sw*crop[1],sh*crop[2],0,0,W,540);
 });
 ctx.drawImage(bgLayer,0,Math.round(-108+108*q));
 rect(0,0,W,sill,'#12123c75');
 for(let i=0;i<5;i++){
  const y=(i*157+travel*.17)%785-157;
  rect(0,y,W,9,'#171838a1');rect(0,y+8,W,2,'#57dfff71');
 }
 const guides=machineryLayer('lift-guides',W,sill,()=>{for(const a of [103,324,925,1150])metalBar(a,0,19,sill)});
 ctx.drawImage(guides,0,0);
 // Identical structures scroll as sprites; floor numbers remain live.
 const bridge=machineryLayer('lift-bridge',W,154,()=>{
  const y=98;
  for(let r=0;r<W;r+=96)metalBar(r,y-92,5,90);
  for(const h of [-94,-57,-14]){rect(0,y+h,W,9,ink);rect(0,y+h,W,3,'#ecbe63')}
  rect(0,y,W,54,ink);rect(0,y+3,W,6,'#838fb1');rect(0,y+14,W,26,'#333458');
  for(const a of [215,960]){rect(a,y-84,104,75,ink);rect(a+6,y-78,92,63,'#34385c')}
  for(let r=10;r<W;r+=138)rect(r,y+18,84,5,'#ffd978');
 });
 for(let i=Math.floor(height)-1;i<=Math.ceil(height)+1;i++){
  const y=380+travel-i*354;if(y< -51||y>575)continue;
  ctx.drawImage(bridge,0,Math.round(y-98));
  for(const a of [215,960])label(String(from+i).padStart(2,'0'),a+52,y-47,40,paper,'center');
 }
 const brass=variant!=='liftA';
 const frame=machineryLayer('lift-frame-'+brass,W,sill,()=>{
 for(const side of [0,1]){
  ctx.save();if(side){ctx.translate(W,0);ctx.scale(-1,1)}
  metalBar(34,0,54,sill,brass);
  for(let i=0;i<6;i++)metalBar(27,i*86,68,16,brass);
  for(const [w,col] of [[35,ink],[23,brass?'#ab683d':'#67718f'],[6,'#ffe396']]){
   poly([80,20,80+w,20,320+w,399,320,399],col);
  }
  ctx.restore();
 }
 for(let r=0;r<W;r+=160)metalBar(r,330,13,100,true);
 for(const y of [326,379,414]){
  rect(0,y,W,18,ink);rect(0,y+2,W,8,brass?'#a56b44':'#525978');rect(0,y+2,W,3,'#ffcb71');
 }
 });
 ctx.drawImage(frame,0,0);
 const col=u===1?ice:gold;
 slab(503,104,262,62,ink);slab(507,108,254,54,'#2c2641');
 label((u===1?'PALIER   ':u?'▲   ':'DÉPART   ')+Math.floor(from+height),640,135,27,col,'center');
 for(const a of [475,789]){oval(a,134,9,9,col);glow(a,134,39,col+'8a')}
 ctx.restore();
}
function deck(g,j){
 const ride=g.stage===j&&g.ride;
 const door=ride?unit(Math.min(g.elapsed,ride.duration-g.elapsed)/.58):0;
 const freight=g.zones[j].scene==='liftA',trim=freight?'#ffae28':'#f8c677';
 ctx.save();ctx.translate(j*W,0);
 const floor=machineryLayer('lift-deck-'+freight,W,H-sill+1,()=>{
 ctx.translate(0,-429);
 const steel=ctx.createLinearGradient(0,429,0,720);
 steel.addColorStop(0,freight?'#4b566c':'#584254');steel.addColorStop(.4,'#27243e');steel.addColorStop(1,'#111328');
 rect(0,429,W,291,steel);
 ctx.globalAlpha=.38;ctx.drawImage(pavement(freight?5:7),0,430);ctx.globalAlpha=1;
 for(let i=0;i<8;i++){
  const y=438+i*23+i*i*1.74;
  rect(0,y,W,3,ink);rect(0,y+3,W,1,'#c7cfe366');
  for(let a=1;a<6;a++){
   const x=640+(a-3)*(154+i*13);
   poly([x,y,x+2,y,x+2+(a-3)*13,y+25+i*3.48,x+(a-3)*13,y+25+i*3.48],ink);
   for(const offset of [-9,9]){oval(x+offset,y+9,3,2.4,ink);oval(x+offset,y+8,2,1,'#fff0c790')}
  }
 }
 for(const y of [439,667]){
  rect(0,y,W,22,ink);
  for(let i=0;i<32;i++)slab(i*40,y+3,18,16,trim+'d6',13);
 }
 for(const side of [0,1]){
  ctx.save();if(side){ctx.translate(W,0);ctx.scale(-1,1)}
  poly([0,429,45,429,20,720,0,720],ink);
  poly([4,429,24,429,10,720,4,720],trim);
  ctx.restore();
 }
 });
 ctx.drawImage(floor,0,429);
 for(const side of [0,1]){
  ctx.save();if(side){ctx.translate(W,0);ctx.scale(-1,1)}
  // Portillons latéraux coulissants, relevés avant l'ouverture du passage.
  if(door){
   ctx.save();ctx.translate(0,426*(door-1));
   for(let v=0;v<7;v++){
    const y=v*62;
    poly([0,y,114,y+54,114,y+62,0,y+8],'#ddae63');
    poly([114,y,0,y+54,0,y+62,114,y+8],'#764336');
   }
   metalBar(101,0,17,430,!freight);ctx.restore();
  }
  ctx.restore();
 }
 ctx.restore();
}
function pipes(x,y,len){
 ctx.save();ctx.translate(x,y);ctx.rotate(-Math.PI/2);
 metalBar(0,0,29,len);
 for(let a=32;a<len-22;a+=173)metalBar(-6,a,41,20,true);ctx.restore();
}
function architectureRaw(g,j){
 const {scene}=g.zones[j],t=g.time;
 ctx.save();ctx.translate(j*W,0);
 if(scene==='citadelle2'||scene==='gallery'){
  // Galerie vitrée. La neige reste du côté extérieur, même en travelling.
  if(scene==='citadelle2')for(let i=0;i<82;i++){
   const x=(i*127+t*39)%1280,y=(i*67+t*82)%424;
   oval(x,y,1.9,1.9,'#fffcffe0');
  }
  for(let i=0;i<4;i++){
   const x=320*i;
   poly([x,200,x+148,0,x+219,0,x,324],'#b0eaff16');
   metalBar(x-9,0,18,430,true);
   if(scene==='gallery'){
    const [sheet,boxes]=crew[['black','brown','grizzly','polar'][i]];
    const [a,b,p]=boxes[2];
    metalBar(x+54,85,212,267,true);rect(x+64,96,192,245,'#371837');
    ctx.drawImage(art[sheet],p-124,a,248,b-a, x+66,107,188,229);
    metalBar(x+105,344,110,15,true);
   }
  }
  rect(0,379,W,51,'#171532');rect(0,377,W,6,'#dea04d');rect(0,405,W,3,'#905537');
 }
 if(scene==='tunnel'){
  for(const y of [63,114,373,409])pipes(0,y,W);
  for(const x of [259,592,923]){
   oval(x,223,105,105,ink);oval(x,223,96,96,'#3f5470');oval(x,223,89,89,ink);

  }
 }
 if(['lockdock','barrier','cables','hangar'].includes(scene)){
  for(const x of [120,1110])metalBar(x,0,52,425,true);
  pipes(0,61,W);
  if(scene==='lockdock'){
   for(const side of [-1,1])for(let i=-16;i<=16;i++){
    const x=640+i*28,y=228+side*i*9;
    ctx.save();ctx.translate(x,y);ctx.rotate(side*.31);
    for(const [w,c] of [[11,ink],[6,'#a4a8ba'],[2,paper]])ellipseLine(0,0,23,i%2?5:11,0,Math.PI*2,c,w);
    ctx.restore();
   }
   ellipseLine(640,214,44,55,Math.PI,Math.PI*2,ink,23);
   ellipseLine(640,214,44,55,Math.PI,Math.PI*2,'#d9b786',13);
   rect(564,207,152,116,ink);metalBar(570,213,140,104,true);
   oval(640,252,16,16,ink);poly([635,253,645,253,653,292,627,292],ink);
  }else if(scene==='barrier'){
   const dy=0;
   for(const a of [182,989]){metalBar(a,246+dy,76,176);glow(a+38,252+dy,64,'#ff3455ac');oval(a+38,244+dy,18,15,red)}
   rect(218,284+dy,800,48,ink);rect(221,289+dy,794,38,'#dcd5b8');
   for(let i=0;i<12;i++)slab(226+i*65,289+dy,33,38,'#db3d42',26);
  }else if(scene==='cables'){
   for(let i=0;i<9;i++){
    const u=i*144;rect(u,0,8,210,ink);rect(u+3,0,2,210,'#ac91a4');
    oval(u+4,209,21,21,ink);oval(u+4,209,14,14,gold);
    ellipseLine(u+4,242,14,16,-1.7,3,'#ebac38',9);
   }
  }else{slab(401,59,465,92,ink);label('DUMAR',640,104,59,gold,'center')}
 }
 if(scene==='cast'||scene==='four'||scene==='usines2'){
  glow(scene==='cast'?445:670,380,340,'#ff6c185f');
  for(let i=0;i<42;i++){
   const u=(i*79+t*122)%390;oval((i*149+Math.sin(t+i)*23+20)%W,416-u,2,3,'#ffbc63b8');
  }
 }
 if(scene==='ocean'||scene==='pier'){
  for(let u=0;u<W;u+=144)metalBar(u,308,13,121);
  pipes(0,328,W);
  for(const u of [230,911]){
   ellipseLine(u,339,52,52,0,Math.PI*2,ink,30);ellipseLine(u,339,52,52,0,Math.PI*2,'#de4c38',22);
   for(let i=0;i<4;i++)ellipseLine(u,339,52,52,i*1.57-.19,i*1.57+.19,paper,22);
  }
 }
 if(scene==='acier2'||scene==='tour6'){
  for(let i=0;i<4;i++)glow(103+332*i,240,92,'#47eaff33');
 }
 ctx.restore();
}
function architecture(g,j){
 const {scene}=g.zones[j];
 if(['citadelle2','cast','four','usines2'].includes(scene)){architectureRaw(g,j);return}
 if(!['gallery','tunnel','lockdock','barrier','cables','hangar','ocean','pier','acier2','tour6'].includes(scene))return;
 const layer=machineryLayer('architecture-'+scene,W,sill,()=>{ctx.translate(-j*W,0);architectureRaw(g,j)});
 ctx.drawImage(layer,j*W,0);
 if(scene==='tunnel')for(const x of [259,592,923]){
  ctx.save();ctx.translate(j*W+x,223);ctx.rotate(g.time*1.6);
  for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);poly([8,-10,63,-52,84,-10,48,8,7,9],'#536879')}
  oval(0,0,24,24,'#ae533c');ctx.restore();
 }
}
// Raccords construits au premier plan des façades. Sur le quai, on passe
// sous des lanternes. Les ateliers communiquent par des travées et les étages
// par des portes vitrées, sans modifier la largeur praticable au sol.
function thresholdRaw(g,j){
 const x=j*W,chapter=g.chapter,street=chapter===1||chapter===3,tower=chapter>=7;
 const lift=[j-1,j].some(i=>g.zones[i].hazard==='^');
 const width=tower?124:street?60:j%2?70:108;
 ctx.save();ctx.translate(x,0);
 const shade=ctx.createLinearGradient(-width-104,0,width+104,0);
 for(const [a,c] of [[0,'#08062000'],[.32,'#080620a9'],[.68,'#080620a9'],[1,'#08062000']])shade.addColorStop(a,c);
 rect(-width-104,0,2*width+208,432,shade);
 oval(0,435,width+54,12,'#080618b0');
 if(street&&j%2===0){
  // Passage sur le ponton, charpente en bois et amarres.
  for(const d of [-1,1]){
   ctx.save();ctx.scale(d,1);
   metalBar(5,0,36,429,true);
   for(const y of [81,94,341,354,367,380]){rect(0,y,49,12,ink);slab(0,y+2,46,7,'#c7985d',3)}
   ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(20,59);ctx.quadraticCurveTo(180,198,386,-16);ctx.stroke();
   for(let i=0;i<8;i++){
    const a=i/8,x=20+320*a+46*a*a,y=59+278*a-353*a*a;
    poly([x,y,x+29,y+(1-a*3)*11,x+7,y+44],[ice,red,gold][(i+j)%3]);
   }
   ctx.restore();
  }
  rect(-38,121,76,108,ink);rect(-32,127,64,96,'#b36327');
  rect(-26,132,52,84,'#ffb93d');rect(-3,127,6,96,ink);glow(0,170,113,'#ffbb51a0');
 }else if(street){
  for(const side of [-1,1]){
   ctx.save();ctx.scale(side,1);ctx.strokeStyle=ink;ctx.lineWidth=5;
   ctx.beginPath();ctx.moveTo(0,50);ctx.quadraticCurveTo(139,147,345,-10);ctx.stroke();
   for(let i=0;i<8;i++){
    const a=i/8,y=50+194*a-254*a*a;
    const c=[gold,red,ice][(j+i)%3];oval(278*a+67*a*a,y+8,6,9,c);glow(278*a+67*a*a,y+8,30,c+'87');
   }
   ctx.restore();
  }
  metalBar(-29,0,58,429);metalBar(-46,365,92,65);
  for(const y of [73,224,356])metalBar(-39,y,78,12,true);
  rect(-54,112,108,97,ink);rect(-48,118,96,85,'#274065');
  label('➜',0,156,62,gold,'center');
  for(const d of [-1,1]){
   rect(d*74-5,58,10,89,ink);oval(72*d,162,28,47,ink);
   oval(72*d,162,22,40,chapter===1?'#ff8b38':red);glow(72*d,162,84,'#ff803e92');
   oval(72*d,157,8,27,'#ffe085');
  }
 }else{
  const c=tower?'#bb873e':chapter===6?'#fe9433':'#7ad8e9',b=width-24;
  rect(-width,0,2*width,430,ink);
  if(tower){
   // Vue en retrait du palier et des deux battants de la porte.
   const [img,sx,sy,sw,sh]=wallSource(lift?'gallery':j%2?'tour7':'tour0');
   ctx.drawImage(img,sx+sw*(lift?.33:.05),sy,sw*.31,sh,-b,107,2*b,306);
   rect(-b,107,2*b,306,'#130d2d68');
   for(const d of [-1,1]){
    ctx.save();ctx.scale(d,1);
    poly([b,89,b-38,134,b-38,380,b,419],'#492e3e');
    metalBar(b-39,134,6,247,true);
    poly([b-39,382,b,415,b,428,0,428,0,382],'#685465');
    for(let i=0;i<3;i++)rect(0,393+13*i,b,2,'#d8a964');
    ctx.restore();
   }
   if(lift)label('↕',0,219,62,paper,'center',7);
  }else{
   metalBar(-b,0,b*2,417);
   for(let i=0;i<7;i++)rect(-b,52*i+33,b*2,5,ink);
   for(const d of [-1,1])metalBar(d*(b-14)-9,0,18,418,true);
   if(j%2===0){
    for(let i=0;i<4;i++)metalBar(i*32-57,21,19,388,i%2);
    for(const y of [151,298])pipes(-width+6,y,width*2-12);
   }
   for(const y of j%2?[99,302,361]:[104,361]){
    rect(-width,y,2*width,25,ink);rect(-width,y+3,2*width,4,'#8190ad');
    for(let i=-width+5;i<width-23;i+=24)slab(i,y+7,11,15,'#ed9235',9);
   }
   pipes(-width-89,53,width*2+178);
  }
  for(const d of [-1,1]){
   metalBar(d*(width-11)-13,0,26,427,tower);
   metalBar(d*(width-11)-22,395,44,37,tower);
   metalBar(d*(width-11)-22,74,44,28,tower);
   glow(d*width,158,76,c+'65');
  }
  rect(-width-10,23,2*width+20,61,ink);rect(-width-8,29,2*width+16,3,c);rect(-width-8,76,2*width+16,3,c);
  label((lift?'▲  ':'')+'0'+(j+1),0,54,30,c,'center');
  if(!tower&&j%2){oval(0,177,28,29,ink);oval(0,177,22,22,c);glow(0,177,76,c+'88')}
  if(lift)for(const d of [-1,1])rect(d*(width-11)-3,105,7,268,'#85fff4');
 }
 ctx.restore();
}
const thresholdCache=new Map();
function threshold(g,j){
 const key=g.chapter+':'+j;
 let layer=thresholdCache.get(key);
 if(!layer){
  const original=ctx;
  try{
   layer=surface(880,460);ctx=layer.getContext('2d');ctx.translate(440-j*W,0);thresholdRaw(g,j);
  }finally{ctx=original}
  if(thresholdCache.size>=8)thresholdCache.delete(thresholdCache.keys().next().value);
  thresholdCache.set(key,layer);
 }
 ctx.drawImage(layer,j*W-440,0);
}
let sceneryPrewarm=false;
function warmScenery(g){
 if(sceneryPrewarm||typeof requestIdleCallback!=='function'||!['play','pause','win','title','select'].includes(g.mode))return;
 const chapter=g.chapter,zone=g.zones[Math.min(g.stage+1,g.zones.length-1)];
 const nextChapter=g.mode==='win'&&chapter<campaign.length?chapter+1:chapter;
 const nextZone=nextChapter!==chapter?campaign[nextChapter-1].zones[0]:zone;
 const needsWall=nextZone&&nextZone.hazard!=='^'&&!plates.has(nextZone.scene),needsFloor=!pavements.has(nextChapter);
 if(!needsWall&&!needsFloor)return;
 sceneryPrewarm=true;
 requestIdleCallback(deadline=>{
  sceneryPrewarm=false;
  if(deadline.timeRemaining()<7||document.hidden||game.chapter!==chapter)return;
  if(needsFloor&&!pavements.has(nextChapter))pavement(nextChapter);
  else if(needsWall&&!plates.has(nextZone.scene))wallPlate(nextZone.scene);
 });
}
// Animated practical lights are drawn after the cached environment, so the
 // backgrounds keep their performance gains. No full-screen flashing.
function ambientScenery(g){
 if(!['play','fall','win','pause','lose'].includes(g.mode))return;
 const t=g.time,street=g.chapter===1||g.chapter===3;
 const pulse=(phase,period=2.6)=>.35+.65*(.5+.5*Math.sin((t+phase)*Math.PI*2/period));
 function lamp(x,y,r,color,a){
  ctx.save();ctx.globalAlpha=a;glow(x,y,r*3.3,color+'75');oval(x,y,r,r*.75,color);
  ctx.globalAlpha=a*.72;oval(x-r*.2,y-r*.2,r*.38,r*.28,paper);ctx.restore();
 }
 for(let j=1;j<g.zones.length;j++){
  const x=j*W;if(Math.abs(x-g.cam-W/2)>W/2+400)continue;
  if(street&&j%2===0){lamp(x-13,162,9,'#ffb93d',pulse(j*.73,4.7)*.75);continue}
  if(street){
   // The bulbs already visible along the two strings gently twinkle.
   for(const d of [-1,1])for(const i of [1,3,6]){
    const a=i/8,y=50+194*a-254*a*a;
    lamp(x+d*(278*a+67*a*a),y+8,5,[ice,red,gold][(j+i)%3],pulse(i*.31+j,.9+i*.35)*.85);
   }
   continue;
  }
  const width=g.chapter>=7?124:g.chapter===2?70:j%2?70:108;
  const col=g.chapter>=7?'#ffc766':'#75e8cc';
  for(const d of [-1,1]){
   const lx=x+d*(width-21);
   rect(lx-7,47,14,14,'#140f26');rect(lx-5,49,10,10,'#3b3d51');
   lamp(lx,54,4,col,pulse(j*.37+d,.9+j*.15));
  }
 }
 for(let j=0;j<g.zones.length;j++){
  const x=j*W;if(x+W<=g.cam||x>=g.cam+W)continue;
  const scene=g.zones[j].scene;
  if(scene==='ocean'||scene==='rues1'){
   const sea=scene==='ocean';
   const [l,r,top,bottom]=sea?[142,1130,232,272]:[727,1051,265,319];
   ctx.save();ctx.beginPath();ctx.rect(x+l,top,r-l,bottom-top);ctx.clip();
   for(let i=0;i<(sea?22:14);i++){
    const y=top+((i*17.31)%(bottom-top)),u=(i*.417+t*(sea?.16:.09))%1;
    const px=x+l+u*(r-l),a=(.5+.5*Math.sin(t*2.35+i*2.19))*Math.sin(Math.PI*u);
    const len=(sea?28:17)+(i*7%34);
    ctx.globalAlpha=.11+.29*a;rect(px-len/2,y,len,1.1,'#7beeff');
    ctx.globalAlpha=.18*a;rect(px-len*.21,y+1,len*.42,1,'#f3ffff');
   }
   ctx.restore();
  }else if(scene==='fetes2'){
   // Navigation instrument lamps; the ship's helm stays fixed.
   ctx.save();ctx.globalAlpha=.35+.45*pulse(2.4,3.8);glow(x+970,294,45,'#74ffb76a');ctx.restore();
  }else if(scene==='fetes3'){
   for(const px of [427,928]){ctx.save();ctx.globalAlpha=.12+.21*pulse(px*.007,5.1);glow(x+px,71,100,'#ff74665b');ctx.restore()}
  }else if(scene==='acier7'){
   // The existing amber lanterns on the ship's bulkhead breathe gently.
   for(const px of [274,1013]){ctx.save();ctx.globalAlpha=.18+.4*pulse(px*.013,4.2);glow(x+px,144,65,'#ffbf557a');ctx.restore()}
  }else if(scene==='rues3'){
   ctx.save();ctx.globalAlpha=.3+.45*pulse(j*.7,2.4);glow(x+838,76,45,'#78e0f881');ctx.restore();
  }else if(scene==='market'){
   ctx.save();ctx.globalAlpha=.15+.32*pulse(j,4.8);glow(x+727,141,100,'#ff536d65');ctx.restore();
  }else if(scene==='barrier'){
   for(const px of [220,1027])lamp(x+px,244,12,'#ff4968',pulse(j*.5,1.8));
  }else if(['cables','lockdock','hangar'].includes(scene)){
   for(const px of [146,1136]){
    rect(x+px-10,104,20,37,'#22203a');rect(x+px-7,107,14,31,'#64667b');
    lamp(x+px,115,4,'#70ffac',pulse(j+px,.95));lamp(x+px,130,4,'#ffbc4c',pulse(px*.01,2.1));
   }
  }else if(scene==='acier2'||scene==='tour6'){
   for(let i=0;i<4;i++){const px=x+103+332*i;
    // Small status lamps on the existing illuminated panels.
    rect(px-7,234,14,12,'#17243c');lamp(px,240,4,'#61edff',pulse(j+i*.45,1.6+i*.3));
   }
  }
 }
}
// A distinct material marks the ship's bridge and the final executive office.
const specialFloors=new Map();
function specialFloor(scene){
 if(specialFloors.has(scene))return specialFloors.get(scene);
 const layer=surface(W,H-sill),original=ctx;
 try{
  ctx=layer.getContext('2d');const h=H-sill;
  if(scene==='fetes2'){
   const wood=ctx.createLinearGradient(0,0,0,h);
   wood.addColorStop(0,'#80543c');wood.addColorStop(.35,'#51313a');wood.addColorStop(1,'#21182e');
   rect(0,0,W,h,wood);
   ctx.globalAlpha=.27;ctx.drawImage(pavement(3),0,0);ctx.globalAlpha=1;
   let seed=591;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let i=0;i<2400;i++){
    const y=rnd()*h,x=rnd()*W;
    rect(x,y,9+rnd()*53,1.1,i%3?'#dda77412':'#1a112b30');
   }
   for(const [i,y] of [5,23,48,80,120,168,224,288].entries()){
    rect(0,y,W,3,'#20152b');rect(0,y+3,W,1,'#cc98666e');
    if(i)for(let x=45+(i%3)*146;x<W;x+=245)rect(x,y-((i+2)*4),2,(i+2)*4,'#352034aa');
   }
   for(const x of [0,W-15])metalBar(x,0,15,h,true);
   rect(0,0,W,7,'#2c182b');rect(0,7,W,3,'#a27948');
  }else{
   // Gold-trimmed runner, projected into the same depth plane as the fighters.
   const vertices=[422,8,858,8,1110,h,170,h];
   ctx.save();ctx.beginPath();for(let i=0;i<vertices.length;i+=2)ctx.lineTo(vertices[i],vertices[i+1]);ctx.closePath();ctx.clip();
   const velvet=ctx.createLinearGradient(0,0,0,h);velvet.addColorStop(0,'#832745');velvet.addColorStop(.57,'#64152e');velvet.addColorStop(1,'#3b142c');rect(0,0,W,h,velvet);
   ctx.globalAlpha=.09;ctx.drawImage(pavement(8),0,0);ctx.globalAlpha=1;
   for(const d of [-1,1]){
    for(const [pad,w,col] of [[5,13,'#311527'],[16,6,'#d7a564'],[27,3,'#e7c287'],[37,2,'#ac654c']]){
     const a=640+d*(218-pad),b=640+d*(470-pad);
     poly([a,8,a-d*w,8,b-d*w*1.6,h,b,h],col);
    }
    for(let i=0;i<8;i++){
     const y=21+i*i*4.6,x=640+d*(183+221*y/h),r=4+6*y/h;
     poly([x,y-r,x+d*r,y,x,y+r,x-d*r,y],'#b27b54ac');
    }
   }
   // Woven heraldic diamond, rather than a second statue or logo.
   const y=150;ellipseLine(640,y,92,34,0,Math.PI*2,'#cf985b65',2.4);
   poly([640,y-28,711,y,640,y+28,569,y],'#37182c55');
   ellipseLine(640,y,63,22,0,Math.PI*2,'#d6a56d70',2);
   ctx.restore();
  }
 }finally{ctx=original}
 specialFloors.set(scene,layer);return layer;
}
function floorDetails(g){
 for(let j=0;j<g.zones.length;j++){
  const x=j*W,scene=g.zones[j].scene;
  if(x+W<=g.cam||x>=g.cam+W||!['fetes2','fetes3'].includes(scene))continue;
  ctx.drawImage(specialFloor(scene),x,sill);
 }
}
function streets(g){
 for(let j=0;j<g.zones.length;j++){
  const x=j*W;
  if(x+W<=g.cam||x>=g.cam+W)continue;
  const zone=g.zones[j];
  ctx.drawImage(pavement(g.chapter),x,sill);
  if(zone.hazard==='^')elevator(g,j,x);
  else{
   ctx.drawImage(wallPlate(zone.scene),x,0);
   architecture(g,j);
   if(zone.scene==='fetes3'&&g.mode!=='showdown'&&(g.stage<7||g.wave===0))seatedBlizzard(x,g.time);
  }
 }
 floorLines(g);
 floorDetails(g);
 for(let j=1;j<g.zones.length;j++)if(Math.abs(j*W-g.cam-640)<1000)threshold(g,j);
 for(let j=g.stage;j<=Math.min(g.stage+1,7);j++)if(g.zones[j]?.hazard==='^'&&j*W<g.cam+W)deck(g,j);
}


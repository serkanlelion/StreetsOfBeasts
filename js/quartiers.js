'use strict';
// Cadres des planches : limites verticales de chaque pose et axe entre les semelles.
const crew={
 fox:['brigade',[[5,295,167],[8,295,493],[13,295,823],[18,296,1151],[12,296,1510]]],
 black:['brigade',[[327,599,158],[326,597,482],[325,599,817],[334,599,1144],[333,599,1537]]],
 brown:['brigade',[[628,932,152],[626,932,477],[625,931,807],[640,932,1137],[633,933,1523]]],
 flamingo:['capitaines',[[3,291,181],[3,290,492],[8,287,818],[2,248,1150],[12,288,1531]]],
 elephant:['capitaines',[[316,606,167],[315,605,483],[329,603,792],[315,603,1120],[315,605,1512]]],
 shark:['capitaines',[[633,931,170],[633,928,475],[633,929,794],[648,928,1118],[627,932,1511]]],
 tiger:['sommet',[[14,291,161],[15,290,476],[20,287,801],[27,286,1113],[22,290,1524]]],
 grizzly:['sommet',[[321,601,157],[319,601,477],[325,598,797],[329,600,1118],[324,599,1522]]],
 polar:['sommet',[[632,930,147],[630,930,469],[636,929,799],[643,931,1116],[644,930,1510]]]
};
function crewCel(kind,i,x,y,face,scale,angle,sy){
 const [sheet,boxes]=crew[kind],col=i<0?[0,0,1,1][-i-1]:i===7?4:i===6||i===5?3:2;
 const [top,bottom,axis]=boxes[col],height=types[kind].height;
 const edges=sheet==='brigade'?[0,325,640,969,1350,1672]:[0,328,630,954,1342,1672];
 const l=edges[col],w=edges[col+1]-l,h=bottom-top;
 const k=height/h*(col===3?(kind==='flamingo'?.84:.947):i===4?.93:1);
 ctx.save();ctx.translate(x,y);ctx.scale(face*scale*k,scale*sy*k);
 ctx.rotate(angle+(i===4?-.07:0));
 const draw=()=>ctx.drawImage(art[sheet],l,top,w,h,l-axis,-h,w,h);
 // Conserver le contour entier, y compris les pans du manteau.
 if(i===-2||i===-4)ctx.scale(.93,1.02);
 draw();
 ctx.restore();
}
function backdrop(scene,x){
 const key=scene.slice(0,-1),q=Number(scene.slice(-1));
 if(key==='rail'){ctx.drawImage(art.rail,1,665*q+1,1180,663,x,0,W,H);return}
 if(!Number.isInteger(q)){ctx.drawImage(art[scene],x,0,W,H);return}
 const img=art[key],w=img.width/2,h=img.height/2;
 ctx.drawImage(img,q%2*w+3,Math.floor(q/2)*h+3,w-6,h-6,x,0,W,H);
 const vault=scene==='citadelle3',forge=scene==='usines2'||scene==='usines3';
 if(!vault&&!forge)return;
 const y=forge?423:439;
 const light=ctx.createLinearGradient(0,y,0,720);
 light.addColorStop(0,vault?'#96613b':'#945040');
 light.addColorStop(.25,vault?'#523034':'#533c3b');
 light.addColorStop(1,vault?'#281826':'#29222b');
 rect(x,y,W,720-y,light);
 ctx.save();ctx.beginPath();ctx.rect(x,y,W,720-y);ctx.clip();
 ctx.lineWidth=2;ctx.strokeStyle=vault?'#bd8a57aa':'#231923';
 ctx.beginPath();
 for(let i=-6;i<=6;i++){ctx.moveTo(x+640+i*140,y);ctx.lineTo(x+640+i*270,720)}
 for(const row of [y+8,y+50,y+110,y+196]){ctx.moveTo(x,row);ctx.lineTo(x+W,row)}
 ctx.stroke();
 if(vault){
  poly([x+520,y,x+760,y,x+935,720,x+345,720],'#8b1636');
  for(const d of [-1,1])for(const a of [103,110])poly([x+640+d*a,y,x+640+d*(a+3),y,x+640+d*(a+174),720,x+640+d*(a+167),720],'#edb75c');
 }else{
  for(const row of [y+21,y+212])for(let i=0;i<32;i++)slab(x+i*41,row,22,10,'#ffc03598',10);
  for(const offset of [486,956])glow(x+offset,y,231,'#ff630857');
 }
 ctx.restore();
}
function weapon(kind,x,y,a,dir=1,k=1){
 ctx.save();ctx.translate(x,y);ctx.scale(dir*k,k);ctx.rotate(a);
 ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle=ink;
 if(kind==='bat'){
  poly([-21,-6,16,-5,89,-14,103,-10,106,0,103,10,89,14,16,5,-21,6],'#ffb757');ctx.closePath();ctx.stroke();
  poly([22,-3,93,-10,101,-6,99,-3],paper);
  for(let n=0;n<4;n++)slab(-18+n*9,-5,7,10,'#4e2241',4);
 }else if(kind==='glass'){
  poly([-18,-7,7,-7,18,-16,57,-16,60,-12,60,13,56,16,18,16,7,7,-18,7],'#25d5a5');ctx.closePath();ctx.stroke();
  rect(24,-14,21,28,paper);rect(27,-8,15,16,red);rect(-20,-8,5,16,gold);
  rect(18,-12,36,4,'#ffffffaa');
 }else{
  poly([7,-12,74,-9,59,6,36,11,7,11],'#b0e8ff');ctx.closePath();ctx.stroke();
  poly([18,0,65,-6,56,3,18,9],paper);rect(-23,-8,33,16,ink);rect(-21,-5,27,10,red);rect(6,-16,6,32,gold);
 }
 ctx.restore();
}
function prop(o){
 oval(o.x,o.y,74,12,'#1004209c');
 if(o.seal==='valve'){pressureValve(o);return}
 if(o.skin===0)ctx.drawImage(art.moto,263,540,374,335,o.x-59,o.y-104,118,106);
 else{
  ctx.save();if(o.skin===2)ctx.filter='hue-rotate(155deg)';
  ctx.drawImage(art.moto,1059,534,495,345,o.x-77,o.y-105,154,107);ctx.restore();
 }
}
function terrain(g){
 const s=g.zones[g.stage],t=g.elapsed,r=g.rider;
 if(s.hazard==='>'){
  rect(g.stage*W,550,W,99,'#0e122c99');
  for(let i=0;i<16;i++){
   const x=g.stage*W+i*80+80-(t*99)%80;
   poly([x,566,x-23,596,x,626,x+15,626,x-8,596,x+15,566],'#efbf4589');
  }
 }
 if(r&&r.age<1)danger({...r,x:g.cam+(r.face>0?0:W)});
 for(const f of g.enemies){
  if(f.mode==='signal'&&types[f.kind].twin)diagonal(f);
  else if(f.mode==='signal'&&f.dash)danger(f);
  if(f.mode==='wind'&&(f.kind==='fox'||f.weapon)){
   const d=f.face*(gear[f.weapon]?.reach||309);
   rect(f.x,f.y-36,d,72,'#ff497250');rect(f.x,f.y+35,d,3,red);
  }
 }
 for(const o of g.traps){
  const {x,y,rx,ry,age,wait,kind}=o;
  if(kind==='vapeur'){steamTrap(o,false);continue}
  const c=kind==='gel'?ice:gold;
  oval(x,y,rx,ry,o.fired?'#ffffff66':'#e8063c80');
  ellipseLine(x,y,rx,ry,0,Math.PI*2,red,4);
  ellipseLine(x,y,rx,ry,-1.57,-1.57+6.283*clamp(age/wait,0,1),c,6);
  if(o.fired){
   ctx.save();ctx.globalAlpha=clamp(1-(age-wait)*2.5,0,1);
   for(let i=-4;i<=4;i++){
    const dx=x+i*rx/5;
    poly([dx-23,y,dx+i*9,y-(70+Math.cos(i*13.7)*27)*(1+2*(age-wait)),dx+22,y],c);
   }
   ctx.restore();
  }else label('!',x,y,34,paper,'center',5);
 }
}
// The old generic white spikes looked like another ground hit. Steam
 // has a rising, expanding plume, a readable pre-warning and a foreground pass.
function steamTrap(o,front){
 const {x,y,rx,ry,age,wait,fired}=o;
 if(!fired){
  if(front)return;
  oval(x,y,rx,ry,'#ec563a42');ellipseLine(x,y,rx,ry,0,Math.PI*2,'#ffb354',4);
  ellipseLine(x,y,rx,ry,-1.57,-1.57+6.283*clamp(age/wait,0,1),paper,6);
  for(let i=0;i<5;i++){
   const px=x+(i-2)*rx*.27;
   ctx.save();ctx.globalAlpha=.35+age/wait*.4;
   oval(px,y+9,13,5,'#402334');oval(px,y-12-5*Math.sin(age*12+i),8,18,'#d7e9ef');ctx.restore();
  }
  label('VAPEUR !',x,y-61,20,gold,'center',5);return;
 }
 const u=clamp((age-wait)/.4,0,1),rise=Math.min(1,.32+u*3.1),fade=1-u*.8;
 ctx.save();
 if(!front){
  oval(x,y,rx,ry,'#ffd3a45e');
  for(let i=0;i<5;i++){
   const px=x+(i-2)*rx*.3;
   ctx.globalAlpha=fade*.88;
   poly([px-11,y+7,px-25,y-108*rise,px-19,y-190*rise,px+25,y-202*rise,px+31,y-72*rise,px+11,y+7],'#d6ecf1');
   for(let j=0;j<4;j++){
    const v=j/3,dx=Math.sin(i*3+j*2+u*9)*14*v;
    ctx.globalAlpha=fade*(.78-v*.19);
    oval(px+dx,y-(34+j*42)*rise,15+v*20,24+v*18,'#f1faf9');
   }
  }
 }else{
  // Layer a translucent white mist in front of fighters, not opaque spikes.
  for(let i=0;i<8;i++){
   const v=i/7,px=x+Math.sin(i*2.9+u*5)*(rx*.78);
   ctx.globalAlpha=fade*(.25+v*.14);
   oval(px,y-(22+v*175)*rise,16+v*23,18+v*31,'#eefbff');
  }
  ctx.globalAlpha=fade*.4;oval(x,y-8,rx*.83,24,'#d6ecf1');
 }
 ctx.restore();
}
function bike(o){
 ctx.save();ctx.translate(o.x,o.y);ctx.scale(o.face,1);
 oval(0,0,126,17,'#100527bb');glow(107,-84,93,'#fff64b80');
 for(let i=0;i<5;i++)slab(-216+15*i,-27-i*23,128,3,'#ffcb6fba');
 const high=o.age>2.2;
 ctx.drawImage(art.moto,high?1009:153,3,616,483,-127,-193+Math.cos(o.age*33)*2,254,196);
 ctx.restore();
}
function outcome(g){
 if(g.mode==='ending')return drawEpilogue(g);
 const u=Math.min(1,g.time/6);
 ctx.save();ctx.scale(1+u*.06,1+u*.06);ctx.translate(-32*u,-23*u);
 backdrop('citadelle3',0);
 rect(0,0,W,H,'#18092855');
 ctx.restore();
 rect(0,0,W,136,'#0c0727ed');rect(0,365,W,355,'#0c0727ec');
 label('LE DERNIER CHOIX',640,69,55,gold,'center');
 label('Le coffre se verrouille. Il reste le temps de sortir une seule chose.',640,407,25,paper,'center');
 label('Le registre identifie les complices de Blizzard. La caisse contient la recette de Mambo.',640,452,21,ice,'center');
 label('◀     CHOISIR     ▶          •          VALIDER',640,641,18,paper,'center');
}


'use strict';
// Origine entre les appuis, point de prise mesuré dans le repère du dessin.
// Le miroir et la perspective s'appliquent une seule fois à l'ensemble.
function celAt(sheet,[l,t,r,b,pivot,height,hx,hy]){
 const s=height/(b-t);
 ctx.drawImage(art[sheet],l,t,r-l,b-t,(l-pivot)*s,-height,(r-l)*s,height);
 return [(hx-pivot)*s,(hy-b)*s];
}
const hurtGrip={lion:[56,-101,-.7],panther:[57,-99,-.7],hippo:[82,-111,-.7]};
const aerial={
 lion:[[37,20,269,344,154,201],[370,24,723,343,478,197],
 [772,12,1012,341,885,202,826,53],[1110,39,1421,346,1192,189,1376,258]],
 panther:[[41,376,263,702,151,192],[367,400,713,701,480,181],
 [769,370,990,705,884,198,828,403],[1102,409,1402,705,1184,177,1367,600]],
 hippo:[[22,719,268,1068,150,224],[339,739,713,1068,473,212],
 [751,719,1021,1068,879,230,819,758],[1082,764,1432,1068,1185,214,1388,977]]
};
function soaring(f,x,y,k){
 const id=f.airTool||f.weapon,d=f.airTool?f.age-f.contact:-1;
 const swing=id==='bat'&&(!f.airTool||!f.airThrow);
 ctx.save();ctx.translate(x,y);ctx.scale(k*f.face,k);
 const follow=d>=0;
 if(follow&&!f.airThrow){
  ctx.save();ctx.translate(0,51);slashTrail(id,d);ctx.restore();
 }
 if(follow&&d>.16&&!f.weapon){
  sprite(f.profile.skin,9,0,0);
 }else{
  const col=(swing?0:2)+(follow?1:0);
  const [gx,gy]=celAt('voltige',aerial[f.profile.skin][col]);
  // Le dernier coup consomme l'objet côté moteur dès le contact. Conserver
  // le dessin à l'impact, mais jamais un double de l'objet lancé.
  const contact=follow&&!f.airThrow&&d<(id==='glass'?.035:.09);
  if(!swing&&(f.weapon||contact))drawGrip(id,gx,gy,follow?(id==='glass'?.64:.23):id==='knife'?-.48:-2.2+Math.min(.5,f.age*1.6),1,f.profile.skin);
 }
 ctx.restore();return true;
}
const foes={
 croc:[[33,41,247,284,148,204],[333,59,633,284,429,197],[657,32,853,284,747,212,726,60],[949,113,1208,284,1053,154,1176,258]],
 hyena:[[46,335,223,601,139,193],[333,357,624,601,428,179],[663,333,849,601,751,196,730,363],[953,409,1206,601,1053,138,1174,569]],
 black:[[43,635,263,912,147,224],[314,672,636,912,432,202],[643,642,863,912,751,225,728,670],[940,715,1222,912,1054,169,1181,885]],
 brown:[[29,947,263,1244,147,253],[311,992,644,1244,431,221],[641,948,878,1244,752,254,722,986],[932,1024,1226,1244,1054,188,1188,1205]]
};
// Garde, quatre appuis, extension et recul. Distances relatives aux pieds.
const fists={
 croc:[[51,116],[43,114],[43,114],[44,114],[45,114],[103,120],[62,102]],
 hyena:[[36,101],[25,100],[24,100],[25,100],[23,100],[96,101],[56,84]],
 black:[[70,134],[61,123],[57,126],[61,128],[57,131],[119,132],[80,118]],
 brown:[[70,133],[65,135],[60,138],[62,137],[57,140],[119,150],[80,119]],
 fox:[[55,117],[41,98],[38,100],[45,117],[42,119]]
};
function enemyCel(f,x,y,k,sy,i){
 if(!f.hp||['held','thrown'].includes(f.mode)||f.down)return false;
 const a=f.age,wind=f.mode==='wind',strike=f.mode==='strike',walk=i<0;
 const id=strike?f.tool:f.weapon;
 const fox=f.kind==='fox';
 if(!fox&&(!id||!foes[f.kind]))return false;
 ctx.save();ctx.translate(x,y);ctx.scale(f.face*k,k*sy);
 if(fox)foxCel(f,i);
 else if(f.mode==='rest'&&f.picking&&a<.2){
  const [gx,gy]=celAt('arsenal',foes[f.kind][3]);drawGrip(id,gx,gy,-.09-a*2);
 }else{
  const d=a-contactTime(f),release=strike&&d>=0&&d<=.135;
  const ready=wind||strike&&d<0;
  if(strike&&d>=0)slashTrail(id,d);
  if(id==='bat'&&(ready||release)){
   if(wind)ctx.rotate(-.08*Math.sin(a/types[f.kind].wait*Math.PI));
   if(release)ctx.rotate(.47*Math.max(0,d-.062)*8);
   celAt('arsenal',foes[f.kind][release?1:0]);
  }else if(id==='glass'&&ready){
   const [gx,gy]=celAt('arsenal',foes[f.kind][2]);
   drawGrip(id,gx,gy,wind?-2.45+.84*a/types[f.kind].wait:-1.3);
  }else{
   if(ready)ctx.translate(-9,0);
   const frame=release?5:walk||i===7?i:0;
   sprite(f.kind,frame,0,0);
   if(f.weapon||release&&d<(id==='glass'?.035:.09)){
    const [gx,gy]=fists[f.kind][release?5:walk?-i:i===7?6:0];
    const angle=release?(id==='knife'?-.03:d*3):id==='knife'?(ready?-.9:-.2):id==='bat'?-1.05:-.78;
    drawGrip(id,gx,-gy,angle+(walk?.08*Math.sin(f.walk*12.566):0));
   }
  }
 }
 ctx.restore();return true;
}
const lashFrames=[
 [66,642,299,929,180,207,257,722],[379,642,619,929,496,208,499,661],
 [690,618,938,929,815,224,846,636],[997,661,1340,929,1124,192,1321,772],
 [1359,664,1626,929,1470,192,1601,887]
];
function foxCel(f,i){
 const a=f.age,wind=f.mode==='wind',attack=f.mode==='strike',d=a-contactTime(f);
 if(i===7){
  sprite('fox',7,0,0);
  ctx.save();ctx.translate(71,-110);ctx.rotate(.45);
  for(const [w,c] of [[13,ink],[7,'#ff2780']]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(-4,8);ctx.lineTo(15,-31);ctx.stroke()}
  ellipseLine(23,-5,13,28,0,Math.PI*2,'#ff2780',4);ctx.restore();return;
 }
 let col=wind?(a<.14?0:a<.48?1:2):attack?(a<.047?2:d<.095?3:4):f.mode==='rest'&&a<.18?4:0;
 let x,y;
 if(i<0){
  sprite('fox',i,0,0);
  const [gx,gy]=fists.fox[-i];
  x=gx+18;y=-gy-36;
  ctx.lineCap='round';
  for(const [w,c] of [[14,ink],[8,'#fb3382']]){
   ctx.beginPath();ctx.moveTo(gx+4,-gy-8);ctx.lineTo(x,y);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
  }
 }else [x,y]=celAt('griffes',lashFrames[col]);
 // Courbe en deux parties. La vague rattrape la pointe à l'instant du contact.
 let path;
 if(col===0){
  const sway=9*Math.sin(f.clock*5);
  path=[x+53,y-54,x+66,0,x+34,-9,x+9,-16,x+43,-66,x+64+sway,-25];
 }else if(col<=2){
  const u=wind?clamp((a-.14)/.55,0,1):1;
  const v=attack?a/.047:0;
  // La pointe contourne la tête par le haut, puis repart vers l'avant.
  const ex=142-373*u+170*v,ey=-91-96*u-138*Math.sin(Math.PI*u)-128*v;
  const mx=x+112-177*u+42*v,my=y-23-44*u;
  const tangent=8-64*u;
  path=[x+49,y-54,mx-tangent,my-14,mx,my,mx+tangent,my+14,
   ex+43,ey-63+64*v,ex,ey];
 }else if(col===3){
  const s=clamp(-d/.045,0,1),r=clamp((d-.04)/.055,0,1);
  path=[x+22,y-114*s+77*r,205,-113-121*s+96*r,228,-109-80*s+75*r,
   255,-104-63*s+44*r,281,-101-132*s+86*r,308-106*s-37*r,-110-146*s+101*r];
 }else{
  const p=clamp((attack?d-.095:a+.08)/.26,0,1);
  path=[x+40,0,181,-45*p,197-45*p,-15-55*p,224-53*p,-30-72*p,251-84*p,-12,276-177*p,-9];
 }
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const [w,c] of [[8,ink],[4.5,'#ff2780'],[1.6,'#ffbbdd']]){
  ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(...path.slice(0,6));ctx.bezierCurveTo(...path.slice(6));ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
 }
 oval(x,y,5,5,gold);oval(path[10],path[11],5,5,ink);oval(path[10],path[11],3,3,gold);
 if(attack&&d>=0&&d<.056){
  ctx.translate(path[10],path[11]);ctx.rotate(d*15);
  poly([-24,1,-4,-4,0,-29,5,-4,24,1,5,4,0,26,-4,5],paper);
 }
}


const twins={
 tiger:[[69,16,297,309,180,254],[356,91,620,312,488,190],[676,86,1031,310,831,191],[1032,24,1361,310,1162,248],[1370,20,1656,310,1529,250]],
 ash:[[14,320,301,612,180,254],[335,395,620,618,488,192],[666,382,1030,615,831,196],[1014,320,1361,615,1162,254],[1362,318,1662,614,1529,251]]
};
function twinCel(kind,i,x,y,face,k,angle,sy){
 const col=i===7?4:i===4?1:i===6?2:i===5?3:i<0?[3,0,2,0][-i-1]:0;
 ctx.save();ctx.translate(x,y);ctx.scale(k*face,k*sy);ctx.rotate(angle);
 if(kind==='ash'&&(col===2||col===3)){
  // Limite oblique entre la pointe des griffes et l'écharpe de l'autre case.
  const [,top,,b,axis,h]=twins.ash[col],s=h/(b-top),edge=col===2?660:1361;
  ctx.beginPath();
  for(const [sx,sy] of [[edge,top],[1014,top],[1014,457],[1030,475],[1030,b],[edge,b]])ctx.lineTo((sx-axis)*s,(sy-b)*s);
  ctx.closePath();ctx.clip();
 }
 celAt('griffes',twins[kind][col]);
 if(i===5||i===6){
  const dy=i===5?76:0;
  for(let n=0;n<3;n++)poly([97,-86-13*n-dy,177,-83-13*n-dy,128,-78-13*n-dy],kind==='ash'?'#65f9ffbc':'#ffb439bb');
 }
 ctx.restore();
}
function diagonal(f){
 const {x,y,dx,dy}=f.path,c=f.kind==='ash'?ice:gold,w=Math.abs(dx);
 ctx.save();ctx.translate(x,y);ctx.transform(f.face,dy/w,0,1,0,0);
 rect(0,-37,w,74,c+'32');
 for(const d of [-37,37])rect(0,d,w,3,c);
 ctx.beginPath();ctx.rect(0,-35,w,70);ctx.clip();
 for(let j=0;j<w;j+=120){
  const u=j+(f.age*210)%120;
  poly([u,-19,u+12,-19,u+33,0,u+12,19,u,19,u+21,0],c);
 }
 rect(0,27,w*clamp(f.age/f.prep,0,1),6,paper);
 ctx.restore();
}

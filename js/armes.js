'use strict';
// x0, y0, x1, semelles, pivot, hauteur. La batte et les mains sont
// encrées ensemble. Le pivot reste entre les pieds durant le transfert du poids.
const batFrames={
 lion:[[59,30,248,323,151,216],[316,45,635,323,500,206],[703,50,1079,323,786,202],[1083,75,1408,323,1181,184]],
 panther:[[65,378,268,690,159,211],[313,393,634,690,501,197],[692,404,1057,689,762,187],[1066,434,1408,689,1166,171]],
 hippo:[[27,723,268,1069,146,250],[291,733,638,1060,488,232],[669,753,1080,1064,785,225],[1029,779,1414,1064,1148,206]]
};
// Les deux dernières valeurs situent les phalanges dans la planche.
const handFrames={
 lion:[[31,89,336,340,143,173,297,309],[403,25,676,340,533,223,445,62],
  [730,63,1072,340,860,196,1035,172],[1104,89,1422,340,1222,172,1382,299]],
 panther:[[26,465,329,704,137,156,292,680],[405,377,678,704,539,210,456,412],
  [726,389,1055,704,845,191,1021,507],[1105,436,1428,704,1224,172,1392,628]],
 hippo:[[10,804,354,1063,136,188,309,1033],[393,730,673,1063,519,239,453,771],
  [696,766,1079,1064,853,219,1035,885],[1076,803,1437,1065,1201,195,1393,1022]]
};
function drawGrip(id,x,y,angle,k=1,skin=''){
 // Le manche passe derrière les doigts. Seuls le pommeau et le corps dépassent.
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(k,k);
 const shift=id==='knife'?knifeOffset(skin):0;
 // A hero's glove covers the handle, leaving the guard just beyond the fingers.
 const front=shift?shift+5:10,back=shift?18:11;
 ctx.beginPath();ctx.rect(-36,-25,36-back,50);ctx.rect(front,-25,120,50);ctx.clip();
 weapon(id,shift,0,0);ctx.restore();
}
function carried(f,x,y,k,dir=f.face,sy=1){
 const moving=f.mode==='walk',i=moving?1+Math.floor((f.walk%1)*4):0;
 const grip={
  lion:[[55,118],[44,117],[44,119],[47,118],[47,118]],
  panther:[[40,107],[44,114],[43,117],[43,116],[37,117]],
  hippo:[[69,129],[59,131],[55,132],[56,132],[53,133]]
 }[f.profile.skin][i];
 ctx.save();ctx.translate(x,y);ctx.scale(k*dir,k*sy);
 const skin=f.profile.skin,wide=skin==='hippo';
 const knife=f.weapon==='knife';
 const p=wide&&knife?[[69,139],[62,138],[54,137],[59,136],[53,138]][i]:grip;
 const a={bat:-1.23,knife:wide?-.52:skin==='panther'?-.49:-.45,glass:-1.03}[f.weapon];
 drawGrip(f.weapon,p[0],-p[1],a+(moving?.09*Math.sin(f.walk*Math.PI*4):0),1,skin);
 ctx.restore();
}
function drawToolFrame(f,id,col,angle,withTool,baked){
 const skin=f.profile.skin;
 const [l,t,r,b,axis,size,gx,gy]=(baked?batFrames:handFrames)[skin][col];
 const ratio=size/(b-t);
 ctx.save();
 // La chaussure arrière du suivi de Tamo déborde dans la case d'impact.
 if(baked&&skin==='hippo'&&(col===2||col===3)){
  const band=col===2?[[l,t],[r,t],[r,934],[1015,934],[1015,b],[l,b]]:
   [[1090,t],[r,t],[r,b],[l,b],[l,943],[1090,943]];
  ctx.beginPath();for(const [x,y] of band)ctx.lineTo((x-axis)*ratio,(y-b)*ratio);
  ctx.closePath();ctx.clip();
 }
 ctx.drawImage(baked?art.batte:art.gestes,l,t,r-l,b-t,(l-axis)*ratio,-size,(r-l)*ratio,size);
 ctx.restore();
 if(withTool&&!baked)drawGrip(id,(gx-axis)*ratio,(gy-b)*ratio,angle,1,skin);
}
function slashTrail(id,age){
 if(age<(id==='knife'?0:-.03)||age>.146)return;
 const t=clamp((age+.03)/.176,0,1);
 ctx.save();ctx.globalAlpha=.87*(1-t*t);ctx.lineCap='round';
 if(id==='bat'){
  for(const [w,c,d] of [[17,'#ff9343',0],[6,'#fff6ae',0],[3,'#fffbe7',16]]){
   ctx.beginPath();ctx.moveTo(-92+t*155,-132-d);
   ctx.bezierCurveTo(-31,-69-d,152,-54-d,219,-111+t*42-d);
   ctx.strokeStyle=c;ctx.lineWidth=w*(1-.65*t);ctx.stroke();
  }
 }else if(id==='glass'){
  ellipseLine(23,-111,139,145,-2.16+t,-.04+.75*t,'#82ffda',8);
  ellipseLine(23,-111,148,153,-1.69+t,.25+.75*t,paper,3);
 }else{
  poly([45+t*77,-114,188,-128,109,-117,168,-110],paper);
 }
 ctx.restore();
}
function armedCel(f,x,y,k,sy){
 if(f.mode==='jump'&&(f.weapon||f.airTool))return soaring(f,x,y,k);
 if(f.weapon&&['land','dodge','hurt'].includes(f.mode)){
  ctx.save();ctx.translate(x,y);ctx.scale(k*f.face,k);
  if(f.mode==='hurt'){ctx.rotate(-.11);sprite(f.profile.skin,10,0,0);drawGrip(f.weapon,...hurtGrip[f.profile.skin],1,f.profile.skin)}
  else drawToolFrame(f,f.weapon,0,-.17,true,false);
  ctx.restore();return true;
 }
 const pickup=f.mode==='pickup'&&f.weapon,throwing=f.mode==='launchItem',swing=f.mode==='swing';
 const id=swing||throwing?f.tool:f.weapon;
 if(!id||!(pickup||throwing||swing||id==='bat'&&f.mode==='idle'))return false;
 const a=f.age,hit=throwing?gear[id].release:gear[id].impact;
 ctx.save();ctx.translate(x,y);ctx.scale(f.face*k,k*(f.mode==='idle'?sy:1));
 const draw=(col,angle=0,show=!!f.weapon,baked=false)=>drawToolFrame(f,id,col,angle,show,baked);
 if(swing&&f.reverse&&a<hit)ctx.translate(-9*Math.sin(a/hit*Math.PI),0);
 if(pickup){
  // Le premier appui rapproche l'objet du gant, le deuxième le redresse.
  const [,,,b,axis,size,gx,gy]=handFrames[f.profile.skin][0];
  const ratio=size/(b-handFrames[f.profile.skin][0][1]);
  const u=1-Math.pow(1-clamp(a/.088,0,1),2);
  if(a>.156){
   if(id==='bat')draw(0,0,false,true);
   else{sprite(f.profile.skin,0,0,0);carried(f,0,0,1,1)}
   ctx.restore();return true;
  }
  draw(0,0,false);
  const x=((f.pickupDX||0)-23*f.face)*(1-u)/k+(gx-axis)*ratio*u;
  const y=((f.pickupDY||0)-16)*(1-u)/k+(gy-b)*ratio*u;
  drawGrip(id,x,y,(f.face===1?-.4:-2.74)*(1-u)-.04*u-.62*clamp((a-.08)/.12,0,1),.75+.25*u,f.profile.skin);
 }else if(!throwing&&id==='bat'){
  const col=!swing?0:a<hit?1:a<hit+.10?2:a<.35?3:0;
  if(swing)slashTrail(id,a-hit);
  if(!f.weapon&&col===0)sprite(f.profile.skin,0,0,0);
  else draw(col,0,false,true);
 }else{
  const knife=id==='knife',contact=a>=hit;
  if(!throwing)slashTrail(id,a-hit);
  if(!contact){
   if(knife&&!throwing){
    ctx.translate(-7,0);sprite(f.profile.skin,0,0,0);
    carried(f,0,0,1,1);
   }else draw(1,knife?-.4:-2.57+a/hit*.68);
  }else if(a<hit+.094)draw(2,knife?-.04:.13,!!f.weapon||!throwing&&(knife||a<hit+.035));
  else if(!knife&&a<.32)draw(3,-.05);
  else{
   sprite(f.profile.skin,0,0,0);
   if(f.weapon)carried(f,0,0,1,1);
  }
  if(!throwing&&id==='glass'&&f.fired&&!f.weapon&&a<hit+.25){
   const t=(a-hit)*4;ctx.globalAlpha=clamp(1-t,0,1);
   for(let j=0;j<9;j++){
    const dx=141+Math.cos(j*2.35)*68*t,dy=-111+Math.sin(j*2.35)*72*t+t*t*73;
    poly([dx-6,dy,dx+8,dy-9,dx+2,dy+5],j%2?ice:paper);
   }
  }
 }
 ctx.restore();return true;
}


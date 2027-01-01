'use strict';
// Carrés de découpe des poses. Chaque axe est un appui au sol, en pixels de la planche.
// gauche, haut, droite, bas, axe, taille dans le jeu.
const sheets={
 lion:[
 [46,25,284,288,139,207],[367,42,567,290,457,181],[671,36,922,286,773,201],[1008,18,1202,291,1093,214],
 [70,327,248,601,157,207],[376,330,580,600,482,208],[657,343,898,597,788,195],[978,325,1208,603,1108,206],
 [54,654,260,913,156,180],[370,642,575,912,476,209],[671,638,898,913,785,218],[965,632,1240,911,1103,223],
 [63,955,243,1222,151,199],[335,961,593,1222,436,192],[663,984,907,1224,782,171],[995,956,1217,1229,1107,214],
 [128,8,537,604,325,203],[715,7,1136,604,947,204],[56,628,572,1238,367,203],[610,624,1183,1239,988,205]],
 panther:[
 [88,22,230,299,158,195],[363,40,586,293,432,182],[690,21,877,299,774,202],[991,33,1212,299,1076,194],
 [40,336,243,607,161,188],[332,339,600,605,433,192],[653,360,889,604,769,177],[941,351,1232,598,1124,176],
 [33,715,277,909,143,134],[343,643,591,918,472,190],[654,693,929,911,775,150],[999,633,1207,921,1105,190],
 [24,960,283,1235,158,183],[384,980,546,1187,463,140],[641,980,917,1160,780,130],[1022,968,1192,1233,1101,192]],
 hippo:[
 [20,28,294,303,143,230],[321,54,620,299,439,220],[645,50,932,301,754,219],[952,49,1239,299,1068,225],
 [28,342,270,614,150,230],[333,346,606,615,475,211],[647,387,905,618,779,182],[962,331,1233,618,1100,247],
 [23,636,280,924,140,237],[326,679,606,878,467,170],[635,709,928,915,782,157],[979,682,1239,916,1100,185],
 [10,1035,308,1173,157,127],[334,1008,610,1201,470,164],[638,988,932,1224,783,219],[973,982,1224,1226,1100,226]]
};
function drawCel(skin,i,x,y,face,k,angle,sy){
 const [l,t,r,b,axis,size]=sheets[skin][i],s=k*size/(b-t);
 const image=art[i>=16?'leoRear':({lion:'leoFury',panther:'kiyaFury',hippo:'tamoFury'})[skin]];
 ctx.save();ctx.translate(x,y);ctx.scale(face*s,s*sy);ctx.rotate(angle);
 ctx.drawImage(image,l-4,t-4,r-l+8,b-t+8,l-axis-4,t-b-4,r-l+8,b-t+8);
 ctx.restore();
}
function combatPose(f){
 const a=f.age,skin=f.profile.skin,p=skin==='lion'?0:skin==='panther'?1:2;
 const cel=n=>16+n;
 switch(f.mode){
  case 'attack':{
   const [start,end]=f.profile.style.blows[f.step];
   if(a<start)return p===0?[4,22,4][f.step]:p===1?[16,16,20,20][f.step]:f.step===1?20:16;
   if(a>end*.81)return p===1?16:0;
   return cel([[0,2,3],[1,2,3,5],[1,2,3]][p][f.step]);
  }
  case 'back':{
   const [start,end]=f.profile.style.back;
   return cel(p===0?(f.backfist?(a<.04?16:a<start?18:a<.23?19:18):(a<start||a>.248?16:17)):p===1?(a<start?6:a<end*.8?7:4):(a<start?4:a<end*.81?5:4));
  }
  case 'hook':return cel(a<.055?7:a<.237?2:0);
  case 'charge':return cel(6);
  case 'jump':return f.kick?cel([13,5,12][p]):p===0?28:p===2?24:f.bounced?29:9;
  case 'dodge':if(p===1)return cel([8,12,9,11,12,8][Math.min(5,Math.floor(a*24))]);return 8;
  case 'grab':return f.pair?30:13;
  case 'wrestle':{
   if(f.tech==='body')return a<.07||a>.175&&a<.24?13:a<.175?16:18;
   if(f.tech==='scissor')return cel(a<.12?8:a<.27?14:a<.415?13:12);
   if(f.tech==='clash')return a<.3?30:31;
   if(f.tech==='swing')return cel([14,4,14,15][Math.floor(a*8/.94)%4]);
   if(f.tech==='suplex')return cel(a<.1?6:a<.31?7:13);
   return a<.12?22:a<.46?23:14;
  }
  case 'land':return [30,24,22][p];
  case 'fury':
   if(p===0)return cel(a<.094?8:a<.215?9:a<.29?10:a<.61?11:a<.74?10:15);
   if(p===1)return cel(a<.11?8:a<.92?[12,10,9,11,10,9][Math.floor((a-.11)*15)%6]:a<1.064?3:a<1.18?8:15);
   return cel(a<.16?6:a<.30?8:a<.71?9:a<.87?10:a<1.19?11:6);
  default:return null;
 }
}
function flipCel(f){
 const a=f.age;
 if(f.mode==='fury'&&f.profile.skin==='panther'&&a>=.11&&a<.92)return Math.floor((a-.11)*5)%2===1;
 if(f.mode==='dodge'&&f.profile.skin==='panther')return a>.12&&a<.212;
 if(f.mode==='wrestle'&&f.tech==='swing')return Math.cos(a*4*Math.PI/.94)<0;
 return false;
}
function ellipseLine(x,y,w,h,from,to,color,width,angle=0){
 ctx.beginPath();ctx.ellipse(x,y,w,h,angle,from,to);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function furyMeter(g,pad){
 const h=g.hero,s=h.profile.style,v=h.fury/100,c=s.color,full=v===1;
 slab(77,112,294,24,ink,9);
 slab(152,117,166,13,'#494159',5);
 if(v>0)slab(152,117,166*v,13,c,5);
 for(let i=1;i<5;i++)slab(152+33.2*i,117,2,13,ink,5);
 label('FURIE',118,125,14,full?paper:c,'center');
 if(full){
  glow(244,124,80,c+'44');
  const x=152+(g.time*162)%155;
  slab(x,117,8,13,paper,5);
 }
 label(full?'★':Math.floor(v*100)+'%',347,125,14,full?c:paper,'center');
 const announce=(hero,x,y)=>{
  const style=hero.profile.style;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.048);
  slab(-187,-26,366,60,ink,20);slab(-184,-22,361,48,style.color,18);
  label(style.name,4,3,23,ink,'center');ctx.restore();
 };
 if(!g.partner&&touchDeck.hidden){
  if(h.mode==='fury')announce(h,640,52-Math.pow(Math.max(0,1-h.age*8),3)*152);
 }else{
  const a=h.mode==='fury',b=g.partner?.hero.mode==='fury';
  const x=hero=>clamp(hero.x-g.cam,209,W-209);
  if(a)announce(h,x(h),221);
  if(b)announce(g.partner.hero,x(g.partner.hero),a&&Math.abs(x(h)-x(g.partner.hero))<395?291:221);
 }
}
function energy(g,front){
 const h=g.hero,c=h.profile.style.color,i=g.pick;
 const a=h.age,X=h.x,Y=h.y,Z=h.z||0,t=a-h.profile.style.impact;
 const tau=2*Math.PI;
 ctx.save();
 if(!front&&h.fury===100&&h.mode!=='fury'){
  glow(X,Y-Z-93,164,c+'65');
  ellipseLine(X,Y,93+4*Math.sin(g.time*7),18,0,tau,c,3);
  for(let n=0;n<16;n++){
   const k=(g.time*1.72+n*.123)%1,dx=Math.sin(n*289)*91;
   ctx.globalAlpha=1-k;slab(X+dx,Y-10-k*190,3,14,c,3);
  }
  ctx.globalAlpha=1;
 }
 if(h.mode==='charge'){
  const r=Math.min(a/.33,1);
  glow(X-72*h.face,Y-126,77*r,'#ffb300a8');
  for(let n=0;n<7;n++){
   const u=(a*3+n/7)%1,q=n*2.7;
   oval(X-h.face*72+Math.cos(q)*94*(1-u),Y-126+Math.sin(q)*80*(1-u),3,3,gold);
  }
 }
 if(h.mode==='fury'){
  const fade=clamp((h.profile.style.duration-a)*4,0,1);
  ctx.globalAlpha=fade;
  if(!front){
   rect(g.cam,0,W,H,'#0c052c7a');
   glow(X,Y-Z-86,312,c+'91');
   if(t<0){
    for(let n=0;n<13;n++){
     const rad=n*2.4,r=90+((n*.097+a*3)%1)*130;
     poly([X+Math.cos(rad)*r,Y-Z-91+Math.sin(rad)*r,X+Math.cos(rad+.038)*r,Y-Z-91+Math.sin(rad+.038)*r,X+Math.cos(rad)*(r-77),Y-Z-91+Math.sin(rad)*(r-77)],c);
    }
   }
   if(i===0&&t>-.04){
    const size=clamp((t+.04)*8,0,1)*(318+68*t);
    ctx.globalAlpha=fade*.92;ctx.drawImage(art.roar,X-size/2,Y-171-size*.86,size,size);
   }
   if(i===2&&t>=0){
    const progress=Math.min(t*6,1);
    for(let n=0;n<17;n++){
     ctx.beginPath();ctx.moveTo(X,Y);
     for(let j=1;j<=7;j++){
      const r=j*(45+13*Math.cos(n*72))*progress,rad=tau*n/17+.092*Math.cos(j*n*55);
      ctx.lineTo(X+Math.cos(rad)*r,Y+Math.sin(rad)*r*.35);
     }
     ctx.strokeStyle=ink;ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke();
    }
   }
  }
  if(i===1&&t>-.07&&a<1.096){
   if(front)ctx.globalAlpha*=.78;
   const base=front?0:Math.PI;
   for(let j=0;j<3;j++){
    const r=146+Math.sin(a*21+j)*35+j*13;
    const start=base+((a*16+j*1.8)%Math.PI)*.44;
    for(const [w,col] of [[17,'#ac20fe50'],[7,c],[2,'#fff2fb']]){
     ellipseLine(X,Y-45-j*57,r,27+j*7,start,start+1.62,col,w,Math.sin(j*3.55+a*6)*.18);
    }
   }
  }
  if(i!==1&&t>=0){
   const r=h.profile.style.range;
   for(let j=0;j<3;j++){
    const u=(t-j*.074)/.42;if(u<0||u>1)continue;
    ctx.globalAlpha=(1-u)*fade;
    const base=front?0:Math.PI,rx=r*(.23+1.05*Math.sqrt(u));
    for(const [w,col] of [[28,c+'58'],[12,c],[4,paper]])ellipseLine(X,Y-(i?12:65),rx,rx*(i?.27:.4),base,base+Math.PI,col,w);
   }
  }
  if(front&&t>=0){
   for(let n=0;n<44;n++){
    const u=t-.012*(n%11);if(u<0||u>.5)continue;
    const theta=n*2.39,dx=Math.cos(theta)*(95+u*(510+n*9)),dy=Math.sin(theta)*(62+u*269);
    const y=Y-72+dy-(i===2?u*413-925*u*u:0);
    ctx.globalAlpha=(1-u*2)*fade;
    if(i===2){
     const x=X+dx;poly([x-9,y,x-5,y-9,x+6,y-5,x+9,y+6,x-4,y+11],ink);poly([x-8,y,x-5,y-9,x+6,y-5],c);
    }else{
     const x=X+dx;
     poly([x,y,x+7,y-4,x+dx*.17,y+dy*.17],n%3?c:paper);
    }
   }
  }
 }
 ctx.restore();
}


'use strict';
// Temps de lecture distincts des gestes rapides du coffre et de la terrasse.
const finalCuts={safe:1.6,book:6.2,rate:.58,return:13.8,action:14.9};
const closingCues=[[.72,'swish'],[1.23,'pickup'],[2.26,'heavy'],[2.48,'metal']].map(([t,k])=>[t+finalCuts.safe,k]);
const scoreFilm=(book,street)=>[...closingCues,
 ...book.map(([t,k])=>[t/finalCuts.rate+finalCuts.book,k]),
 ...street.map(([t,k])=>[t+finalCuts.action,k])];
const endingSounds={
 good:scoreFilm([[.36,'swish'],[1.34,'land'],[1.86,'land'],[2.38,'land'],[2.92,'ready']],
  [[1.51,'bell'],[2.63,'jump'],[3.23,'land'],[4.1,'perfect']]),
 bad:scoreFilm([[.52,'ignite'],[1.64,'crack'],[2.64,'land']],
  [[1.4,'land'],[2.28,'land'],[3.37,'swish'],[3.58,'crash'],[3.61,'glass']])
};
function ledger(x,y,k,r){
 ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(k,k);
 rect(-86,-109,173,222,ink);rect(-79,-102,159,209,'#872139');
 rect(-70,92,149,10,'#ffc980');rect(-63,-94,135,180,'#b52f45');
 for(const h of [-77,-70,64,71])rect(-59,h,126,3,gold);
 label('REGISTRE',5,35,20,paper,'center');
 oval(4,-11,25,17,gold);
 for(let i=0;i<4;i++)oval(-23+18*i,-34-11*Math.sin(i*Math.PI/3),7,10,gold);
 ctx.restore();
}
function lockdown(t,dark){
 backdrop('citadelle3',0);rect(0,0,W,H,'#0b052683');
 const slide=unit((t-.72)/.75),fall=unit((t-1.42)/.84)**2;
 const selected=dark?851:429;
 glow(selected,337,270,'#ffb826c8');
 slab(157,439,950,54,ink,65);slab(164,438,936,33,'#945637',61);
 for(const x of [429,851])oval(x,444,131,18,'#0d0926ad');
 if(dark)ledger(429,329,1,-.09);
 else lootBag(851,350,2.03,0);
 const edge=fall*720;
 ctx.save();ctx.translate(0,edge-720);
 for(let j=0;j<12;j++){
  const y=j*60;
  rect(0,y,W,60,ink);rect(0,y,W,53,'#262044');rect(0,y,W,5,'#474060');
  for(const x of [165,1095])oval(x,y+26,7,7,'#645675');
 }
 rect(0,699,W,21,red);
 const lock=unit((t-2.26)/.22);
 for(const d of [-1,1]){
  const x=640+d*(129+560*(1-lock));
  slab(x-130,306,260,94,ink);slab(x-125,312,250,81,'#a73145');
  for(let n=0;n<5;n++)slab(x-112+n*46,318,27,69,ink,24);
 }
 ctx.restore();
 if(slide<1){
  const x=selected+(640-selected)*slide,y=329+930*slide*slide-393*slide,k=1+slide*2;
  if(dark)lootBag(x,y+21,k*2.03,-slide*.54);
  else ledger(x,y,k,-.09+slide*.49);
 }
 if(t>2.48){glow(640,350,253,'#ff315577');label('VERROUILLÉ',640,351,45,paper,'center',11)}
}
function accounts(t,dark){
 backdrop(dark?'citadelle3':'rues1',0);rect(0,0,W,H,'#0d0725bb');
 if(dark){
  const burn=unit((t-.52)/2.02),y=490-burn*329;
  glow(640,438,425,'#ff4400a8');
  ctx.save();ctx.beginPath();ctx.rect(300,120,680,Math.max(0,y-120));ctx.clip();
  ledger(640,316,1.45,.11);ctx.restore();
  if(burn>0){
   ctx.save();ctx.globalAlpha=1-unit(t-2.45);
   for(let i=0;i<28;i++){
    const x=489+11*i,h=(63+51*Math.cos(i*27+t*12))*unit(burn*5);
    poly([x-15,y+22,x+18*Math.sin(t*5+i),y-h,x+15,y+22],'#fe4e26');
    poly([x-9,y+22,x,y-h*.51,x+10,y+22],gold);
    const a=(i*.39+t*.7)%1;
    slab(x+47*Math.sin(i+3*a),y-a*240,5,11,gold);
   }
   ctx.restore();
  }
  const drop=unit((t-2.1)/.54);
  if(drop){oval(640,515,126,16,ink);lootBag(640,421-590*(1-drop*drop),2.18,.4*(1-drop))}
 }else{
  const open=unit((t-.3)/.64);
  ctx.save();ctx.translate(640,324);ctx.rotate(-.05);ctx.scale(1.13,1.13);
  rect(-309,-163,618,326,ink);rect(-303,-157,606,314,'#941e42');
  for(const s of [-1,1])rect(s*149-144,-147,288,294,paper);
  label('SAN BARLO',-260,-102,26,ink);label('COMPTE DU CLAN',27,-101,23,ink);
  for(let i=0;i<3;i++){
   const y=-35+64*i,p=unit((t-1.34-.52*i)/.15);
   rect(-268,y+29,528,2,'#ca987a');
   label(['Chez Mambo','Marché du port','Atelier du quai'][i],-260,y,21,ink);
   label(['3 800','6 200','2 500'][i],30,y,22,ink);
   if(p){
    ctx.save();ctx.translate(183,y);ctx.rotate(-.12);ctx.scale(2-p,2-p);ctx.globalAlpha=p;
    rect(-70,-18,140,36,'#017b67');label('RESTITUÉ',0,0,20,paper,'center');ctx.restore();
   }
  }
  if(open<1){
   ctx.scale(Math.cos(Math.PI*open),1);
   rect(0,-148,292,296,'#ffd883');
   for(let i=0;i<9;i++)rect(22,-115+i*28,230-i%3*17,4,'#cf8460');
  }
  ctx.restore();
 }
}
function homecoming(g,t){
 const dark=g.dark,hit=t-3.58;
 backdrop('market',0);
 const ids=[g.pick,...(g.duo?[g.p2]:[])];
 if(dark){
  rect(0,0,W,H,'#10082885');
  for(let n=0;n<90;n++){
   const x=(n*197+1930-92*t%1350)%1350,y=(n*173+t*580)%720;
   poly([x,y,x+2,y,x-5,y+24],'#9cdcff7d');
  }
  ids.forEach((id,i)=>{
   const d=unit(t/1.94)*370;
   actor(roster[id].skin,355-i*203-370+d,512+i*66,1.27,1,t,d<370?stride(d,1.27):0);
  });
  const a=unit(t/2.5),b=unit((t-.4)/2.61),swing=hit>-.26&&hit<.24;
  actor('black',1420-353*a,496,1.42,-1,t,a<1?stride(a*353,1.42):0);
  if(hit>0){rect(0,0,W,H,'#12062448');glow(607,425,180,'#ff382544')}
  ctx.save();ctx.translate(162,55);ctx.scale(.8,.8);
  terrace(hit);scatter(hit,582,459,24,false);ctx.restore();
  actor('brown',1465-b*645,588,1.5,-1,t,b<1?stride(b*645,1.5):swing?hit<0?4:6:0);
  if(hit>=0&&hit<.14)rect(0,0,W,H,'#ffbd7877');
 }else{
  glow(772,197,398,'#ffd34c52');
  if(t>1.51){
   const q=unit((t-1.51)*4);
   ctx.save();ctx.translate(330,160-60*(1-q));ctx.rotate(.16*Math.sin((t-1.51)*8)*Math.exp(1.51-t));
   for(const x of [-77,77])rect(x,-113,5,85,ink);
   slab(-106,-34,205,68,ink);slab(-102,-30,197,60,ice);label('OUVERT',0,0,34,ink,'center');ctx.restore();
  }
  for(const i of [0,1,2])if(!ids.includes(i))ids.push(i);
  for(const i of [1,2,0]){
   const x=[635,279,1001][i],s=[1.54,1.36,1.34][i],q=unit((t-.12*i)/(2.41-.19*i)),dx=(i===2?-1:1)*(i===0?810:480);
   const jump=unit((t-2.63)/.60);
   actor(roster[ids[i]].skin,x-dx*(1-q),i?513:585,s,i===2?-1:1,t,q<1?stride(dx*q,s):!i&&jump>0&&jump<1?9:0,i?0:4*jump*(1-jump)*99);
  }
  if(t>2.3)for(let i=0;i<127;i++){
   const a=t-2.3,x=i*193%1280+32*Math.sin(i+2*a),y=((i*97)%750+a*216)%750;
   if(y<a*234)slab(x,y,6,12,[ice,gold,red][i%3],7*Math.sin(i+4*a));
  }
 }
}
function drawEpilogue(g){
 const t=g.time,d=g.dark;
 ctx.save();
 if(t<finalCuts.book)lockdown(t-finalCuts.safe,d);
 else if(t<finalCuts.return)accounts((t-finalCuts.book)*finalCuts.rate,d);
 else homecoming(g,t-finalCuts.action);
 rect(0,0,W,52,ink);rect(0,594,W,126,ink);
 const phase=t<finalCuts.book?0:t<finalCuts.return?1:t<END_DURATION?2:3;
 const lines=d?[
  ['LA CAISSE','La recette de Mambo passe de justesse.'],
  ['LE REGISTRE BRÛLE','Mambo récupère son argent. Les complices de Blizzard restent libres.'],
  ['UN MOIS PLUS TARD','Les ours reviennent réclamer leur part.'],
  ['LE PRIX DU SILENCE','À San Barlo, le racket recommence.']
 ]:[
  ['LE REGISTRE','Les comptes secrets de Blizzard sortent du coffre.'],
  ['LES PREUVES','Le registre démasque les complices. La ville rembourse les commerçants.'],
  ['LE SOIR MÊME','Chez Mambo rouvre ses portes. Tout San Barlo est invité.'],
  ['SAN BARLO LIBRE','Les huit quartiers sont libérés.']
 ];
 label(lines[phase][0],640,26,27,d?red:gold,'center');
 label(lines[phase][1],640,631,25,paper,'center');
 if(phase<3)rect(0,716,W*unit(t/END_DURATION),4,d?red:gold);
 else label('FIN     •     '+g.score+' POINTS',640,685,22,gold,'center');
 for(const cut of [finalCuts.book,finalCuts.return]){
  const a=(t-cut)/.18;
  if(Math.abs(a)<1)slab(640-840-a*1620,0,1510,H,ink,168);
 }
 ctx.restore();
}

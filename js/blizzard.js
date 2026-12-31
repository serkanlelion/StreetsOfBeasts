'use strict';
// L'horloge de jeu reste en suspens jusqu'au coup de cloche.
function office(g){
 ctx.save();ctx.translate(-g.cam,0);scenery(g);ctx.restore();
}
function alarmConsole(t){
 const hit=t-showdownCuts.trigger,pressed=unit(hit/.06);
 const active=hit>=0;
 ctx.save();ctx.translate(411,554);
 oval(0,0,124,18,'#07061dbb');
 metalBar(-68,-209,136,208);metalBar(-84,-29,168,31,true);
 rect(-58,-174,116,132,ink);
 for(let i=0;i<5;i++)slab(-44,-156+20*i,85,9,'#514562');
 metalBar(-102,-277,204,120,true);
 rect(-93,-270,186,103,ink);
 label('ARCHIVES',0,-242,24,paper,'center');
 for(let i=0;i<6;i++)rect(-71+24*i,-215,20,19,active?red:ice);
 metalBar(99,-275,23,85);
 metalBar(121,-258,27-pressed*18,53,true);
 const x=151-pressed*18;
 rect(x-9,-272,28,83,ink);rect(x-5,-268,20,75,'#b41439');rect(x+3,-266,10,69,'#ff6162');
 glow(x,-233,active?135:57,active?'#ff1b4499':'#ff383b65');
 ctx.restore();
}
// Le plateau du bureau passe devant l'ours jusqu'au dernier pas de côté.
function behindDesk(x,y,k,face,t,pose,sy=1){
 ctx.save();ctx.beginPath();
 ctx.rect(0,0,W,340);ctx.rect(922,340,W-922,H-340);ctx.clip();
 sprite('polar',pose,x,y,face,k,0,sy*(pose?1:1+.014*Math.sin(t*4.2)));
 ctx.restore();
}
function seatedBlizzard(x,t){
 ctx.save();ctx.translate(x,0);
 behindDesk(644,456,.69,-1,t,0);ctx.restore();
}
function guardExit(g,t){
 const u=unit((t-.3)/2.8);
 for(const h of g.team){
  if(!h.hp)continue;
  const x=h.fromSeatX-g.cam,y=h.fromSeatY;
  const dx=(h.two?290:461)-x,dy=(h.two?607:546)-y;
  const d=Math.hypot(dx,dy),p=Math.min(1,u*950/Math.max(1,d));
  const moving=p>0&&p<1;
  const f={...h,x:x+dx*p,y:y+dy*p,face:moving&&dx<0?-1:1,
   mode:moving?'walk':'idle',walk:d*p/218,clock:h.clock+t};
  oval(f.x,f.y-3,78,13,'#0c042bac');paintFighter(f);
 }
}
function order(g,t){
 const hit=t-showdownCuts.trigger,jolt=Math.max(0,1-Math.abs(hit)*5);
 const zoom=1+.64*(1-unit((t-2.1)/3.3));
 ctx.save();ctx.translate(640,314+8*jolt*Math.sin(t*143));
 ctx.scale(zoom,zoom);ctx.translate(-640,-314);
 office(g);
 if(t<1.24)seatedBlizzard(0,t);
 else if(t<3.01){
  const lean=unit((t-1.24)/.48),up=unit((t-1.72)/1.07);
  const rise=up*up*(3-2*up);
  behindDesk(644-13*lean+13*rise,456+9*lean-58*rise,.69+.052*rise,
   -1,t,0,1-.045*lean+.045*rise);
 }else if(t<5.24){
  const d=373*unit((t-3.01)/2.23);
  behindDesk(644+d,407+.04*d,.742,1,t,stride(d,.742));
 }else{
  const p=unit((t-5.24)/1.65),x=1017+29*Math.sin(Math.PI*p)-2*p;
  const y=422+p*130,k=.742+.258*p;
  const pose=p<1?stride(p*245,k):hit<-.36?0:hit<-.065?4:hit<.38?6:0;
  actor('polar',x,y,k,-1,t,pose);
 }
 if(t>5.32){
  ctx.save();ctx.beginPath();ctx.rect(495,0,372,554);ctx.clip();
  ctx.translate(399,551+290*(1-unit((t-5.32)/.86)));ctx.scale(.77,.77);ctx.translate(0,-554);
  alarmConsole(t);ctx.restore();
 }
 if(hit>=0){
  glow(813,375,136,'#ff3d30a9');
  if(hit<.27)for(let i=0;i<17;i++){
   const a=i*2.4,r=hit*(298+i*28);
   slab(810+Math.cos(a)*r,366+Math.sin(a)*r,5,12,gold,9*Math.sin(a));
  }
  rect(0,0,W,H,'#ff1c3725');
 }
 guardExit(g,t);ctx.restore();
}
function vaultAlert(t){
 backdrop('citadelle3',0);rect(0,0,W,H,'#08052391');
 const pulse=.5+.5*Math.cos(t*6);
 for(const x of [123,1157]){
  metalBar(x-36,75,72,48);
  oval(x,135,34,41,ink);oval(x,137,28,35,'#c11c31');
  glow(x,138,140,'rgba(255,34,43,'+(.35+.58*pulse)+')');
  oval(x,135,13+7*pulse,23,'#ffd3a3');
 }
 ctx.save();ctx.translate(640,322);
 for(let i=0;i<2;i++){
  const r=223+i*16;
  ellipseLine(0,0,r,r,0,Math.PI*2,'#170b26',18);
  ellipseLine(0,0,r,r,0,Math.PI*2,i?'#c06a39':'#e5af53',5);
 }
 ctx.rotate(unit(t/2.7)*Math.PI*.56);
 for(let i=0;i<32;i++){
  ctx.rotate(Math.PI/16);rect(-4,-237,8,i%4?10:21,i%4?gold:red);
 }
 ctx.restore();
 slab(276,407,699,59,ink,30);slab(285,406,681,41,'#996038',30);
 for(const x of [475,798])oval(x,419,121,15,'#150c25aa');
 lootBag(798,334,1.93,.12);ledger(475,297,1.17,-.13);
 const q=unit(t/.72);
 ctx.save();ctx.globalAlpha=q;
 slab(340,90,590,62,ink);label('DESTRUCTION PROGRAMMÉE',640,121,31,'#ff6673','center');
 ctx.restore();
}
function blizzardCard(g,t){
 office(g);rect(0,0,W,H,'#060820ac');
 const rush=(1-unit(t/.38))**3;
 slab(624+324*rush,0,732,H,'#050921de',130);
 slab(644+324*rush,0,711,H,'#166ba0',130);
 slab(658+324*rush,0,704,H,'#143b68',130);
 glow(950,323,435,'#4fcde9ac');
 for(let i=0;i<71;i++){
  const x=1420-(i*137+t*(320+i*4))%930,y=(i*173+t*88)%H;
  slab(x,y,5+i%4,3+i%3,'#b5f2ff99',-5);
 }
 const punch=t>.36&&t<.69;
 actor('polar',1017+465*rush,870,2.52,-1,t,t<.36?4:punch?6:0);
 for(let i=0;i<16;i++){
  const a=(t+i*.13)%1.3;
  if(t>1.07&&a<t-1.07){
   ctx.save();ctx.globalAlpha=.16*(1-a/1.3);
   oval(877-154*a,222-57*a+Math.sin(i*15)*8,9+a*35,4+a*21,'#d4f7ff');ctx.restore();
  }
 }
 if(!punch){
  const u=unit((t-.68)/.34),x=-715*(1-u)**3;
  if(u){
   slab(x+55,247,650,134,ink,32);
   slab(x+50,242,650,122,gold,32);
   label('BLIZZARD',x+389,301,100,ink,'center');
   slab(x+112,377,529,64,ink);
   label('CHEF DU CLAN DES OURS',x+381,407,30,ice,'center');
  }
 }
}
function faceOff(g,t){
 office(g);
 ctx.save();ctx.translate(-g.cam,0);
 for(const o of g.items)if(o.x>=g.cam)paintItem(o,g.time,g.hero);
 ctx.restore();
 guardExit(g,t+4);
 actor('polar',W-265,552,1,-1,t);
}
function drawShowdown(g){
 const t=g.sceneAge,{coffre,reveal,duel,end}=showdownCuts;
 ctx.save();rect(0,0,W,H,ink);

 ctx.save();ctx.beginPath();ctx.rect(0,68,W,t>=duel?594:538);ctx.clip();
 if(t<coffre)order(g,t);
 else if(t<reveal)vaultAlert(t-coffre);
 else if(t<duel)blizzardCard(g,t-reveal);
 else faceOff(g,t-duel);
 ctx.restore();
 if(t<coffre)label('99ᵉ ÉTAGE     /     BUREAU DU CLAN',640,642,27,gold,'center');
 else if(t<reveal)label('Si le coffre se verrouille, le registre brûlera.',640,642,28,paper,'center');
 else if(t>=duel)label('PRÊT'+(g.duo?'S':'')+' ?',640,35,28,gold,'center');
 for(const cut of [coffre,reveal,duel]){
  const u=(t-cut)/.18;
  if(Math.abs(u)<1)slab(-195-u*1590,0,1490,H,ink,185);
 }
 rect(0,H-4,W*unit(t/end),4,gold);
 ctx.restore();
}

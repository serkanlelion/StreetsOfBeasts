const rankEngineVersion='cdb3762c1fce524f';
'use strict';
// x, y, largeur, hauteur, axe horizontal (depuis la gauche), hauteur à l'écran
// Les semelles donnent l'origine verticale. Une pose basse conserve son échelle.
const atlas = {
 lion:[
 [50,8,240,350,112,208],[388,8,266,346,134,206],[768,8,249,344,119,204],[1131,9,254,349,126,207],
 [10,378,275,334,142,199],[362,376,353,339,139,203],[748,375,326,340,131,204],[1118,367,286,344,127,209],
 [35,804,257,270,115,161],[381,727,258,339,129,201],[726,736,313,338,181,201],[1049,909,389,168,195,101],
 [62,31,544,514,217,180],[688,54,504,538,194,201],[51,646,552,580,246,218],[690,720,468,497,177,177]],
 croc:[
 [54,18,309,414,140,203],[492,19,319,410,158,201],[982,19,266,408,122,200],[1391,19,323,409,158,202],
 [26,485,362,375,164,185],[445,471,436,389,166,191],[890,495,414,365,183,181],[1409,455,332,406,185,201]],
 hyena:[
 [67,11,274,430,135,187],[498,11,311,429,152,186],[975,11,254,429,121,184],[1399,11,312,431,148,186],
 [34,522,328,354,141,156],[415,499,461,377,178,168],[940,477,380,365,145,167],[1363,482,379,394,217,173]],
 rhino:[
 [74,11,323,420,150,277],[485,12,340,418,171,275],[946,12,322,417,149,274],[1374,13,353,418,175,275],
 [12,520,374,344,160,231],[445,533,429,315,173,217],[894,476,441,390,161,256],[1368,450,388,424,218,276]]
};
// Pour les deux prototypes, marche séparée et garde en première case.
// Les actions additionnelles réutilisent l'accroupissement pour le ramassage.
atlas.panther=[
 [42,12,212,303,116,194],null,null,null,[24,329,235,293,119,190],[330,329,286,293,133,190],
 [644,330,285,290,122,190],[975,319,246,302,119,202],[25,689,215,243,111,153],[337,632,229,295,111,191],
 [652,634,250,297,128,193],[936,764,313,164,151,101],[314,946,302,255,124,159],
 [633,952,281,300,120,193],[939,958,303,295,122,185]];
atlas.hippo=[
 [20,10,242,306,117,231],null,null,null,[0,336,277,293,141,226],[308,340,315,288,139,220],
 [629,340,304,289,136,221],[964,318,270,312,124,241],[9,695,264,244,126,180],[315,635,263,301,126,224],
 [637,640,280,300,136,228],[925,752,329,188,168,127],[289,948,330,267,143,199],
 [623,956,304,295,137,224],[932,981,322,270,129,199]];
for(const kind of ['panther','hippo'])atlas[kind][15]=atlas[kind][8];
const roster=[
 {skin:'lion',name:'LEO',role:'Boxeur polyvalent',hp:100,speed:316,rate:1,power:1,grab:126,throw:42,cool:.72,color:'#ffcf32'},
 {skin:'panther',name:'KIYA',role:'Vitesse et esquive',hp:85,speed:399,rate:1.26,power:.81,grab:119,throw:36,cool:.46,color:'#ff75c3'},
 {skin:'hippo',name:'TAMO',role:'Prises et projections',hp:135,speed:257,rate:.86,power:1.13,grab:162,throw:62,cool:.87,color:'#81fbc0'}
];
const types = {
 lion:{hp:100,speed:316},
 croc:{hp:55,speed:116,reach:119,wait:.51,power:10},
 hyena:{hp:38,speed:196,reach:183,wait:.34,power:8},
 gorilla:{boss:'BAKO',hp:395,speed:162,reach:176,wait:.51,power:16},
 rhino:{boss:'TITAN',hp:360,speed:132,reach:162,wait:.58,power:15}
};
// préparation, durée totale, dégâts, portée, impulsion
const combo = [[.074,.243,13,137,17],[.09,.275,16,139,22],[.142,.45,29,149,34]];
const styles=[
 {name:'RUGISSEMENT ROYAL',color:'#ffd032',rate:1,range:315,depth:152,impact:.215,duration:.91,
  blows:combo,back:[.083,.315,24,148,18],air:'POING PLONGEANT'},
 {name:'TORNADE FÉLINE',color:'#ff65ed',rate:1.15,range:224,depth:122,impact:.16,duration:1.34,
  blows:[[.07,.221,12,149,14],[.085,.25,14,132,22],[.1,.31,18,162,20],[.134,.415,28,173,29]],
  back:[.065,.284,20,173,12],air:'PIED VOLANT'},
 {name:'SÉISME DE TAMO',color:'#ff8629',rate:.91,range:406,depth:200,impact:.71,duration:1.29,
  blows:[[.089,.265,15,151,15],[.107,.306,19,154,17],[.145,.446,32,164,29]],
  back:[.124,.404,30,166,35],air:'ÉCRASEMENT'}
];
roster.forEach((p,i)=>p.style=styles[i]);
// Les scènes et les vagues sont décrites dans campagne.js.
const isBoss=f=>!!types[f.kind].boss;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const sign=x=>x<0?-1:1;
const W=1280,H=720,TOP=475,BOTTOM=644;

'use strict';
// Profils communs aux combats et aux fiches de découpe.
for(const [kind,hp,speed,reach,wait,power,height,boss] of [
 ['fox',49,176,298,.69,11,205],['black',77,158,132,.48,12,215],['brown',105,111,146,.66,16,239],
 ['flamingo',410,205,158,.43,12,250,'RUMBA'],['elephant',495,119,182,.63,18,302,'DUMAR'],
 ['shark',460,187,172,.48,14,277,'MARTELO'],['tiger',260,176,168,.48,14,254,'BRAISE'],
 ['ash',235,197,158,.43,12,254,'CENDRE'],
 ['grizzly',556,156,182,.54,17,297,'URSO'],['polar',675,164,188,.5,18,307,'BLIZZARD']
])types[kind]={hp,speed,reach,wait,power,height,boss};
types.tiger.twin=types.ash.twin=true;
function contactTime(f){
 return f.kind==='fox'?.092:({bat:.078,glass:.066,knife:.037})[f.tool]||.024;
}
const gear={
 bat:{name:'BATTE',impact:.132,release:.158,uses:5,reach:224,power:40,toss:49},
 glass:{name:'BOUTEILLE',impact:.148,release:.133,uses:1,reach:162,power:52,toss:58},
 knife:{name:'COUTEAU',impact:.104,release:.108,uses:4,reach:179,power:29,toss:63}
};
// Le lancer et le dessin partagent le même point de sortie, mesuré au gant.
const airGrip={lion:[114,48],panther:[111,59],hippo:[143,52]};
const releaseGrip={lion:[122,118],panther:[116,128],hippo:[139,131]};
// The blade reach is derived from the contact cel, not the unarmed punch.
 // (hand x, height relative to feet) measured from gestes / voltige sprite sheets.
 const knifeHands={
  lion:{ground:[123.8,118.9],air:[113.3,54.2]},
  panther:{ground:[106.7,119.4],air:[109.4,62.8]},
  hippo:{ground:[133.8,131.6],air:[142.9,64.1]}
 };
 const knifeOffset=skin=>({lion:10,panther:8,hippo:13})[skin]||0;
 function knifeContact(h,air=h.mode==='jump'){
  const skin=h.profile.skin,[gx,gz]=knifeHands[skin][air?'air':'ground'];
  const k=1+(h.y-550)*.00057,angle=air?.23:-.04,shift=knifeOffset(skin);
  const x=(gx+shift*Math.cos(angle))*k,z=(h.z||0)+(gz-shift*Math.sin(angle))*k;
  const tip=x+74*k*Math.cos(angle),tipZ=z-74*k*Math.sin(angle);
  return {x,z,tip,tipZ,zMin:Math.min(z,tipZ)-24*k,zMax:Math.max(z,tipZ)+24*k};
 }
 function floorPose(f){
  return f.down&&f.mode==='hurt'?clamp(Math.min(f.age*4,(f.stun-f.age)*4),0,1):0;
 }
 function knifeTargetSize(f){
  const upright=types[f.kind].height||({croc:203,hyena:184,rhino:277,gorilla:277})[f.kind]||210;
  const height=upright-(upright-65)*floorPose(f);
  return {radius:(types[f.kind].boss?36:24)*(1+(f.y-550)*.00057),bottom:(f.z||0)+8,top:(f.z||0)+height*(1+(f.y-550)*.00057)};
 }
 function handAtRelease(h){
 const [x,z]=releaseGrip[h.profile.skin],k=1+(h.y-550)*.00057;
 if(h.tool==='knife'){const p=knifeContact(h);return {x:h.x+h.face*p.x,y:h.y,z:p.z,fall:h.mode==='jump'?h.z*2.35:0}}
 if(h.mode==='jump'){
  const [dx,dz]=airGrip[h.profile.skin];
  return {x:h.x+h.face*k*dx,y:h.y,z:h.z+dz*k,fall:h.z*2.35};
 }
 return {x:h.x+h.face*k*x,y:h.y,z:z*k};
}
// Majuscule = arrivée de gauche. / = deuxième salve. + batte, * bouteille, - couteau.
// m = motard, ! = souffle, > = tapis roulant, ^ = monte-charge, ~ = roulis, . = halte.
const cast={c:'croc',h:'hyena',f:'fox',n:'black',b:'brown',t:'tiger'};
const bosses=['rhino','gorilla','flamingo','elephant','shark','tiger','grizzly','polar'];
const loot={a:'bat',v:'glass',k:'knife',p:'bol',o:'coco'};
function route(index,name,clue,plan){
 const zones=plan.map(([scene,title,pattern,stash='',hazard='',gate=485],i)=>{
  const items=[],props=[];
  for(const [j,key] of [...stash].entries()){
   const x=[790,1040,365][j],y=(j+i)%2?495:617;
   if(key===key.toUpperCase())props.push({x,y,content:loot[key.toLowerCase()],skin:(i+j+index)%3});
   else items.push([loot[key],x,y]);
  }
  if(hazard==='!'){
   if(!props.length)props.push({x:720,y:490,content:'',skin:0});
   props[0].seal='valve';
  }
  else if(props[0]&&index===4&&[1,2,4,6].includes(i))props[0].seal='cash';
  if(!i)items.push(['coco',365,550]);
  const waves=pattern.split('/').map((group,w)=>Array.from(group.matchAll(/([chfnbtCHFNB@])([+*-]?)/g),([,k,tool],j)=>[
   k==='@'?bosses[index-1]:cast[k.toLowerCase()],k==='@'||k===k.toLowerCase()?1:-1,
   k==='@'?552:[518,616,488,571][(i+j+w)%4],j*(i%2?.46:.32),({'+':'bat','*':'glass','-':'knife'})[tool]
  ]));
  return {scene,name:title,waves,items,props,hazard,gate:i?gate:944,rest:pattern==='.'};
 });
 return {index,name,clue,zones,boss:bosses[index-1]};
}
const campaign=[
 route(1,'LE QUAI DES FAUVES','Titan convoyait la recette de Chez Mambo par le dernier métro.',[
 ['market','CHEZ MAMBO','cc','Op','',534],
 ['port0','RUE DU SON','hC','V'],
 ['rues0','CLUB DE JAZZ','c*h/Cc','P'],
 ['rues1','PONTON SUD','.','Op'],
 ['port1','LA CRIÉE','c*Hc','V','',674],
 ['port2','BAR DES DOCKS','hh/C+h','P'],
 ['alley','IMPASSE TITAN','c+Hc*','Vp','',585],
 ['garage','CLUB TITAN','@','po','',418]]),
 route(2,'LA LIGNE DE MINUIT','Dans la cabine de Bako, un reçu du marché porte la griffe des ours.',[
 ['rail0','BELVÉDÈRE','hC+c','V'],['rues2','LES PORTILLONS','cc*/Hh','P'],
 ['rues3','VOIE DE SERVICE','ch-','A','!'],['port5','CORRESPONDANCE','tCh','p'],
 ['port4','LES CONSIGNES','.','AKp'],['tunnel','TUNNEL 02','h-f/c+C','P','!'],
 ['port6','LE TRIAGE','fcH*','Kp','>',630],['rail1','DÉPÔT DE BAKO','@','po']]),
 route(3,'LES LUMIÈRES DU MÔLE','Les tickets de Rumba correspondent à des caisses de la douane.',[
 ['quartiers0','MARCHÉ DE NUIT','fch','K'],['rues1','FRONT DE MER','h-C*','P','m'],
 ['quartiers1','LA GRANDE ROUE','ff/C+h','A'],['port2','CAFÉ CORAIL','nh','Vp'],
 ['etals','RUE DES ÉTALS','C*nH','O','m'],['port7','LA DIGUE','.','PA','~'],
 ['port3','LES ARCADES','nf/H-hf','Kp'],['fetes0','PISTE SALSA','@','po']]),
 route(4,'LA DOUANE FANTÔME','Les caisses sont vides. Le butin vient de partir pour le chantier naval.',[
 ['quartiers2','PORT FRANC','n+cH','A'],['quartiers3','ENTREPÔT 9','fN/c*h-','P','>'],
 ['fetes1','LES SCELLÉS','bf','K'],['acier4','PARC DE FRET','n-hC','Vp','m'],
 ['acier5','LA TRIEUSE','nn/C+h','A','>'],['lockdock','QUAI SOUS CLÉ','bHf','P'],
 ['barrier','LA BARRIÈRE','n+C/bh-','pK','m'],['hangar','HANGAR DUMAR','@','po']]),
 route(5,'LA MARÉE ROUGE','Martelo gardait des lingots. Le clan fond les pièces à la fonderie.',[
 ['usines0','GRUE NORD','nfH','A'],['acier6','CALE SÈCHE','bh-/Nf','P','m'],
 ['cables','SOUS LES CÂBLES','bCh+','K','!'],['pier','EMBARCADÈRE','.','AP'],
 ['usines1','LE BRISE-LAME','fNn','V','~'],['acier7','SOUTE 3','b+H/fhN','P','>'],
 ['ocean','HAUTE MER','bnH-','Kp','~'],['fetes2','LA PASSERELLE','@','po','~']]),
 route(6,'LE CŒUR DU FOUR','Un ascenseur privé relie le four aux bureaux du clan des ours.',[
 ['four','LES HAUTS FOURNEAUX','bhF','V'],['acier0','TRANSFORMATEURS','n+N/h-f','P','!'],
 ['acier1','LAMINOIR','b+nc','A','>'],['cast','BASSIN DE COULÉE','fNf','p','!'],
 ['acier2','LE DISJONCTEUR','n-b/Hh+','K'],['acier3','LIGNE DE TRI','bNf','P','>'],
 ['usines3','TURBINE 8','ff/bHn','Ap','!'],['usines2','LE CREUSET','@','po']]),
 route(7,'LA TOUR DES OURS','Sur le badge d’Urso, deux accès au sommet. Le coffre et les archives.',[
 ['citadelle0','LE GRAND HALL','nnF','K'],['tour0','SALON PRIVÉ','b+H/n-f','P'],
 ['liftA','MONTE-CHARGE','n-N/bfH','A','^'],['tour1','DIRECTION','bfN+','P'],
 ['tour2','LES ARCHIVES','n-hF','Ap'],['liftB','ÉTAGE 80','bf/nb+','K','^'],
 ['tour3','GARDE RAPPROCHÉE','bNf/Hn','Vp'],['liftC','LA FLÈCHE','@','po','^']]),
 route(8,'LE DERNIER COFFRE','Blizzard tombe. Le clan a lancé la destruction des archives.',[
 ['citadelle2','JARDIN DE GIVRE','bNf','A'],['tour4','LE CONSEIL','n+Hf/bN','P'],
 ['gallery','GALERIE DU NORD','bn-F','K','!'],['tour5','LE BELVÉDÈRE','bb/H-fn','P'],
 ['liftD','ACCÈS PRIVÉ','nN+f','V','^'],['tour6','SÉCURITÉ','bF/n-bH','P'],
 ['tour7','LE SAS','b+nF/nb','Ap','',632],['fetes3','BUREAU DE BLIZZARD','Nb/@','po']])
];
// Première rencontre avant la halte du métro. Les renforts arrivent après
// l'annonce de la première diagonale pour laisser le temps de la lire.
const platform=campaign[1].zones[3];
platform.scout=true;
platform.waves[0][0][2]=TOP+12;
platform.waves[0][1][3]=1.75;
platform.waves[0][2][3]=3.8;
// Même bord de profondeur, flancs opposés. Les deux diagonales forment un X.
campaign[5].zones[7].waves=[[['tiger',-1,487,0],['ash',1,487,.13]]];
const level=campaign[0].zones,metro=campaign[1].zones;


'use strict';
// L'élévation z est indépendante de la ligne de combat y. Les ombres restent au sol.
// Damage-based combo tiers: dividing identical damage into many hits cannot manufacture points.
const chainValue=d=>2*d+Math.max(0,d-60)+2*Math.max(0,d-120);
class Actions {
 target(){
  const h=this.hero;
  const near=(o,x,y)=>Math.abs(o.x-h.x)<=x&&Math.abs(o.y-h.y)<=y;
  const rank=o=>Math.abs(o.x-h.x)+2*Math.abs(o.y-h.y);
  const closest=list=>list.sort((a,b)=>rank(a)-rank(b))[0];
  const foe=closest(this.enemies.filter(f=>f.hp&&!f.offscreen&&!isBoss(f)&&f.mode!=='held'&&f.mode!=='thrown'&&near(f,h.profile.grab,h.profile.skin==='hippo'?54:42)));
  const item=closest(this.items.filter(o=>near(o,85,40)));
  return foe||item;
 }
 // Les coups normaux, le pied sauté, les chocs entre adversaires et les
 // projectiles passent tous par la même attribution des dégâts et du score.
 strike(f,dmg,dir,big){
  if(!f.hp||f.offscreen||f.mode==='leap')return;
  f.arrival=null;f.down=false;f.dazed=false;f.retreat=false;
  const boss=isBoss(f),armored=boss&&['warn','rush','wind','strike','signal','dash'].includes(f.mode);
  const potential=armored?Math.ceil(dmg*.48):dmg,actual=Math.min(f.hp,potential);
  f.hp=Math.max(0,f.hp-actual);f.flash=.095;
  if(!f.hp||big&&!boss)this.drop(f);
  if(this.hero.mode!=='fury')this.gain(4);
  this.chain=1.4;this.hits++;
  if(this.scoring===3){
   const before=this.chainDamage||0;this.chainDamage=before+actual;
   this.score+=actual*5+chainValue(this.chainDamage)-chainValue(before);
  }else this.score+=potential*5+Math.min(15,this.hits)*10;
  if(boss&&(!f.hp||!f.voiceDelay)){
   // Titan already has his own animal hurt and KO voice; keep it.
   if(f.kind==='rhino'||!sound.voice?.(f,f.hp?'hurt':'ko'))
    sound.play(types[f.kind].height?'beast'+(f.scout?5:this.chapter-1):f.kind==='gorilla'?(f.hp?'bakoHurt':'bakoKO'):(f.hp?'titanHurt':'titanKO'));
   f.voiceDelay=.49;
  }else if(!boss&&(!f.hp||big||actual>=19))sound.voice?.(f,f.hp?'hurt':'ko');
  if(!f.hp){
   this.kills++;this.gain(8);act(f,'ko');f.vx=dir*(boss?400:1000);this.score+=boss?2000:300;
  }else if(!boss){
   act(f,'hurt');f.face=-dir;f.vx=dir*(big?1150:185);f.stun=big?.55:.32;
  }else if(!armored){
   f.vx=dir*(big?245:60);f.recoil=.15;
  }
 }
 interact(input){
  const h=this.hero, o=this.target();
  this.use=0;
  if(h.weapon){
   if(input.x)h.face=sign(input.x);
   h.tool=h.weapon;h.fired=false;act(h,'launchItem');h.delay=0;return;
  }
  if(h.coco){
   if(Math.abs(input.x)>.2)h.face=sign(input.x);
   h.coco=false;act(h,'toss');h.delay=0;
   this.shots.push({x:h.x+h.face*73,y:h.y,z:145,age:0,dir:h.face});
   sound.play('dash');return;
  }
  if(!o){
   const boss=this.enemies.find(f=>isBoss(f)&&Math.abs(f.x-h.x)<175);
   this.notice=boss?types[boss.kind].boss+' EST TROP LOURD !':'RAPPROCHE-TOI';this.noticeTime=.65;
   return;
  }
  if(!o.pickup)h.face=sign(o.x-h.x);h.delay=0;
  if(o.pickup){
   if(o.pickup==='bol'&&h.hp===h.maxHp){
    this.notice='VIE AU MAXIMUM';this.noticeTime=.7;return;
   }
   if(gear[o.pickup]){
    if(Math.abs(o.x-h.x)>12)h.face=sign(o.x-h.x);
    h.pickupDX=(o.x-h.x)*h.face;h.pickupDY=o.y-h.y;this.equip(h,o);h.tool=h.weapon;this.notice=gear[o.pickup].name;this.noticeTime=.65;act(h,'pickup');return;
   }
   this.items.splice(this.items.indexOf(o),1);
   if(o.pickup==='bol'){
    const gain=Math.min(25,h.maxHp-h.hp);h.hp+=gain;this.notice='+'+gain+' PV';
   }else{h.coco=true;this.notice='NOIX DE COCO'}
   this.noticeTime=.74;act(h,'pickup');sound.play('pickup');
  }else{
   this.drop(o);this.held=o;h.gripFace=h.face;h.delay=0;o.arrival=null;o.lift=null;o.z=0;act(o,'held');act(h,'grab');o.vx=h.vx=0;
   this.doubleGrab();this.alignGrab();h.grace=Math.max(h.grace,.3);sound.play('grab');
  }
 }
 special(dt,input){
  const h=this.hero,{x}=input;
  if(h.mode==='grab'||h.mode==='wrestle'){this.grappling(input);return true}
  if(['pickup','toss','land'].includes(h.mode)){
   if(h.age<({pickup:.2,toss:.26,land:.075})[h.mode])return true;
   act(h,'idle');
  }
  if(h.mode==='jump'){this.airMove(dt,input);return true}
  if(h.mode==='attack')return false;
  if(this.use){this.interact(input);return true}
  if(this.jump){
   this.jump=0;h.delay=0;h.airTool=null;h.bounced=false;h.fromBounce=false;h.kick=false;h.contacts=new Set();h.z=0;
   if(Math.abs(x)>.2)h.face=sign(x);
   act(h,'jump');sound.play('jump');return true;
  }
  return false;
 }
 flight(f,dt){
  const t=Math.min(1,f.age/.54),left=this.stage*W;
  f.x=clamp(f.x+f.dir*dt*(f.force>50?930:743),left+80,left+W-80);
  f.z=4*123*t*(1-t);
  for(const other of this.enemies){
   if(!other.hp||other.mode==='held'||other.offscreen||other.mode==='thrown'||f.contacts.has(other)||Math.abs(other.x-f.x)>96||Math.abs(other.y-f.y)>52)continue;
   f.contacts.add(other);this.strike(other,f.force>50?50:32,f.dir,true);
   this.burst(other.x,other.y-102,f.dir,true,'#5bfcee');sound.play('heavy');
  }
  if(t===1){
   f.z=0;this.strike(f,f.force||42,f.dir,true);f.vx=f.dir*166;
   this.burst(f.x,f.y-26,f.dir,true,'#ffb030');floorContact(f);
  }
 }
 projectiles(dt){
  for(const o of this.shots){
   o.age+=dt;
   const straight=o.weapon==='knife';
   o.x+=o.dir*dt*(straight?940:790);
   o.z=(o.originZ||145)+((straight?36:95)-(o.fall||0))*o.age-(straight?113:235)*o.age*o.age;
   const hit=this.enemies.find(f=>f.hp&&!f.offscreen&&f.mode!=='leap'&&f.mode!=='held'&&f.mode!=='thrown'&&o.z<=(isBoss(f)?265:188)+(f.z||0)&&Math.abs(f.x-o.x)<73&&Math.abs(f.y-o.y)<47);
   if(hit||o.z<=0){
    if(hit)this.strike(hit,gear[o.weapon]?.toss||45,o.dir,true);
    if(o.weapon==='glass')this.breakGlass(o.x,o.y-Math.max(0,o.z),o.y,o.dir);
    this.burst(o.x,o.y-o.z,o.dir,true,'#78ff9a');sound.play('crash');o.dead=true;
   }
  }
  this.shots=this.shots.filter(o=>!o.dead&&o.x>=this.cam-42&&o.x<this.cam+W+42);
 }
}

'use strict';
// Distance et hauteur de l'extrémité du geste au contact, inclinaison sur l'appui.
// Les mêmes mesures servent à la portée, à l'animation et à la gerbe d'impact.
const blowMarks=[
 [[110,119,0],[114,133,.075],[98,185,.115]],
 [[108,32,0],[82,103,.14],[117,162,.112],[139,112,0]],
 [[130,131,0],[133,136,0],[148,127,0]]
];
const backMarks=[[97,127],[144,106],[116,87]];
function strikeLane(f){
 const tool=f.mode==='strike'?f.tool:f.weapon;
 if(f.kind==='hyena'&&!tool){
  const left=f.mode==='strike'?Math.max(0,.18-f.age):.18;
  return 103+left*668;
 }
 return (gear[tool]?.reach||types[f.kind].reach)+16;
}
// Mécaniques communes, puis techniques propres à chaque combattant.
// Les durées sont exprimées en secondes du moteur, hors arrêts sur impact.
class Combat extends Actions {
 gain(points){
  const h=this.hero;
  if(h.fury>=100||!h.hp)return;
  h.fury=Math.min(100,h.fury+points*h.profile.style.rate);
  if(h.fury===100)sound.play('ready');
 }
 perfectDodge(){
  const h=this.hero;
  const lucky=this.enemies.some(f=>{
   if(!f.hp||f.offscreen||Math.abs(h.y-f.y)>=(isBoss(f)?50:37))return false;
   const d=(h.x-f.x)*f.face,t=types[f.kind];
   if(d<0)return false;
   if(f.mode==='rush')return !f.connected&&d<255;
   if(d>=strikeLane(f))return false;
   const contact=contactTime(f);
   return f.mode==='wind'&&t.wait-f.age+contact<=.155||
    f.mode==='strike'&&!f.connected&&f.age<=contact;
  });
  if(lucky){this.gain(15);this.notice='ESQUIVE PARFAITE';this.noticeTime=.65;sound.play('perfect')}
 }
 launch(f,height,span){
  f.lift={height,span,time:0};f.z=0;f.groundSfx=false;
 }
 liftStep(f,dt){
  if(!f.lift)return;
  const a=f.lift,t=Math.min(1,(a.time+=dt)/a.span);
  f.z=4*a.height*t*(1-t);
  if(t===1){f.lift=null;floorContact(f)}
 }
 // La Furie peut briser un enchaînement adverse, même pendant le recul.
 power(dt,input){
  const h=this.hero,s=h.profile.style;
  if(this.ultimate){
   this.ultimate=0;
   if(h.mode!=='fury'&&h.fury===100){
    this.release();this.buffer=this.use=this.jump=this.evade=this.rear=this.noticeTime=0;
    h.fury=h.z=h.vx=h.delay=h.flash=h.link=h.pulses=0;h.kick=false;
    act(h,'fury');sound.play('ignite');if(this.pick!==0)sound.voice?.(h,'effort');
   }else if(h.mode!=='fury'){
    this.notice='FURIE   '+Math.floor(h.fury)+' %';this.noticeTime=.48;
   }
  }
  if(h.mode!=='fury')return false;
  const a=h.age;
  if(this.pick===1&&a>.12&&a<1.04){
   const n=Math.max(1,Math.hypot(input.x,input.y));
   h.x+=input.x/n*dt*158;h.y=clamp(h.y+input.y/n*dt*115,TOP,BOTTOM);
  }
  if(this.pick===2){
   const t=clamp((a-.16)/.55,0,1);
   h.z=213*(1-Math.pow(2*t-1,4));
  }
  const limit=this.pick===1?8:1;
  if(h.pulses<limit&&a>=s.impact+h.pulses*.117){
   h.pulses++;
   this.pulse(h.pulses===limit);
  }
  // Après le dernier balayage, on peut sauter sans attendre la pose finale.
  if(this.pick===1&&h.pulses>=4&&h.pulses<8&&this.jump){h.pulses=8;this.pulse(true)}
  if(this.pick===1&&h.pulses===8&&(this.jump||this.buffer||input.punch)){
   this.jump=.13;h.grace=Math.max(h.grace,.21);act(h,'idle');return false;
  }
  if(a>=s.duration){h.z=0;act(h,'idle')}
  return true;
 }
 pulse(last){
  const h=this.hero,s=h.profile.style,i=this.pick;
  this.smash(0,s.range,s.depth);
  let hit=false;
  for(const f of this.enemies){
   if(!f.hp||f.offscreen||f.mode==='held'||f.mode==='leap'||f.mode==='thrown')continue;
   const dx=f.x-h.x,dy=f.y-h.y,d=sign(dx);
   if(Math.hypot(dx/s.range,dy/s.depth)>1)continue;
   hit=true;
   const damage=i===1&&!last?Math.min(8,f.hp-1):[55,8,80][i];
   if(damage)this.strike(f,damage,d,last);
   if(i===1&&!last){
    f.vx=-d*Math.max(0,Math.abs(dx)-126)*2.8;
    if(f.hp&&!isBoss(f))f.stun=.38;
   }else{
    if(i===0){
     f.vx=d*1710;
     if(f.hp){act(f,'hurt');f.stun=2;f.dazed=true}
    }else if(i===1){
     this.launch(f,143,.74);f.vx=d*245;
     if(f.hp){act(f,'hurt');f.stun=.78}
    }else{
     this.launch(f,113,.52);f.vx=d*2050;
     if(f.hp){act(f,'hurt');f.stun=1.15;f.down=true}
    }
   }
   this.burst(f.x,f.y-(i===2?43:91)-(f.z||0),d,last,s.color,i===1&&!last?.44:.64,last?6:2);
  }
  if(last){
   this.freeze=Math.max(this.freeze,[.085,.057,.105][i]);this.shake=Math.max(this.shake,[13,9,20][i]);
   sound.play(['roar','heavy','quake'][i]);
  }else{
   if(hit)this.freeze=Math.max(this.freeze,.016);
   sound.play(hit?'spinHit':'spin');
  }
 }
 // Frapper en sens opposé pendant le direct met le coup arrière en attente.
 // Conserver l'orientation initiale même si le stick revient au centre.
 technique(dt,input){
  const h=this.hero,s=h.profile.style,a=h.age;
  const front=h.mode==='attack',free=h.mode==='idle'||h.mode==='walk';
  if((free||front)&&(input.punch||this.buffer)&&input.x*(h.link?h.lastFace:h.face)<-.38){
   this.rear=.27;h.rearFacing=h.link?h.lastFace:h.face;
  }
  if(this.rear&&(free||front&&h.fired&&a>s.blows[h.step][0]+.026)){
   h.face=h.rearFacing;h.backfist=this.pick===0&&!!this.backfist;h.fired=false;this.buffer=this.rear=h.delay=h.link=0;
   act(h,'back');sound.play('swish');return true;
  }
  if(h.mode==='back'){
   const [start,end,dmg,reach,push]=s.back;
   if(a<=start)h.x-=h.face*push*dt/start;
   if(!h.fired&&a>=start){
    h.fired=true;this.connect(-h.face,dmg,h.backfist?173:reach,true,h.backfist?149:[125,103,84][this.pick],true);
   }
   if(a<end)return true;
   act(h,'idle');return false;
  }
  if(h.mode==='charge'){
   if(a>.32&&!h.charged){sound.play('perfect');h.charged=true}
   if(!input.punch||a>=.74){
    h.fired=false;act(h,'hook');sound.play('swish');
   }
   return true;
  }
  if(h.mode==='hook'){
   if(a<.105)h.x+=h.face*dt*(h.charged?762:374);
   if(a>=.09&&!h.fired){h.fired=true;this.connect(h.face,h.charged?54:22,168,true,127)}
   if(a<.372)return true;
   act(h,'idle');
  }
  return false;
 }
 connect(dir,damage,reach,big,height,back=false,blade=null){
  const h=this.hero;
  const mark=back?(h.backfist?[146,149]:backMarks[this.pick]):
   h.mode==='attack'?blowMarks[this.pick][h.step]:null;
  const k=1+(h.y-550)*.00057;
  const extension=mark?mark[0]*k:reach;
  if(mark)height=mark[1]*k;
  const armed=h.mode==='swing'||h.mode==='jump'&&h.airTool;
  this.smash(dir,reach);
  if(big)sound.voice?.(h,'effort');
  let hit=false;
  for(const f of this.enemies){
   if(f.mode==='held')continue;
   const dx=(f.x-h.x)*dir,boss=isBoss(f);
   if(!f.hp||f.offscreen||f.mode==='leap'||f.mode==='thrown'||dx<(back?0:-19)||Math.abs(h.y-f.y)>(boss?55:44))continue;
   if(blade){
    const target=knifeTargetSize(f);
    if(dx>blade.tip+target.radius||blade.zMax<target.bottom||blade.zMin>target.top)continue;
   }else{
    const radius=(boss?88:f.kind==='brown'?65:53)*(1+(f.y-550)*.00057);
    if(dx>reach+(boss?37:0)||dx>extension+radius)continue;
    // Un balayage ne touche pas une cible déjà propulsée au-dessus de la chaussure.
    const bounds=knifeTargetSize(f);
    if(height+27<bounds.bottom||height-27>bounds.top)continue;
   }
   this.strike(f,damage,dir,big);hit=true;
   if(!back&&big&&!boss&&this.pick===0)this.launch(f,78,.47);
   if(back&&this.pick===2)f.vx=dir*1880;
   const tip=blade?blade.tip:extension;
   const contact=clamp(dx-14,Math.min(60,tip),tip);
   const ticks=big||!f.hp?(this.pick===2?11:9):[5,3,6][this.pick];
   this.burst(h.x+dir*contact,h.y-height,dir,big||!f.hp,h.profile.style.color,back?.62:.83,ticks);
  }
  if(hit&&!armed)sound.play(this.pick===2?(big?'palm':'slap'):this.pick===1?(big?'heel':'kick'):big?'heavy':h.step===0?'hit':'cross');
  return hit;
 }
 boxing(dt,input){
  const h=this.hero,{x,punch}=input,blows=h.profile.style.blows;
  if(h.mode==='attack'){
   const [start,end,dmg,reach,push]=blows[h.step];
   if(h.age<=start)h.x+=h.face*push*dt*h.profile.rate/start;
   if(!h.fired&&h.age>=start){
    h.fired=true;
    h.hit=this.connect(h.face,Math.round(dmg*h.profile.power),reach,h.step===blows.length-1,blowMarks[this.pick][h.step][1]);
   }
   // Mémoriser une seule frappe pendant l'impact, même avec la récupération de Tamo.
   if(h.fired&&h.hit&&h.step<blows.length-1&&this.buffer>0)
    this.buffer=Math.max(this.buffer,(end-h.age)/h.profile.rate+.017);
   if(h.age<end)return true;
   if(this.pick===0&&punch&&!h.hit&&!this.evade&&!this.jump&&!this.use){
    h.charged=false;h.delay=0;act(h,'charge');sound.play('grab');return true;
   }
   act(h,'idle');h.delay=.35;h.lastFace=h.face;h.link=.29;
  }
  if(this.buffer||punch){
   const close=this.enemies.filter(f=>f.hp&&!f.offscreen&&Math.abs(f.y-h.y)<50&&Math.abs(f.x-h.x)<172)
    .sort((a,b)=>Math.abs(a.x-h.x)-Math.abs(b.x-h.x));
   if(Math.abs(x)>.2)h.face=sign(x);
   else if(close.length)h.face=sign(close[0].x-h.x);
   h.step=h.delay?(h.step+1)%blows.length:0;this.buffer=h.link=0;h.fired=false;
   act(h,'attack');sound.play('swish');return true;
  }
  if(Math.abs(x)>.15)h.face=sign(x);
  return false;
 }
 airMove(dt,{x,y,punch}){
  const h=this.hero,t=Math.min(1,h.age/.69),n=Math.max(1,Math.hypot(x,y));
  h.z=4*128*t*(1-t)+(h.fromBounce?h.bounceZ*(1-t):0);
  h.x+=dt*h.profile.speed*.95*x/n;h.y=clamp(h.y+dt*h.profile.speed*.56*y/n,TOP,BOTTOM);
  if(h.weapon||h.airTool){
   this.airWeapon(x,punch);
   if(t===1){h.z=0;h.airTool=null;act(h,'land');sound.play('land')}
   return;
  }
  if(!h.kick&&Math.abs(x)>.2)h.face=sign(x);
  if(!h.kick&&t>.09&&(this.buffer||punch)){h.kick=true;this.buffer=0;sound.play('swish');sound.voice?.(h,'effort')}
  if(h.kick){
   for(const f of this.enemies){
    const dist=(f.x-h.x)*h.face;
    if(!f.hp||f.offscreen||f.mode==='leap'||f.mode==='held'||f.mode==='thrown'||h.contacts.has(f)||Math.abs(f.y-h.y)>48)continue;
    if(this.pick===2?t<.69||Math.abs(dist)>157:dist<0||dist>166)continue;
    if(h.z-(f.z||0)>116&&!isBoss(f))continue;
    this.strike(f,[26,22,39][this.pick],h.face,true);h.contacts.add(f);
    this.burst(f.x,f.y-(f.z||0)-94,h.face,true,h.profile.style.color);sound.play('heavy');
    if(this.pick===1&&!h.bounced){
     h.bounceZ=h.z;f.vx*=.24;if(f.hp){this.launch(f,116,.58);if(!isBoss(f))f.stun=.62}
     h.bounced=h.fromBounce=true;h.kick=false;h.age=0;h.contacts.clear();sound.play('jump');return;
    }
   }
  }
  if(t===1){act(h,'land');h.z=0;h.kick=false;sound.play('land')}
 }
 doubleGrab(){
  if(this.pick!==2)return;
  const h=this.hero;
  this.second=this.enemies.find(f=>f!==this.held&&f.hp&&!f.offscreen&&!isBoss(f)&&f.mode!=='held'&&f.mode!=='thrown'&&
   (f.x-h.x)*h.face<0&&Math.abs(f.x-h.x)<167&&Math.abs(f.y-h.y)<55)||null;
  h.pair=!!this.second;
  if(this.second){
   const f=this.second;this.drop(f);f.arrival=f.lift=null;f.vx=f.z=0;act(f,'held');
  }
 }
 alignGrab(){
  const h=this.hero;
  for(const [f,d] of [[this.held,h.gripFace],[this.second,-h.gripFace]]){
   if(!f)continue;
   f.x=h.x+d*(this.second?123:104);f.y=h.y-2;f.face=-d;
  }
 }
 release(){
  for(const f of [this.held,this.second])if(f){
   f.z=f.roll=0;
   if(f.hp){act(f,'hurt');f.stun=.26}
  }
  this.held=this.second=null;this.hero.z=0;
 }
 project(f,dir,power){
  const h=this.hero;
  f.roll=0;f.z=0;f.force=power;f.dir=dir;f.face=-dir;f.contacts=new Set();act(f,'thrown');
  this.held=null;h.face=dir;h.z=0;act(h,'toss');h.grace=Math.max(.24,h.grace);sound.play('dash');sound.voice?.(h,'effort');
 }
 grappling(input){
  const h=this.hero,f=this.held,b=this.second,d=h.gripFace,a=h.age;
  if(!f){act(h,'idle');return}
  if(h.mode==='grab'){
   this.alignGrab();
   if(a<.09||!(this.buffer||this.use||input.punch||a>1.55))return;
   const rear=input.x*d<-.3,dir=rear?-d:d;
   const spin=this.pick===2&&this.use;
   this.buffer=this.use=0;
   if(!this.pick&&rear){this.project(f,dir,h.profile.throw);return}
   h.tech=b?'clash':this.pick===0?'body':this.pick===1?'scissor':spin?'swing':rear?'suplex':'bomb';
   h.dir=dir;h.beat=0;h.contacts=new Set();h.grace=.55;
   act(h,'wrestle');sound.play('swish');sound.voice?.(h,'effort');return;
  }
  const u=clamp(a/({body:.4,scissor:.52,bomb:.62,suplex:.56,swing:.94,clash:.37})[h.tech],0,1);
  const arc=Math.sin(Math.PI*u);
  switch(h.tech){
   case 'body':
    if(h.beat<2&&a>=.085+h.beat*.164){
     h.beat++;
     // Les deux directs préparent la projection même sur une cible affaiblie.
     const dmg=Math.min(f.hp-1,6);
     if(dmg>0){this.strike(f,dmg,d,false);act(f,'held');f.vx=0}
     this.burst(f.x-d*23,f.y-93,d,false,'#ffcf32');sound.play('hit');
    }
    if(u===1)this.project(f,d,h.profile.throw);
    return;
   case 'scissor':
    h.z=153*arc;f.roll=.86*arc;f.z=43*arc;
    if(u===1)this.project(f,h.dir,48);
    return;
   case 'swing':{
    const theta=u*Math.PI*4;
    f.x=h.x+d*(116+42*arc)*Math.cos(theta);f.y=clamp(h.y+48*Math.sin(theta),TOP,BOTTOM);
    f.z=arc*36;f.roll=Math.cos(theta)*1.46;
    for(const other of this.enemies){
     if(other===f||other.mode==='held'||!other.hp||other.offscreen||h.contacts.has(other)||other.mode==='thrown'||
        Math.abs(other.x-f.x)>112||Math.abs(other.y-f.y)>58)continue;
     h.contacts.add(other);const dir=sign(other.x-h.x);
     this.strike(other,44,dir,true);sound.play('slap');this.burst(other.x,other.y-106,dir,true,'#ff9348');
    }
    if(u===1){f.y=h.y;this.project(f,h.dir,62);f.contacts=h.contacts}
    return;
   }
   case 'clash':
    for(const [o,side] of [[f,d],[b,-d]]){
     o.x=h.x+side*(125-88*u*u);o.y=h.y+4;o.roll=-u*.25;o.z=arc*41;
    }
    break;
   case 'bomb':
    f.z=arc*222;f.roll=Math.PI*u;f.x=h.x+d*(109-70*arc);
    break;
   case 'suplex':
    f.x=h.x+d*121*Math.cos(u*Math.PI);f.z=arc*157;f.roll=Math.PI*u;
    break;
  }
  if(u===1){
   const pair=b?[f,b]:[f];
   this.release();act(h,'land');h.grace=.22;
   for(const o of pair){
    const dir=sign(o.x-h.x);
    this.strike(o,b?54:h.tech==='bomb'?68:72,dir,true);
    this.burst(o.x,o.y-(b?142:23),dir,true,'#ff9348');this.launch(o,69,.39);
   }
   sound.play(b?'slap':'crash');
  }
 }
}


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


'use strict';
const END_DURATION=22.5;
const ARCADE_CREDITS=3;
const SCORING_RULE=3;
const TIME_TARGETS=[180,180,180,195,195,210,225,240];
const TIME_POINTS_PER_SECOND=50;
const timeTarget=chapter=>TIME_TARGETS[chapter-1]??180;
const levelSpeedBonus=(chapter,ticks)=>Math.max(0,timeTarget(chapter)-Math.floor(Math.max(0,ticks)/120))*TIME_POINTS_PER_SECOND;
function levelClock(ticks){
 const seconds=Math.floor(Math.max(0,ticks||0)/120);
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
const inEpilogue=g=>g.mode==='ending'&&g.time<END_DURATION;
const readingScene=g=>g.mode==='showdown'||inEpilogue(g);
const showdownCuts={trigger:7.94,coffre:9.16,reveal:14.28,duel:18.46,end:21.085};
const showdownSounds=[[.16,'voice/polar/laugh/0'],[1.66,'grab'],[2.74,'land'],[3.64,'land'],[4.56,'land'],[5.48,'land'],[6.4,'land'],
 [7.77,'swish'],[showdownCuts.trigger,'heavy'],[8.12,'metal'],[9.52,'charge'],
 [10.98,'metal'],[11.9,'metal'],[14.08,'swish'],[14.64,'beast7'],[14.7,'quake'],[18.4,'dash']];
function fighter(kind,x,y,id=0){
 const hero=kind==='lion';
 return {kind,x,y,id,face:hero?1:-1,hp:types[kind].hp,mode:'idle',age:0,walk:0,vx:0,
  clock:id*2,flash:0,grace:0,cool:0,delay:hero?0:.45+id*.25,turn:0,step:0};
}
function act(f,mode){
 f.mode=mode;f.age=0;
 if(mode==='hurt'||mode==='ko'||mode==='thrown')f.groundSfx=false;
}
const floorHeavy=f=>isBoss(f)||f.profile?.skin==='hippo'||f.kind==='brown'||f.kind==='black';
function floorContact(f){
 if(f.groundSfx)return;f.groundSfx=true;
 sound.play(floorHeavy(f)?'bodyHeavy':'bodyFall');
}
function move(f,dx,dy){
 const oldY=f.y;
 f.x+=dx;f.y=clamp(f.y+dy,TOP,BOTTOM);
 if(Math.hypot(dx,f.y-oldY)>.01){
  if(f.mode!=='walk')act(f,'walk');
  f.walk+=Math.hypot(dx,(f.y-oldY)*1.28)/(isBoss(f)?254:f.kind==='hyena'?182:222);
 }else if(f.mode!=='idle')act(f,'idle');
}
function tickFighter(f,dt){
 f.clock+=dt;f.age+=dt;
 // Impact occurs when the KO pose reaches the floor, not when HP hits zero.
 if(!(f.z>3)&&!f.groundSfx&&(
   f.mode==='ko'&&f.age>=(f.profile?.31:isBoss(f)?.73:.45)||
   f.mode==='hurt'&&f.down&&f.age>=.25&&f.stun>=.5
 ))floorContact(f);
 for(const k of ['flash','grace','cool','delay'])f[k]=Math.max(0,f[k]-dt);
 f.x+=f.vx*dt; f.vx*=Math.exp(-12*dt);
}
class Game extends District{
 constructor(pick=0){
  super();
  this.filmHeld=false;this.sceneAge=0;this.brassTime=null;
  this.duo=false;this.p2=1;this.partner=null;this.joinPick=null;this.joinPending=0;this.primaryPad=false;this.runId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);this.practice=false;this.point=null;this.traps=[];this.props=[];this.rider=null;this.elapsed=0;this.dark=false;this.bonus=0;this.levelTicks=0;this.runTicks=0;this.speedBonus=0;this.healthBonus=0;
  this.held=null;this.items=[];this.shots=[];this.jump=0;this.use=0;this.noticeTime=0;
  this.mode='title';this.time=0;this.stage=0;this.cam=0;this.hero=fighter('lion',225,550);
  this.chapter=1;this.zones=level;this.pick=pick;const h=this.hero;h.profile=roster[pick];h.hp=h.maxHp=h.profile.hp;h.fury=0;h.credits=ARCADE_CREDITS;this.ultimate=0;this.rear=0;this.second=null;
  this.enemies=[];this.fx=[];this.shake=0;this.freeze=0;this.score=0;this.scoring=SCORING_RULE;this.hits=0;this.chain=0;this.chainDamage=0;
  this.wave=0;this.next=0;this.clear=false;this.buffer=0;this.evade=0;this.lock=0;this.kills=0;
 }
 start(chapter=this.chapter,stage=0,score=0,walkIn=stage===0,carry=null){
  const {duo,p2,practice,primaryPad}=this;
  Object.assign(this,new Game(this.pick),{duo,p2,practice,primaryPad,score});this.mode='play';
  this.chapter=chapter;this.zones=campaign[chapter-1].zones;
  this.hero.x+=stage*W;
  if(duo){
   this.partner=new Game(p2);const h=this.partner.hero;
   h.x=this.hero.x-105;h.y=612;h.two=true;
  }
  this.items=this.zones.flatMap((zone,i)=>zone.items.map(([pickup,x,y])=>({pickup,x:i*W+x,y})));
  this.props=this.zones.flatMap((zone,i)=>zone.props.map(o=>({...o,x:i*W+o.x})));
  if(carry){this.runTicks=Number.isSafeInteger(carry.runTicks)?carry.runTicks:null;this.scoring=Number.isInteger(carry.scoring)?carry.scoring:2;this.runId=carry.runId||this.runId;for(const [i,h] of this.team.entries()){h.credits=clamp(Number.isInteger(carry.credits?.[i])?carry.credits[i]:ARCADE_CREDITS,0,ARCADE_CREDITS);if(carry.alive?.[i]===false){h.hp=0;act(h,'ko');h.age=1.2}}}
  this.enter(stage);
  this.entrance=walkIn?1.12:0;
  if(this.entrance)for(const h of this.team)if(h.hp){h.x-=340;act(h,'walk')}
 }
 resume(c){
  this.pick=c.pick;this.p2=c.p2;this.duo=c.duo;this.practice=c.practice;
  this.start(c.chapter,c.stage,c.score,c.stage===0,c);
  this.levelTicks=Number.isSafeInteger(c.levelTicks)&&c.levelTicks>=0?c.levelTicks:c.stage>0?timeTarget(c.chapter)*120:0;
  if(c.choice){this.mode='choice';this.save(true)}
  else if(c.officeCleared&&c.chapter===8&&c.stage===7){
   this.wave=1;this.save();this.spawn(true);
  }else this.save();
 }
 continuation(){
  return {runId:this.runId,scoring:this.scoring,runTicks:this.runTicks,credits:this.team.map(h=>h.credits),alive:this.team.map(h=>!!h.hp)};
 }
 openJoin(){
  if(this.mode!=='play'||this.duo||this.partner||this.joinPick!==null)return false;
  this.joinPick=(this.pick+1)%roster.length;this.joinPending=12;sound.play('pickup');return true;
 }
 chooseJoin(delta){
  if(this.joinPick===null)return;
  do{this.joinPick=(this.joinPick+delta+roster.length)%roster.length}while(this.joinPick===this.pick);
  this.joinPending=12;sound.play('pickup');
 }
 closeJoin(){this.joinPick=null;this.joinPending=0}
 joinPlayer(){
  if(this.mode!=='play'||this.duo||this.joinPick===null||this.joinPick===this.pick)return false;
  const pick=this.joinPick;this.closeJoin();this.duo=true;this.p2=pick;
  if(typeof game!=='undefined'&&this===game&&typeof rankReplay!=='undefined')rankReplay.event(-3,pick);
  this.partner=new Game(pick);const h=this.partner.hero,other=this.hero;
  h.two=true;h.x=clamp(other.x-145,this.cam+90,this.cam+W-90);
  h.y=clamp(other.y+65,TOP,BOTTOM);h.face=other.face;
  h.grace=2;h.joinAge=.7;act(h,'walk');
  if(this.entrance)h.x-=340*this.entrance/1.12;
  // Preserve every active enemy, item, health value and camera position.
  // Additional waves scale for two only after joining.
  this.save();sound.play('go');return true;
 }
 canContinue(i){
  const h=this.team[i];return !!h&&!h.hp&&h.credits>0&&(this.mode==='play'||this.mode==='fall'||this.mode==='lose');
 }
 continuePlayer(i){
  if(!this.canContinue(i))return false;
  if(typeof game!=='undefined'&&this===game&&typeof rankReplay!=='undefined')rankReplay.event(-2,i);
  const slot=i?this.partner:this,h=slot.hero,other=this.team[1-i];
  h.credits--;h.hp=h.maxHp;h.fury=0;h.grace=2.1;h.z=h.vx=h.delay=h.flash=h.link=h.step=0;h.down=false;h.kick=false;h.joinAge=.7;h.x=clamp(other?.hp?other.x-105:this.cam+170,this.cam+90,this.cam+W-90);h.y=clamp(other?.hp?other.y+60:550,TOP,BOTTOM);
  for(const k of ['buffer','evade','jump','use','rear','ultimate'])slot[k]=0;
  act(h,'idle');this.mode='play';this.fallen=0;this.save();sound.play('go');return true;
 }
 confront(){this.closeJoin();
  this.sceneAge=0;this.filmHeld=false;this.mode='showdown';
  this.shots=[];this.fx=[];this.traps=[];this.shake=0;this.save();
  for(const slot of [this,this.partner])if(slot){
   for(const action of ['buffer','evade','jump','use','rear','ultimate'])slot[action]=0;
   const h=slot.hero;
   h.fromSeatX=h.x;h.fromSeatY=h.y;
   h.vx=h.z=h.delay=h.link=h.grace=h.flash=0;h.face=1;h.airTool=null;h.reverse=0;
   if(h.hp)act(h,'idle');
  }
 }
 fightBlizzard(){
  if(this.mode!=='showdown')return;
  if(typeof game!=='undefined'&&this===game&&typeof rankReplay!=='undefined')rankReplay.event(-5);
  for(const h of this.team)if(h.hp){
   h.x=this.cam+(h.two?290:461);h.y=h.two?607:546;
  }
  this.mode='play';this.filmHeld=false;this.spawn(true);
 }
 spawn(inOffice=false){
  if(this.entrance){
   for(const h of this.team){h.x+=340*this.entrance/1.12;act(h,'idle')}
   this.entrance=0;
  }
  this.opening=false;
  if(inOffice)this.wave=1;
  this.next=0;this.clear=false;
  const group=[...this.zones[this.stage].waves[this.wave]];
  if(this.duo&&group.length&&!types[group[0][0]].boss)group.push([this.chapter>3?'black':'hyena',-1,593,1.35]);
  this.enemies=group.map(([kind,side,y,wait,weapon],i)=>{
   if(kind==='gorilla')side=this.hero.x>this.cam+W/2?-1:1;
   const edge=this.cam+(side>0?W:0);
   const f=fighter(kind,edge+side*(types[kind].boss?195:142),y,i+1);
   if(types[kind].twin){f.flank=side;f.lane=y;f.pursuit=0}
   if(kind==='tiger'&&this.zones[this.stage].scout){f.scout=true;f.hp=150}
   if(weapon){f.weapon=weapon;f.wear=gear[weapon].uses}
   if(this.duo&&isBoss(f))f.hp=Math.ceil(f.hp*1.52);
   f.maxHp=f.hp;
   f.face=-side;f.arrival={side,edge,wait};f.offscreen=true;
   return f;
  });
  if(inOffice){
   const boss=this.enemies[0];
   boss.x=this.cam+W-265;boss.offscreen=false;boss.arrival=null;
   this.lock=boss.delay=1;return;
  }
  this.lock=.4;sound.play('bell');
  if(this.enemies.some(isBoss))sound.play(this.zones[this.stage].scout?'beast5':this.chapter===1?'titanEntry':this.chapter===2?'bakoEntry':'beast'+(this.chapter-1));
 }
 burst(x,y,dir,heavy,color,size=1,ticks=heavy?10:6){
  this.fx.push({x,y,dir,age:0,heavy,color,size,life:size<.51?.115:heavy?.285:.19});
  // Deux coups sur le même pas de simulation gardent l'impact le plus marqué.
  this.shake=Math.max(this.shake,heavy?10:4);
  this.freeze=Math.max(this.freeze,(ticks-.01)/120);
 }
 breakGlass(x,y,ground,dir=1){
  this.fx.push({kind:'glass',x,y,ground,dir:dir||1,age:0,life:.68});sound.play('glass');
 }
 damageHero(f,power){
  const h=this.hero;
  const protectedByFury=h.mode==='fury'&&h.age<(this.pick===2?.94:h.profile.style.duration);
  if(protectedByFury||h.grace||!h.hp||h.z>(isBoss(f)?95:61))return;
  h.z=0;h.kick=false;this.release();this.gain(10);this.rear=0;h.link=0;
  h.hp=Math.max(0,h.hp-power);h.grace=1.05;h.flash=.12;h.vx=f.face*(power>=15?960:565);
  h.step=0;h.delay=0;this.hits=0;this.chainDamage=0;this.buffer=0;
  this.burst(h.x-f.face*36,h.y-110,f.face,true,'#ff496e');sound.play('ouch');
  act(h,h.hp?'hurt':'ko');sound.voice?.(h,h.hp?'hurt':'ko');
  // A taunt follows a real successful hit, never an arrival or a missed attack.
  // Certain cocky armed thugs and heavyweight bears have this personality.
  if(f.hp>0&&!f.offscreen&&(f.kind==='hyena'&&f.weapon==='knife'||
      ['brown','grizzly','polar'].includes(f.kind)&&power>=12)){
   if(f.tauntPending===undefined)f.tauntPending=.51;
  }
  if(power>=12||!h.hp)this.drop(h);
  if(!this.team.some(hero=>hero.hp)){this.mode='fall';this.fallen=0}
 }
 player(dt,input){
  const h=this.hero;
  if(this.power(dt,input))return;
  if(h.mode==='hurt'){if(h.age<.29)return;act(h,'idle')}
  const x=input.x,y=input.y, n=Math.max(1,Math.hypot(x,y));
  if(h.mode==='dodge'){
   h.x+=h.dx*dt*860*(1.32-2.55*h.age);h.y=clamp(h.y+h.dy*dt*695*(1.32-2.55*h.age),TOP,BOTTOM);
   if(h.age<.243)return;
   act(h,'idle');
  }
  if(this.armed(input)||!h.weapon&&this.technique(dt,input)||this.special(dt,input))return;
  if(h.mode==='attack'&&h.fired&&h.hit&&h.step<h.profile.style.blows.length-1&&h.age>h.profile.style.blows[h.step][0]+.052){
   // Kiya peut décoller après un coup placé. Tamo prolonge sa claque par une saisie.
   if(this.pick===1&&this.jump||this.pick===2&&this.use&&this.target()?.kind){
    act(h,'idle');this.buffer=this.rear=h.delay=h.link=0;
    if(this.special(dt,input))return;
   }
  }
  if(this.evade&&!h.cool&&(h.mode!=='attack'||h.age>h.profile.style.blows[h.step][0]+.055)){
   this.perfectDodge();this.evade=0;h.dx=x||y?x/n:h.face;h.dy=y/n;h.grace=Math.max(h.grace,.34);
   h.cool=h.profile.cool;h.delay=0;act(h,'dodge');sound.play('dash');return;
  }
  if(!h.weapon&&this.boxing(dt,input))return;
  if(h.weapon&&Math.abs(x)>.15)h.face=sign(x);
  move(h,x/n*dt*h.profile.speed,y/n*dt*h.profile.speed*.703);
 }
 // Bako fixe sa cible dès le premier roulement, puis laisse une fenêtre de riposte.
 bako(f){
  const h=this.hero;
  if(f.mode==='aim'){
   if(f.age>=.66){act(f,'leap');f.recoil=0;f.vx=0;f.fromX=f.x;f.fromY=f.y;sound.play('bakoJump')}
   return true;
  }
  if(f.mode==='leap'){
   const t=Math.min(1,f.age/.61),u=t*t*(3-2*t);
   f.x=f.fromX+(f.targetX-f.fromX)*u;f.y=f.fromY+(f.targetY-f.fromY)*u;f.z=4*Math.min(180,f.y-423)*t*(1-t);
   if(t===1){
    f.face=sign(h.x-f.x);act(f,'rest');f.rest=f.hp>170?1.39:1.04;
    this.shake=16;this.freeze=.067;sound.play('quake');
    for(const dir of [-1,1])this.burst(f.x+dir*94,f.y-14,dir,true,'#ff954c',.68);
    if(Math.hypot((h.x-f.x)/208,(h.y-f.y)/74)<=1)this.damageHero(f,21);
   }
   return true;
  }
  if((f.mode==='idle'||f.mode==='walk')&&!this.lock&&!f.delay&&f.turn%2===0){
   f.targetX=clamp(h.x,this.cam+136,this.cam+W-136);f.targetY=h.y;
   f.face=sign(h.x-f.x);act(f,'aim');f.turn++;sound.play('bakoWarn');return true;
  }
  return false;
 }
 enemy(f,dt){
  const h=this.hero, boss=isBoss(f),quick=f.kind==='hyena'&&!f.weapon&&!(f.mode==='strike'&&f.tool),t=types[f.kind];
  const reach=gear[f.mode==='strike'?f.tool:f.weapon]?.reach||t.reach;
  const dx=h.x-f.x,dy=h.y-f.y,ax=Math.abs(dx),ay=Math.abs(dy);
  if(f.arrival){
   const a=f.arrival;
   if(a.wait>0){a.wait-=dt;return}
   const depth=(a.edge-f.x)*a.side;
   const limit=t.twin?176:boss?265:quick?272:310;
   if(depth<(boss?128:70)||depth<limit&&ax>205){
    const speed=boss?268:quick?399:335;
    move(f,-a.side*speed*dt,0);
    f.offscreen=(a.edge-f.x)*a.side<(boss?128:70);
    return;
   }
   f.arrival=null;f.offscreen=false;f.delay=Math.max(.15,f.delay);
  }
  f.voiceDelay=Math.max(0,(f.voiceDelay||0)-dt);
  f.recoil=Math.max(0,(f.recoil||0)-dt);
  if(f.tauntPending!==undefined){
   f.tauntPending-=dt;
   if(!f.hp||['hurt','held','thrown','ko'].includes(f.mode)||f.tauntPending<-.7)delete f.tauntPending;
   else if(f.tauntPending<=0&&['rest','idle','walk'].includes(f.mode)){
    sound.voice?.(f,'laugh');f.tauntMotion=.36;delete f.tauntPending;
   }
  }
  if(f.tauntMotion)f.tauntMotion=Math.max(0,f.tauntMotion-dt);
  if(f.kind==='gorilla'&&this.bako(f)||this.skill(f,dt))return;
  switch(f.mode){
   case 'held':return;
   case 'thrown':this.flight(f,dt);return;
   case 'ko':return;
   case 'hurt':
    if(f.age>=f.stun){act(f,'idle');f.down=f.dazed=false;f.delay=.16}return;
   case 'rest':
    // La renarde ramène la lanière en reculant. Fenêtre de riposte inchangée.
    if(f.kind==='fox'){
     f.retreat=f.age>.19&&f.age<.49&&ax<190&&dx*f.face>0&&f.x>this.cam+73&&f.x<this.cam+W-73;
     if(f.retreat){const step=dt*145;f.x-=f.face*step;f.walk=(f.walk+1-step/222)%1}
    }
    if(f.age>=f.rest){f.picking=false;act(f,'idle');f.delay=.12}return;
   case 'warn':
    if(f.age>=.94){act(f,'rush');sound.play('titanRush');f.connected=false;sound.play('dash')}return;
   case 'rush':{
    f.x+=f.face*dt*884;
    const edge=this.cam+(f.face>0?W-100:100);
    if(!f.connected&&dx*f.face<148&&dx*f.face> -36&&ay<48){
     this.damageHero(f,20);f.connected=true;
    }
    if((f.x-edge)*f.face>=0){
     f.x=edge;this.shake=11;act(f,'rest');f.rest=1.62;f.face*=-1;sound.play('crash');sound.play('titanWall');
    }return;
   }
   case 'wind':
    if(f.age>=t.wait){f.tool=f.weapon;f.cracked=false;if(boss)sound.play(t.height?'beast'+(f.scout?5:this.chapter-1):f.kind==='gorilla'?'bakoHit':'titanStrike');act(f,'strike');f.connected=false;sound.play('swish');if(!boss&&(f.weapon||quick))sound.voice?.(f,'effort')}return;
   case 'strike':
    if(quick&&f.age<.18)f.x+=f.face*dt*668;
    if(f.kind==='fox'&&!f.cracked&&f.age>=contactTime(f)){sound.play('crack');f.cracked=true}
    if(!f.connected&&f.age>=contactTime(f)&&f.age<(f.kind==='fox'?.167:f.tool?contactTime(f)+.098:.205)&&ay<(boss?50:37)&&dx*f.face> -22&&dx*f.face<(quick?103:reach+16)){
     this.damageHero(f,f.scout?10:t.power+(f.weapon?5:0));f.connected=true;
     if(f.weapon){
      if(f.tool==='glass')this.breakGlass(h.x-f.face*23,h.y-110,h.y,f.face);
      else sound.play(f.tool==='bat'?'heavy':'metal');
     }
     if(f.weapon&&!--f.wear){f.weapon=null}
    }
    if(f.age>.265){
     act(f,'rest');f.rest=boss?.68:quick?.48:f.kind==='fox'?1.17:.73;
     if(quick)f.vx=-f.face*910;
    }return;
  }
  if(!boss&&!f.weapon&&f.kind!=='fox'){
   const o=this.items.find(o=>gear[o.pickup]&&!(o.unlock>this.time)&&Math.abs(o.x-f.x)<78&&Math.abs(o.y-f.y)<40);
   if(o){f.face=sign(o.x-f.x);f.picking=true;this.equip(f,o);act(f,'rest');f.rest=.31;return}
  }
  f.face=sign(dx);
  const charge=f.kind==='rhino'&&f.turn%2===0;
  if(!this.lock&&!f.delay&&ay<29&&(charge||ax<reach)){
   if(charge){act(f,'warn');sound.play('titanWarn');sound.play('charge')}
   else{f.picking=false;act(f,'wind')}
   this.lock=quick?.56:.7;f.turn++;return;
  }
  // Les hyènes contournent par le haut ou le bas puis bondissent en ligne droite.
  const flank=f.kind==='black'&&!f.weapon&&ax>185&&ax<490&&this.enemies.some(o=>
   o!==f&&o.hp&&!o.offscreen&&o.mode!=='held'&&(o.x-h.x)*dx<0&&Math.abs(o.x-h.x)<195);
  const orbit=flank?(h.y<560?72:-72):quick&&ax>295?(f.id%2?66:-66):0;
  const target=clamp(h.y+orbit,TOP,BOTTOM);
  const dirX=ax>reach-17?f.face:ax<(boss?100:67)?-f.face:0;
  const dirY=Math.abs(target-f.y)>9?sign(target-f.y):0;
  const speed=t.speed*dt*(dirX&&dirY?.8:1);
  move(f,dirX*speed,dirY*speed*.79);
 }
 update(dt,input){
  if(this.mode==='pause'||(readingScene(this)&&this.filmHeld))return;
  if(this.joinPick!==null&&(this.mode!=='play'||(this.joinPending-=dt)<=0))this.closeJoin();
  if(this.mode==='showdown'){
   const previous=this.sceneAge;
   this.sceneAge=Math.max(previous,this.brassTime?.()??previous+dt);
   for(const [at,key] of showdownSounds)if(previous<at&&this.sceneAge>=at)sound.play(key);
   if(this.sceneAge>=showdownCuts.end)this.fightBlizzard();
   return;
  }
  const previous=this.time;
  this.time+=dt;
  if(['play','fall','lose'].includes(this.mode)&&!(this.mode==='lose'&&!this.team.some(h=>h.credits>0))){const ticks=Math.round(dt*120);this.levelTicks+=ticks;if(Number.isSafeInteger(this.runTicks))this.runTicks+=ticks;}
  if(this.mode==='intro'||this.mode==='ending'){
   const cues=this.mode==='intro'?introSounds:endingSounds[this.dark?'bad':'good'];
   for(const [at,key] of cues)if(this.time>=at&&previous<at)sound.play(key);
   if(this.mode==='ending')return;
   if(this.time>=INTRO_DURATION){this.mode='title';this.time=0}
   return;
  }
  if(this.mode!=='play'&&this.mode!=='fall')return;
  if(this.freeze>0){this.freeze-=dt;return}
  this.shake=Math.max(0,this.shake-51*dt);
  for(const e of this.fx)e.age+=dt;
  this.fx=this.fx.filter(e=>e.age<e.life);
  this.chain=Math.max(0,this.chain-dt);if(!this.chain){this.hits=0;this.chainDamage=0;}
  const left=this.stage*W,group=this.team;
  if(this.mode==='fall'){
   for(const h of group)tickFighter(h,dt);
   if((this.fallen+=dt)>1.17)this.mode='lose';
   return;
  }
  if(this.entrance){
   const step=Math.min(this.entrance,dt);
   this.entrance-=step;
   for(const h of group){
    tickFighter(h,dt);if(!h.hp)continue;move(h,340*step/1.12,0);
    if(!this.entrance)act(h,'idle');
   }
   return;
  }
  this.lock=Math.max(0,this.lock-dt);
  const scrollFrom=this.clear&&this.duo?group.map(h=>({x:h.x,y:h.y,walk:h.walk,age:h.age,mode:h.mode})):null;
  for(const member of group){
   const other=member!==group[0];if(other)this.swap();
   const h=this.hero;tickFighter(h,dt);h.joinAge=Math.max(0,(h.joinAge||0)-dt);
   if(h.mode==='attack')h.age+=dt*(h.profile.rate-1);
   for(const k of ['buffer','evade','use','jump','noticeTime','ultimate','rear'])this[k]=Math.max(0,this[k]-dt);
   h.link=Math.max(0,(h.link||0)-dt);
   if(h.hp)this.player(dt,other?input.p2||quiet:input);
   h.x=clamp(h.x,left+70,left+(this.clear?W+260:W-72));
   if(other)this.swap();
  }
  this.projectiles(dt);
  const lead=()=>Math.max(...group.filter(h=>h.hp).map(h=>h.x));
  if(this.opening){
   if(lead()>=left+this.zones[this.stage].gate&&(input.x>.1||input.p2?.x>.1)){
    this.spawn();
   }
   return;
  }
  this.environment(dt);
  if(this.mode==='fall')return;
  for(const f of this.enemies){
   const distance=h=>h.hp?Math.abs(f.x-h.x)+2*Math.abs(f.y-h.y):Infinity;
   const split=types[f.kind].twin&&this.partner&&group.every(p=>p.hp)&&
    this.enemies.some(b=>b!==f&&b.hp&&types[b.kind].twin);
   const other=split?(group[1].x===group[0].x?f.flank>0:(group[1].x-group[0].x)*f.flank>0):
    this.partner&&distance(group[1])<distance(group[0]);
   if(other)this.swap();
   const h=this.hero;
   tickFighter(f,dt);this.liftStep(f,dt);this.enemy(f,dt);
   if(other)this.swap();
   if(this.mode==='fall')return;
   if(f.hp&&!f.offscreen&&!['rush','leap','held','thrown','signal','dash'].includes(f.mode)){
    // Éviter les piles d'adversaires tout en laissant passer l'esquive.
    for(const g of this.enemies){
     if(g===f||g.mode==='held'||g.offscreen||!g.hp||g.mode==='thrown'||f.mode==='strike')continue;
     if(Math.abs(f.x-g.x)<114&&Math.abs(f.y-g.y)<55&&f.mode!=='wind'){
      f.y=clamp(f.y+sign(f.y-g.y||f.id-g.id)*dt*84,TOP,BOTTOM);
      f.x+=sign(f.x-g.x||f.id-g.id)*dt*60;
     }
    }
    const forming=types[f.kind].twin&&f.turn%2===0&&['idle','walk'].includes(f.mode)&&
     this.enemies.some(b=>b!==f&&b.hp&&types[b.kind].twin);
    if(!forming&&h.mode!=='dodge'&&h.mode!=='fury'&&h.mode!=='wrestle'&&!(h.z>46)&&Math.abs(h.y-f.y)<33&&Math.abs(h.x-f.x)<(isBoss(f)?102:72)){
     const diff=(isBoss(f)?102:72)-Math.abs(h.x-f.x),d=sign(f.x-h.x||h.face);
     f.x+=d*diff*.55;h.x-=d*diff*.45;
    }
    f.x=clamp(f.x,left+70,left+W-70);
   }
  }
  for(const h of group)h.x=clamp(h.x,left+70,left+(this.clear?W+260:W-72));
  this.enemies=this.enemies.filter(f=>f.hp||f.age<(isBoss(f)?1.15:.66));
  if(!this.enemies.length&&!this.clear&&!this.rider&&(!this.zones[this.stage].rest||this.elapsed>1.3)){
   if(this.ride&&!this.ride.arrived&&this.wave===this.zones[this.stage].waves.length-1)return;
   if(this.stage===this.zones.length-1&&this.wave===this.zones[this.stage].waves.length-1){this.healthBonus=Math.round(group.reduce((sum,h)=>sum+h.hp/h.maxHp,0)*1000/group.length);
    this.speedBonus=levelSpeedBonus(this.chapter,this.levelTicks);this.bonus=1000+this.healthBonus+this.speedBonus;
    this.score+=this.bonus;this.closeJoin();this.save(true);this.mode='win';this.traps=[];return}
   if(this.wave+1<this.zones[this.stage].waves.length){
    this.next+=dt;
    if(this.next>=.78){
     this.wave++;
     if(this.chapter===8&&this.stage===7)this.confront();
     else this.spawn();
    }
   }else{
    this.clear=true;this.traps=[];for(const h of group)if(h.hp)h.hp=Math.min(h.maxHp,h.hp+12);sound.play('go');
   }
  }
  if(this.clear){
   const goal=clamp((lead()-left-640)*1.5,0,W)+left;
   let scroll=clamp(goal-this.cam,-700*dt,700*dt);
   // A living partner at the trailing edge follows at their own walking pace.
   // The leading player never has to wait for the other controller to move.
   if(scroll>0&&scrollFrom)for(const [i,h] of group.entries()){
    if(!h.hp)continue;
    const allowance=Math.max(0,scrollFrom[i].x-(this.cam+70))+h.profile.speed*dt;
    scroll=Math.min(scroll,allowance);
   }
   this.cam+=scroll;
   for(const [i,h] of group.entries()){
    if(!h.hp)continue;
    const x=clamp(h.x,this.cam+70,this.cam+W-72),forced=x-h.x;
    h.x=x;
    // Use real world displacement rather than adding the attempted leftward
    // walk and the screen correction together. Keep attack/jump poses intact.
    if(forced>.001&&scrollFrom&&['idle','walk'].includes(h.mode)&&!(h.z>3)){
     const old=scrollFrom[i],dx=h.x-old.x,dy=h.y-old.y;
     if(Math.hypot(dx,dy)>.01){
      if(h.mode!=='walk')act(h,'walk');
      if(old.mode==='walk')h.age=old.age+dt;
      if(Math.abs(dx)>.01)h.face=sign(dx);
      h.walk=old.walk+Math.hypot(dx,dy*1.28)/222;
     }else{act(h,'idle');h.walk=old.walk}
    }
   }
   if(lead()>=left+W+192&&this.cam>=left+W)this.enter(this.stage+1)
  }
 }
}

'use strict';
// A ranked run is only a list of player inputs, never a client-supplied state.
const RANK_VERSION=typeof rankEngineVersion==='string'?rankEngineVersion:'sob-replay-1';
const replayFields=['buffer','jump','evade','use','ultimate'];
const replayKeys={buffer:0,jump:1,evade:2,use:3,ultimate:4};
const replayMaxTicks=720000,replayMaxOps=100000;
function replayAction(g,seat,field,source=1,dir=0){
 if(g.mode!=='play'||!Number.isInteger(seat)||seat<0||seat>1||!replayFields.includes(field)||![0,1].includes(source)||![-1,0,1].includes(dir)||source===0&&seat!==0||source===1&&dir!==0)return false;
 const slot=seat?g.partner:g;if(!slot)return false;
 slot[field]=source===1?.18:({buffer:.19,jump:.17,evade:.14,use:.19,ultimate:.2})[field];
 if(source===0&&field==='buffer'){
  const h=g.hero,face=h.link?h.lastFace:h.face;
  if(dir*face<0&&['attack','idle','walk'].includes(h.mode)){g.rear=.27;h.rearFacing=face}
 }
 return true;
}
function replayClear(g){for(const slot of [g,g.partner])if(slot)for(const k of ['buffer','evade','jump','use','rear','ultimate'])slot[k]=0}
function replayAxes(c){
 const q=x=>Math.round(clamp(Number(x)||0,-1,1)*1000);
 return [q(c.x),q(c.y),+!!c.punch,q(c.p2?.x),q(c.p2?.y),+!!c.p2?.punch];
}
function replayControls(a){return {x:a[0]/1000,y:a[1]/1000,punch:!!a[2],p2:{x:a[3]/1000,y:a[4]/1000,punch:!!a[5]}}}
const replayTerminal=g=>g.mode==='win'&&g.chapter===8||g.mode==='lose'&&!g.team.some(h=>h.credits>0);
class ReplayTape{
 constructor(){this.reset()}
 reset(){this.data=null;this.ticks=0;this.closed=false;this.runId=null}
 start(g){
  this.reset();
  if(g.practice||g.chapter!==1||g.stage!==0||g.score!==0||g.mode!=='play')return;
  this.runId=g.runId;this.data={v:RANK_VERSION,pick:g.pick,p2:g.duo?g.p2:null,back:!!g.backfist,ops:[]};
 }
 event(code,...args){
  if(!this.data||this.closed)return;
  this.data.ops.push([code,...args]);this.bounds();
 }
 bounds(){
  if(this.ticks>replayMaxTicks||this.data.ops.length>replayMaxOps)this.reset();
 }
 tick(g,input){
  if(!this.data||this.closed||g.runId!==this.runId||!['play','fall','lose'].includes(g.mode))return input;
  if(replayTerminal(g)){this.closed=true;return input}
  const a=replayAxes(input),ops=this.data.ops,last=ops.at(-1);
  if(last?.[0]>0&&last.slice(1).every((v,i)=>v===a[i]))last[0]++;
  else ops.push([1,...a]);
  this.ticks++;this.bounds();return replayControls(a);
 }
 after(g){if(this.data&&g.runId===this.runId&&replayTerminal(g))this.closed=true}
 proof(g){
  return this.data&&this.closed&&g.runId===this.runId&&this.ticks>0?this.data:null;
 }
}
const rankReplay=new ReplayTape();
function recordRankAction(seat,field,source=1,dir=0){
 if(replayAction(game,seat,field,source,dir))rankReplay.event(-1,seat,replayKeys[field],source,dir);
}
function replayRank(tape){
 const fail=reason=>{throw Error(reason)};
 if(!tape||tape.v!==RANK_VERSION||!Number.isInteger(tape.pick)||!roster[tape.pick]||typeof tape.back!=='boolean'||tape.p2!==null&&(!Number.isInteger(tape.p2)||!roster[tape.p2]||tape.p2===tape.pick)||!Array.isArray(tape.ops)||!tape.ops.length||tape.ops.length>replayMaxOps)fail('Format invalide');
 const g=new Game(tape.pick);g.practice=true;g.backfist=tape.back;
 if(tape.p2!==null){g.duo=true;g.p2=tape.p2}
 g.start(1,0,0,true);let ticks=0,commands=0,atTick=0;
 for(const op of tape.ops){
  if(!Array.isArray(op)||!Number.isSafeInteger(op[0]))fail('Commande invalide');
  if(replayTerminal(g))fail('Partie déjà terminée');
  const code=op[0];
  if(code>0){
   if(op.length!==7||!['play','fall','lose'].includes(g.mode)||code>replayMaxTicks-ticks||
     ![1,2,4,5].every(i=>Number.isInteger(op[i])&&Math.abs(op[i])<=1000)||
     ![3,6].every(i=>[0,1].includes(op[i])))fail('Axes ou durée invalides');
   const c=replayControls(op.slice(1));commands=0;
   for(let i=0;i<code;i++){
    if(!['play','fall','lose'].includes(g.mode)||replayTerminal(g))fail('Simulation hors jeu');
    g.update(1/120,c);ticks++;
   }
  }else{
   if(atTick!==ticks){atTick=ticks;commands=0}
   if(++commands>128)fail('Trop de commandes entre deux images');
   if(code===-1&&op.length===5&&Number.isInteger(op[2])&&replayFields[op[2]]){
    if(!replayAction(g,op[1],replayFields[op[2]],op[3],op[4]))fail('Action interdite');
   }else if(code===-2&&op.length===2&&Number.isInteger(op[1])&&[0,1].includes(op[1])){
    if(!g.continuePlayer(op[1]))fail('Crédit ou KO invalide');
   }else if(code===-3&&op.length===2&&Number.isInteger(op[1])&&roster[op[1]]&&op[1]!==g.pick){
    if(!g.openJoin())fail('Arrivée J2 interdite');g.joinPick=op[1];
    if(!g.joinPlayer())fail('Personnage J2 invalide');
   }else if(code===-4&&op.length===1&&g.mode==='win'&&g.chapter<8){
    g.start(g.chapter+1,0,g.score,true,g.continuation());
   }else if(code===-5&&op.length===1&&g.mode==='showdown'){
    g.fightBlizzard();
   }else if(code===-6&&op.length===1&&['play','fall','lose','win'].includes(g.mode)){
    replayClear(g);
   }else if(code===-7&&op.length===2&&typeof op[1]==='boolean'&&g.mode==='play'&&(!g.pick||g.duo&&!g.p2)){
    g.backfist=op[1];
   }else fail('Transition interdite');
  }
 }
 if(!replayTerminal(g)||ticks<120||!Number.isSafeInteger(g.score)||g.score<=0)fail('Partie incomplète');
 return {score:g.score,mode:g.duo?'duo':'solo',heroes:g.team.map(h=>h.profile.name).join(' + '),stage:g.chapter,completed:g.mode==='win',ticks,scoring:g.scoring};
}


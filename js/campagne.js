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


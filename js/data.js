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

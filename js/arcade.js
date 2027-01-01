'use strict';
const scoreKey='streetsOfBeasts-records-v1';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
let scoreEntry=null,scoreMode='solo',scoreCursor=0;
const sortRecords=(a,b)=>b.score-a.score||(a.ticks??Infinity)-(b.ticks??Infinity)||0;
function scoreRecords(){
 try{const a=JSON.parse(localStorage.getItem(scoreKey));if(Array.isArray(a))return a.filter(x=>x&&Number.isFinite(x.score)&&x.score>=0&&/^[A-Z0-9]{3}$/.test(x.initials)&&['solo','duo'].includes(x.mode)).slice(0,80)}catch{}
 return [];
}
function eligibleScore(g){return !g.practice&&!online.active&&g.score>0&&!scoreRecords().some(r=>r.id===g.runId)}
function openScores(finished=false){
 if(online.active){homeScreen();return}
 if(finished)saveLive(true);
 scoreMode=game.duo?'duo':'solo';scoreCursor=0;scoreScope='local';scorePage=0;rankConfirm=false;
 scoreEntry=finished&&eligibleScore(game)?{id:game.runId,score:game.score,ticks:game.runTicks??null,scoring:game.scoring??SCORING_RULE,mode:scoreMode,initials:'AAA',stage:game.chapter,completed:game.mode==='ending',heroes:game.team.map(h=>h.profile.name).join(' + ')}:null;
 game.mode='scores';keys.clear();cancelTouches();lastMenu='';
}
function shiftScoreLetter(i,d){
 if(!scoreEntry)return;
 const a=scoreEntry.initials.split('');a[i]=alphabet[(alphabet.indexOf(a[i])+d+alphabet.length)%alphabet.length];scoreEntry.initials=a.join('');scoreCursor=i;lastMenu='';
}
function saveScore(){
 if(!scoreEntry)return;
 const records=scoreRecords().filter(r=>r.id!==scoreEntry.id);records.push({...scoreEntry});
 const sorted=records.sort(sortRecords);
 try{localStorage.setItem(scoreKey,JSON.stringify(['solo','duo'].flatMap(mode=>[SCORING_RULE,2,1].flatMap(rule=>sorted.filter(r=>r.mode===mode&&(r.scoring??1)===rule).slice(0,10)))))}catch{}
 const proof=rankReplay.proof(game);clearLive(game);offerRank(scoreEntry,proof);scoreEntry=null;lastMenu='';
}
function scoreControl(dir,ok,back){
 if(back){if(rankConfirm){rankConfirm=false;lastMenu=''}else if(scoreEntry){scoreEntry=null;lastMenu=''}else homeScreen();return}
 if(!scoreEntry){if(dir||ok)padMenu(dir,ok,false);return}
 if(Math.abs(dir)===1){scoreCursor=(scoreCursor+Math.sign(dir)+4)%4;lastMenu=''}
 if(Math.abs(dir)===2&&scoreCursor<3)shiftScoreLetter(scoreCursor,dir<0?1:-1);
 if(ok){if(scoreCursor===3)saveScore();else{scoreCursor++;lastMenu=''}}
}
function arcadeStart(seat){
 if(online.guest){if(!game.partner?.hero.hp&&game.partner?.hero.credits>0&&['play','fall','lose'].includes(game.mode)){online.request('continue2');return true}return false}
 if(!['play','fall','lose'].includes(game.mode))return false;
 if(game.canContinue(seat)){game.continuePlayer(seat);return true}
 if(seat===1&&!game.partner&&!online.active&&game.mode==='play'){
  if(game.joinPick===null)game.openJoin();else finishJoin();return true;
 }
 return false;
}
function finishJoin(){
 if(game.joinPlayer()){if(phoneHost.active){phoneHost.expected[1]=phoneHost.healthy(1);phoneHost.rememberHost()}lastMenu='';return true}
 return false;
}
function joinCommand(dir,ok,cancel){
 if(game.mode!=='play'||game.joinPick===null)return false;
 if(cancel)game.closeJoin();else if(dir)game.chooseJoin(Math.sign(dir));else if(ok)finishJoin();
 return true;
}
function drawScores(g){
 rect(0,0,W,H,'#100d2b');glow(640,255,620,'#323064aa');
 label('TABLEAU DES SCORES',640,78,59,gold,'center',7);
 label(scoreMode==='solo'?'SOLO':'DUO  /  SCORE COMMUN',640,127,23,ice,'center');
 const rows=worldScoreScope()?rankRows().slice(scorePage*10,scorePage*10+10):scoreRecords().filter(r=>r.mode===scoreMode&&((r.scoring??1)===SCORING_RULE)===(scoreScope==='local')).sort(sortRecords).slice(0,10);
 label('RANG',185,183,18,ice);label('JOUEUR',320,183,18,ice);label('COMBATTANTS',485,183,18,ice);label('POINTS',1084,183,18,ice,'right');label(scoreScope==='archive'?'BARÈME':'TEMPS',926,183,18,ice,'right');
 rows.slice(0,scoreEntry||rankConfirm?6:10).forEach((r,i)=>{
  const y=219+i*35;slab(161,y-20,955,31,i%2?'#2a234b':'#1b1736',8);
  label(String((worldScoreScope()?scorePage*10:0)+i+1).padStart(2,'0'),201,y,23,i===0&&scorePage===0?gold:paper);
  label(r.initials,340,y,23,paper);label((r.heroes||'')+(scoreScope==='worldArchive'?'  · V'+r.scoring:''),485,y,20,paper);label(String(r.score).padStart(6,'0'),1084,y,23,r.scoring===undefined||r.scoring===1?'#b8b1ce':gold,'right');if(scoreScope==='archive')label('V'+(r.scoring??1),926,y,19,'#b8b1ce','right');else if(scoreScope!=='archive'&&Number.isSafeInteger(r.ticks))label(levelClock(r.ticks),926,y,19,paper,'right');
 });
 if(!rows.length)label(worldScoreScope()&&rankLoading?'CHARGEMENT…':worldScoreScope()&&!rankBoard?'CLASSEMENT INDISPONIBLE':'AUCUN RECORD POUR LE MOMENT',640,277,27,paper,'center');
 if(scoreEntry){label('TON SCORE : '+scoreEntry.score+'  /  ENTRE TES INITIALES',640,495,28,gold,'center',4);label('↑ ↓  LETTRE     ·     ← →  POSITION     ·     OK  VALIDER',640,553,21,ice,'center')}
 else{
  label(scoreScope==='worldArchive'?'Archives mondiales / anciens barèmes'+(rankPageCount()>1?'  /  PAGE '+(scorePage+1)+'-'+rankPageCount():''):scoreScope==='world'?'Classement mondial • scores vérifiés par rejeu'+(rankPageCount()>1?'  /  PAGE '+(scorePage+1)+'-'+rankPageCount():''):scoreScope==='archive'?'Anciens records locaux / ancien barème':'Classement local sur cet appareil',640,151,16,paper,'center');
  if(rankConfirm){label('Publier les initiales et le journal des commandes pour vérification ?',640,505,20,gold,'center');label('Le contrôle automatique rejoue ces commandes; il n’y a pas de lecteur vidéo.',640,535,15,paper,'center');label('Le journal est supprimé de la file après 48 h.',640,558,15,paper,'center')}
  else if(rankStatus)label(rankStatus,640,559,17,gold,'center');
  if(scoreScope==='world'&&!rankConfirm&&!rankStatus&&!rankOffer)label('Partie classée : départ niveau 1. F5 autorisé sur la même version.',640,559,17,paper,'center');
 }
}
function drawArcadeHUD(g){
 if(!['play','fall','lose'].includes(g.mode))return;
 if(g.joinPick!==null){
  ctx.save();if(!touchDeck.hidden)ctx.translate(0,94);
  slab(435,19,390,130,'#100b29ef',13);
  label('J2  /  CHOISIS TON HÉROS',631,42,19,ice,'center');
  const p=roster[g.joinPick];sprite(p.skin,0,492,120,1,77/atlas[p.skin][0][5]);
  label('‹  '+p.name+'  ›',641,83,27,p.color,'center',3);
  label(keyboardSeat()===1?'FLÈCHES / ENTRÉE':'START / VALIDER',641,116,17,gold,'center');
  ctx.restore();
 }else if(!g.partner&&g.mode==='play'&&touchDeck.hidden){
  label('J2 : '+(keyboardSeat()===1?'ENTRÉE':'START')+' POUR REJOINDRE',630,47,19,ice,'center',4);
 }
 for(const [i,h] of g.team.entries()){
  const x=i?716:302;
  slab(x-64,i?104:138,128,24,'#100b29e8',5);label('CRÉDITS '+(h.credits??ARCADE_CREDITS),x,i?116:150,17,gold,'center');
  if(!h.hp&&h.credits===0)label('ÉLIMINÉ',i?(touchDeck.hidden?625:475):236,73,18,red,'center',4);
 }
}

'use strict';
const byId=id=>document.getElementById(id);
const settings=byId('settings'), nav=byId('nav');
const labels={KeyW:'Monter',KeyS:'Descendre',KeyA:'Gauche',KeyD:'Droite',KeyJ:'Frapper',Space:'Sauter',KeyK:'Esquiver',KeyL:'Saisir / Objet',KeyI:'Furie',KeyP:'Pause'};
const defaults=Object.fromEntries(Object.keys(labels).map(k=>[k,k]));
const allowed=k=>/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft|ShiftRight|Numpad[0-9])$/.test(k)&&!['KeyT','KeyB','KeyF','KeyM','KeyN','KeyO'].includes(k);
function readBinds(){
 try{
  const saved=JSON.parse(localStorage.getItem('streetsOfBeasts-touches'));
  const all=Object.keys(labels).map(k=>saved[k]);
  if(all.every(allowed)&&new Set(all).size===all.length)return Object.fromEntries(Object.keys(labels).map(k=>[k,saved[k]]));
 }catch{}
 return {...defaults};
}
let binds=readBinds(), listening='',lastMenu='';
const actualKey=code=>Object.keys(binds).find(k=>binds[k]===code)??(labels[code]?null:code);
const names={KeyW:'Z',KeyA:'Q',KeyZ:'W',KeyQ:'A',Space:'Espace',ShiftLeft:'Maj G',ShiftRight:'Maj D'};
const keyName=id=>names[binds[id]]||binds[id].replace(/^Key|^Digit/,'').replace('Numpad','Pavé ');
const defaultHint='Clique sur une action puis appuie sur la touche voulue. Les flèches restent actives. Échap annule la saisie.';
function drawBinds(){
 const grid=byId('binds');grid.replaceChildren();
 for(const [id,title] of Object.entries(labels)){
  const b=button(title,()=>{padCapture='';padPanel();listening=id;drawBinds();byId('bindInfo').textContent='Nouvelle touche pour « '+title+' »…'});
  const badge=document.createElement('b');badge.textContent=listening===id?'…':keyName(id);
  b.append(badge);b.dataset.key=id;if(listening===id)b.className='listen';grid.append(b);
 }
}
function storeBinds(){
 try{localStorage.setItem('streetsOfBeasts-touches',JSON.stringify(binds))}catch{}
 listening='';drawBinds();lastMenu='';
}
function settingKey(e){
 if(!listening)return;
 e.preventDefault();
 if(e.repeat)return;
 const key=e.code,hint=byId('bindInfo');
 if(key==='Escape'){listening='';drawBinds();hint.textContent=defaultHint;return}
 if(!allowed(key)||e.ctrlKey||e.altKey||e.metaKey){hint.textContent='Touche réservée. Choisis une autre lettre, un chiffre, Espace ou Maj.';return}
 const prev=actualKey(key),id=listening;
 if(labels[prev])binds[prev]=binds[id];
 binds[id]=key;storeBinds();
 hint.textContent=labels[id]+' avec '+keyName(id)+(labels[prev]&&prev!==id?' • '+labels[prev]+' avec '+keyName(prev):'');
}
function volumeLabels(){
 const music=byId('musicVol'),effects=byId('sfxVol');
 music.value=slider.value;effects.value=sound.effects;
 for(const el of [music,effects])el.nextElementSibling.textContent=el.value+' %';
 byId('mute').textContent=sound.muted?'Activer le son':'Couper le son';
}
function openSettings(){
 finalBrass.hold();
 keys.clear();listening='';volumeLabels();drawBinds();byId('bindInfo').textContent=defaultHint;
 padCapture='';padPanel();drawTouchLayout();byId('phoneSettings').disabled=online.active;settings.showModal();settings.scrollTop=0;
}
byId('musicVol').oninput=e=>{slider.value=e.target.value;slider.oninput();volumeLabels()};
byId('sfxVol').oninput=e=>{
 sound.effects=Number(e.target.value);sound.mix();volumeLabels();
 try{localStorage.setItem('streetsOfBeasts-effets',sound.effects)}catch{}
};
byId('sfxVol').onchange=()=>sound.play('hit');
byId('mute').onclick=()=>{toggleAudio();soundtrack.volume();volumeLabels()};
byId('defaults').onclick=()=>{binds={...defaults};storeBinds();byId('bindInfo').textContent=defaultHint};
byId('leaveSettings').onclick=byId('saveSettings').onclick=()=>settings.close();
byId('phoneSettings').onclick=()=>{if(online.active)return;settings.close();phoneHost.open()};
settings.addEventListener('close',()=>{listening='';keys.clear();last=performance.now();lastMenu=''});
// The stage-clear jingle and score get a short, uninterrupted moment.
 // Each controller must go neutral before it can operate the new menu.
let resultGate=null;
function resultState(g){
 if(g.mode!=='win'){resultGate=null;return null}
 const key=g.chapter+':'+g.runId;
 if(resultGate?.key!==key)resultGate={key,until:performance.now()+1800,armed:new Set()};
 return resultGate;
}
function resultReady(g){
 const gate=resultState(g);return !gate||performance.now()>=gate.until;
}
function resultDevice(g,id,held){
 const gate=resultState(g);
 if(!gate)return true;
 if(!resultReady(g))return false;
 if(!held)gate.armed.add(id);
 return gate.armed.has(id);
}
function syncMenu(g,pad){
 const resultOpen=resultReady(g);
 const token=[g.mode,resultOpen,g.chapter,g.pick,pad,g.backfist,g.duo,g.p2,!!liveRecord,online.savedGuest?.()?.code||'',g.dark,g.joinPick,g.hero.credits,!!g.hero.hp,g.partner?.hero.credits,!!g.partner?.hero.hp,scoreMode,scoreEntry?.initials,scoreCursor,scoreScope,scorePage,rankOffer?.entry.id,rankConfirm,rankBusy,rankLoading,rankStatus,rankPageCount(),displayPad,inEpilogue(g),g.filmHeld,mobileUI,typeof touchDeck!=='undefined'&&touchDeck.hidden,typeof phoneHost!=='undefined'&&phoneHost.active].join('/');
 const tactile=mobileUI&&!pad;
 if(lastMenu===token)return;
 lastMenu=token;const prior=padFocus?.id;nav.replaceChildren();
 if(!resultOpen){focusPad(null);return}
 const block=(parent,cls,tag='div')=>{
  const d=document.createElement(tag);d.className=cls;parent.append(d);return d;
 };
 const add=(parent,id,name,cb,cls='')=>{
  if(tactile)name=name.replace(/^(Entrée|[PNO])\s*•\s*/,'');
  const b=button(name,()=>{sound.init();allowMusic();cb();syncMenu(g,pad)});
  b.id=id;b.className=cls;parent.append(b);return b;
 };
 const home=row=>add(row,'home','Menu principal',()=>action('KeyT'));
 const options=row=>add(row,'options','Réglages',openSettings);
 const music=row=>add(row,'tracks','Bande originale',openMusic);
 if(g.mode==='scores'){
  const row=block(nav,'row scoreActions');
  if(scoreEntry){
   for(let i=0;i<3;i++){const b=add(row,'initial'+i,scoreEntry.initials[i],()=>shiftScoreLetter(i,1),scoreCursor===i?'primary':'');b.setAttribute('aria-label','Initiale '+(i+1)+' : '+scoreEntry.initials[i])}
   add(row,'scoreSave','Valider',saveScore,scoreCursor===3?'primary':'');
  }else{
   if(rankConfirm){
    add(row,'rankConfirm','Publier',publishRank,'primary');
    add(row,'rankCancel','Annuler',()=>{rankConfirm=false;lastMenu=''});
   }else{
    add(row,'scoreSolo','Solo',()=>rankSelectMode('solo'),scoreMode==='solo'?'primary':'');
    add(row,'scoreDuo','Duo',()=>rankSelectMode('duo'),scoreMode==='duo'?'primary':'');
    add(row,'rankScope',scoreScope==='world'?(scoreRecords().some(r=>(r.scoring??1)!==SCORING_RULE)?'Archives':'Local'):scoreScope==='archive'?'Local':'Mondial',rankChangeScope);
    if(rankOffer&&!rankBusy)add(row,'rankSubmit','Publier',askRankPublish);
    add(row,'scoreHome','Retour',homeScreen);
    if(scoreScope==='world'){
     add(nav,'rankRefresh','↻',fetchRankBoard,'rankRefresh');
     if(rankPageCount()>1){const pages=block(nav,'row rankPages');add(pages,'rankPrev','‹',()=>{scorePage=Math.max(0,scorePage-1);lastMenu=''});add(pages,'rankNext','›',()=>{scorePage=Math.min(rankPageCount()-1,scorePage+1);lastMenu=''})}
    }
   }
  }
 }else if(g.mode==='start'){
  add(nav,'startGame',online.savedGuest?.()?'Reconnexion au duo ›':liveRecord?'Reprendre la partie ›':mobileUI?'Démarrer ›':'Appuyez sur Start ›',beginIntro,'primary startPrompt');
  if(liveRecord||online.savedGuest?.())add(nav,'startHome','Menu principal',()=>{online.forgetSession?.();noteLiveInactive();homeScreen()},'menu startHome');
  if(phoneAvailable&&(!mobileUI||tvDevice))add(nav,'tvMode','Mode TV',startTV,'menu')
 }else if(g.mode==='intro'||readingScene(g)){
  if(readingScene(g))add(nav,'readFilm',(pad?padLabel('pause'):'P')+'   •   '+(g.filmHeld?'Reprendre ▶':'Pause Ⅱ'),pause,'skip');
  add(nav,'skip',(pad?padLabel('ok'):'Entrée')+'   •   Passer ▶',skipFilm,'skip');
 }else if(g.mode==='title'){
  const box=block(nav,'stack home');
  const saved=checkpoint();
  add(box,'start',saved?'Nouvelle partie   ▶':'Jouer   ▶',confirmPlay,'primary');
  if(liveRecord)add(box,'saved',exactResumeLabel(),()=>action('KeyN'));
  else if(saved)add(box,'saved',(pad?padLabel('level'):'N')+'   •   Reprendre   '+(saved.choice?'Choix final':'0'+saved.chapter+' / 0'+(saved.stage+1))+'   •   '+roster[saved.pick].name+(saved.duo?' + '+roster[saved.p2].name:''),()=>action('KeyN'));
  const row=block(box,'row');options(row);music(row);add(row,'records','Scores',()=>openScores());
  if(!phoneHost.active)add(nav,'duoNet','Duo en ligne',()=>online.open(),'menu');
  add(nav,'replay','↻   Revoir l’intro',beginIntro,'menu');
 }else if(g.mode==='select'){
  add(nav,'switchLevel',(pad?padLabel('level'):'N')+'  •  Niveau suivant',()=>action('KeyN'),'switch');
  add(nav,'coop',(pad?padLabel('duo'):'O')+'  •  '+(g.duo?'Duo':'Solo'),duo,'coop');
  if(g.duo)add(nav,'player2','J2   ▲ ▼   '+roster[g.p2].name,()=>choose('p2',1),'player2');
  if(tactile){
   const row=block(nav,'row pickTouch');
   add(row,'backTouch','‹  Retour',homeScreen);
   add(row,'goTouch','Valider   ▶',confirmPlay,'primary');
   add(row,'nextTouch','Changer  ›',()=>choose('pick',1));
  }
 }else if(g.mode==='play'){
  if(!g.hero.hp&&g.hero.credits>0&&!online.guest)add(nav,'continue1','J1 : START / Continuer',()=>arcadeStart(0),'continueOne');
  if(g.partner&&!g.partner.hero.hp&&g.partner.hero.credits>0)add(nav,'continue2','J2 : START / Continuer',()=>arcadeStart(1),'continueTwo');
  if(touchDeck.hidden)add(nav,'menu',tactile?'Pause':'Menu',pause,g.duo?'menu two':'menu').insertAdjacentHTML('afterbegin','<i>Ⅱ</i>');
 }else if(g.mode==='pause'){
  const box=block(nav,'pause'),left=block(box,'');
  const local=online.guest?g.partner.hero:g.hero;
  left.innerHTML='<small>'+local.profile.name+' &nbsp; / &nbsp; Niveau 0'+g.chapter+'</small><strong>PAUSE</strong>';
  const list=block(left,'','nav');
  add(list,'resume','Reprendre   ▶',pause,'primary');options(list);music(list);home(list);
  const help=block(box,'help');
  help.innerHTML='<h2>Commandes</h2>';
  const attack=pad?padLabel('punch'):keyName('KeyJ');
  for(const [name,value] of tactile?[
   ['Déplacement','Stick gauche'],['Coup arrière','Arrière + frappe'],
   ['Coup sauté','Saut puis frappe'],['Prendre / Lancer','Objet'],
   [local.profile.style.name,'Furie à 100 %']
  ]:[
   ['Déplacement',pad?'Stick / Croix':'Flèches ou '+['KeyW','KeyA','KeyS','KeyD'].map(keyName).join(' ')],
   ['Frapper',attack],['Coup arrière','Arrière + '+attack],['Sauter',pad?padLabel('jump'):keyName('Space')],['Esquiver',pad?padLabel('evade'):keyName('KeyK')],
   ['Prendre / Lancer',pad?padLabel('use'):keyName('KeyL')],[local.profile.style.name,pad?padLabel('ultimate'):keyName('KeyI')],
   ['Pause',pad?padLabel('pause'):keyName('KeyP')+' / Échap'],...pad?[]:[['Son / Plein écran','M / F']]
  ])block(help,'').innerHTML=name+'<kbd>'+value+'</kbd>';
  block(help,'','p').textContent=['Maintiens la frappe à distance pour charger le crochet.','Après un rebond, frappe à nouveau pour enchaîner.','Saisis deux fois pour faire tournoyer un adversaire.'][online.guest?g.p2:g.pick];
  if(!online.guest&&(!g.pick||g.duo&&!g.p2))add(help,'variant',(pad?padLabel('duo'):'O')+'  •  Coup arrière  /  '+(g.backfist?'Revers':'Coude'),()=>action('KeyO'));
 }else if(['win','lose','ending'].includes(g.mode)){
  if(g.mode==='ending'){add(nav,'home',eligibleScore(g)?'Classement >':'Menu principal',()=>eligibleScore(g)?openScores(true):homeScreen(),'menu');if(pad)focusPad(byId('home'));return}
  const box=block(nav,'stack finish');
  if(g.mode==='lose'){
   for(let i=0;i<g.team.length;i++)if(g.canContinue(i)&&!online.guest)add(box,'continue'+(i+1),'Continuer J'+(i+1)+'  /  '+g.team[i].credits+' crédits',()=>arcadeStart(i),'primary');
   if(online.guest&&g.partner?.hero.credits>0)add(box,'continue2','Continuer J2',()=>arcadeStart(1),'primary');
   if(!g.team.some(h=>h.credits>0))add(box,'continue','Classement',()=>openScores(true),'primary');
   add(box,'home','Menu principal',homeScreen);return;
  }
  add(box,'continue',g.mode==='lose'?'Reprendre   •   Zone 0'+(g.point.stage+1):g.chapter===8?'Ouvrir le coffre   ▶':'Niveau 0'+(g.chapter+1)+'   ▶',confirmPlay,'primary');
  const row=block(box,'row');
  if(g.mode==='lose'&&!online.guest)add(row,'again','Depuis le départ',()=>g.start(g.chapter));
  else options(row);
  home(row);
 }else if(g.mode==='choice'){
  const row=block(nav,'row decision');
  if(online.guest){row.textContent='Décision du joueur 1…';return}
  for(const [dark,txt] of [[false,'Sauver les preuves'],[true,'Emporter la caisse']]){
   add(row,dark?'money':'files',txt,()=>{g.dark=dark;confirmPlay()},g.dark===dark?'primary':'');
  }
 }
 if(pad&&!settings.open&&!musicDialog.open){
  if(['title','pause','win','lose'].includes(g.mode)||g.mode==='scores'&&!scoreEntry){
   const old=prior&&byId(prior);
   focusPad(old&&nav.contains(old)?old:nav.querySelector('.primary'));
  }else if(g.mode==='choice')focusPad(byId(g.dark?'money':'files'));
 }
}

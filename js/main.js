'use strict';
const game=new Game(), keys=new Set();
const net=typeof online==='undefined'?null:online;
const touch=typeof touchInput==='undefined'?null:touchInput;
try{game.backfist=localStorage.getItem('streetsOfBeasts-revers')==='1'}catch{}
function beginIntro(){
 if(portraitBlocked()||(game.mode==='start'&&sobLandscape.blocksStart()))return;
 if(game.mode!=='start'&&game.mode!=='title')return;
 sobLandscape.clearStartHold();
 if(game.mode==='start'&&online.savedGuest?.()){online.restoreGuest();return}
 if(game.mode==='start'&&liveRecord&&restoreLive())return;
 sound.init();
 keys.clear();game.mode='intro';game.time=0;
}
function audioBlocked(){
 return !sound.muted&&((soundtrack.blocked&&Number(slider.value)>0)||
  ((sound.effects>0||soundtrack.scene==='The Final Brass'&&Number(slider.value)>0)&&sound.ctx?.state==='suspended'));
}
// Un lancement à la manette peut laisser les deux sources bloquées.
// Au premier geste autorisé, reprendre le récit avant le premier bruitage manqué.
let waitingAudio=false;
function skipFilm(){
 if(net?.guest){net.request('skip');return}
 if(game.mode==='intro')homeScreen();
 else if(game.mode==='showdown'){keys.clear();game.fightBlizzard()}
 else if(game.mode==='ending'){game.filmHeld=false;game.time=Math.max(game.time,END_DURATION)}
}
function choose(which,dx){
 const other=which==='pick'?'p2':'pick';
 do{game[which]=(game[which]+dx+3)%3}while(game.duo&&game[which]===game[other]);
 sound.play('pickup');
}
function duo(){
 game.duo=!game.duo;
 if(game.pick===game.p2)choose('p2',1);
}
function homeScreen(){
 if(net?.active){net.leave();return}
 if(liveModes.has(game.mode)){if(game.mode==='lose'&&replayTerminal(game))clearLive(game);else saveLive(true)}noteLiveInactive();
 rankReplay.reset();Object.assign(game,new Game());if(phoneHost.active){game.duo=phoneHost.healthy(1);if(game.duo&&game.p2===game.pick)choose('p2',1)}keys.clear();lastMenu='';
}
let ready=false,usingPad=false;
function pause(){
 if(net?.guest){keys.clear();cancelTouches();net.request(game.mode==='pause'||game.filmHeld?'resume':'pause');return}
 if(readingScene(game)){game.filmHeld=!game.filmHeld;return}
 if(game.mode==='play'||game.mode==='pause')rankReplay.event(-6);
 if(game.mode==='play'){game.closeJoin();game.mode='pause';}
 else if(game.mode==='pause')game.mode='play';
 keys.clear();game.buffer=game.evade=game.jump=game.use=game.rear=game.ultimate=0;
 if(game.partner)for(const k of ['buffer','evade','jump','use','rear','ultimate'])game.partner[k]=0;
}
function confirmPlay(){
 if(!ready||portraitBlocked()||!resultReady(game))return;
 if(net?.guest){
  if(readingScene(game))skipFilm();
  else if(game.mode==='pause')pause();
  else if(game.mode==='lose')arcadeStart(1);
  else if(game.mode==='win')net.request('next');
  else if(game.mode==='ending')homeScreen();
  return;
 }
 sound.init();
 if(game.mode==='start')beginIntro();
 else if(game.mode==='scores')scoreControl(0,true,false);
 else if(game.mode==='pause')pause();
 else if(game.mode==='title'){game.mode='select';game.time=0}
 else if(game.mode==='select'){if(phoneHost.active)phoneHost.expectPlayers();game.primaryPad=usingPad&&controllers().length>0;clearLive(game);game.start();if(!net?.active)rankReplay.start(game);saveLive(true);}
 else if(game.mode==='win'){
  if(game.chapter===8){game.mode='choice';game.time=0;game.dark=false}
  else{rankReplay.event(-4);game.start(game.chapter+1,0,game.score,true,game.continuation());}
 }
 else if(game.mode==='intro'||readingScene(game))skipFilm();
 else if(game.mode==='lose'){if(!arcadeStart(0)&&!game.team.some(h=>h.credits>0))openScores(true);}
 else if(game.mode==='choice'){game.mode='ending';game.time=0;game.filmHeld=false}
 else if(game.mode==='ending'){if(eligibleScore(game))openScores(true);else homeScreen();}
}
function action(k){
 if(!ready||portraitBlocked()||!resultReady(game))return;
 if(game.mode==='scores'){if(k==='Escape'||k==='KeyT')scoreControl(0,false,true);else if(k==='Enter')scoreControl(0,true,false);else if(k.startsWith('Arrow'))scoreControl(({ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2})[k],false,false);else if(scoreEntry&&/^Key[A-Z]$/.test(k)){const a=scoreEntry.initials.split('');if(scoreCursor<3){a[scoreCursor]=k.slice(3);scoreEntry.initials=a.join('');scoreCursor++;lastMenu=''}}return}
 const seat=net?.guest?1:keyboardSeat();
 if(seat===1&&!net?.running&&game.joinPick!==null&&game.mode==='play'){
  if(['ArrowLeft','KeyA','ArrowUp','KeyW','ArrowRight','KeyD','ArrowDown','KeyS','Enter','Space','Escape'].includes(k)){
   const dir=['ArrowLeft','KeyA','ArrowUp','KeyW'].includes(k)?-1:['ArrowRight','KeyD','ArrowDown','KeyS'].includes(k)?1:0;
   joinCommand(dir,k==='Enter'||k==='Space',k==='Escape');keys.clear();return;
  }
  return;
 }
 if(k==='Enter'&&['play','fall','lose'].includes(game.mode)&&arcadeStart(seat)){keys.clear();return}
 if(k==='KeyP'&&['play','fall','lose'].includes(game.mode)&&game.canContinue(seat)&&arcadeStart(seat))return;
 if(net?.guest&&game.mode==='play'&&Object.hasOwn(netActions,k)){net.request(k);return}
 if(net?.guest&&(k==='KeyO'||game.mode==='choice'&&k!=='KeyT'))return;
 if(net?.running&&k==='KeyB'&&game.mode!=='pause')return;
 if(game.mode==='select'){
  if(k==='Escape'){homeScreen();return}
  if(k==='KeyO'){duo();return}
  if(game.duo&&['ArrowUp','ArrowDown'].includes(k)){choose('p2',k==='ArrowUp'?-1:1);return}
  if(k==='KeyN'){game.chapter=game.chapter%8+1;game.practice=game.chapter!==1;game.zones=campaign[game.chapter-1].zones;sound.play('pickup');return}
  const dx=['ArrowLeft','KeyA'].includes(k)?-1:['ArrowRight','KeyD'].includes(k)?1:0;
  if(dx){choose('pick',dx);return}
 }
 if(game.mode==='choice'&&['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(k)){game.dark=['ArrowRight','KeyD'].includes(k);sound.play('pickup');return}
 if(k==='KeyN'&&game.mode==='title'&&(liveRecord||checkpoint())){game.primaryPad=usingPad&&controllers().length>0;resumeOrCheckpoint();return}
 if(k==='KeyN'&&game.mode==='win'){confirmPlay();return}
 if(k==='KeyO'&&game.mode==='pause'&&(!game.pick||game.duo&&!game.p2)){
  game.backfist=!game.backfist;rankReplay.event(-7,game.backfist);
  try{localStorage.setItem('streetsOfBeasts-revers',game.backfist?'1':'0')}catch{}
  sound.play('pickup');return;
 }
 if(k==='KeyB'){openMusic();return}
 if(k==='KeyT'&&['pause','win','lose','ending','choice'].includes(game.mode)){homeScreen();return}
 if((game.mode==='intro'||readingScene(game))&&['Escape','Space'].includes(k)){skipFilm();return}
 if(k==='Enter')confirmPlay();
 if(k==='KeyP'||k==='Escape')pause();
 if(k==='KeyM')toggleAudio();
 if(k==='KeyF'){
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  else document.documentElement.requestFullscreen?.().catch(()=>{});
 }
 if(game.mode==='play'){
  if(k==='KeyJ'){
   if(seat===1){recordRankAction(1,'buffer');return}
   const dir=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
   recordRankAction(0,'buffer',0,dir);
  }
  const field={KeyI:'ultimate',Space:'jump',KeyK:'evade',KeyL:'use'}[k];
  if(field)recordRankAction(seat,field,seat===1?1:0);
 }
}
addEventListener('keydown',e=>{
 if(portraitBlocked()){if(['Enter','Space'].includes(e.code)&&e.target.closest?.('[data-landscape]'))return;if(e.code!=='Escape')e.preventDefault();return}
 if(net&&lobby.open||typeof phoneLobby!=='undefined'&&phoneLobby.open)return;
 if(settings.open){
  if(padCapture&&e.code==='Escape'){e.preventDefault();padCapture='';padPanel();return}
  settingKey(e);return;
 }
 if(musicDialog.open){
  if(e.code==='Escape'){e.preventDefault();musicDialog.close()}
  return;
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(game.mode==='start'){
  if(e.code==='Tab')return;
  if(e.code.startsWith('Arrow')){const b=[...nav.querySelectorAll('button')];if(b.length){e.preventDefault();const i=b.indexOf(document.activeElement);b[i<0?0:(i+(['ArrowLeft','ArrowUp'].includes(e.code)?-1:1)+b.length)%b.length].focus()}return}
  if(!['Enter','Space'].includes(e.code))return;
  if(e.target.closest?.('#startGame,#tvMode'))return;
  e.preventDefault();if(!e.repeat)beginIntro();return;
 }
 if(game.mode==='intro'&&waitingAudio){e.preventDefault();if(!e.repeat)sound.init();return}
 if((game.mode==='intro'||readingScene(game))&&e.code==='Space'){e.preventDefault();if(!e.repeat)skipFilm();return}
 if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(e.code)&&!['play','fall','lose','win'].includes(game.mode))return;
 if(e.code==='Escape'&&['win','lose'].includes(game.mode)){if(resultDevice(game,'keyboard',true))action('KeyT');return}
 if(e.code.startsWith('Arrow')||e.code==='Space'||['Enter','NumpadEnter'].includes(e.code)&&['play','fall','lose','win'].includes(game.mode))e.preventDefault();
 if(e.repeat)return;
 const k=actualKey(e.code==='NumpadEnter'?'Enter':e.code==='Semicolon'&&e.key.toLowerCase()==='m'?'KeyM':e.code);
 if(!k)return;
 sound.init();keys.add(k);if(!resultDevice(game,'keyboard',true))return;usingPad=false;action(k);
});
addEventListener('keyup',e=>keys.delete(actualKey(e.code==='NumpadEnter'?'Enter':e.code)));
addEventListener('blur',()=>{
 keys.clear();
 if(net?.guest&&readingScene(game))net.request('pause');
 else if(game.mode==='showdown')game.filmHeld=true;
 if(!musicDialog.open&&game.mode==='play')pause();
});
canvas.addEventListener('pointerdown',e=>{
 if(portraitBlocked())return;
 if(game.mode==='start')return;
 if(game.mode==='intro'||readingScene(game)){sound.init();return}
 const r=canvas.getBoundingClientRect(),[x,y]=sobLandscape.point(e,r,W,H);
 if(game.mode==='select'){
  if(y>160&&y<538){game.pick=clamp(Math.round((x-254)/386),0,2);if(game.duo&&game.pick===game.p2)choose('p2',1);return}
  if(mobileUI)return;
  if(x>862&&y>540){homeScreen();return}
  if(x<416&&y>540){choose('pick',1);return}
 }
 if(game.mode==='select')confirmPlay();
});
let last,acc=0;
function frame(now){
 const dt=1/120;
 const delta=(now-(last??now))/1000;last=now;
 if(net&&lobby.open){requestAnimationFrame(frame);return}
 if(typeof phoneLobby!=='undefined'&&phoneLobby.open){input();requestAnimationFrame(frame);return}
 if(touch&&portraitBlocked()){if(turnPhone.hidden)adaptPhone();requestAnimationFrame(frame);return}
 if(musicDialog.open||settings.open){if(touch)cancelTouches();const c=input();phoneHost.controls(c);requestAnimationFrame(frame);return}
 const cinematic=game.mode==='intro'||readingScene(game);
 acc+=Math.min(delta,cinematic ? .5 : .075);
 resultDevice(game,'keyboard',keys.size>0);
 const controls=input(touch);
 const locked=audioBlocked();
 if(waitingAudio&&!locked&&game.mode==='intro'&&game.time>=introSounds[0][0])game.time=0;
 waitingAudio=game.mode==='intro'&&locked;
 if(net?.running)net.controls(controls);
 else phoneHost.controls(controls);
 if(net?.guest)acc=0;
 else{
  while(acc>=dt){const recorded=rankReplay.tick(game,controls);game.update(dt,recorded);rankReplay.after(game);acc-=dt}
  if(net?.running)net.snapshot();
 }
 saveLive();
 soundtrack.update(game);
 if(touch){adaptRender(game,delta);syncDeck(game,usingPad)}
 draw(game,usingPad);warmScenery(game);syncMenu(game,usingPad);
 byId('unlock').hidden=['start','scores'].includes(game.mode)||!locked;
 requestAnimationFrame(frame);
}
loadArt().then(()=>{
 prepareIntro();document.getElementById('info').remove();setupPads();game.mode='start';ready=true;adaptPhone();
 byId('unlock').onclick=()=>{sound.init();allowMusic()};
 const reload=performance.getEntriesByType('navigation')[0]?.type==='reload';
 if(reload&&online.savedGuest?.())online.restoreGuest();
 else if(reload&&liveWasActive())restoreLive(true);
 allowMusic();requestAnimationFrame(frame);
 phoneHost.restoreStoredRoom?.().then(ok=>{if(!ok&&tvDevice&&phoneAvailable&&game.mode==='start'&&!liveRecord&&!online.active)startTV()});
}).catch(err=>{document.getElementById('info').textContent='Chargement impossible. Vérifie le dossier art.';console.error(err)});

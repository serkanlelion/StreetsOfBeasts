'use strict';
const lobby=byId('lobby');
const onlineResumeKey='sob-online-resume-v1';
const netActions={KeyJ:'buffer',Space:'jump',KeyK:'evade',KeyL:'use',KeyI:'ultimate'};
class OnlineDuo{
 constructor(){
  this.active=false;this.running=false;this.host=false;this.epoch=0;
  this.picks=[0,1];this.votes=[false,false];this.link=null;this.number=0;
 }
 get guest(){return this.running&&!this.host}
 savedGuest(){
  try{const r=JSON.parse(sessionStorage.getItem(onlineResumeKey));return r&&r.host===false&&/^\d{4}$/.test(r.code)?r:null}catch{return null}
 }
 rememberSession(){
  if(!this.active||!this.running)return;
  try{sessionStorage.setItem(onlineResumeKey,JSON.stringify({host:!!this.host,code:this.link.code}))}catch{}
 }
 forgetSession(){try{sessionStorage.removeItem(onlineResumeKey)}catch{}}
 restoreGuest(){
  const r=this.savedGuest();if(!r||this.active)return false;
  this.restoring=true;this.open();byId('roomPin').value=r.code;this.join(false);return true;
 }
 restoreHost(code){
  if(this.active||!/^\d{4}$/.test(code)||!game.partner||!(lanMode||emulatorMode||internetEnabled))return false;
  this.restoring=true;this.host=true;this.active=true;this.running=true;this.frozen=true;
  this.picks=[game.pick,game.p2];this.votes=[true,true];this.open();
  byId('roomForm').hidden=true;byId('roomTeam').hidden=true;this.roomCode(code);
  this.note('Partie restaurée. Reconnexion du partenaire…');this.link=new DuoLink(true,code,this);this.link.resuming=true;
  this.lastMessage=performance.now();this.link.open();this.timer=setInterval(()=>this.heartbeat(),900);return true;
 }
 note(text){byId('netMessage').textContent=text}
 open(){
  byId('roomForm').hidden=!(lanMode||emulatorMode||internetEnabled);
  byId('roomTeam').hidden=true;byId('roomAdmission').hidden=true;
  this.note(emulatorMode?'Test Firebase local · Aucune donnée réelle.':lanMode?'Réseau local · Crée un salon ou saisis le code de ton partenaire.':
   !internetEnabled?'Ouvre le jeu depuis son adresse HTTPS pour jouer par Internet. Pour essayer sur le même Wi-Fi, lance Tester-coop.cmd.':
   'Partage ton code uniquement avec ton partenaire. La liaison directe peut révéler ton adresse réseau.');
  if(!lobby.open)lobby.showModal();
 }
 join(host){
  if(this.active)return;
  if(!this.restoring)this.forgetSession();
  const code=host?makeRoomCode():byId('roomPin').value.trim();
  if(!/^\d{4}$/.test(code)){this.note('Saisis les 4 chiffres du code.');return}
  if(!window.RTCPeerConnection){this.note('WebRTC indisponible sur ce navigateur.');return}
  sound.init();allowMusic();keys.clear();this.host=host;this.active=true;
  this.link=new DuoLink(host,code,this);
  this.roomCode(code);byId('roomAdmission').hidden=true;
  byId('roomForm').hidden=true;byId('roomTeam').hidden=false;
  this.note(host?'En attente du joueur 2…':'Connexion au salon…');this.team();
  this.lastMessage=performance.now();this.link.open();
  this.timer=setInterval(()=>this.heartbeat(),900);
 }
 roomCode(code){byId('copyRoom').textContent=code}
 waitingAdmission(ticket){this.lastMessage=performance.now();this.admissionWaitUntil??=this.lastMessage+45000;this.note('Demande envoyée. Attends que l’hôte accepte. Identifiant de demande : '+ticket.slice(-4));}
 admission(request){
  this.pendingAdmission=request||null;byId('roomAdmission').hidden=!request||this.link.connected;
  if(request&&!this.link.connected){
   byId('admissionText').textContent='Un joueur veut rejoindre (demande '+request.ticket.slice(-4)+').';
   this.note('Vérifie que c’est ton partenaire, puis accepte.');
  }
 }
 async admit(accept){
  const req=this.pendingAdmission;
  if(!this.host||!req||!this.link?.room)return;
  byId('acceptRoom').disabled=byId('rejectRoom').disabled=true;
  try{await this.link.room.post(accept?'approve':'reject',req.ticket);this.admission(null);this.note(accept?'Partenaire accepté. Connexion…':'En attente du joueur 2.')}
  catch{this.note('Demande expirée. Attends une nouvelle demande.');this.admission(null)}
  finally{byId('acceptRoom').disabled=byId('rejectRoom').disabled=false}
 }
 team(){
  const mine=this.host?0:1,other=1-mine;
  byId('teamStatus').textContent=this.picks.map((p,i)=>'J'+(i+1)+' · '+roster[p].name+(i===mine?' (toi)':'')+(this.votes[i]?' ✓':'')).join('     /     ');
  for(const [i,b] of [...byId('heroOptions').children].entries()){
   b.disabled=!this.link.connected||i===this.picks[other]||this.votes[mine];
   b.classList.toggle('primary',i===this.picks[mine]);
  }
  byId('readyRoom').disabled=!this.link.connected;
  byId('readyRoom').textContent=this.votes[mine]?'Annuler':'Je suis prêt';
 }
 choose(id){
  if(!this.link?.connected||this.running)return;
  if(this.host)this.lobbyAction(0,id);else this.link.send(['pick',id]);
 }
 lobbyAction(i,id){
  if(this.running)return;
  if(id===-1)this.votes[i]=!this.votes[i];
  else if(Number.isInteger(id)&&roster[id]&&id!==this.picks[1-i]&&!this.votes[i])this.picks[i]=id;
  this.link.send(['team',this.picks,this.votes]);this.team();
  if(this.votes.every(Boolean)){
   game.practice=true;game.duo=true;[game.pick,game.p2]=this.picks;clearLive(game);
   game.start(1);this.running=true;this.begin();
  }
 }
 begin(){
  keys.clear();cancelTouches();lastMenu='';lobby.close();this.frozen=false;this.restoring=false;this.rememberSession();
  byId('netPing').hidden=false;this.lastSnap=-Infinity;this.lastAxes=-Infinity;
  if(this.host)this.snapshot(true);
 }
 linked(){
  this.lastMessage=this.rateStart=performance.now();this.rate=0;this.lastEdge=this.lastMove=this.lastSound=this.lastPacket=-1;
  this.remote={...quiet};this.prev=this.next=null;
  this.admissionWaitUntil=null;this.admission(null);this.note('Connectés · Choisissez deux héros différents.');this.team();
  // Attendre que le pair ait aussi ouvert les deux canaux.
  this.link.send(['hello',1]);
 }
 heartbeat(){
  if(!this.active)return;
  const now=performance.now();
  if(this.link.connected){
   if(now-this.lastMessage>4500){this.link.recover();return}
   this.link.send(['ping',now]);
  }else if(!this.host&&((this.admissionWaitUntil&&now>this.admissionWaitUntil)||(!this.admissionWaitUntil&&now-this.lastMessage>70000)))this.failed('Hôte indisponible. Rejoins son salon avec le même code.');
 }
 interrupted(){
  this.frozen=true;keys.clear();cancelTouches();this.remote={...quiet};
  if(this.running){
   if(this.host&&game.mode==='play')pause();
   if(readingScene(game))game.filmHeld=true;
   finalBrass.hold();
  }
  this.note('Connexion interrompue · Partie suspendue. Reconnexion…');
  this.votes=[false,false];byId('roomTeam').hidden=true;
  settings.close();musicDialog.close();if(!lobby.open)lobby.showModal();
 }
 failed(reason){
  if(this.restoring&&this.host&&this.running){
   clearInterval(this.timer);this.link?.close();Object.assign(this,new OnlineDuo());this.forgetSession();
   if(game.mode==='play')pause();saveLive(true);this.open();this.note(reason+' La partie est conservée sur cet écran.');return;
  }
  this.leave(false);this.open();this.note(reason);
 }
 leave(notify=true){
  this.forgetSession();this.restoring=false;
  if(this.active){
   clearInterval(this.timer);
   if(notify)this.link.send(['bye']);
   this.link.close();
   const running=this.running;
   Object.assign(this,new OnlineDuo());
   this.frozen=false;this.prev=this.next=null;this.stateKey=null;
   byId('netPing').hidden=true;cancelTouches();keys.clear();lastMenu='';
   if(running){settings.close();musicDialog.close();homeScreen()}
  }
  lobby.close();
 }
 request(what){
  if(!this.frozen)this.link.send(['cmd',++this.number,this.epoch,what]);
 }
 command(name){
  if(game.mode==='play'&&Object.hasOwn(netActions,name)){
   game.partner[netActions[name]]=.18;return;
  }
  if(settings.open||musicDialog.open)return;
  if(name==='continue2'){if(game.continuePlayer(1))this.snapshot(true);return}
  if(name==='pause'&&(game.mode==='play'||readingScene(game)&&!game.filmHeld))pause();
  else if(name==='resume'&&(game.mode==='pause'||readingScene(game)&&game.filmHeld))pause();
  else if(name==='skip'&&readingScene(game))skipFilm();
  else if(name==='next'&&game.mode==='win')confirmPlay();
  else return;
  this.snapshot(true);
 }
 receive(msg,fast){
  if(!this.active||!Array.isArray(msg))return;
  const [op,n,k,v,y,held]=msg,now=performance.now();
  if(now-this.rateStart>=1000){this.rate=0;this.rateStart=now}
  if(++this.rate>140)return;
  this.lastMessage=now;
  if(op==='bye'){this.failed('Ton partenaire a quitté le salon.');return}
  if(op==='ping'&&Number.isFinite(n)){this.link.send(['pong',n]);return}
  if(op==='pong'&&Number.isFinite(n)){
   this.rtt=Math.max(0,Math.round(now-n));
   const tag=byId('netPing');tag.textContent=(this.host?'J1':'J2')+' · '+this.rtt+' ms';tag.classList.toggle('lag',this.rtt>150);
   return;
  }
  if(op==='hello'&&n===1){
   if(this.host){
    if(this.running)this.begin();
    else{byId('roomTeam').hidden=false;this.lobbyAction(0,this.picks[0])}
   }
   return;
  }
  if(this.host){
   if(op==='pick'&&!fast&&!this.running){this.lobbyAction(1,n);return}
   if(!this.running||this.frozen||!Number.isSafeInteger(n)||k!==this.epoch)return;
   if(op==='move'&&fast&&n>this.lastMove&&Number.isFinite(v)&&Number.isFinite(y)&&typeof held==='boolean'){
    this.remote={x:clamp(v,-1,1),y:clamp(y,-1,1),punch:held};this.lastMove=n;this.movedAt=now;
   }
   if(op==='cmd'&&!fast&&n>this.lastEdge&&typeof v==='string'){
    this.lastEdge=n;this.command(v);
   }
   return;
  }
  if(op==='team'&&!this.running&&Array.isArray(n)&&n.length===2&&n.every(i=>Number.isInteger(i)&&roster[i])&&Array.isArray(k)){
   this.picks=n;this.votes=k;byId('roomTeam').hidden=false;this.team();
  }
  if(op==='snap'&&n?.[1]>this.lastPacket){
   const g=duoWire.decode(n);
   this.lastPacket=n[1];this.epoch=n[2];this.prev=this.next;
   this.next={g,at:now,epoch:this.epoch};
   if(!this.running||this.frozen){this.running=true;this.begin()}
   if(game.mode!==g.mode){
    keys.clear();cancelTouches();
    if(game.mode==='pause'){settings.close();musicDialog.close()}
   }
   this.present(now);
  }
  if(op==='sfx'&&this.running&&!this.frozen&&Number.isSafeInteger(n)&&n>this.lastSound&&typeof v==='string'&&v.length<70){
   this.lastSound=n;sound.play(v);
  }
 }
 snapshot(force=false){
  if(!this.running||this.frozen||!this.host)return;
  const now=performance.now(),key=[game.chapter,game.stage,game.wave,game.mode,game.filmHeld].join('/');
  const changed=this.stateKey!==key||this.checkpoint!==game.point;
  if(changed){
   this.epoch++;this.stateKey=key;this.checkpoint=game.point;this.remote={...quiet};
  }
  if(!force&&!changed&&now-this.lastSnap<39)return;
  this.lastSnap=now;
  this.link.send(['snap',duoWire.encode(game,++this.number,this.epoch)],!force&&!changed);
 }
 present(now){
  if(!this.next)return;
  duoWire.present(game,this.prev,this.next,clamp((now-this.next.at)/42,0,1));
  if(game.mode==='showdown'&&finalBrass.source&&Math.abs(finalBrass.position()-game.sceneAge)>.18){
   finalBrass.hold();finalBrass.offset=game.sceneAge;
  }
 }
 controls(c){
  const now=performance.now();
  if(this.host){
   c.p2=now-this.movedAt<250?this.remote:quiet;
  }else{
   this.present(now);
   if(now-this.lastAxes>=32||c.punch!==this.held){
    this.held=c.punch;this.lastAxes=now;
    this.link.send(['move',++this.number,this.epoch,+c.x.toFixed(3),+c.y.toFixed(3),!!c.punch],true);
   }
  }
 }
}
const online=new OnlineDuo();
byId('createRoom').onclick=()=>online.join(true);
byId('joinRoom').onclick=()=>online.join(false);
byId('acceptRoom').onclick=()=>online.admit(true);
byId('rejectRoom').onclick=()=>online.admit(false);
byId('roomPin').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,4)};
byId('leaveRoom').onclick=()=>online.leave();
byId('readyRoom').onclick=()=>online.choose(-1);
byId('copyRoom').onclick=async()=>{
 try{await navigator.clipboard.writeText(online.link.code);online.note('Code copié.')}catch{online.note('Recopie les quatre chiffres du code.')}
};
roster.forEach((p,i)=>byId('heroOptions').append(button(p.name,()=>online.choose(i))));
lobby.oncancel=e=>{e.preventDefault();online.leave()};
const localPlay=sound.play;
sound.play=function(name){
 if(online.host&&online.running&&!online.frozen&&!online.inSound)
  online.link.send(['sfx',++online.number,game.time,name]);
 const nested=online.inSound;online.inSound=true;
 try{return localPlay.call(this,name)}finally{online.inSound=nested}
};

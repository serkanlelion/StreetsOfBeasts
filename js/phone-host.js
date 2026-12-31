'use strict';
const phoneLobby=byId('phoneLobby'),padStatus=byId('padStatus');
const phoneHostResumeKey='sob-phone-host-resume';
const freshPad=()=>({uid:null,nonce:null,packet:null,seq:-1,received:0,edges:new Set(),dir:0,repeat:0});
class PhoneHost{
 constructor(){this.active=false;this.opening=false;this.slots=[freshPad(),freshPad()];this.expected=[false,false];this.pair=null;this.lastMode='';this.healthBefore=[false,false];this.wasLost=[false,false];this.noticeUntil=0;this.noticeText='';}
 note(t){byId('phoneMessage').textContent=t}
 rememberHost(){
  if(!this.active)return;
  try{sessionStorage.setItem(phoneHostResumeKey,JSON.stringify({code:this.code,uid:this.api.uid,expected:[...this.expected]}))}catch{}
 }
 forgetHost(){try{sessionStorage.removeItem(phoneHostResumeKey)}catch{}}
 async restoreStoredRoom(){
  if(this.active)return true;
  if(this.opening||online.active||!phoneAvailable)return false;
  let saved;try{saved=JSON.parse(sessionStorage.getItem(phoneHostResumeKey))}catch{}
  if(!saved||!/^\d{4}$/.test(saved.code))return false;
  this.opening=true;
  try{
   const api=await phoneAPI();
   if(api.uid!==saved.uid||!this.opening)throw Error('Identité du salon perdue');
   const root=api.ref(saved.code),r=(await api.db.get(root)).val();
   if(!r||r.host!==api.uid)throw Error('Salon expiré');
   await api.db.set(api.db.child(root,'pulse'),api.stamp());
   this.expected=[!!saved.expected?.[0],!!saved.expected?.[1]];this.rehydrating=true;
   this.activateRoom(api,root,saved.code);this.note('Salon restauré. Les téléphones restent autorisés.');
   return true;
  }catch{this.opening=false;this.forgetHost();return false}
 }
 async open(){
  if(online.active){return}
  const start=game.mode==='start';
  phoneLobby.classList.toggle('tv-start',start);
  byId('phoneTitle').textContent=start?'Mode TV : choisis ta manette':'Manettes téléphone';
  byId('phonePlay').textContent=start?'Démarrer ›':'Jouer ›';
  if(!phoneLobby.open)phoneLobby.showModal();
  if(this.active){this.render();return}
  if(this.opening)return;
  if(!phoneAvailable){this.note('Ouvre le jeu depuis son adresse en ligne pour connecter les téléphones.');return}
  this.opening=true;this.note('Création du salon manettes…');
  try{
   const api=await phoneAPI();
   if(!this.opening)return;
   let root,code;
   for(let i=0;;i++){
    code=phonePin();root=api.ref(code);
    try{await api.db.set(root,{host:api.uid,created:api.stamp(),pulse:api.stamp()});break}
    catch(e){if(i>=5)throw e}
   }
   this.activateRoom(api,root,code);
  }catch(e){this.opening=false;this.note('Connexion Firebase impossible. Réessaie.');console.warn('Phone pairing',e)}
 }
 activateRoom(api,root,code){
   this.api=api;this.root=root;this.code=code;this.active=true;this.opening=false;
   byId('phoneCode').textContent=code;
   const page=new URL('manette.html',phoneEmulator?location.href:phoneGameUrl);
   if(phoneEmulator)page.searchParams.set('firebase-test','1');
   page.searchParams.set('code',code);byId('phoneJoinLink').href=page.href;qrForPhone(page,1,byId('phoneQR1'));qrForPhone(page,2,byId('phoneQR2'));
   byId('phonePair').hidden=false;byId('phoneEnd').hidden=false;
   this.note('Scanne le QR du joueur souhaité : le code est déjà rempli. Accepte les demandes sur cet écran.');
   // The server pulse expires after 90s. Explicit quit removes the room; F5 retains approval.
   this.stop=api.db.onValue(root,snap=>{
    if(!this.active)return;
    const r=snap.val();if(!r){this.lost();return}
    const was=this.pair;this.pair=r;
    for(const i of [0,1])this.receive(i,r.slots?.[i+1]);this.rehydrating=false;
    // Do not redraw the lobby at the controller sample rate.
    const signature=JSON.stringify([r.slots?.[1]?.request,r.slots?.[1]?.approved,r.slots?.[2]?.request,r.slots?.[2]?.approved,this.slots.map(s=>!!s.packet)]);
    if(signature!==this.signature){this.signature=signature;this.render()}
   },()=>this.lost());
   this.beat=setInterval(()=>api.db.set(api.db.child(root,'pulse'),api.stamp()).catch(()=>this.lost()),20000);
   this.monitor=setInterval(()=>this.monitorPads(),300);
   this.rememberHost();lastMenu='';
 }
 receive(i,data){
  let s=this.slots[i],uid=data?.approved||null,nonce=data?.request?.nonce||null,p=data?.state;
  if(uid!==s.uid||nonce!==s.nonce){s=this.slots[i]=freshPad();s.uid=uid;s.nonce=nonce}
  if(!uid||!p||!Number.isSafeInteger(p.seq)){
   if(s.packet){s.packet=null;s.edges.clear();s.dir=0;s.received=0}
   return;
  }
  if(p.seq<=s.seq)return;
  const valid=Number.isFinite(p.x)&&Number.isFinite(p.y)&&typeof p.hit==='boolean'&&phoneFields.every(k=>Number.isSafeInteger(p[k])&&p[k]>=0);
  if(!valid)return;
  const was=s.packet; s.seq=p.seq;s.received=this.rehydrating&&!was?-Infinity:performance.now();
  if(was)for(const k of phoneFields)if(p[k]>was[k])s.edges.add(k);
  s.packet=p;
 }
 healthy(i){const s=this.slots[i];return !!s.packet&&performance.now()-s.received<1200}
 required(i){const h=game.team[i];return this.expected[i]&&(!h||h.hp||h.credits>0)}
 monitorPads(){
  if(!this.active)return;
  const blocked=this.expected.map((v,i)=>this.required(i)&&!this.healthy(i));
  if(blocked.some(Boolean)&&game.mode==='play'){pause();this.autoPaused=true;}
  const lost=blocked.map((v,i)=>v?'J'+(i+1):null).filter(Boolean);
  padStatus.hidden=!this.active;
  padStatus.textContent=lost.length?'Manette '+lost.join(' / ')+' déconnectée · pause':this.slots.map((s,i)=>s.uid?'J'+(i+1)+' '+(this.healthy(i)?'●'+(Number.isInteger(s.packet?.battery)?' '+s.packet.battery+' %':''):'○'):'').filter(Boolean).join('   ');
  padStatus.classList.toggle('lost',!!lost.length);
  for(let i=0;i<2;i++){
   const healthy=this.healthy(i);
   if(this.expected[i]&&this.healthBefore[i]&&!healthy){this.wasLost[i]=true;this.noticeText='Manette J'+(i+1)+' déconnectée';this.noticeUntil=performance.now()+4000}
   if(healthy&&this.wasLost[i]){this.wasLost[i]=false;this.noticeText='Manette J'+(i+1)+' reconnectée — prête';this.noticeUntil=performance.now()+4000}
   this.healthBefore[i]=healthy;
  }
  this.updateNotice();
  if(phoneLobby.open)this.refreshLive();
 }
 updateNotice(){
  const notice=byId('padNotice'),open=byId('padNoticeOpen');
  if(!this.active||phoneLobby.open||portraitBlocked()){notice.hidden=true;return}
  const pending=[0,1].filter(i=>{const r=this.pair?.slots?.[i+1];return r?.request&&!r.approved});
  const message=pending.length?'Demande de connexion : '+pending.map(i=>'J'+(i+1)).join(' / '):performance.now()<this.noticeUntil?this.noticeText:'';
  notice.hidden=!message;open.hidden=!pending.length;
  if(message&&byId('padNoticeText').textContent!==message)byId('padNoticeText').textContent=message;
 }
 refreshLive(){
  for(const i of [0,1]){
   const el=byId('padSlotStatus'+(i+1));if(!el)continue;
   const s=this.slots[i],r=this.pair?.slots?.[i+1];
   el.textContent=s.uid?(this.healthy(i)?'Connectée'+(Number.isInteger(s.packet?.battery)?' · '+s.packet.battery+' %':''):'Déconnectée · autorisée'):r?.request?'Demande '+r.request.nonce.slice(-4):'Disponible';
  }
  byId('phonePlay').disabled=!this.healthy(0)&&!this.healthy(1);
 }
 render(){
  if(!this.active)return;
  for(const i of [0,1]){
   const n=i+1,r=this.pair?.slots?.[n],s=this.slots[i],request=r?.request&&!r?.approved;
   const approve=byId('padApprove'+n),reject=byId('padReject'+n),remove=byId('padRemove'+n);
   approve.hidden=reject.hidden=!request;remove.hidden=!s.uid;
  }
  this.refreshLive();this.updateNotice();
 }
 async admit(i,yes){
  const n=i+1,r=this.pair?.slots?.[n],req=r?.request;
  if(!this.active||!req||r.approved)return;
  const {db}=this.api,slot=db.child(this.root,'slots/'+n);
  try{
   if(yes)await db.update(slot,{approved:req.uid,'request/accepted':true});
   else await db.remove(db.child(slot,'request'));
  }catch{this.note('Demande expirée, réessaie depuis le téléphone.')}
 }
 async remove(i){
  if(!this.active)return;
  const {db}=this.api;await db.remove(db.child(this.root,'slots/'+(i+1))).catch(()=>{});
 }
 begin(){
  if(!this.active||!this.healthy(0)&&!this.healthy(1))return;
  sound.init();allowMusic();keys.clear();cancelTouches();
  if(game.mode==='start'||game.mode==='intro'){game.duo=!!this.slots[1].uid;if(game.mode==='start')beginIntro()}else if(game.mode==='title'||game.mode==='select'){
   game.duo=!!this.slots[1].uid;
   if(game.duo&&game.p2===game.pick)choose('p2',1);
   game.mode='select';game.time=0;lastMenu='';
  }
  this.expectPlayers();
  this.slots.forEach(s=>s.edges.clear());phoneLobby.close();
 }
 expectPlayers(){
  this.expected=this.slots.map((s,i)=>(!!s.uid||this.expected[i])&&(i===0||game.duo));this.rememberHost();
 }
 lost(){if(!this.active)return;this.leave(false);if(game.mode==='play')pause();this.note('Salon fermé ou réseau indisponible.')}
 leave(remove=true){
  this.opening=false;this.forgetHost();
  if(this.active){
   this.active=false;clearInterval(this.beat);clearInterval(this.monitor);this.stop?.();
   if(remove)this.api.db.remove(this.root).catch(()=>{});
   this.slots=[freshPad(),freshPad()];this.expected=[false,false];this.pair=null;this.signature=null;this.healthBefore=[false,false];this.wasLost=[false,false];this.noticeUntil=0;this.noticeText='';
   if(game.mode==='play')pause();lastMenu='';
  }
  padStatus.hidden=true;byId('padNotice').hidden=true;byId('phonePair').hidden=true;byId('phoneEnd').hidden=true;
  phoneLobby.close();
 }
 menuDir(i,now){
  const s=this.slots[i],p=s.packet;if(!p)return 0;
  let dir=Math.max(Math.abs(p.x),Math.abs(p.y))<.55?0:Math.abs(p.x)>Math.abs(p.y)?Math.sign(p.x):2*Math.sign(p.y);
  const old=s.dir;s.dir=dir;
  if(!dir||dir===old&&now<s.repeat)return 0;
  s.repeat=now+(dir===old?160:350);return dir;
 }
 controls(c){
  if(!this.active||online.active||phoneLobby.open)return;
  const now=performance.now(),mode=game.mode;
  for(const i of [0,1]){
   const s=this.slots[i];if(!s.uid)continue;
   const available=this.healthy(i),p=available?s.packet:{x:0,y:0,hit:false},edges=new Set(s.edges);s.edges.clear();
   if(!available){if(mode==='play'){if(i===0){c.x=c.y=0;c.punch=false}else c.p2={x:0,y:0,punch:false}}continue}
   if(!resultDevice(game,'phone'+i,!!p.hit||Math.abs(p.x)>.23||Math.abs(p.y)>.23||edges.size>0))continue;
   if(mode==='scores'&&i===0){scoreControl(this.menuDir(i,now),edges.has('c')||edges.has('a')||edges.has('p'),edges.has('r'));continue}
   if(['play','fall','lose'].includes(game.mode)){
    if(i===1&&game.joinPick!==null){joinCommand(this.menuDir(i,now),edges.has('c')||edges.has('a')||edges.has('p'),edges.has('r'));continue}
    if(edges.has('p')&&arcadeStart(i))continue;
   }
   if(game.mode==='play'){
    const slot=i===0?game:game.partner;if(!slot)continue;
    if(edges.has('p')||edges.has('r')){pause();return}
    if(i===0){c.x=p.x;c.y=p.y;c.punch=p.hit}else c.p2={x:p.x,y:p.y,punch:p.hit};
    for(const [k,field] of Object.entries({a:'buffer',j:'jump',e:'evade',o:'use',f:'ultimate'}))if(edges.has(k))recordRankAction(i,field);
   }else{
    const dir=this.menuDir(i,now),ok=edges.has('c')||edges.has('a'),back=edges.has('r');
    if(mode==='select'){
     if(dir)choose(i===1?'p2':'pick',Math.sign(dir));
     if(i===0&&back)homeScreen();else if(i===0&&(ok||edges.has('p')))confirmPlay();
    }else if(i===0){
     if(mode==='pause'&&this.expected.some((v,j)=>this.required(j)&&!this.healthy(j)))continue;
     if(mode==='pause'&&edges.has('p')&&!settings.open&&!musicDialog.open){pause();return}
     if(settings.open||musicDialog.open){padMenu(dir,ok,back||edges.has('p'));continue}
     if(readingScene(game)){if(edges.has('p'))pause();else if(ok||back)skipFilm();continue}
     if(mode==='choice'){if(dir)game.dark=dir>0;if(ok)confirmPlay();continue}
     if(['win','lose','ending'].includes(mode)){if(ok)confirmPlay();else if(back)homeScreen();continue}
     if(mode==='title'&&edges.has('p')){confirmPlay();continue}
     if(mode==='title'||mode==='pause'){if(dir||ok||back)padMenu(dir,ok,back);continue}
     if(mode==='start'&&(ok||edges.has('p')))beginIntro();else if(mode==='intro'&&(ok||back||edges.has('p')))skipFilm();
    }
   }
  }
 }
}
const phoneHost=new PhoneHost();
byId('phoneClose').onclick=()=>phoneLobby.close();
byId('padNoticeOpen').onclick=()=>{if(game.mode==='play')pause();phoneHost.open()};
phoneLobby.addEventListener('close',()=>phoneHost.updateNotice());
byId('phoneEnd').onclick=()=>phoneHost.leave();
byId('phonePlay').onclick=()=>phoneHost.begin();
phoneLobby.oncancel=e=>{e.preventDefault();phoneLobby.close()};
for(const i of [0,1]){
 const n=i+1;byId('padApprove'+n).onclick=()=>phoneHost.admit(i,true);
 byId('padReject'+n).onclick=()=>phoneHost.admit(i,false);
 byId('padRemove'+n).onclick=()=>phoneHost.remove(i);
}


/* TV remote can focus approval and start buttons without a mouse. */
phoneLobby.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 const b=[...phoneLobby.querySelectorAll('button:not([hidden]):not(:disabled)')].filter(el=>el.offsetWidth>0);
 if(!b.length)return;
 e.preventDefault();e.stopPropagation();
 const i=b.indexOf(document.activeElement),step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
 b[i<0?0:(i+step+b.length)%b.length].focus();
});
/* Browser scrolling in a rotated top-layer dialog varies between mobiles.
   Translate a vertical swipe in the rendered coordinates to scrollTop. */
let pairingSwipe=null;
phoneLobby.addEventListener('touchstart',e=>{
 if(!sobLandscape.active()||e.touches.length!==1||phoneLobby.scrollHeight<=phoneLobby.clientHeight)return;
 const t=e.touches[0];pairingSwipe={x:t.clientX,y:t.clientY,top:phoneLobby.scrollTop};
},{passive:true});
phoneLobby.addEventListener('touchmove',e=>{
 if(!pairingSwipe||e.touches.length!==1)return;
 const t=e.touches[0],[dx,dy]=sobLandscape.delta(t.clientX-pairingSwipe.x,t.clientY-pairingSwipe.y);
 if(Math.abs(dy)>5&&Math.abs(dy)>Math.abs(dx)){e.preventDefault();phoneLobby.scrollTop=pairingSwipe.top-dy}
},{passive:false});
for(const event of ['touchend','touchcancel'])phoneLobby.addEventListener(event,()=>{pairingSwipe=null},{passive:true});

'use strict';
// Aucune requête au lancement. Le service distant reste fermé avant validation des règles.
const internetEnabled=location.protocol==="https:",iceServers=[{urls:"stun:stun.cloudflare.com:3478"}]; // STUN public gratuit, aucun relais TURN payant
const emulatorMode=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('firebase-test')==='1';
const lanMode=location.protocol==='http:'&&new URLSearchParams(location.search).get('lan')==='1';
const makePin=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
const makeRoomCode=()=>{let n;do{n=crypto.getRandomValues(new Uint16Array(1))[0]}while(n>=60000);return String(n%10000).padStart(4,'0')};
async function localRoom(s){
 let uid=sessionStorage.getItem('sob-seat');
 if(!uid){uid=makePin();sessionStorage.setItem('sob-seat',uid)}
 async function post(op,value){
  const res=await fetch('/signal',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({code:s.code,uid,op,value}),keepalive:op==='quit'});
  if(!res.ok)throw Error('Salon indisponible, complet ou expiré.');
  return res.json();
 }
 if(s.host){
  if(s.resuming){const saved=await post('pulse');if(saved.left||!saved.ticket)throw Error('Salon expiré');}
  else for(let i=0;;i++){try{await post('create',s.ticket);break}catch(e){if(i>=5)throw e;s.code=makeRoomCode()}}
  s.owner.roomCode(s.code);
 }else await post('join',s.ticket);
 let stop=false,timer;
 async function poll(){
  try{
   const data=await post(s.host?'pulse':'read');
   if(stop)return;
   s.signal(data);
   timer=setTimeout(poll,s.connected?3000:320);
  }catch(e){if(!stop)s.fail(e)}
 }
 poll();
 return {post,close(){stop=true;clearTimeout(timer);post('quit').catch(()=>{})}};
}
async function cloudRoom(s){
 if(!emulatorMode&&(!internetEnabled||typeof streetsFirebaseConfig==='undefined'||streetsFirebaseConfig.projectId!=='streets-of-beasts'))
  throw Error('Salons Internet en attente de validation. Le test local reste disponible.');
 const base='https://www.gstatic.com/firebasejs/11.10.0/';
 const [app,auth,db]=await Promise.all(['app','auth','database'].map(m=>import(base+'firebase-'+m+'.js')));
 const name=emulatorMode?'sob-emulator':'sob';
 const config=emulatorMode?{projectId:'demo-streets-beasts',apiKey:'demo-test-key',authDomain:'localhost',databaseURL:'https://demo-streets-beasts-default-rtdb.firebaseio.com'}:streetsFirebaseConfig;
 const prior=app.getApps().find(a=>a.name===name),client=prior||app.initializeApp(config,name);
 const login=auth.getAuth(client),database=db.getDatabase(client);
 if(emulatorMode&&!prior){
  auth.connectAuthEmulator(login,'http://127.0.0.1:19299',{disableWarnings:true});
  db.connectDatabaseEmulator(database,'127.0.0.1',19200);
 }
 await auth.setPersistence(login,auth.browserSessionPersistence);await login.authStateReady();
 const {uid}=login.currentUser||(await auth.signInAnonymously(login)).user;
 const stamp=db.serverTimestamp;
 let root=db.ref(database,'rooms/'+s.code);
 const at=k=>db.child(root,k);
 let stopRoom,stopRequest,beat,disconnect,admitted=false,closed=false,latest=null;
 const listenRoom=()=>{
  stopRoom=db.onValue(root,snap=>{
   latest=snap.val();s.signal(latest||{left:true});
  },e=>{if(!closed)s.fail(e)});
 };
 const activateGuest=async()=>{
  if(admitted||closed)return;
  admitted=true;stopRequest?.();stopRequest=null;
  disconnect=db.onDisconnect(at('answer'));await disconnect.remove();
  if(!closed)listenRoom();
 };
 if(s.host){
  if(s.resuming){
   const saved=(await db.get(root)).val();
   if(!saved||saved.host!==uid||!saved.guest||saved.left)throw Error('Salon expiré');
   await db.set(at('pulse'),stamp());
  }else for(let i=0;;i++){
   try{await db.set(root,{host:uid,created:stamp(),pulse:stamp()});break}
   catch(e){if(i>=5)throw e;s.code=makeRoomCode();root=db.ref(database,'rooms/'+s.code)}
  }
  s.owner.roomCode(s.code);
  // Expiry is enforced by the 90-second heartbeat rule; deliberate leave still removes the room.
  listenRoom();
  beat=setInterval(()=>db.set(at('pulse'),stamp()).catch(e=>{if(!closed)s.fail(e)}),25000);
 }else{
  let saved=null;
  try{saved=(await db.get(root)).val()}catch{}
  if(saved?.guest===uid){
   await db.update(root,{ticket:s.ticket,answer:null});await activateGuest();
  }else{
   // A four-digit PIN is only an address. Approval grants membership;
   // before approval, the guest can read only their own request.
   await db.set(at('request'),{uid,ticket:s.ticket,created:stamp()});
   s.signal({waiting:true});
   stopRequest=db.onValue(at('request'),snap=>{
    if(closed)return;
    const r=snap.val();
    if(!r||r.uid!==uid||r.ticket!==s.ticket){s.fail(Error('Demande refusée ou expirée.'));return}
    if(r.accepted)activateGuest().catch(e=>s.fail(e));
    else s.signal({waiting:true});
   },e=>{if(!admitted&&!closed)s.fail(e)});
  }
 }
 return {async post(op,v){
  if(op==='approve'||op==='reject'){
   const r=latest?.request;
   if(!s.host||!r||r.ticket!==v||latest.guest)throw Error('Demande expirée');
   if(op==='approve')await db.update(root,{guest:r.uid,ticket:r.ticket,'request/accepted':true});
   else await db.remove(at('request'));
  }else await db.set(at(op),v);
 },close(){
  closed=true;clearInterval(beat);stopRoom?.();stopRequest?.();
  (s.host?db.remove(root):admitted?db.set(at('left'),true):db.remove(at('request')))
   .then(()=>disconnect?.cancel()).catch(()=>{});
 }};
}
class DuoLink{
 constructor(host,code,owner){
  Object.assign(this,{host,code,owner,ticket:host?'':makePin(),closed:false,connected:false});
 }
 async open(){
  try{
   this.room=await (lanMode?localRoom:cloudRoom)(this);
   if(this.closed){this.room.close();return}
   if(this.pending)this.signal(this.pending);
  }catch(e){this.fail(e)}
 }
 fail(e){
  if(!this.closed)this.owner.failed(lanMode||emulatorMode?e.message:'Salon refusé, expiré ou service indisponible.');
 }
 signal(r){
  if(this.closed)return;
  if(!this.room){this.pending=r;return}
  if(r.left){this.owner.failed('Ton partenaire a quitté le salon.');return}
  if(r.rejected){this.owner.failed('Demande refusée ou expirée.');return}
  if(r.waiting&&!this.host){this.owner.waitingAdmission(this.ticket);return}
  if(this.host)this.owner.admission(r.guest||r.request?.accepted?null:r.request||null);
  if(this.host&&r.ticket&&this.ticket!==r.ticket){
   this.ticket=r.ticket;this.negotiate();
  }else if(!this.host&&r.offer?.ticket===this.ticket&&r.offer.id!==this.id){
   this.negotiate(r.offer);
  }else if(this.host&&r.answer?.id&&r.answer.id===this.id&&!this.answered){
   this.answered=true;
   this.pc.setRemoteDescription({type:'answer',sdp:r.answer.sdp}).catch(e=>this.fail(e));
  }
 }
 async negotiate(offer){
  if(this.connected)this.owner.interrupted();
  this.drop();
  this.id=offer?.id||makePin();this.answered=false;
  const pc=this.pc=new RTCPeerConnection({iceServers:lanMode||emulatorMode?[]:iceServers});
  const current=()=>!this.closed&&pc===this.pc;
  const lost=()=>{if(current())this.recover()};
  this.timeout=setTimeout(()=>{if(current()&&!this.connected)this.owner.failed('Liaison impossible. Vérifie le réseau et réessaie.')},17000);
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')lost()};
  for(const [key,id] of [['events',0],['flow',1]]){
   const ch=this[key]=pc.createDataChannel(key,{negotiated:true,id,...(id?{ordered:false,maxRetransmits:0}:{})});
   ch.onclose=lost;ch.onerror=lost;
   ch.onopen=()=>{
    if(!current()||this.connected||[this.events,this.flow].some(c=>c.readyState!=='open'))return;
    this.connected=true;clearTimeout(this.timeout);this.owner.linked();
   };
   ch.onmessage=e=>{
    if(!current()||typeof e.data!=='string'||e.data.length>(this.host?512:16000))return;
    try{this.owner.receive(JSON.parse(e.data),id)}catch{this.owner.failed('Données réseau incompatibles.')}
   };
  }
  try{
   if(offer)await pc.setRemoteDescription({type:'offer',sdp:offer.sdp});
   await pc.setLocalDescription(await (offer?pc.createAnswer():pc.createOffer()));
   // Offre et candidats ICE groupés dans une seule écriture par rôle.
   if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
    const timer=setTimeout(resolve,4500);
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}};
   });
   if(current())await this.room.post(this.host?'offer':'answer',{ticket:this.ticket,id:this.id,sdp:pc.localDescription.sdp});
  }catch(e){if(current())this.fail(e)}
 }
 send(msg,flow=false){
  const channel=flow?this.flow:this.events;
  if(!this.connected||channel.readyState!=='open'||channel.bufferedAmount>(flow?32000:65536))return;
  channel.send(JSON.stringify(msg));
 }
 recover(){
  if(this.closed||!this.connected)return;
  this.owner.interrupted();this.drop();
  if(this.host)this.negotiate();
 }
 drop(){
  clearTimeout(this.timeout);this.connected=false;
  const pc=this.pc;this.pc=null;pc?.close();
 }
 close(){
  this.closed=true;this.drop();this.room?.close();
 }
}

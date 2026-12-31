'use strict';
const by=id=>document.getElementById(id);
const join=by('padJoin'),play=by('padPlay'),pin=by('padPin'),stick=by('remoteStick'),info=by('pairInfo');
const params=new URLSearchParams(location.search),rememberKey='sob-phone-approved-seat';
let remembered=null;
try{const r=JSON.parse(localStorage.getItem(rememberKey));if(r&&/^\d{4}$/.test(r.code)&&/^[12]$/.test(r.seat))remembered=r}catch{}
pin.value=(params.get('code')||remembered?.code||'').replace(/\D/g,'').slice(0,4);
const initialSeat=params.get('seat')||remembered?.seat||'1';
if(initialSeat==='2')document.querySelector('[name=seat][value="2"]').checked=true;
pin.oninput=()=>pin.value=pin.value.replace(/\D/g,'').slice(0,4);
let api,root,slotRef,slot,requestNonce,stage='idle',connected=false,disconnect,unsubRequest,unsubApproved,unsubConnection,timer,requestTimer,pending=false,lastWrite=0,dirty=false,seq=0,leaving=false;
function rememberSeat(){
 remembered={code:pin.value,seat:String(slot)};
 try{localStorage.setItem(rememberKey,JSON.stringify(remembered))}catch{}
 updateRelease();
}
function forgetSeat(){remembered=null;try{localStorage.removeItem(rememberKey)}catch{}updateRelease()}
function updateRelease(){by('padRelease').hidden=!remembered||stage!=='idle';if(remembered)by('padRelease').textContent='Libérer ma place J'+remembered.seat}
updateRelease();
let batteryLevel=null;
if(typeof navigator.getBattery==='function')navigator.getBattery().then(b=>{const refresh=()=>{batteryLevel=Math.round(b.level*100);dirty=true;updateBatteryLabel()};refresh();b.addEventListener('levelchange',refresh)}).catch(()=>{});
function updateBatteryLabel(){by('padBattery').textContent=batteryLevel===null?'':'▣ '+batteryLevel+' %';by('padBattery').hidden=batteryLevel===null}
let state={x:0,y:0,hit:false,...Object.fromEntries(phoneFields.map(k=>[k,0]))};
const pointers=new Map(),analog={x:0,y:0};
let digitalLatch=null,digitalUntil=0,digitalTimer;
const message=t=>{info.textContent=t;by('padConnection').textContent=t};
function releaseAll(){
 for(const [id,el] of pointers){el.classList.remove('pressed');try{if(el.hasPointerCapture(id))el.releasePointerCapture(id)}catch{}}
 pointers.clear();clearTimeout(digitalTimer);digitalLatch=null;digitalUntil=0;analog.x=analog.y=0;state.x=state.y=0;state.hit=false;stick.firstElementChild.style.transform='';dirty=true;
}
function resetButtons(){
 releaseAll();state={x:0,y:0,hit:false,...Object.fromEntries(phoneFields.map(k=>[k,0]))};
 seq=Date.now()*100;
 try{seq=Math.max(seq,Number(localStorage.getItem('sob-phone-seq'))||0)}catch{}
 dirty=true;
}
async function send(){
 if(stage!=='play'||!connected||pending)return;
 const now=performance.now();if(now-lastWrite<39||!dirty&&now-lastWrite<420)return;
 pending=true;dirty=false;lastWrite=now;
 const packet={...state,seq:++seq,at:api.stamp(),...(batteryLevel===null?{}:{battery:batteryLevel})};
 try{localStorage.setItem('sob-phone-seq',String(seq))}catch{}
 try{await api.db.set(api.db.child(slotRef,'state'),packet)}
 catch(e){
  if(connected&&stage==='play'){message('Connexion perdue. Rejoins le salon.');await leave(false)}
 }finally{pending=false}
}
function setConnection(yes){
 connected=yes;by('padConnection').textContent=yes?'Connectée':'Reconnexion…';
 if(!yes)releaseAll();
}
async function activate(){
 if(stage==='play')return;
 stage='play';rememberSeat();clearTimeout(requestTimer);unsubRequest?.();unsubRequest=null;
 join.hidden=true;play.hidden=false;by('padPlayer').textContent='J'+slot;
 resetButtons();
 unsubApproved=api.db.onValue(api.db.child(slotRef,'approved'),snap=>{
  if(stage==='play'&&snap.val()!==api.uid){message('Manette déconnectée.');leave(false)}
 },()=>{if(stage==='play'){message('Salon fermé.');leave(false)}});
 unsubConnection=api.db.onValue(api.db.ref(api.database,'.info/connected'),async snap=>{
  if(stage!=='play')return;
  if(snap.val()){
   disconnect=api.db.onDisconnect(api.db.child(slotRef,'state'));
   try{await disconnect.remove();if(stage==='play'){setConnection(true);dirty=true;send()}}catch{setConnection(false)}
  }else setConnection(false);
 });
 timer=setInterval(send,40);
}
async function connect(e,automatic=false){
 e?.preventDefault();
 if(stage!=='idle'||leaving)return;
 const code=pin.value,seat=document.querySelector('[name=seat]:checked').value;
 if(!/^\d{4}$/.test(code)){message('Saisis les quatre chiffres.');return}
 if(!phoneAvailable){message('Ouvre cette page depuis le site HTTPS du jeu.');return}
 stage='joining';slot=seat;updateRelease();by('padConnect').disabled=true;by('padCancel').hidden=false;message('Connexion…');
 try{
  api=await phoneAPI();
  if(stage!=='joining')return;
  root=api.ref(code);slotRef=api.db.child(root,'slots/'+slot);
  let current=null;
  try{current=(await api.db.get(slotRef)).val()}catch{}
  if(stage!=='joining')return;
  if(current?.approved===api.uid){await activate();return}
  if(automatic){forgetSeat();message('Place libérée ou salon fermé. Tu peux rejoindre de nouveau.');await leave(false);return}
  requestNonce=phoneToken();
  await api.db.set(api.db.child(slotRef,'request'),{uid:api.uid,nonce:requestNonce,created:api.stamp()});
  message('Demande '+requestNonce.slice(-4)+' · attends la confirmation sur l’écran.');
  unsubRequest=api.db.onValue(api.db.child(slotRef,'request'),snap=>{
   if(stage!=='joining')return;
   const r=snap.val();
   if(!r||r.uid!==api.uid||r.nonce!==requestNonce){message('Demande refusée ou expirée.');leave(false);return}
   if(r.accepted)activate().catch(()=>{message('Connexion impossible.');leave(false)});
  },()=>{if(stage==='joining'){message('Demande indisponible.');leave(false)}});
  requestTimer=setTimeout(()=>{if(stage==='joining'){message('Demande expirée. Réessaie.');leave(false)}},46000);
 }catch(e){if(stage==='joining'){message('Salon indisponible, joueur déjà pris ou code incorrect.');leave(false)}}
}
async function leave(notify=true){
 if(leaving)return;
 leaving=true;
 const before=stage,oldSlot=slotRef,oldDisconnect=disconnect;
 stage='idle';clearTimeout(requestTimer);clearInterval(timer);unsubRequest?.();unsubApproved?.();unsubConnection?.();
 unsubRequest=unsubApproved=unsubConnection=null;connected=false;pending=false;
 releaseAll();play.hidden=true;join.hidden=false;by('padConnect').disabled=true;by('padCancel').hidden=true;
 if(notify&&oldSlot){
  try{
   // Quitting the controller stops input, but keeps its explicit approval for
   // this room and seat. A deliberate release separately removes the seat.
   await api.db.remove(api.db.child(oldSlot,before==='play'?'state':'request'));
   await oldDisconnect?.cancel();
  }catch{}
  message(before==='play'?'Manette déconnectée. Tu peux revenir sans nouvelle validation.':'Demande annulée.');
 }else if(!notify&&before==='play')forgetSeat();
 slotRef=null;disconnect=null;leaving=false;by('padConnect').disabled=false;updateRelease();
}
by('padJoinForm').onsubmit=connect;by('padCancel').onclick=()=>leave();by('padExit').onclick=()=>leave();
by('padRelease').onclick=async()=>{
 if(!remembered||stage!=='idle'||leaving)return;
 const r=remembered;leaving=true;by('padConnect').disabled=true;by('padRelease').disabled=true;
 try{
  api=await phoneAPI();
  const old=api.db.child(api.ref(r.code),'slots/'+r.seat);
  const data=(await api.db.get(old)).val();
  if(data?.approved===api.uid)await api.db.remove(old);
  forgetSeat();message('Place libérée.');
 }catch{message('Salon indisponible : la place peut être libérée sur l’écran principal.')}
 finally{leaving=false;by('padConnect').disabled=false;by('padRelease').disabled=false;updateRelease()}
};
// A return to the same scanned link restores an approved seat without
// creating requests to unknown rooms or automatically approving a new device.
if(remembered&&params.get('code')===remembered.code&&initialSeat===remembered.seat)connect(null,true);
function updateAxes(){
 clearTimeout(digitalTimer);
 const dirs=new Set([...pointers.values()].map(el=>el.dataset.dir).filter(Boolean));
 if(dirs.size){
  const x=Number(dirs.has('right'))-Number(dirs.has('left')),y=Number(dirs.has('down'))-Number(dirs.has('up')),n=Math.max(1,Math.hypot(x,y));
  state.x=+(x/n).toFixed(2);state.y=+(y/n).toFixed(2);
  digitalLatch={x:state.x,y:state.y};digitalUntil=performance.now()+90;
 }else if(digitalLatch&&performance.now()<digitalUntil&&!analog.x&&!analog.y){
  // A short D-pad tap must survive the 40ms network sampling interval.
  state.x=digitalLatch.x;state.y=digitalLatch.y;
  digitalTimer=setTimeout(()=>{digitalLatch=null;updateAxes()},Math.max(1,digitalUntil-performance.now()));
 }else{digitalLatch=null;state.x=analog.x;state.y=analog.y}
 dirty=true;
}
function steer(e){
 const r=stick.getBoundingClientRect(),[dx,dy]=sobLandscape.delta(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2),d=Math.hypot(dx,dy),range=stick.clientWidth*.32;
 const strength=Math.min(1,Math.max(0,(d/range-.12)/.76)),scale=Math.min(1,range/(d||1));
 const angleX=Math.abs(dx)<d*.19?0:dx,angleY=Math.abs(dy)<d*.19?0:dy,n=Math.hypot(angleX,angleY)||1;
 analog.x=+((angleX/n)*strength).toFixed(2);analog.y=+((angleY/n)*strength).toFixed(2);updateAxes();
 stick.firstElementChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';dirty=true;
}
play.addEventListener('pointerdown',e=>{
 const el=e.target.closest('#remoteStick,[data-act],[data-dir]');
 if(stage!=='play'||!el||e.button!==0||[...pointers.values()].includes(el))return;
 e.preventDefault();el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,el);el.classList.add('pressed');
 if(el===stick)steer(e);
 else if(el.dataset.dir){updateAxes();send()}
 else{const k=el.dataset.act;state[k]++;if(k==='a')state.hit=true;dirty=true}
});
play.addEventListener('pointermove',e=>{if(pointers.get(e.pointerId)===stick)steer(e)});
function release(e){
 const el=pointers.get(e.pointerId);if(!el)return;
 pointers.delete(e.pointerId);el.classList.remove('pressed');
 if(el===stick){analog.x=analog.y=0;stick.firstElementChild.style.transform='';updateAxes()}
 else if(el.dataset.dir){updateAxes();send()}
 else if(el.dataset.act==='a')state.hit=false;
 dirty=true;
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])play.addEventListener(type,release);
play.oncontextmenu=e=>e.preventDefault();
function neutral(){releaseAll();send()}
addEventListener('blur',neutral);addEventListener('resize',neutral);addEventListener('sob-orientation',neutral);addEventListener('pagehide',neutral);
document.addEventListener('visibilitychange',()=>{if(document.hidden)neutral()});


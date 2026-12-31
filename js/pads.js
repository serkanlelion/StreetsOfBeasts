'use strict';
// Le mapping standard utilise les positions physiques sud, est, ouest, nord.
// La sérigraphie, la validation et le retour dépendent du modèle.
const padTypes={
 xbox:{title:'Xbox',buttons:['A','B','X','Y','LB','RB','LT','RT','Vue','Start','LS','RS'],ok:0},
 switch:{title:'Switch',buttons:['B','A','Y','X','L','R','ZL','ZR','−','+','LS','RS'],ok:1},
 ps:{title:'PlayStation',buttons:['✕','○','□','△','L1','R1','L2','R2','Créer','Options','L3','R3'],ok:0}
};
const padActions={punch:'Frapper',jump:'Sauter',evade:'Esquiver',use:'Prendre / Lancer',ultimate:'Furie'};
const padDefault={punch:2,jump:0,evade:1,use:3,ultimate:5};
const bindable=[0,1,2,3,4,5,6,7,10,11],padStorage='streetsOfBeasts-pads-v1';
const padPrefs={profiles:['auto','auto'],maps:{}};
for(const name of Object.keys(padTypes))padPrefs.maps[name]={...padDefault};
try{
 const saved=JSON.parse(localStorage.getItem(padStorage));
 for(const i of [0,1])if(Object.hasOwn(padTypes,saved?.profiles?.[i]))padPrefs.profiles[i]=saved.profiles[i];
 for(const type of Object.keys(padTypes)){
  const map=saved?.maps?.[type],ids=Object.keys(padActions).map(k=>map?.[k]);
  if(ids.every(k=>bindable.includes(k))&&new Set(ids).size===ids.length)padPrefs.maps[type]=map;
 }
}catch{}
function detectPad(id=''){
 if(/nintendo|joy.?con|switch|pro controller|057e/i.test(id))return 'switch';
 if(/054c|dualsense|dualshock|playstation|sony|^wireless controller$/i.test(id)&&!/xbox|xinput|045e/i.test(id))return 'ps';
 return 'xbox';
}
const controllers=()=>Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false&&p.buttons?.length>=4).slice(0,2);
let selectedSlot=0,displayPad='xbox',padCapture='',padFocus=null;
const padState=[];
const typeAt=(slot,p)=>padPrefs.profiles[slot]==='auto'?detectPad(p?.id):padPrefs.profiles[slot];
function padLabel(key,type=displayPad){
 const t=padTypes[type],i=({ok:t.ok,cancel:1-t.ok,level:3,duo:4,pause:9})[key]??padPrefs.maps[type][key];
 return t.buttons[i];
}
function savePads(){
 try{localStorage.setItem(padStorage,JSON.stringify(padPrefs))}catch{}
 lastMenu='';
}
function activeScope(){return settings.open?settings:musicDialog.open?musicDialog:typeof phoneLobby!=='undefined'&&phoneLobby.open?phoneLobby:nav}
function focusPad(el){
 padFocus?.classList.remove('padFocus');padFocus=el;
 if(!el)return;
 el.classList.add('padFocus');el.focus({preventScroll:true});
 if(activeScope()!==nav)el.scrollIntoView({block:'center',behavior:'instant'});
}
function padPanel(){
 const p=controllers()[selectedSlot],type=typeAt(selectedSlot,p),profile=padPrefs.profiles[selectedSlot];
 byId('padSlot').textContent='Manette '+(selectedSlot+1);
 byId('padProfile').textContent=(profile==='auto'?'Auto · ':'Profil · ')+padTypes[type].title+'  ›';
 const hint=byId('padHint');
 hint.textContent=padCapture?'Appuie sur le bouton voulu. '+padLabel('pause',type)+' ou Échap pour annuler.':
  padLabel('ok',type)+' confirmer  •  '+padLabel('cancel',type)+' retour  •  '+padLabel('pause',type)+' pause  •  '+
  (!p?'Manette non connectée':p.mapping==='standard'?'Disposition standard':'Disposition brute, vérifie les touches');
 const grid=byId('padBinds');grid.replaceChildren();
 for(const [key,name] of Object.entries(padActions)){
  const b=button(name,()=>{listening='';padCapture=key;padPanel();focusPad(byId('map-'+key))});
  b.id='map-'+key;b.classList.toggle('listen',padCapture===key);
  const mark=document.createElement('b');mark.textContent=key===padCapture?'…':padLabel(key,type);b.append(mark);grid.append(b);
 }
}
function cyclePad(step=1){
 const order=['auto','switch','xbox','ps'],index=order.indexOf(padPrefs.profiles[selectedSlot]);
 padPrefs.profiles[selectedSlot]=order[(index+step+4)%4];
 displayPad=typeAt(selectedSlot,controllers()[selectedSlot]);padCapture='';savePads();padPanel();
}
function setupPads(){
 byId('padSlot').onclick=()=>{selectedSlot=1-selectedSlot;padCapture='';padPanel()};
 byId('padProfile').onclick=()=>cyclePad();
 byId('padReset').onclick=()=>{
  padPrefs.maps[typeAt(selectedSlot,controllers()[selectedSlot])]={...padDefault};padCapture='';savePads();padPanel();
 };
 settings.addEventListener('close',()=>{padCapture='';focusPad(null)});
 addEventListener('pointerdown',()=>focusPad(null),{capture:true});
 addEventListener('click',()=>{usingPad=false},{capture:false});
}
function mapPad(index,slot,type){
 if(index===9||index===8){padCapture='';padPanel();focusPad(byId('padProfile'));return}
 if(slot!==selectedSlot||!bindable.includes(index))return;
 const map=padPrefs.maps[type],key=padCapture;
 const swap=Object.keys(padActions).find(k=>map[k]===index);
 if(swap)map[swap]=map[key];
 map[key]=index;padCapture='';savePads();padPanel();focusPad(byId('map-'+key));
}
// Parcourir tous les boutons, même sur les boîtes de dialogue défilantes.
// Haut/bas change de ligne, gauche/droite règle une glissière.
function padMenu(dir,ok,cancel){
 const scope=activeScope();
 if(scope===settings&&listening){
  if(cancel){listening='';drawBinds();byId('bindInfo').textContent=defaultHint;focusPad(byId('saveSettings'))}
  return;
 }
 if(cancel){
  if(scope!==nav)scope.close();
  else if(game.mode==='pause')pause();
  else if(game.mode!=='title')homeScreen();
  return;
 }
 const list=[...scope.querySelectorAll('button:not(:disabled),input[type=range]')];
 if(!list.length)return;
 let el=list.includes(padFocus)?padFocus:list.find(b=>b.classList.contains('primary'))||list[0];
 if(scope!==nav&&!list.includes(padFocus))el=list[0];
 if(dir){
  const step=dir>0?1:-1;
  if(Math.abs(dir)===1&&el.type==='range'){
   el.value=clamp(Number(el.value)+5*step,0,100);
   el.dispatchEvent(new Event('input',{bubbles:true}));
  }else if(Math.abs(dir)===1&&el.id==='padProfile')cyclePad(step);
  else el=list[(list.indexOf(el)+step+list.length)%list.length];
 }
 focusPad(el);
 if(ok&&el.type!=='range'){
  el.click();
  if(activeScope()!==scope)focusPad(activeScope().querySelector('button'));
 }
}
function readController(p,i){
 const type=typeAt(i,p),t=padTypes[type],b=p.buttons.map(k=>!!k?.pressed||k?.value>.58);
 const prev=padState[i]&&padState[i].pad===p.id?padState[i]:{buttons:[],dir:0,repeat:0};
 const edges=b.map((v,k)=>v&&!prev.buttons[k]),edge=edges.indexOf(true);
 const axis=n=>Math.abs(p.axes?.[n]||0)>.23?clamp(p.axes[n],-1,1):0;
 let x=Number(!!b[15])-Number(!!b[14])||axis(0);
 let y=Number(!!b[13])-Number(!!b[12])||axis(1);
 if(p.mapping!=='standard'&&p.buttons.length<16){
  const hat=p.axes?.[9];
  if(Number.isFinite(hat)&&Math.abs(hat)<=1&&Math.abs(hat)>.05){
   const a=Math.round((hat+1)*3.5)*Math.PI/4;x=Math.round(Math.sin(a));y=-Math.round(Math.cos(a));
  }
 }
 const dir=Math.max(Math.abs(x),Math.abs(y))<.55?0:Math.abs(x)>Math.abs(y)?Math.sign(x):2*Math.sign(y);
 const now=performance.now(),repeat=dir&&(dir!==prev.dir||now>=prev.repeat);
 padState[i]={pad:p.id,buttons:b,dir,repeat:repeat?now+(dir===prev.dir?145:400):prev.repeat};
 return {i,type,edges,edge,b,x,y,dir:repeat?dir:0,ok:edges[t.ok],cancel:edges[1-t.ok]};
}
function localPadSeat(i,count){
 if(typeof online!=='undefined'&&online.running)return 0;
 if(typeof phoneHost!=='undefined'&&phoneHost.active){if(phoneHost.healthy(0)&&!phoneHost.healthy(1))return 1;if(phoneHost.healthy(1)&&!phoneHost.healthy(0))return 0;}
 return count===1&&!game.primaryPad&&(game.duo||game.joinPick!==null)?1:i;
}
// The single keyboard belongs to J2 when J1 chose the physical pad.
 // Keep the seat across zones and F5; do not infer it from the last UI click.
function keyboardSeat(){
 if(online.running)return 0;
 if(phoneHost.active&&phoneHost.expected[0]&&!phoneHost.expected[1])return 1;
 return game.primaryPad&&controllers().length===1?1:0;
}
function padCommand(c,count){
 const {i,type,edges,edge,dir,ok,cancel}=c;
 usingPad=true;displayPad=type;
 if(typeof allowMusic==='function'&&(!soundtrack.active||soundtrack.blocked))allowMusic();
 sound.init();
 if(settings.open&&padCapture){if(edge>=0)mapPad(edge,i,type);return}
 if(settings.open||musicDialog.open||typeof phoneLobby!=='undefined'&&phoneLobby.open){padMenu(dir,ok,cancel||edges[9]);return}
 if(game.mode==='start'){if(dir)padMenu(dir,false,false);if(ok&&['tvMode','startHome'].includes(padFocus?.id))byId(padFocus.id).click();else if(ok||edges[9])beginIntro();return}
 if(game.mode==='intro'){if(ok||cancel||edges[9])homeScreen();return}
 if(readingScene(game)){
  if(edges[9])pause();else if(ok||cancel)skipFilm();
  return;
 }
 if(game.mode==='scores'){scoreControl(dir,ok||edges[9],cancel);return}
 let seat=localPadSeat(i,count);
 // A keyboard/touch player can also invite the first unused physical pad.
 // Once a pad has actually moved J1, its START remains pause.
 if(game.mode==='play'&&!game.duo&&!game.primaryPad&&count===1&&edges[9]&&!online.active&&!(phoneHost.active&&(phoneHost.healthy(0)||phoneHost.healthy(1))))seat=1;
 if(['play','fall','lose'].includes(game.mode)){
  if(seat===1&&game.joinPick!==null&&joinCommand(dir,ok||edges[9],cancel))return;
  if(edges[9]&&arcadeStart(online.running?(online.guest?1:0):seat))return;
  if(edges[9]&&seat===1&&['fall','lose'].includes(game.mode))return;
 }
 if(game.mode==='play'){
  if(edges[9]){pause();return}
  if(typeof online!=='undefined'&&online.running){
   if(i===0)for(const [key,name] of Object.entries({jump:'Space',punch:'KeyJ',evade:'KeyK',use:'KeyL',ultimate:'KeyI'}))
    if(edges[padPrefs.maps[type][key]])action(name);
   return;
  }
  const slot=seat===1?game.partner:game;
  if(!slot)return;
  for(const [key,field] of Object.entries({jump:'jump',punch:'buffer',evade:'evade',use:'use',ultimate:'ultimate'}))
   if(edges[padPrefs.maps[type][key]])recordRankAction(seat,field);
  return;
 }
 if(game.mode==='select'){
  if(cancel)homeScreen();
  else if(edges[4])duo();
  else if(edges[3])action('KeyN');
  else if(ok||edges[9])confirmPlay();
  else if(dir){
   if(Math.abs(dir)===1)choose(game.duo&&i===1?'p2':'pick',dir);
   else if(game.duo)choose('p2',Math.sign(dir));
  }
  return;
 }
 if(game.mode==='choice'){
  if(dir)game.dark=dir>0;
  if(ok||edges[9])confirmPlay();
  return;
 }
 if(edges[9]){confirmPlay();return}
 if(game.mode==='pause'&&edges[4]){action('KeyO');return}
 if(game.mode==='title'&&edges[3]){action('KeyN');return}
 if(['title','pause','win','lose','ending'].includes(game.mode)){
  syncMenu(game,true);padMenu(dir,ok,cancel);
 }
}
function input(touch){
 const down=(...k)=>Number(k.some(key=>keys.has(key)));
 let x=down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
 let y=down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
 let punch=down('KeyJ'),p2=quiet;
 const keyboard=keyboardSeat();
 if(keyboard===1){if(game.partner)p2={x,y,punch:!!punch};x=y=punch=0;}
 if(touch&&game.mode==='play'){
  if(touch.x||touch.y){x=touch.x;y=touch.y}
  punch=punch||touch.punch;
 }
 const pads=controllers().map(readController);padState.length=pads.length;
 if(!pads.length)usingPad=false;
 const before=game.mode;
 for(const c of pads){
  if(!resultDevice(game,'pad'+c.i,c.b.some(Boolean)||!!c.x||!!c.y))continue;
  if(c.edge>=0||c.dir){
   padCommand(c,pads.length);
   if(before!==game.mode)break;
  }
  if(game.mode!=='play')continue;
  const hit=!!c.b[padPrefs.maps[c.type].punch];
  if(!(typeof online!=='undefined'&&online.running)&&localPadSeat(c.i,pads.length)===1){if(game.partner)p2={x:c.x,y:c.y,punch:hit}}
  else if(!c.i){
   if(c.x||c.y){x=c.x;y=c.y}
   if(!game.duo&&(c.x||c.y||hit||c.edge>=0&&!c.edges[9]))game.primaryPad=true;
   punch=punch||hit;
  }
 }
 return {x,y,punch,p2};
}


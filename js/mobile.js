'use strict';
// Pointer Events : un doigt par commande. Ne jamais injecter de touches dans le clavier.
const touchDeck=byId('touchDeck'),stick=byId('stick'),turnPhone=byId('rotate');
const fingers=new Map(),touchInput={x:0,y:0,punch:false};
let mobileUI=matchMedia('(pointer: coarse)').matches;
// The five physical slots remain fixed; their action, artwork and colour travel together.
const touchSlots=[...touchDeck.querySelectorAll('button[data-key]')];
const touchDefaults=touchSlots.map(b=>b.dataset.key);
const touchActions=Object.fromEntries(touchSlots.map(b=>[b.dataset.key,{html:b.innerHTML,name:b.textContent.trim()}]));
const touchLayoutKey='streetsOfBeasts-touch-layout';
let touchLayout=[...touchDefaults],layoutPick=-1;
try{const saved=JSON.parse(localStorage.getItem(touchLayoutKey));if(Array.isArray(saved)&&saved.length===touchDefaults.length&&new Set(saved).size===saved.length&&saved.every(k=>touchDefaults.includes(k)))touchLayout=saved}catch{}
function applyTouchLayout(save=false){
 cancelTouches();
 touchSlots.forEach((b,i)=>{
  const key=touchLayout[i];b.dataset.key=key;b.innerHTML=touchActions[key].html;
  b.setAttribute('aria-label',touchActions[key].name);b.classList.remove('charged','pressed');
 });
 if(save)try{localStorage.setItem(touchLayoutKey,JSON.stringify(touchLayout))}catch{}
}
function drawTouchLayout(resetPick=true){
 if(resetPick)layoutPick=-1;
 const grid=byId('touchLayoutButtons');
 touchLayout.forEach((key,i)=>{
  let b=byId('touchEdit'+i);if(!b){b=document.createElement('button');b.type='button';b.id='touchEdit'+i;b.className='touchPreview touchPosition'+i;grid.append(b)}b.dataset.key=key;
  b.innerHTML=touchActions[key].html;b.setAttribute('aria-label',touchActions[key].name+' : emplacement '+(i+1));b.setAttribute('aria-pressed',String(layoutPick===i));
  b.onclick=()=>{
   if(layoutPick===i)layoutPick=-1;
   else if(layoutPick<0)layoutPick=i;
   else{[touchLayout[layoutPick],touchLayout[i]]=[touchLayout[i],touchLayout[layoutPick]];layoutPick=-1;applyTouchLayout(true)}
   drawTouchLayout(false);
  };
 });
 byId('touchLayoutHint').textContent=layoutPick<0?'Touche deux boutons pour échanger leurs emplacements.':touchActions[touchLayout[layoutPick]].name+' : choisis un autre emplacement.';
}
byId('touchLayoutReset').onclick=()=>{touchLayout=[...touchDefaults];applyTouchLayout(true);drawTouchLayout()};
applyTouchLayout();drawTouchLayout();
function steer(x,y){
 const distance=Math.hypot(x,y),range=stick.clientWidth*.32;
 const travel=Math.min(1,range/(distance||1));
 stick.firstElementChild.style.transform='translate('+x*travel+'px,'+y*travel+'px)';
 const strength=clamp((distance/range-.18)/.65,0,1);
 const axis=v=>Math.abs(v)<distance*.24?0:v/(distance||1);
 const dx=axis(x),dy=axis(y),n=Math.hypot(dx,dy)||1;
 touchInput.x=dx/n*strength;touchInput.y=dy/n*strength;
}
function releaseTouch(e){
 const el=fingers.get(e.pointerId);
 if(!el)return;
 fingers.delete(e.pointerId);
 el.classList.remove('pressed');
 if(el===stick)steer(0,0);
 if(el.dataset.key==='KeyJ')touchInput.punch=false;
 if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
}
function cancelTouches(){
 for(const pointerId of fingers.keys())releaseTouch({pointerId});
}
function moveStick(e){
 if(fingers.get(e.pointerId)!==stick)return;
 const r=stick.getBoundingClientRect();
 steer(...sobLandscape.delta(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2));
}
touchDeck.addEventListener('pointerdown',e=>{
 const el=e.target.closest('button,#stick');
 if(!el||game.mode!=='play'||e.button!==0||[...fingers.values()].includes(el))return;
 e.preventDefault();
 if(el.id==='pauseTouch'){cancelTouches();action('KeyP');return}
 el.setPointerCapture(e.pointerId);fingers.set(e.pointerId,el);
 el.classList.add('pressed');
 if(el===stick){moveStick(e);return}
 const key=el.dataset.key;
 if(key==='KeyJ')touchInput.punch=true;
 action(key);
});
byId('pauseTouch').onclick=e=>{if(e.detail===0&&game.mode==='play')action('KeyP')};
touchDeck.addEventListener('pointermove',moveStick);
for(const event of ['pointerup','pointercancel','lostpointercapture'])touchDeck.addEventListener(event,releaseTouch);
touchDeck.oncontextmenu=e=>e.preventDefault();
function interruptTouch(){
 cancelTouches();
 if(!mobileUI||!ready)return;
 if(game.mode==='play')pause();
 if(readingScene(game)){if(online.guest)online.request('pause');else game.filmHeld=true}
}
function portraitBlocked(){return mobileUI&&innerWidth<innerHeight&&!sobLandscape.active()}
let portraitHeld=false,refreshStart=null;
function holdPortraitAudio(){
 ++soundtrack.attempt;player.pause();demo.pause();finalBrass.hold();
 if(sound.ctx?.state==='running')sound.ctx.suspend().catch(()=>{});
}
function adaptPhone(){
 document.body.classList.toggle('phone',mobileUI);
 const blocked=portraitBlocked();
 turnPhone.hidden=!blocked;
 document.documentElement.classList.toggle('portrait-blocked',blocked);
 byId('stage').inert=blocked;touchDeck.inert=blocked;
 cancelTouches();
 if(blocked){
  if(ready){
   keys.clear();interruptTouch();holdPortraitAudio();
   if(settings.open)settings.close();if(musicDialog.open)musicDialog.close();
  }
  touchDeck.hidden=true;
 }else if(portraitHeld&&ready){sound.init();allowMusic()}
 portraitHeld=blocked;
}
turnPhone.addEventListener('touchstart',e=>{
 if(portraitBlocked()&&e.touches.length===1){const t=e.touches[0];refreshStart=[t.clientX,t.clientY]}
},{passive:true});
turnPhone.addEventListener('touchend',e=>{
 if(!refreshStart)return;
 const [x,y]=refreshStart;refreshStart=null;const t=e.changedTouches[0];
 if(portraitBlocked()&&t&&t.clientY-y>115&&Math.abs(t.clientX-x)<80)location.reload();
},{passive:true});
turnPhone.addEventListener('touchcancel',()=>{refreshStart=null},{passive:true});
addEventListener('sob-fullscreen-exit',()=>{if(mobileUI&&ready)interruptTouch()});
addEventListener('pointerdown',e=>{
 if(!mobileUI&&e.pointerType==='touch'){mobileUI=true;adaptPhone()}
},true);
addEventListener('resize',adaptPhone);addEventListener('sob-orientation',adaptPhone);
addEventListener('blur',cancelTouches);
addEventListener('pagehide',interruptTouch);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interruptTouch()});
function syncDeck(g,pad){
 const phoneTakesP1=typeof phoneHost!=='undefined'&&phoneHost.active&&phoneHost.expected[0];
 const visible=mobileUI&&!phoneTakesP1&&turnPhone.hidden&&g.mode==='play'&&!settings.open&&!musicDialog.open&&(!pad||g.duo||fingers.size);
 if(!visible)cancelTouches();
 if(touchDeck.hidden===!!visible)touchDeck.hidden=!visible;
 if(visible)touchDeck.querySelector('[data-key="KeyI"]').classList.toggle('charged',(online.guest?g.partner.hero:g.hero).fury>=100);
}
// Ne redimensionner que le tampon de dessin. Les coordonnées restent en 1280 × 720.
// Auto mesure deux fenêtres consécutives en jeu, sans inclure les chargements.
const qualityModes=['Auto','Haute','Éco'];
let quality=0,autoEco=false,frameCount=0,lateFrames=0,slowWindows=0;
try{quality=Number(localStorage.getItem('streetsOfBeasts-quality'))||0;if(!qualityModes[quality])quality=0}catch{}
function displayQuality(){
 byId('quality').textContent='Qualité · '+qualityModes[quality]+(quality?'':autoEco?' (éco)':' (haute)')+'  ›';
}
byId('quality').onclick=()=>{
 quality=(quality+1)%3;autoEco=false;frameCount=lateFrames=slowWindows=0;
 try{localStorage.setItem('streetsOfBeasts-quality',quality)}catch{}
 displayQuality();
};
function adaptRender(g,delta){
 const play=g.mode==='play';
 if(play&&mobileUI&&!quality&&!autoEco&&delta>0&&delta<.15&&!document.hidden){
  if(delta>.025)lateFrames++;
  if(++frameCount===90){
   slowWindows=lateFrames>=30?slowWindows+1:0;
   frameCount=lateFrames=0;
   if(slowWindows>=2){autoEco=true;displayQuality()}
  }
 }else if(!play)frameCount=lateFrames=slowWindows=0;
 const eco=(play||g.mode==='fall')&&(quality===2||(!quality&&autoEco));
 const scale=eco?.75:1;
 if(canvas.width!==W*scale){
  canvas.width=W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingQuality=eco?'medium':'high';
 }
}
function fullOption(){
 byId('fullTouch').hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen;
 byId('fullTouch').textContent=document.fullscreenElement?'Quitter le plein écran':'Plein écran';
}
byId('fullTouch').onclick=()=>action('KeyF');
document.addEventListener('fullscreenchange',fullOption);
fullOption();displayQuality();

'use strict';
// A user gesture tries native landscape; when rotation is blocked, render sideways.
const sobLandscape=(()=>{
 const key='sob-landscape-'+(location.pathname.endsWith('manette.html')?'pad':'game');
 let wanted=false,ownedFull=false,busy=false;
 const root=document.documentElement;
 const buttons=()=>document.querySelectorAll('[data-landscape]');
 const portrait=()=>innerWidth<innerHeight;
 const update=()=>{
  root.classList.toggle('forced-landscape',wanted&&portrait());
  buttons().forEach(b=>{b.textContent=wanted?'Rotation normale':'Mode paysage';b.setAttribute('aria-pressed',String(wanted))});
  dispatchEvent(new Event('sob-orientation'));
 };
 try{wanted=localStorage.getItem(key)==='1'}catch{}
 const save=()=>{try{localStorage.setItem(key,wanted?'1':'0')}catch{}};
 // A saved layout can be applied immediately, but the browser requires a fresh
 // trusted gesture to enter fullscreen after navigation/reload.
 let restorePending=wanted&&!!((root.requestFullscreen&&document.fullscreenEnabled!==false)||screen.orientation?.lock),holdStart=restorePending;
 async function enterNative(){
  if(!wanted||busy)return;
  busy=true;restorePending=false;holdStart=true;update();
  if(!document.fullscreenElement&&root.requestFullscreen&&document.fullscreenEnabled!==false){
   try{await root.requestFullscreen();ownedFull=!!document.fullscreenElement}catch{}
  }
  if(wanted&&screen.orientation?.lock){try{await screen.orientation.lock('landscape')}catch{}}
  busy=false;update();
 }
 async function toggle(){
  if(busy)return;
  restorePending=false;wanted=!wanted;holdStart=wanted;save();
  if(wanted){await enterNative();return}
  busy=true;
  try{screen.orientation?.unlock?.()}catch{}
  if(ownedFull&&document.fullscreenElement){try{await document.exitFullscreen()}catch{}}
  ownedFull=false;busy=false;update();
 }
 function restoreOnGesture(e){
  if(!restorePending||!wanted||busy||!e.isTrusted)return;
  if(e.target.closest?.('[data-landscape],#fullTouch,input,select,textarea,[contenteditable="true"]'))return;
  enterNative();
 }
 addEventListener('click',restoreOnGesture,{capture:true});

 function delta(x,y){return root.classList.contains('forced-landscape')?[y,-x]:[x,y]}
 function point(e,r,w,h){return root.classList.contains('forced-landscape')?[(e.clientY-r.top)*w/r.height,(r.right-e.clientX)*h/r.width]:[(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]}
 buttons().forEach(b=>b.onclick=toggle);
 addEventListener('resize',update);
 document.addEventListener('fullscreenchange',()=>{
  if(ownedFull&&!document.fullscreenElement){
   ownedFull=false;wanted=false;restorePending=false;holdStart=false;save();
   try{screen.orientation?.unlock?.()}catch{}
   dispatchEvent(new Event('sob-fullscreen-exit'));
  }
  update();
 });
 update();
 return {toggle,delta,point,active:()=>root.classList.contains('forced-landscape'),blocksStart:()=>restorePending||busy&&wanted,manualStartRequired:()=>holdStart,clearStartHold:()=>{holdStart=false}};
})();
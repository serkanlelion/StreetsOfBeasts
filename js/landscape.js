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
 async function toggle(){
  if(busy)return;busy=true;
  wanted=!wanted;save();
  if(wanted){
   update();
   if(portrait()&&screen.orientation?.lock){
    try{
     if(!document.fullscreenElement&&document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();ownedFull=true}
     await screen.orientation.lock('landscape');
    }catch{}
   }
  }else{
   try{screen.orientation?.unlock?.()}catch{}
   if(ownedFull&&document.fullscreenElement){try{await document.exitFullscreen()}catch{}}
   ownedFull=false;
  }
  busy=false;update();
 }
 function delta(x,y){return root.classList.contains('forced-landscape')?[y,-x]:[x,y]}
 function point(e,r,w,h){return root.classList.contains('forced-landscape')?[(e.clientY-r.top)*w/r.height,(r.right-e.clientX)*h/r.width]:[(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]}
 buttons().forEach(b=>b.onclick=toggle);
 addEventListener('resize',update);
 document.addEventListener('fullscreenchange',()=>{
  if(ownedFull&&!document.fullscreenElement){
   ownedFull=false;wanted=false;save();
   try{screen.orientation?.unlock?.()}catch{}
   dispatchEvent(new Event('sob-fullscreen-exit'));
  }
  update();
 });
 update();
 return {toggle,delta,point,active:()=>root.classList.contains('forced-landscape')};
})();
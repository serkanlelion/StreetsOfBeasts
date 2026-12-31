'use strict';
const musicDialog=document.querySelector('#music'),slider=document.querySelector('#level');
const tracks=['Menu','Character Select',...campaign.map(c=>'level '+c.index),'Boss 1','Boss 2','Stage Clear','Game Over','Good Ending','Bad Ending',brassName];
const trackURL=name=>'musique/final/'+encodeURIComponent(name)+'.mp3';
function cue(g){
 switch(g.mode){
  case 'start':case 'intro':case 'title':return 'Menu';
  case 'select':return 'Character Select';
  case 'lose':case 'fall':return 'Game Over';
  case 'choice':case 'win':return 'Stage Clear';
  case 'ending':return g.dark?'Bad Ending':'Good Ending';
  case 'showdown':return brassName;
  case 'pause':case 'play':
   if(g.chapter===8&&g.stage===7&&!g.opening)return g.wave===1?brassName:'Boss 2';
  default:return g.enemies.some(f=>isBoss(f)&&!f.scout)?'Boss '+(g.chapter<5?1:2):'level '+g.chapter;
 }
}
const player=new Audio(),demo=new Audio();
const message=s=>document.querySelector('#status').textContent=s;
try{slider.value=localStorage.getItem('streetsOfBeasts-mix')??44}catch{}
const soundtrack={
 active:false,blocked:false,attempt:0,scene:'',preview:'',fade:1,
 volume(){
  const v=sound.muted?0:Number(slider.value)/100;
  const dip=game.chapter===8&&game.stage===7&&game.wave===0&&!game.opening?
   clamp(1-game.next/.78,0,1):1;
  if(finalBrass.gain)finalBrass.gain.gain.value=v;
  player.volume=v*this.fade*dip*(game.mode==='pause'?.43:1);demo.volume=v;
 },
 play(){
  const id=++this.attempt;
  const status=blocked=>{
   if(id!==this.attempt)return;
   this.blocked=blocked;
   if(!blocked&&game.mode==='start'&&!portraitBlocked()&&!phoneLobby.open&&!sobLandscape.manualStartRequired())beginIntro();if(portraitBlocked())player.pause();
  };
  player.play().then(()=>status(false),e=>{
   if(e.name==='NotAllowedError')status(true);
   else if(e.name!=='AbortError')console.warn('Lecture de la musique',e.name);
  });
 },
 update(g){
  if(!this.active||musicDialog.open)return;
  if(g.chapter===8&&g.stage>=6)finalBrass.prepare();
  const name=cue(g);
  if(name===brassName&&!finalBrass.failed){
   if(this.scene!==name){
    ++this.attempt;player.pause();this.scene=name;this.blocked=false;
   }
   this.volume();finalBrass.sync(g);return;
  }
  if(finalBrass.phase){finalBrass.stop();g.brassTime=null;this.scene=''}
  if(name!==this.scene){
   this.scene=name;this.since=performance.now();
   player.pause();player.loop=tracks.indexOf(name)<12;
   player.src=trackURL(name);
   if(name===brassName&&g.mode!=='showdown')player.currentTime=showdownCuts.end;
   this.fade=name==='Menu'?1:0;this.volume();this.play();
  }
  if(name===brassName&&finalBrass.failed){
   if(g.mode==='showdown')g.brassTime=()=>player.paused?null:player.currentTime;
   else if(player.currentTime<showdownCuts.end)player.currentTime=showdownCuts.end;
   if(player.currentTime>=finalBrass.end)player.currentTime=finalBrass.start;
   if(g.filmHeld||g.mode==='pause')player.pause();
   else if(player.paused&&player.readyState>=2&&!this.blocked)this.play();
  }
  this.fade=name==='Menu'?1:Math.min(1,(performance.now()-this.since)/210);
  this.volume();
 }
};
function allowMusic(){
 soundtrack.active=true;
 if(musicDialog.open||!ready||portraitBlocked()||game.mode==='start'&&phoneLobby.open)return;
 if(soundtrack.scene!==cue(game)||finalBrass.phase)soundtrack.update(game);
 else if(player.paused&&!player.ended)soundtrack.play();
}
for(const ev of ['pointerdown','keydown','touchend'])addEventListener(ev,e=>{
 if(!ready||portraitBlocked()||e.target.closest?.('#tvMode'))return;
 if(sound.ctx?.state==='suspended')sound.init();
 allowMusic();
},{capture:true});
slider.oninput=()=>{
 soundtrack.volume();
 try{localStorage.setItem('streetsOfBeasts-mix',slider.value)}catch{}
};
function button(text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b;
}
function openMusic(){
 keys.clear();player.pause();finalBrass.hold();musicDialog.showModal();
}
function stopDemo(){
 demo.pause();soundtrack.preview='';message('Choisis une piste pour l’écouter.');
 for(const b of document.querySelectorAll('#cues button'))b.classList.remove('primary');
}
tracks.forEach((name,i)=>{
 const b=button(String(i+1).padStart(2,'0')+'   '+(i>=2&&i<10?campaign[i-2].name:name),()=>{
  const playing=soundtrack.preview===name;stopDemo();if(playing)return;
  soundtrack.preview=name;demo.src=trackURL(name);soundtrack.volume();b.classList.add('primary');
  message('Lecture • '+name);
  demo.play().catch(e=>{if(e.name!=='AbortError')message('Fichier indisponible • '+name)});
 });
 document.querySelector('#cues').append(b);
});
demo.onended=stopDemo;
document.querySelector('#done').onclick=()=>musicDialog.close();
musicDialog.onclose=()=>{stopDemo();allowMusic();last=performance.now()};

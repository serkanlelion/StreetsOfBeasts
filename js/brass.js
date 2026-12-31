'use strict';
// L'attaque du premier temps précède de 50 ms environ le maximum de grave.
// Le raccord couvre 40 mesures relevées dans le signal, loin de la conclusion.
const brassName='The Final Brass';
const finalBrass={
 start:28.46,end:102.05892,offset:0,phase:'',source:null,buffer:null,
 prepare(){
  if(this.requested||!sound.ctx)return;
  this.requested=true;
  const script=document.createElement('script');
  script.src='musique/final/brass-data.js';
  script.onerror=()=>{this.failed=true;script.remove()};
  script.onload=()=>script.remove();document.head.append(script);
 },
 async decode(str){
  try{
   const bytes=Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
   const ctx=sound.ctx,raw=await ctx.decodeAudioData(bytes.buffer),sr=raw.sampleRate;
   const a=Math.round(this.start*sr),b=Math.round(this.end*sr),n=Math.round(.145*sr);
   if(raw.length<b)throw Error('Piste trop courte');
   const buffer=ctx.createBuffer(raw.numberOfChannels,b,sr);
   for(let j=0;j<raw.numberOfChannels;j++){
    const pcm=buffer.getChannelData(j);pcm.set(raw.getChannelData(j).subarray(0,b));
    // Fondre vers les échantillons précédant le début de boucle, sans toucher au disque.
    for(let i=0;i<n;i++){
     const w=.5-.5*Math.cos(Math.PI*i/(n-1));
     pcm[b-n+i]=pcm[b-n+i]*(1-w)+pcm[a-n+i]*w;
    }
   }
   this.gain=ctx.createGain();this.gain.connect(ctx.destination);
   this.start=a/sr;this.end=b/sr;this.buffer=buffer;
  }catch(e){this.failed=true;console.warn('Décodage de The Final Brass',e.message)}
 },
 position(){
  const time=this.offset+(this.source?Math.max(0,sound.ctx.currentTime-this.when):0);
  return time<this.end?time:this.start+(time-this.start)%(this.end-this.start);
 },
 hold(){
  if(!this.source)return;
  this.offset=this.position();this.source.stop();this.source.disconnect();this.source=null;
 },
 stop(){this.hold();this.phase='';this.offset=0},
 run(offset){
  const c=sound.ctx,s=c.createBufferSource();
  s.buffer=this.buffer;s.loop=true;s.loopStart=this.start;s.loopEnd=this.end;
  s.connect(this.gain);this.offset=offset;this.source=s;this.when=c.currentTime;
  s.start(this.when,offset);
 },
 clock(g){
  if(sound.ctx?.state!=='running'||this.failed)return null;
  if(this.source)return this.position();
  // Laisser le temps au décodeur sur un démarrage direct, sans bloquer le jeu sur erreur.
  if(performance.now()-this.waitSince<2500)return g.sceneAge;
  return null;
 },
 sync(g){
  const film=g.mode==='showdown',drop=showdownCuts.end;
  if(!this.phase){
   this.phase=film?'film':'fight';this.offset=film?g.sceneAge:drop;
   this.waitSince=performance.now();
  }
  if(film)g.brassTime=()=>this.clock(g);
  else if(this.phase==='film'){
   // À la fin naturelle le même nœud continue, sans nouveau départ au premier temps.
   if(this.position()<drop){this.hold();this.offset=drop}
   this.phase='fight';
  }
  if(g.mode==='pause'||g.filmHeld||musicDialog.open||settings.open){this.hold();return}
  if(!this.source&&this.buffer&&sound.ctx.state==='running'){
   this.run(film?Math.max(g.sceneAge,this.offset):this.offset);
  }
 }
};

'use strict';
// Sons synthétisés sur place. Les impacts associent une chute de fréquence
// à un bruit filtré court. Aucun fichier audio à télécharger.
const sound = {
 muted:false,effects:75,
 mix(){if(this.bus)this.bus.gain.value=this.muted?0:this.effects*.006},
 init(context){
  if(!window.AudioContext)return;
  if(!this.ctx){
   const c=this.ctx=context||new AudioContext();
   this.bus=c.createGain(); this.mix();
   const limiter=c.createDynamicsCompressor();
   limiter.threshold.value=-5;limiter.knee.value=3;limiter.ratio.value=12;
   limiter.attack.value=.002;limiter.release.value=.14;
   this.bus.connect(limiter);limiter.connect(c.destination);
   this.cries={};
   for(const [key,value] of Object.entries(animalSounds)){
    const pcm=new Int16Array(Uint8Array.from(atob(value),x=>x.charCodeAt(0)).buffer);
    const dst=this.cries[key]=c.createBuffer(1,pcm.length,24000);
    dst.copyToChannel(Float32Array.from(pcm,x=>x/32768),0);
   }
   this.voices={};this.voiceActors=new WeakMap();this.voiceVariants=new Map();this.vocalNodes=[];this.lastLaugh=-100;
   if(typeof combatVoiceData!=='undefined'){
    for(const [key,list] of Object.entries(combatVoiceData))this.voices[key]=list.map(value=>{
     const pcm=new Int16Array(Uint8Array.from(atob(value),x=>x.charCodeAt(0)).buffer);
     const buffer=c.createBuffer(1,pcm.length,24000);
     buffer.copyToChannel(Float32Array.from(pcm,x=>x/32768),0);return buffer;
    });
   }
   this.impacts={};
   for(const name of Object.keys(hitProfiles)){
    const pcm=synthImpact(name,c.sampleRate);
    const buffer=c.createBuffer(1,pcm.length,c.sampleRate);buffer.copyToChannel(pcm,0);
    this.impacts[name]=buffer;
   }
   this.glassBuffers=[19,71,193].map(seed=>{
    const pcm=synthGlass(c.sampleRate,seed),buffer=c.createBuffer(1,pcm.length,c.sampleRate);
    buffer.copyToChannel(pcm,0);return buffer;
   });
   this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
   const p=this.noise.getChannelData(0);
   for(let i=0;i<p.length;i++)p[i]=Math.random()*2-1;
  }
  if(!(this.ctx instanceof OfflineAudioContext)&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
 },
 voice(f,kind){
  const c=this.ctx;if(!c||this.muted||c.state==='suspended'||!this.voices)return false;
  const family=f.profile?({lion:'leo',panther:'kiya',hippo:'tamo'})[f.profile.skin]:
   f.kind;
  let key=family+'/'+kind;
  if(!this.voices[key])key=(kind==='laugh'?(isBoss(f)?'boss':'thug'):isBoss(f)?'boss':family==='kiya'||family==='fox'||family==='hyena'?'kiya':['black','brown'].includes(family)?'brute':'thug')+'/'+kind;
  const list=this.voices[key];if(!list?.length)return false;
  const now=c.currentTime,old=this.voiceActors.get(f);
  if(kind==='laugh'&&now-this.lastLaugh<5)return true;
  const interrupt=kind==='ko'||kind==='hurt'&&old?.kind==='effort';
  if(!interrupt&&old&&now<old.until)return true;
  if(interrupt&&old?.node&&!old.node.finished){
   try{old.node.gain.gain.setTargetAtTime(0,now,.008);old.node.source.stop(now+.025)}catch{}
   this.vocalNodes=this.vocalNodes.filter(n=>n!==old.node);
  }
  // Alternate variants by species even when consecutive knockouts are different actors.
  const previous=this.voiceVariants.get(key);
  const index=list.length>1&&previous!==undefined?(previous+1)%list.length:Math.floor(Math.random()*list.length);
  this.voiceVariants.set(key,index);
  if(kind==='laugh')this.lastLaugh=now;
  const node=this.play('voice/'+key+'/'+index);
  this.voiceActors.set(f,{index,kind,node,until:now+Math.max(list[index].duration,kind==='effort'?.63:kind==='hurt'?.47:1)});
  return true;
 },
 play(name){
  const c=this.ctx;
  if(this.muted||!c||(c.state==='suspended'&&!(c instanceof OfflineAudioContext)))return;
  const note=(type,f,end,dur,vol,delay=0)=>{
   const at=(this.cueTime??c.currentTime)+delay, env=c.createGain(), noise=type==='noise';
   const s=noise?c.createBufferSource():c.createOscillator();
   let tone=s;
   if(noise){s.buffer=this.noise; tone=c.createBiquadFilter();tone.type='bandpass';s.connect(tone)}
   else s.type=type;
   tone.frequency.setValueAtTime(f,at);tone.frequency.exponentialRampToValueAtTime(end,at+dur);
   env.gain.setValueAtTime(.001,at);env.gain.linearRampToValueAtTime(vol,at+.005);
   env.gain.exponentialRampToValueAtTime(.001,at+dur);
   tone.connect(env);env.connect(this.bus);s.start(at);s.stop(at+dur+.02);
  };
  if(name.startsWith('voice/')){
   const [,family,kind,variant,extra]=name.split('/');
   const buffer=this.voices?.[family+'/'+kind]?.[Number(variant)||0];
   if(!buffer)return;
   this.vocalNodes=this.vocalNodes.filter(n=>!n.finished);
   // Three overlapping voices maximum; a KO takes priority over an old effort grunt.
   if(this.vocalNodes.length>=3){
    if(kind!=='ko')return;
    const old=this.vocalNodes.find(n=>n.kind!=='ko')||this.vocalNodes[0];
    try{old.gain.gain.setTargetAtTime(0,c.currentTime,.009);old.source.stop(c.currentTime+.03)}catch{}
    this.vocalNodes=this.vocalNodes.filter(n=>n!==old);
   }
   const source=c.createBufferSource(),gain=c.createGain(),now=this.cueTime??c.currentTime;
   source.buffer=buffer;source.playbackRate.value=(extra==='fox'?1.13:1)*(.97+Math.random()*.06);
   gain.gain.value=kind==='ko'?1.34:kind==='hurt'?1.03:kind==='laugh'?.86:.95;
   const node={source,gain,kind,finished:false};
   source.connect(gain);gain.connect(this.bus);source.onended=()=>{node.finished=true;source.disconnect();gain.disconnect()};
   this.vocalNodes.push(node);source.start(now);return node;
  }
  if(this.impacts[name]){
   const s=c.createBufferSource(),gain=c.createGain();
   s.buffer=this.impacts[name];s.playbackRate.value=.965+Math.random()*.07;
   gain.gain.value=({hit:1.24,cross:1.38,kick:1.16,heel:1.43,palm:1.46,heavy:1.55,ouch:1.21,crash:1.46,bodyFall:1.18,bodyHeavy:1.42})[name];
   s.connect(gain);gain.connect(this.bus);s.start(this.cueTime??c.currentTime);
   return;
  }
  if(name==='ready'||name==='perfect'){
   (name==='ready'?[523,784,1046,1568]:[1175,1760]).forEach((v,j)=>note('sine',v,v,.35,.29,j*.058));
  }
  if(name.startsWith('bako')){
   const roll=name==='bakoWarn',intro=name==='bakoEntry',ko=name==='bakoKO';
   const n=roll?3:intro?4:1;
   for(let j=0;j<n;j++){
    const at=j*(roll?.155:.21),len=ko?1.15:intro?.34:roll?.19:.25;
    note('sine',178-j*13,36,len,.91,at);
    note('noise',595,128,len,.82,at);
    note('triangle',name==='bakoJump'?91:143,name==='bakoJump'?363:49,len,.42,at);
   }
  }
  if(name==='ignite'){note('noise',180,3900,.22,.69);note('triangle',65,495,.21,.56)}
  if(name==='roar'||name.startsWith('titan')){
   const [key,start,len,pitch,volume]={
    roar:['lion',.015,1.82,1.14,1.66],titanEntry:['boss',4.15,1.72,1.25,1.14],
    titanWarn:['boss',.118,.77,.94,1.11],titanRush:['boss',1.97,.75,.93,1.21],
    titanStrike:['boss',1.98,.49,1.33,.99],titanWall:['boss',4.23,1.49,1.32,1.17],
    titanHurt:['boss',.158,.44,1.53,.61],titanKO:['boss',4.14,2.4,.85,1.54]
   }[name];
   const now=(this.cueTime??c.currentTime), src=c.createBufferSource(), gain=c.createGain();
   if(key==='boss'&&this.bossCry){
    const old=this.bossCry;old.gain.cancelScheduledValues(now);
    old.gain.setTargetAtTime(0,now,.016);
   }
   if(key==='boss')this.bossCry=gain;
   src.buffer=this.cries[key];src.playbackRate.value=pitch;
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.009);
   gain.gain.setValueAtTime(volume,now+len/pitch*.68);
   gain.gain.linearRampToValueAtTime(0,now+len/pitch);
   src.connect(gain);gain.connect(this.bus);src.start(now,start,len);
   if(name==='titanRush')for(let j=0;j<4;j++)note('sine',109,31,.14,.56,j*.136);
  }
  if(name==='roar'){note('sine',115,34,.6,.54);this.play('heavy')}
  if(name==='quake'){
   this.play('crash');note('sine',115,29,1,.97);note('noise',241,57,.95,1.05);
   for(let j=0;j<10;j++)note('noise',1500+173*j,195,.13,.28,j*.042);
  }
  if(name==='slap'){this.play('cross');note('noise',5100,640,.14,1.12);note('triangle',275,65,.17,.42)}
  if(name==='spinHit'||name==='spin'){
   note('noise',3600,335,.155,.39);note('triangle',420,1260,.11,.102);if(name==='spinHit')note('sine',211,52,.148,.75);
  }
  if(name==='swish')note('noise',2350,320,.125,.51);
  if(name==='dash')note('noise',900,160,.19,.38);
  if(name==='jump')note('triangle',195,560,.21,.23);
  if(name==='liftStart'){note('noise',470,90,.32,.28);note('triangle',29,76,.96,.29);note('sine',62,152,.9,.13)}
  if(name==='liftMotor'){note('triangle',76,75,.99,.22);note('noise',156,88,.84,.12);note('noise',720,215,.12,.08,.36)}
  if(name==='liftBrake'){note('triangle',76,34,.81,.21);note('noise',1290,286,.66,.15)}
  if(name==='liftStop'){note('noise',250,71,.34,.47);note('sine',98,34,.28,.47);note('sine',988,988,.71,.18,.16)}
  if(name==='land')note('noise',750,120,.12,.33);
  if(name==='grab')note('triangle',224,63,.15,.55);
  if(name==='pickup')[659,988].forEach((n,i)=>note('sine',n,n,.29,.29,i*.08));
  if(name==='bell'||name==='go') [523,784,1046].forEach((n,i)=>note('sine',n,n,.38,.27,i*.074));
  if(name==='charge') [105,133,105].forEach((n,i)=>note('sawtooth',n,n*.8,.25,.16,i*.19));
  if(name==='motor'){note('sawtooth',48,165,.95,.16);note('triangle',81,25,1.56,.36,.73);note('noise',1040,182,1.21,.23,.55)}
  if(name==='crack'){note('noise',580,5400,.15,.4);note('noise',7200,183,.12,.87,.13)}
  if(name==='glass'&&this.glassBuffers){
   const s=c.createBufferSource(),gain=c.createGain();
   s.buffer=this.glassBuffers[Math.floor(Math.random()*this.glassBuffers.length)];
   s.playbackRate.value=.95+Math.random()*.1;gain.gain.value=1.09;
   s.connect(gain);gain.connect(this.bus);s.start(this.cueTime??c.currentTime);
  }
  if(name==='metal'){note('square',884,227,.13,.09);note('triangle',1254,730,.22,.21)}
  if(name.startsWith('beast')){
   const n=Number(name.slice(5)),f=[0,0,292,89,145,192,103,75][n]||108;
   note('sawtooth',f*1.6,f*.56,.32,.13);note('triangle',f*1.7,f*.93,.47,.42);note('noise',f*6,f,.36,.39);
  }
 }
};
try{sound.effects=clamp(Number(localStorage.getItem('streetsOfBeasts-effets')??75),0,100);sound.muted=localStorage.getItem('streetsOfBeasts-silence')==='1'}catch{}
function toggleAudio(){
 sound.muted=!sound.muted;
 sound.mix();
 try{localStorage.setItem('streetsOfBeasts-silence',sound.muted?'1':'0')}catch{}
 sound.play('bell');
}

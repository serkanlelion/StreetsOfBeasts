'use strict';
// Durée, fréquence du corps, durée de sa résonance, claquement, grave, double contact.
const hitProfiles={
 hit:   [.22,156,.043,1.22,.64,.26],
 cross: [.28,128,.058,1.01,.85,.39],
 kick:  [.16,196,.034,1.40,.48,.14],
 heel:  [.34,120,.071,1.27,.97,.32],
 palm:  [.42, 84,.090,1.54,1.22,.58],
 heavy: [.43, 99,.083,1.13,1.08,.56],
 ouch:  [.29,137,.055,.87,.81,.50],
 crash: [.53, 86,.096,.88,1.06,.77],
 bodyFall:[.29,105,.060,.24,.92,.17],
 bodyHeavy:[.48,68,.108,.18,1.45,.24]
};
// L'enveloppe descend rapidement. Le médium reste audible sur des haut-parleurs
// de portable. La saturation douce donne des harmoniques et limite les crêtes.
function synthImpact(name,rate,seed=12){
 const [length,base,tail,snap,bass,echo]=hitProfiles[name];
 const pcm=new Float32Array(Math.ceil(rate*length));
 let low=0,mid=0,hi=0;
 const pole=f=>1-Math.exp(-2*Math.PI*f/rate);
 const a=pole(260),b=pole(1470),c=pole(7300);
 const sinus=(t,hz,sweep,fall)=>Math.sin(Math.PI*2*(hz*t+sweep*fall*(1-Math.exp(-t/fall))));
 for(let i=0;i<pcm.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1,t=i/rate;
  low+=(noise-low)*a;mid+=(noise-mid)*b;hi+=(noise-hi)*c;
  const crack=(hi-mid)*snap*(1.9*Math.exp(-t/.008)+.64*Math.exp(-t/.029));
  const slap=(mid-low)*3.3*Math.exp(-t/(tail*.75));
  const u=Math.max(0,t-.004);
  const body=(sinus(u,base*.71,254,.009)+.43*sinus(u,base*1.52,342,.012))*Math.exp(-u/tail);
  const bottom=sinus(u,base*.49,100,.019)*bass*Math.exp(-u/(tail*1.22));
  const v=t-(name==='crash'?.068:.023);
  const rebound=v<0?0:echo*(mid*2.7+sinus(v,base*1.63,120,.006))*Math.exp(-v/(tail*.62));
  const rumble=low*(name==='crash'?4.8:1.55)*Math.exp(-t/(tail*1.31));
  const attack=Math.min(1,t/.00065),fade=Math.min(1,(length-t)/.012);
  pcm[i]=attack*fade*Math.tanh((crack+slap+body*.77+bottom*.74+rebound+rumble)*1.24);
 }
 return pcm;
}

// Original bottle shatter: a sharp broadband fracture followed by short
// inharmonic glass resonances and progressively quieter bouncing chips.
function synthGlass(rate,seed=19){
 const length=.56,pcm=new Float32Array(Math.ceil(rate*length));
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const chips=Array.from({length:24},(_,j)=>{
  const at=j<9?rand()*.028:.035+Math.pow(rand(),.85)*.31;
  return {at,amp:(.22+rand()*.42)*Math.exp(-at*4.6),f:1450+rand()*6100,d:.014+rand()*.052,phase:rand()*Math.PI*2};
 });
 let lo=0,mid=0,hi=0;
 const a=1-Math.exp(-2*Math.PI*320/rate),b=1-Math.exp(-2*Math.PI*1500/rate),c=1-Math.exp(-2*Math.PI*7300/rate);
 for(let i=0;i<pcm.length;i++){
  const t=i/rate,n=rand()*2-1;
  lo+=(n-lo)*a;mid+=(n-mid)*b;hi+=(n-hi)*c;
  let v=(hi-mid)*(3.1*Math.exp(-t/.008)+.9*Math.exp(-t/.04))+(mid-lo)*1.3*Math.exp(-t/.022);
  v+=.31*Math.sin(t*2*Math.PI*281)*Math.exp(-t/.035);
  for(const p of chips){
   const u=t-p.at;if(u<0||u>p.d*6)continue;
   const env=Math.min(1,u/.0014)*Math.exp(-u/p.d)*p.amp;
   v+=env*(Math.sin(p.phase+u*p.f*2*Math.PI)+.38*Math.sin(u*p.f*1.516*2*Math.PI))+.45*(hi-mid)*env*Math.exp(-u/.004);
  }
  pcm[i]=Math.tanh(v*.96)*Math.min(1,t/.0006,(length-t)/.018)*.87;
 }
 return pcm;
}

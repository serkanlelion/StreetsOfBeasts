'use strict';
function coconut(x,y,angle,scale=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 oval(0,0,24,25,ink);oval(0,0,21,22,'#7b3424');
 oval(-3,-4,18,17,'#c86427');oval(-7,-8,12,10,'#ee9d47');
 for(const [a,b] of [[-9,-8],[2,-10],[-3,0]]){
  oval(a,b+1,4,4,'#ffb751');oval(a,b,3.8,3.8,'#3f1924');
 }
 poly([0,-19,10,-33,27,-32,19,-22],ink);
 poly([4,-21,12,-30,23,-30,17,-24],'#86df43');
 poly([5,-22,14,-28,11,-22],'#21a167');
 ctx.restore();
}
function noodles(x,y){
 ctx.save();ctx.translate(x,y);
 poly([4,-12,16,-44,20,-42,8,-11,28,-39,31,-36,12,-10],'#ffda88');
 oval(0,15,16,6,ink);oval(0,0,30,19,ink);
 oval(0,1,26,15,'#cb1f48');oval(-2,1,23,11,'#ff5743');
 oval(0,-5,30,12,paper);oval(0,-5,26,9,'#932639');
 for(let i=0;i<5;i++){oval(-13+i*6,-8+(i%2)*3,8,6,gold);oval(-13+i*6,-7+(i%2)*3,6,4,'#ff8b22')}
 oval(-10,-8,10,7,paper);oval(-10,-8,5,4,'#ff9b0f');
 for(const i of [1,6,11])slab(i,-11+i%4,4,5,'#61dd75',2);
 poly([-6,9,6,9,6,12,-6,12,-6,9,-2,9,-2,6,2,6,2,15,-2,15,-2,9],paper);
 ctx.restore();
}
function paintItem(o,t,h){
 const bounce=h?.mode==='fury'&&h.profile.skin==='hippo'?Math.sin(Math.PI*clamp((h.age-.71)/.45,0,1))*55:0;
 const y=o.y-24+1.5*Math.sin(t*4+o.x)-bounce;
 oval(o.x,o.y,36,9,'#07061dc9');
 glow(o.x,y,65,'#ffc6359c');
 if(o.pickup==='coco')coconut(o.x,y,-.15);
 else if(gear[o.pickup])weapon(o.pickup,o.x-23,y+8,-.4,1,.75);
 else noodles(o.x,y);
 const r=6+3*Math.sin(t*5+o.y);
 ctx.save();ctx.translate(o.x-29,y-19);
 poly([0,-r,2,-2,r,0,2,2,0,r,-2,2,-r,0,-2,-2],paper);ctx.restore();
}
function actionHints(g,pad){
 const h=g.hero;
 const o=g.target();
 let text='';
 if(!h.hp||h.mode==='fury'||h.mode==='wrestle')return;
 if(h.mode==='charge')text=h.charged?'PRÊT !':'CROCHET…';
 else if(g.noticeTime)text=g.notice;
 else if(o?.pickup==='bol'&&!h.coco&&h.hp<h.maxHp)text='+25 PV';
 if(h.weapon)label(gear[h.weapon].name+' × '+h.wear,h.two?493:77,h.two?116:150,16,gold,'left',5);
 else if(gear[o?.pickup]&&!h.coco)text=gear[o.pickup].name;
 if(h.coco)coconut(h.two?807:413,122,-.12,.68);
 if(text){
  const w=Math.max(164,text.length*11.5+27);
  const x=clamp(h.x-g.cam,w/2+12,W-w/2-12);
  const y=clamp(h.y-277-(h.z||0),h.two?300:260,395);
  slab(x-w/2-4,y-18,w,35,ink,8);
  label(text,x,y,17,gold,'center');
 }
}

'use strict';
// Smart TV identifiers reported by Samsung, webOS and other TV browser engines.
// URL override helps browsers that masquerade as desktop Chrome.
function isTV(ua=navigator.userAgent){
 return /smart[- ]?tv|\btizen\b|\bweb[o0]s\b|hbbtv|android\s*tv|google\s*tv|apple\s*tv|netcast|bravia|viera|\bAFT[A-Z0-9]+\b/i.test(ua);
}
const tvDevice=new URLSearchParams(location.search).get('tv')==='1'||isTV();
function qrForPhone(page,seat,img){
 const link=new URL(page);
 link.searchParams.set('seat',String(seat));
 img.alt='QR code Joueur '+seat;
 // Everything is generated on the game screen, including the PIN and seat.
 if(typeof qrcode==='function'){
  const qr=qrcode(0,'M');qr.addData(link.href);qr.make();img.src=qr.createDataURL(5,20);
 }else img.src='art/phone-qr.png';
 return link.href;
}
function startTV(){
 if(game.mode==='start'&&phoneAvailable)phoneHost.open();
}

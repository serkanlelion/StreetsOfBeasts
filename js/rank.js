'use strict';
let scoreScope='local',scorePage=0,rankOffer=null,rankConfirm=false,rankBusy=false,rankStatus='',rankBoard=null,rankLoading=false,rankBackend=null,rankPending=null;
const rankBoardUrl='https://raw.githubusercontent.com/serkanlelion/StreetsOfBeasts/main/scores.json';
try{rankPending=JSON.parse(localStorage.getItem('sob-rank-pending'));const saved=JSON.parse(localStorage.getItem('sob-rank-offer'));if(saved?.entry&&saved.proof?.ops?.length)rankOffer=saved}catch{}
const worldScoreScope=()=>scoreScope==='world'||scoreScope==='worldArchive';
const archivedWorldRows=mode=>Object.entries(rankBoard?.archives||{}).sort((a,b)=>Number(b[0])-Number(a[0])).flatMap(([version,board])=>(board[mode]||[]).map(r=>({...r,scoring:Number(version)})));
const hasWorldArchive=()=>['solo','duo'].some(mode=>archivedWorldRows(mode).length);
const hasLocalArchive=()=>scoreRecords().some(r=>(r.scoring??1)!==SCORING_RULE);
const nextScoreScope=()=>scoreScope==='local'?'world':scoreScope==='world'&&hasWorldArchive()?'worldArchive':worldScoreScope()&&hasLocalArchive()?'archive':'local';
const rankScopeLabel=()=>({local:'Local',world:'Mondial',worldArchive:'Archives mondiales',archive:'Archives locales'})[nextScoreScope()];
const rankRows=()=>scoreScope==='worldArchive'?archivedWorldRows(scoreMode):rankBoard?.[scoreMode]||[];
const rankPageCount=()=>Math.max(1,Math.ceil(rankRows().length/10));
function rankChangeScope(){scoreScope=nextScoreScope();scorePage=0;lastMenu='';if(worldScoreScope())fetchRankBoard()}
function rankSelectMode(mode){scoreMode=mode;scorePage=0;lastMenu='';if(worldScoreScope())fetchRankBoard()}
async function fetchRankBoard(){
 if(rankLoading)return;
 rankLoading=true;lastMenu='';
 try{
  // Bot-only score updates do not rebuild branch-published GitHub Pages.
  // Read the verified main-branch file first; keep the deployed copy as fallback.
  const urls=phoneEmulator?['scores.json']:location.hostname==='serkanlelion.github.io'?[rankBoardUrl,'scores.json']:[rankBoardUrl];
  let data;
  for(const url of urls){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
   try{
    const r=await fetch(url+'?v='+Math.floor(Date.now()/30000),{cache:'no-store',signal:controller.signal});
    if(!r.ok)throw Error('Classement indisponible');
    const candidate=await r.json();if(candidate.schema!==1)throw Error('Version');
    data=candidate;break;
   }catch{}finally{clearTimeout(timeout)}
  }
  if(!data)throw Error('Classement indisponible');
  const safe=x=>Array.isArray(x)?x.filter(o=>o&&/^[A-Z0-9]{3}$/.test(o.initials)&&Number.isSafeInteger(o.score)&&o.score>0&&typeof o.heroes==='string'&&o.heroes.length<=32).slice(0,100):[];
  const archives={};for(const [v,b] of Object.entries(data.archives||{}))if(/^\d+$/.test(v)&&Number(v)<SCORING_RULE&&b){archives[v]={solo:safe(b.solo),duo:safe(b.duo)}}
  if(data.scoring<SCORING_RULE)archives[data.scoring]={solo:safe(data.solo),duo:safe(data.duo)};
  rankBoard={solo:data.scoring===SCORING_RULE?safe(data.solo):[],duo:data.scoring===SCORING_RULE?safe(data.duo):[],archives,recent:Array.isArray(data.recent)?data.recent:[]};
  const match=rankPending&&rankBoard.recent.find(r=>r.ticket===rankPending.ticket);
  if(match){rankStatus=match.archived||match.reason?.startsWith('Ancien barème')?'Score vérifié et archivé (ancien barème).':match.accepted?'Score vérifié et accepté.':'Score refusé par le contrôle : '+(match.reason||'rejeu invalide');rankPending=null;try{localStorage.removeItem('sob-rank-pending')}catch{}}
  else if(rankPending&&Date.now()-rankPending.at>172800000){rankStatus='Délai de vérification expiré.';rankPending=null;try{localStorage.removeItem('sob-rank-pending')}catch{}}
  else if(rankPending&&!rankStatus)rankStatus='Partie en attente de vérification.';
 }catch{if(!rankBoard)rankStatus='Classement mondial indisponible. Réessaie plus tard.'}
 finally{rankLoading=false;scorePage=Math.min(scorePage,rankPageCount()-1);lastMenu=''}
}
async function rankAPI(){
 if(!phoneAvailable)throw Error('Ouvre le jeu depuis son adresse en ligne.');
 if(rankBackend)return rankBackend;
 const base='https://www.gstatic.com/firebasejs/11.10.0/';
 const [app,auth,db]=await Promise.all(['app','auth','database'].map(m=>import(base+'firebase-'+m+'.js')));
 const name=phoneEmulator?'sob-rank-emulator':'sob-rank';
 const config=phoneEmulator?{projectId:'demo-streets-beasts',apiKey:'demo-test-key',authDomain:'localhost',databaseURL:'https://demo-streets-beasts-default-rtdb.firebaseio.com'}:streetsFirebaseConfig;
 const prior=app.getApps().find(a=>a.name===name),client=prior||app.initializeApp(config,name),login=auth.getAuth(client),database=db.getDatabase(client);
 if(phoneEmulator&&!prior){auth.connectAuthEmulator(login,'http://127.0.0.1:19299',{disableWarnings:true});db.connectDatabaseEmulator(database,'127.0.0.1',19200)}
 try{await auth.setPersistence(login,auth.browserLocalPersistence)}catch{await auth.setPersistence(login,auth.browserSessionPersistence)}
 await login.authStateReady();const {uid}=login.currentUser||(await auth.signInAnonymously(login)).user;
 return rankBackend={db,database,uid,ref:db.ref(database,'rankQueue/'+uid),stamp:db.serverTimestamp};
}
async function packProof(proof){
 const raw=new TextEncoder().encode(JSON.stringify(proof));
 if(raw.length>3000000)throw Error('Partie trop longue pour le classement.');
 let bytes=raw,tag='r';
 if(typeof CompressionStream==='function'){
  const zipped=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));bytes=new Uint8Array(await new Response(zipped).arrayBuffer());tag='g';
 }
 let ascii='';for(let i=0;i<bytes.length;i+=16000)ascii+=String.fromCharCode(...bytes.slice(i,i+16000));
 const tape=tag+':'+btoa(ascii);if(tape.length>240000)throw Error('Partie trop longue pour le classement.');
 return tape;
}
function offerRank(entry,proof){
 rankOffer=proof?{entry:{...entry},proof}:null;rankConfirm=false;
 try{if(rankOffer)localStorage.setItem('sob-rank-offer',JSON.stringify(rankOffer));else localStorage.removeItem('sob-rank-offer')}catch{}
 if(!proof)rankStatus='Pour publier : une partie complète sur la même version du jeu.';
 else rankStatus='';
}
function askRankPublish(){if(!rankOffer||rankBusy)return;rankConfirm=true;lastMenu=''}
async function publishRank(){
 if(!rankOffer||rankBusy)return;
 rankBusy=true;rankConfirm=false;rankStatus='Envoi de la preuve de partie…';lastMenu='';
 try{
  const api=await rankAPI(),entry=rankOffer.entry,tape=await packProof(rankOffer.proof);
  const old=(await api.db.get(api.ref)).val();
  if(old&&Date.now()-old.at<900000)throw Error('Une partie est déjà en attente. Réessaie dans quelques minutes.');
  const ticket=phoneToken()+phoneToken().slice(0,8);
  await api.db.set(api.ref,{ticket,at:api.stamp(),initials:entry.initials,score:entry.score,mode:entry.mode,version:rankOffer.proof.v,tape});
  rankPending={ticket,at:Date.now()};try{localStorage.setItem('sob-rank-pending',JSON.stringify(rankPending))}catch{}
  rankOffer=null;try{localStorage.removeItem('sob-rank-offer')}catch{}rankStatus='Partie envoyée. Résultat après vérification (quelques minutes ou plus).';scoreScope='world';scorePage=0;fetchRankBoard();
 }catch(e){rankStatus=e.message?.includes('PERMISSION_DENIED')?'Envoi refusé. Attends avant de réessayer.':String(e.message||'Envoi impossible').slice(0,110)}
 finally{rankBusy=false;lastMenu=''}
}

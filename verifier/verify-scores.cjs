'use strict';
// This program runs on a trusted GitHub runner. Never eval submission text.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),defaultDB='https://streets-of-beasts-default-rtdb.europe-west1.firebasedatabase.app';
const test=process.argv.includes('--test');
const db=test?process.env.RANK_DB_URL:defaultDB;
if(!db)throw Error('Missing test database');
const boardPath=test?path.resolve(root,'tests/rank-board-test.json'):path.join(root,'scores.json');
const empty=()=>({schema:1,solo:[],duo:[],recent:[],cursor:0,seenAt:[]});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const board=fs.existsSync(boardPath)?JSON.parse(fs.readFileSync(boardPath,'utf8')):empty();
if(board.schema!==1)throw Error('Invalid trusted board schema');
const currentScoring=3;
let migrated=false;
if(board.scoring!==currentScoring){
 const previous=board.scoring||1;
 const archives=board.archives??={};
 archives[previous]={solo:board.solo||[],duo:board.duo||[]};
 if(board.legacy&&!archives[1])archives[1]=board.legacy;
 board.solo=[];board.duo=[];board.scoring=currentScoring;migrated=true;
}
function engine(version){
 if(test&&version==='sob-replay-1')return ['data','campagne','actions','combat','district','game','replay'].map(n=>fs.readFileSync(path.join(root,'js',n+'.js'),'utf8')).join('\n');
 if(!/^[a-f0-9]{16}$/.test(version))throw Error('Version');
 const file=path.join(__dirname,'engines',version+'.js');
 if(!fs.existsSync(file))throw Error('Version');
 return fs.readFileSync(file,'utf8');
}
function verify(q){
 if(!q||!/^[A-Z0-9]{3}$/.test(q.initials)||!/^[A-HJ-NP-Z2-9]{20}$/.test(q.ticket)||
  !['solo','duo'].includes(q.mode)||!Number.isSafeInteger(q.score)||q.score<1||q.score>10000000||
  typeof q.tape!=='string'||q.tape.length>240000||!/^([gr]):[A-Za-z0-9+/]+={0,2}$/.test(q.tape))throw Error('Format');
 const encoded=Buffer.from(q.tape.slice(2),'base64'),raw=q.tape.startsWith('g:')?zlib.gunzipSync(encoded,{maxOutputLength:3000000}):encoded;
 if(raw.length>3000000)throw Error('Format');
 const tape=JSON.parse(raw.toString('utf8'));
 if(tape.v!==q.version)throw Error('Version');
 // Only the installed, versioned and trusted engine is loaded; replay is plain JSON.
 const sandbox=vm.createContext({tape,sound:{play(){},voice(){}},localStorage:{setItem(){},getItem(){return null}}});
 vm.runInContext(engine(q.version),sandbox,{timeout:1500});
 const result=vm.runInContext('replayRank(tape)',sandbox,{timeout:8000});
 if(result.score!==q.score||result.mode!==q.mode)throw Error('Score différent');
 const ops=[];
 for(const a of tape.ops){
  const last=ops.at(-1);
  if(a[0]>0&&last?.[0]>0&&a.slice(1).every((v,i)=>v===last[i+1]))last[0]+=a[0];
  else ops.push([...a]);
 }
 const canonical={v:tape.v,pick:tape.pick,p2:tape.p2,back:tape.back,ops};
 return {...JSON.parse(JSON.stringify(result)),proofHash:hash(JSON.stringify(canonical))};
}
function url(route,query={}){
 const u=new URL(route+'.json',db+'/');
 if(test)u.searchParams.set('ns','demo-streets-beasts-default-rtdb');
 for(const [k,v] of Object.entries(query))u.searchParams.set(k,JSON.stringify(v));
 return u;
}
async function request(route,query,method='GET'){
 const r=await fetch(url(route,query),{method,signal:AbortSignal.timeout(22000)});
 if(!r.ok)throw Error('Database HTTP '+r.status);
 return r.json();
}
function review(uid,q){
 const prior=board.recent.find(r=>r.ticket===q.ticket);if(prior)return;
 const review={ticket:q.ticket,accepted:false,reason:'Rejeu invalide'};
 try{
  const verified=verify(q),owner=hash(uid).slice(0,20);
  if(verified.scoring!==currentScoring){
   const archives=board.archives??={};
   const old=archives[verified.scoring]??={solo:[],duo:[]};
   const ranks=old[verified.mode];
   if(!ranks.some(r=>r.proofHash===verified.proofHash))old[verified.mode]=[...ranks,{...verified,initials:q.initials,owner,at:q.at,version:q.version}].sort((a,b)=>b.score-a.score).slice(0,100);
   review.accepted=true;review.archived=true;review.reason='Ancien barème : score archivé, fais une nouvelle partie';review.score=verified.score;
  }
  else if([...board.solo,...board.duo].some(r=>r.proofHash===verified.proofHash)){
   review.reason='Replay déjà enregistré';
  }else{
   const row={...verified,initials:q.initials,owner,at:q.at,version:q.version};
   const ranks=board[verified.mode],old=ranks.find(r=>r.owner===owner);
   if(!old||verified.score>old.score||verified.score===old.score&&verified.ticks<old.ticks){
    board[verified.mode]=[...ranks.filter(r=>r.owner!==owner),row].sort((a,b)=>b.score-a.score||a.ticks-b.ticks||a.at-b.at).slice(0,100);
   }
   review.accepted=true;review.reason='';review.score=verified.score;
  }
 }catch(e){if(e.message==='Score différent')review.reason='Score incohérent';else if(e.message==='Version')review.reason='Version non prise en charge';}
 board.recent.push(review);if(board.recent.length>250)board.recent.splice(0,board.recent.length-250);
}
async function run(){
 const pending=await request('rankQueue',{orderBy:'at',startAt:board.cursor,limitToFirst:50})||{};
 const rows=Object.entries(pending).filter(([uid,q])=>q&&Number.isSafeInteger(q.at)&&typeof q.ticket==='string').sort((a,b)=>a[1].at-b[1].at||a[0].localeCompare(b[0]));
 let processed=0;
 for(const [uid,q] of rows){
  if(q.at===board.cursor&&board.seenAt.includes(q.ticket))continue;
  if(q.at>board.cursor){board.cursor=q.at;board.seenAt=[]}
  board.seenAt.push(q.ticket);review(uid,q);processed++;
 }
 // If an entire capped page is tied at one millisecond, don't stall the queue indefinitely.
 if(!processed&&rows.length===50&&rows.every(([,q])=>q.at===board.cursor)){board.cursor++;board.seenAt=[];processed++}
 const expired=await request('rankQueue',{orderBy:'at',endAt:Date.now()-172800000,limitToFirst:50})||{};
 for(const uid of Object.keys(expired))if(/^[A-Za-z0-9_-]{1,128}$/.test(uid)){
  try{await request('rankQueue/'+uid,{},'DELETE')}catch{} // a replacement submission is protected by rules
 }
 if(processed||migrated||!fs.existsSync(boardPath))fs.writeFileSync(boardPath,JSON.stringify(board,null,2)+'\n');
 console.log('Replays traités:',processed,'; records:',board.solo.length,board.duo.length,'; expirés:',Object.keys(expired).length);
}
run().catch(e=>{console.error(e.message);process.exitCode=1});

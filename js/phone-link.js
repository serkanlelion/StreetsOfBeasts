'use strict';
// A separate light connection for tactile controllers; no music, snapshots or peer IPs.
const phoneGameUrl='https://serkanlelion.github.io/StreetsOfBeasts/';
const phoneEmulator=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('firebase-test')==='1';
const phoneAvailable=location.protocol==='https:'||phoneEmulator;
const phonePin=()=>{let n;do{n=crypto.getRandomValues(new Uint16Array(1))[0]}while(n>=60000);return String(n%10000).padStart(4,'0')};
const phoneToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
const phoneFields=['a','j','e','o','f','p','c','r'];
let phoneBackend;
async function phoneAPI(){
 if(!phoneAvailable)throw Error('Ouvre le jeu depuis le lien HTTPS.');
 if(phoneBackend)return phoneBackend;
 const base='https://www.gstatic.com/firebasejs/11.10.0/';
 const [app,auth,db]=await Promise.all(['app','auth','database'].map(m=>import(base+'firebase-'+m+'.js')));
 const isController=location.pathname.endsWith('manette.html');
 const name=(phoneEmulator?'sob-pads-emulator':'sob-pads')+(isController?'':'-host');
 const config=phoneEmulator?{projectId:'demo-streets-beasts',apiKey:'demo-test-key',authDomain:'localhost',databaseURL:'https://demo-streets-beasts-default-rtdb.firebaseio.com'}:streetsFirebaseConfig;
 const prior=app.getApps().find(a=>a.name===name),client=prior||app.initializeApp(config,name);
 const login=auth.getAuth(client),database=db.getDatabase(client);
 if(phoneEmulator&&!prior){
  auth.connectAuthEmulator(login,'http://127.0.0.1:19299',{disableWarnings:true});
  db.connectDatabaseEmulator(database,'127.0.0.1',19200);
 }
 try{await auth.setPersistence(login,isController?auth.browserLocalPersistence:auth.browserSessionPersistence)}catch{await auth.setPersistence(login,auth.browserSessionPersistence)}
 await login.authStateReady();
 const {uid}=login.currentUser||(await auth.signInAnonymously(login)).user;
 return phoneBackend={db,database,uid,ref:pin=>db.ref(database,'padRooms/'+pin),stamp:db.serverTimestamp};
}


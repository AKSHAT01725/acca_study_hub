/* Source of assets/vendor/cloud.bundle.js  (Firebase Auth + Firestore wrapper -> window.CLOUD)
   Rebuild: see tools/cloud-src/README.txt */
import {initializeApp} from 'firebase/app';
import {getAuth,setPersistence,browserLocalPersistence,browserSessionPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,onAuthStateChanged,sendPasswordResetEmail,updateProfile} from 'firebase/auth';
import {getFirestore,doc,getDoc,setDoc,getDocs,updateDoc,deleteDoc,query,where,collection,increment,serverTimestamp} from 'firebase/firestore';

const app=initializeApp(window.FIREBASE_CONFIG);
const auth=getAuth(app);
const db=getFirestore(app);
let gate=Promise.resolve();
const today=()=>new Date().toLocaleDateString('en-CA');

const ERR={
 'auth/email-already-in-use':'An account with this email already exists. Please log in.',
 'auth/invalid-email':'Please enter a valid email address.',
 'auth/weak-password':'Password must be at least 6 characters.',
 'auth/invalid-credential':'Incorrect email or password.',
 'auth/wrong-password':'Incorrect email or password.',
 'auth/user-not-found':'No account found with this email. Please sign up first.',
 'auth/too-many-requests':'Too many attempts. Please wait a few minutes and try again.',
 'auth/network-request-failed':'No internet connection. Please try again.',
 'auth/operation-not-allowed':'Email/password sign-in is not enabled in Firebase yet.',
 'auth/unauthorized-domain':'This website address is not added to Firebase Authorized domains.'
};
const nice=e=>ERR[e&&e.code]||('Something went wrong ('+((e&&e.code)||(e&&e.message)||'error')+').');

/* ---- usage tracking ---- */
let uInfo=null,acc=0,lastAct=Date.now(),ticker=null,flushing=false;
const act=()=>{lastAct=Date.now()};
const watched=new WeakSet();
function watch(d){if(!d||watched.has(d))return;watched.add(d);['mousemove','keydown','click','scroll','touchstart','wheel'].forEach(e=>d.addEventListener(e,act,{passive:true,capture:true}))}
async function flushUsage(){
 if(!uInfo||acc<=0||flushing)return;
 const n=acc;acc=0;flushing=true;
 try{const d=today();
  await setDoc(doc(db,'usage',uInfo.uid+'_'+d),{uid:uInfo.uid,name:uInfo.name,email:uInfo.email,date:d,seconds:increment(n),updatedAt:serverTimestamp()},{merge:true});
 }catch(e){acc+=n}
 flushing=false}

window.CLOUD={
 nice,watch,
 onUser(cb){onAuthStateChanged(auth,async u=>{await gate;cb(auth.currentUser)})},
 async signup(name,email,pw,remember){
  let done;gate=new Promise(r=>done=r);
  try{
   await setPersistence(auth,remember?browserLocalPersistence:browserSessionPersistence);
   const c=await createUserWithEmailAndPassword(auth,email,pw);
   await updateProfile(c.user,{displayName:name});
   try{await setDoc(doc(db,'users',c.user.uid),{name,email:c.user.email,createdAt:serverTimestamp(),lastLogin:serverTimestamp()},{merge:true})}catch(e){console.warn('profile save',e)}
   return c.user;
  }finally{done()}},
 async login(email,pw,remember){
  await setPersistence(auth,remember?browserLocalPersistence:browserSessionPersistence);
  const c=await signInWithEmailAndPassword(auth,email,pw);
  try{await setDoc(doc(db,'users',c.user.uid),{name:c.user.displayName||'',email:c.user.email,lastLogin:serverTimestamp()},{merge:true})}catch(e){}
  return c.user},
 async logout(){await flushUsage();uInfo=null;clearInterval(ticker);ticker=null;await signOut(auth)},
 reset(email){return sendPasswordResetEmail(auth,email)},
 async isAdmin(uid){try{return (await getDoc(doc(db,'admins',uid))).exists()}catch(e){return false}},
 /* saved progress */
 async loadState(uid){
  const out={data:{},aa:null};
  try{const p=await getDoc(doc(db,'users',uid,'state','progress'));if(p.exists())out.data=p.data().data||{}}catch(e){console.warn('load progress',e)}
  try{const a=await getDoc(doc(db,'users',uid,'state','aa'));if(a.exists())out.aa={json:a.data().json,ts:a.data().ts||0}}catch(e){console.warn('load aa',e)}
  return out},
 saveProgress(uid,map){return setDoc(doc(db,'users',uid,'state','progress'),{data:map,updatedAt:serverTimestamp()},{merge:true})},
 saveAA(uid,json,ts){return setDoc(doc(db,'users',uid,'state','aa'),{json,ts,updatedAt:serverTimestamp()})},
 /* usage */
 startUsage(user){
  uInfo={uid:user.uid,name:user.displayName||'',email:user.email||''};
  watch(document);clearInterval(ticker);
  ticker=setInterval(()=>{if(document.visibilityState==='visible'&&Date.now()-lastAct<60000)acc+=5;if(acc>=30)flushUsage()},5000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushUsage()});
  addEventListener('pagehide',flushUsage)},
 flushUsage,
 /* admin lists */
 /* Section B submissions -> admin marking -> release */
 submitB(uid,name,email,d){const id=uid+'_'+d.n+'_'+d.subAt;
  return setDoc(doc(db,'submissions',id),{uid,name:name||'',email:email||'',n:String(d.n),subAt:+d.subAt,label:d.label||'',title:d.title||'',topic:d.topic||'',max:+d.max||0,secs:+d.secs||0,reqs:d.reqs||[],status:'submitted',released:false,createdAt:serverTimestamp()})},
 async fetchResults(uid){const q=await getDocs(query(collection(db,'results'),where('uid','==',uid)));return q.docs.map(d=>d.data())},
 async listSubmissions(){return (await getDocs(collection(db,'submissions'))).docs.map(d=>({id:d.id,...d.data()}))},
 async saveGrade(id,grade){await updateDoc(doc(db,'submissions',id),{grade,status:'graded',released:false,updatedAt:serverTimestamp()});try{await deleteDoc(doc(db,'results',id))}catch(e){}},
 async release(id,sub){const g=sub.grade;
  await setDoc(doc(db,'results',id),{uid:sub.uid,n:String(sub.n),subAt:+sub.subAt,score:g.score,marks:g.marks||{},feedback:g.feedback||{},overall:g.overall||'',gradedAt:g.gradedAt,releasedAt:Date.now()});
  await updateDoc(doc(db,'submissions',id),{released:true,releasedAt:serverTimestamp()})},
 async unrelease(id){await deleteDoc(doc(db,'results',id));await updateDoc(doc(db,'submissions',id),{released:false})},
 async listUsers(){return (await getDocs(collection(db,'users'))).docs.map(d=>({id:d.id,...d.data()}))},
 async listUsage(){return (await getDocs(collection(db,'usage'))).docs.map(d=>d.data())}
};

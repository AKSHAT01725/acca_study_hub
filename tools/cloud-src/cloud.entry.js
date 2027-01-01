/* Source of assets/vendor/cloud.bundle.js  (Firebase Auth + Firestore wrapper -> window.CLOUD)
   Rebuild: see tools/cloud-src/README.txt */
import {initializeApp} from 'firebase/app';
import {getAuth,setPersistence,browserLocalPersistence,browserSessionPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,onAuthStateChanged,sendPasswordResetEmail,updateProfile,reauthenticateWithCredential,EmailAuthProvider,updatePassword} from 'firebase/auth';
import {getFirestore,Bytes,doc,getDoc,setDoc,getDocs,updateDoc,deleteDoc,query,where,collection,increment,serverTimestamp,Timestamp,deleteField,arrayUnion} from 'firebase/firestore';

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
 'auth/requires-recent-login':'Please log out, log in again, then retry.',
 'app/password-mismatch':'The two new passwords do not match.',
 'auth/too-many-requests':'Too many attempts. Please wait a few minutes and try again.',
 'auth/network-request-failed':'No internet connection. Please try again.',
 'auth/operation-not-allowed':'Email/password sign-in is not enabled in Firebase yet.',
 'app/signups-closed':'New sign-ups are closed right now. Please contact your tutor.',
 'app/blocked-suspended':'Your account is suspended. Please contact your tutor.',
 'app/blocked-banned':'Your account has been blocked. Please contact your tutor.',
 'app/blocked-deleted':'This account has been removed. Please contact your tutor.',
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
   try{const st=await getDoc(doc(db,'settings','site'));if(st.exists()&&st.data().signupsOpen===false)throw Object.assign(new Error('closed'),{code:'app/signups-closed'})}catch(e){if(e.code==='app/signups-closed')throw e}
   await setPersistence(auth,browserLocalPersistence);
   const c=await createUserWithEmailAndPassword(auth,email,pw);
   await updateProfile(c.user,{displayName:name});
   try{await setDoc(doc(db,'users',c.user.uid),{name,email:c.user.email,createdAt:serverTimestamp(),lastLogin:serverTimestamp()},{merge:true})}catch(e){console.warn('profile save',e)}
   return c.user;
  }finally{done()}},
 async login(email,pw,remember){
  await setPersistence(auth,browserLocalPersistence);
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
  /* every other subject keeps its own practice state in a document called sub_<code> */
  out.subs={};try{const q=await getDocs(collection(db,'users',uid,'state'));q.docs.forEach(d=>{if(/^sub_[a-z0-9]{1,6}$/.test(d.id)){out.subs[d.id.slice(4).toUpperCase()]={json:d.data().json,ts:d.data().ts||0}}})}catch(e){console.warn('load subjects',e)}
  return out},
 saveProgress(uid,map){return setDoc(doc(db,'users',uid,'state','progress'),{data:map,updatedAt:serverTimestamp()},{merge:true})},
 saveAA(uid,json,ts,code){const c=String(code||'AA').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6)||'aa';return setDoc(doc(db,'users',uid,'state',c==='aa'?'aa':'sub_'+c),{json,ts,updatedAt:serverTimestamp()})},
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
 async submitB(uid,name,email,d){const id=uid+'_'+d.n+'_'+d.subAt;
  const base={uid,name:name||'',email:email||'',n:String(d.n),subAt:+d.subAt,label:d.label||'',title:d.title||'',topic:d.topic||'',max:+d.max||0,secs:+d.secs||0,reqs:d.reqs||[],status:'submitted',released:false,createdAt:serverTimestamp()};
  /* the subject is stored when the published rules allow it; older rules reject the extra field, so retry without it */
  if(d.subject&&/^[A-Za-z0-9]{1,6}$/.test(d.subject)){try{return await setDoc(doc(db,'submissions',id),Object.assign({subject:String(d.subject).toUpperCase()},base))}catch(e){if(e.code!=='permission-denied')throw e}}
  return setDoc(doc(db,'submissions',id),base)},
 async fetchResults(uid){const q=await getDocs(query(collection(db,'results'),where('uid','==',uid)));return q.docs.map(d=>d.data())},
 async listSubmissions(){return (await getDocs(collection(db,'submissions'))).docs.map(d=>({id:d.id,...d.data()}))},
 async saveGrade(id,grade){await updateDoc(doc(db,'submissions',id),{grade,status:'graded',released:false,updatedAt:serverTimestamp()});try{await deleteDoc(doc(db,'results',id))}catch(e){}},
 async release(id,sub){const g=sub.grade;
  await setDoc(doc(db,'results',id),{uid:sub.uid,n:String(sub.n),subAt:+sub.subAt,score:g.score,marks:g.marks||{},feedback:g.feedback||{},overall:g.overall||'',gradedAt:g.gradedAt,releasedAt:Date.now()});
  await updateDoc(doc(db,'submissions',id),{released:true,releasedAt:serverTimestamp()})},
 async unrelease(id){await deleteDoc(doc(db,'results',id));await updateDoc(doc(db,'submissions',id),{released:false})},
 /* ---------- timed mock exams ---------- */
 /* student */
 async listMocks(subject){const q=await getDocs(query(collection(db,'mocks'),where('subject','==',subject),where('published','==',true)));
  return q.docs.map(d=>{const x=d.data();return {id:d.id,...x,startMs:x.startAt.toMillis(),endMs:x.endAt.toMillis()}})},
 async getMock(id){let d;try{d=await getDoc(doc(db,'mocks',id))}catch(e){if(e.code==='permission-denied')return null;throw e}if(!d.exists())return null;const x=d.data();return {id:d.id,...x,startMs:x.startAt.toMillis(),endMs:x.endAt.toMillis()}},
 async getAttempt(mockId,uid){let d;try{d=await getDoc(doc(db,'mockAttempts',mockId+'_'+uid))}catch(e){if(e.code==='permission-denied')return null;throw e}return d.exists()?d.data():null},
 async myAttempts(uid){const q=await getDocs(query(collection(db,'mockAttempts'),where('uid','==',uid)));return q.docs.map(d=>d.data())},
 /* start (or resume) an attempt; returns {attempt, offset} where offset = serverTime - clientTime in ms */
 async startMock(mockId,uid,name,email){
  const id=mockId+'_'+uid,r=doc(db,'mockAttempts',id);let ex=await getDoc(r),t0=Date.now();
  if(!ex.exists()){await setDoc(r,{uid,mockId,name:name||'',email:email||'',startedAt:serverTimestamp(),lastSeen:serverTimestamp(),answers:{},status:'in-progress'});}
  else if(ex.data().status==='in-progress'){await updateDoc(r,{lastSeen:serverTimestamp()})}
  const a=(await getDoc(r)).data(),t1=Date.now();
  const srv=(a.lastSeen||a.startedAt).toMillis();
  return {attempt:a,offset:srv-Math.round((t0+t1)/2)}},
 saveMock(mockId,uid,answers,status){const d={answers,lastSeen:serverTimestamp()};if(status){d.status=status;d.submittedAt=serverTimestamp()}return updateDoc(doc(db,'mockAttempts',mockId+'_'+uid),d)},
 /* The paper is stored free inside Firestore as 700 KB binary chunks (no Storage / Blaze plan needed) */
 async getPaper(mockId){const q=await getDocs(collection(db,'mocks',mockId,'chunks'));
  const parts=q.docs.map(d=>d.data()).sort((x,y)=>x.i-y.i).map(x=>x.data.toUint8Array());
  if(!parts.length)throw Object.assign(new Error('Paper not found'),{code:'not-found'});
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;parts.forEach(p=>{out.set(p,o);o+=p.length});return out},
 async myMockResults(uid){const q=await getDocs(query(collection(db,'mockResults'),where('uid','==',uid)));return q.docs.map(d=>d.data())},
 /* admin */
 async uploadPaper(mockId,file,onProgress){
  const CH=700000,buf=new Uint8Array(await file.arrayBuffer()),n=Math.ceil(buf.length/CH);
  const old=await getDocs(collection(db,'mocks',mockId,'chunks')).catch(()=>({docs:[]}));
  for(const d of old.docs)await deleteDoc(d.ref);
  for(let i=0;i<n;i++){await setDoc(doc(db,'mocks',mockId,'chunks',String(i).padStart(3,'0')),{i,data:Bytes.fromUint8Array(buf.slice(i*CH,(i+1)*CH))});onProgress&&onProgress((i+1)/n)}
  return {chunks:n,size:buf.length}},
 async saveMockMeta(id,meta,key){await setDoc(doc(db,'mocks',id),meta,{merge:true});if(key!==undefined)await setDoc(doc(db,'mockKeys',id),{key},{merge:true})},
 async listAllMocks(){return (await getDocs(collection(db,'mocks'))).docs.map(d=>{const x=d.data();return {id:d.id,...x,startMs:x.startAt.toMillis(),endMs:x.endAt.toMillis()}})},
 async getMockKey(id){const d=await getDoc(doc(db,'mockKeys',id));return d.exists()?d.data().key:{}},
 async listMockAttempts(mockId){const q=await getDocs(query(collection(db,'mockAttempts'),where('mockId','==',mockId)));return q.docs.map(d=>({id:d.id,...d.data()}))},
 async listMockGrades(mockId){const q=await getDocs(query(collection(db,'mockGrades'),where('mockId','==',mockId)));return q.docs.map(d=>({id:d.id,...d.data()}))},
 saveMockGrade(id,g){return setDoc(doc(db,'mockGrades',id),g)},
 /* delete a mock: paper pieces, key, the mock itself; optionally every student's attempt, marks and result */
 async mockCounts(mockId){const c=async n=>(await getDocs(query(collection(db,n),where('mockId','==',mockId)))).size;return {attempts:await c('mockAttempts'),results:await c('mockResults')}},
 async deleteMock(mockId,withData){
  if(withData){for(const n of ['mockAttempts','mockGrades','mockResults','mockPractice']){const q=await getDocs(query(collection(db,n),where('mockId','==',mockId)));for(const d of q.docs)await deleteDoc(d.ref)}}
  const ch=await getDocs(collection(db,'mocks',mockId,'chunks'));for(const d of ch.docs)await deleteDoc(d.ref);
  try{await deleteDoc(doc(db,'mockKeys',mockId))}catch(e){}
  await deleteDoc(doc(db,'mocks',mockId))},
 /* admin: remove one student's attempt record of a mock (used when the mock itself was deleted) */
 async deleteAttemptRecords(id){for(const n of ['mockAttempts','mockGrades','mockResults','mockPractice']){try{await deleteDoc(doc(db,n,id))}catch(err){if(n==='mockAttempts')throw err}}},
 /* admin: re-open an attempt the student submitted (or ran out of time on). They continue until deadlineMs. */
 async unlockAttempt(id,deadlineMs){
  await updateDoc(doc(db,'mockAttempts',id),{status:'in-progress',deadlineAt:Timestamp.fromMillis(deadlineMs),unlockedAt:serverTimestamp(),submittedAt:deleteField()});
  try{await deleteDoc(doc(db,'mockResults',id))}catch(e){}
  try{await updateDoc(doc(db,'mockGrades',id),{released:false})}catch(e){}},
 /* practice attempts of a finished mock (student's own, not timed by the server, not marked by the tutor) */
 async getPractice(mockId,uid){const d=await getDoc(doc(db,'mockPractice',mockId+'_'+uid));return d.exists()?d.data():null},
 async myPractice(uid){const q=await getDocs(query(collection(db,'mockPractice'),where('uid','==',uid)));return q.docs.map(d=>d.data())},
 savePractice(mockId,uid,data){return setDoc(doc(db,'mockPractice',mockId+'_'+uid),Object.assign({uid,mockId,updatedAt:Date.now()},data))},
 async getPracticeKey(mockId){const d=await getDoc(doc(db,'mockKeys',mockId));return d.exists()?d.data().key:{}},
 async releaseMock(id,res){await setDoc(doc(db,'mockResults',id),res);await updateDoc(doc(db,'mockGrades',id),{released:true,releasedAt:Date.now()})},
 async unreleaseMock(id){await deleteDoc(doc(db,'mockResults',id));await updateDoc(doc(db,'mockGrades',id),{released:false})},
 /* ---- account status (admin) and student-site blocking ---- */
 async userStatus(uid){try{const d=await getDoc(doc(db,'users',uid));const x=d.exists()?d.data():{};const kind=x.deleted?'deleted':x.banned?'banned':x.suspended?'suspended':'';return{blocked:!!kind,kind}}catch(e){return{blocked:false,kind:''}}},
 setStatus(uid,status){const now=Date.now();return updateDoc(doc(db,'users',uid),{banned:status==='banned',bannedAt:status==='banned'?now:deleteField(),suspended:status==='suspended',suspendedAt:status==='suspended'?now:deleteField()})},
 async deleteStudent(uid){
  for(const n of ['usage','submissions','results','mockAttempts','mockGrades','mockResults','mockPractice','attempts']){
   const q=await getDocs(query(collection(db,n),where('uid','==',uid)));
   for(const d of q.docs){try{await deleteDoc(d.ref)}catch(e){console.warn('delete',n,e)}}}
  for(const x of ['progress','aa']){try{await deleteDoc(doc(db,'users',uid,'state',x))}catch(e){}}
  await updateDoc(doc(db,'users',uid),{deleted:true,deletedAt:Date.now(),banned:true,bannedAt:Date.now()})},
 async studentMock(uid){
  const g=async n=>{try{return (await getDocs(query(collection(db,n),where('uid','==',uid)))).docs.map(d=>({id:d.id,...d.data()}))}catch(e){return[]}};
  const [attempts,grades,results,practice]=await Promise.all([g('mockAttempts'),g('mockGrades'),g('mockResults'),g('mockPractice')]);
  return{attempts,grades,results,practice}},
 /* student left the practice/mock tab: count it on today's usage doc (one doc per student per day) */
 async noteSwitch(ev){const u=auth.currentUser;if(!u)return;const d=today();
  try{await setDoc(doc(db,'usage',u.uid+'_'+d),{uid:u.uid,name:u.displayName||(uInfo&&uInfo.name)||'',email:u.email||'',date:d,seconds:increment(0),switches:increment(1),swEv:arrayUnion({t:Date.now(),s:String(ev.s||'').slice(0,12),a:Math.round(ev.a||0)}),updatedAt:serverTimestamp()},{merge:true})}catch(err){}},
 /* tab switches during a live mock: saved on the student's own attempt (admin sees them while marking) */
 async noteMockSwitch(mockId,uid,evs){await updateDoc(doc(db,'mockAttempts',mockId+'_'+uid),{swN:increment(evs.length),sw:arrayUnion(...evs.map(e=>({t:+e.t,a:Math.round(e.a||0),k:String(e.k||'').slice(0,8)})))})},
 /* model answer PDF of a mock: stored free in Firestore as 700 KB chunks, readable by a student only once their marks are released with it */
 async uploadModel(mockId,file,onProgress){
  const CH=700000,buf=new Uint8Array(await file.arrayBuffer()),n=Math.ceil(buf.length/CH);
  const old=await getDocs(collection(db,'mocks',mockId,'modelChunks')).catch(()=>({docs:[]}));
  for(const d of old.docs)await deleteDoc(d.ref);
  for(let i=0;i<n;i++){await setDoc(doc(db,'mocks',mockId,'modelChunks',String(i).padStart(3,'0')),{i,data:Bytes.fromUint8Array(buf.slice(i*CH,(i+1)*CH))});onProgress&&onProgress((i+1)/n)}
  await setDoc(doc(db,'mocks',mockId),{modelChunks:n,modelSize:buf.length,modelName:String(file.name||'model-answer.pdf').slice(0,120)},{merge:true});
  return {chunks:n,size:buf.length}},
 async deleteModel(mockId){
  const old=await getDocs(collection(db,'mocks',mockId,'modelChunks')).catch(()=>({docs:[]}));
  for(const d of old.docs)await deleteDoc(d.ref);
  await setDoc(doc(db,'mocks',mockId),{modelChunks:0,modelSize:0,modelName:''},{merge:true})},
 async getModel(mockId){const q=await getDocs(collection(db,'mocks',mockId,'modelChunks'));
  const parts=q.docs.map(d=>d.data()).sort((x,y)=>x.i-y.i).map(x=>x.data.toUint8Array());
  if(!parts.length)throw Object.assign(new Error('Model answer not found'),{code:'not-found'});
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;parts.forEach(p=>{out.set(p,o);o+=p.length});return out},
 /* turn the model answer on or off for students whose marks are already released */
 async flagModelResults(mockId,on){const q=await getDocs(query(collection(db,'mockResults'),where('mockId','==',mockId)));for(const d of q.docs)await updateDoc(d.ref,{model:!!on});return q.size},
 /* fill in the subject on older Section B answers (and on their released marks) */
 async setSubjects(items){let n=0;for(const it of items){if(!/^[A-Z0-9]{1,6}$/.test(it.subject))continue;await updateDoc(doc(db,'submissions',it.id),{subject:it.subject});if(it.released){try{await updateDoc(doc(db,'results',it.id),{subject:it.subject})}catch(e){}}n++}return n},
 /* ---- study-notes library (admin-managed list of PDFs) ---- */
 async listLibraryDocs(){return (await getDocs(collection(db,'libraryDocs'))).docs.map(d=>({id:d.id,...d.data()}))},
 saveLibraryDoc(id,data){return setDoc(doc(db,'libraryDocs',id),Object.assign({},data,{updatedAt:Date.now()}))},
 deleteLibraryDoc(id){return deleteDoc(doc(db,'libraryDocs',id))},
 /* ---- student profile ---- */
 async myUsage(uid){const q=await getDocs(query(collection(db,'usage'),where('uid','==',uid)));return q.docs.map(d=>{const x=d.data();return{date:x.date,seconds:x.seconds||0,switches:x.switches||0}})},
 accountInfo(){const u=auth.currentUser;return u?{created:u.metadata.creationTime,last:u.metadata.lastSignInTime}:{}},
 async updateName(name){const u=auth.currentUser;await updateProfile(u,{displayName:name});try{await updateDoc(doc(db,'users',u.uid),{name})}catch(e){}if(uInfo)uInfo.name=name},
 async changePassword(oldPw,newPw){const u=auth.currentUser;await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,oldPw));await updatePassword(u,newPw)},
 /* ---- site settings (public read, admin write) ---- */
 async getSettings(){try{const d=await getDoc(doc(db,'settings','site'));return d.exists()?d.data():{}}catch(e){return{}}},
 saveSettings(o){return setDoc(doc(db,'settings','site'),Object.assign({},o,{updatedAt:Date.now()}),{merge:true})},
 async listAdmins(){try{return (await getDocs(collection(db,'admins'))).docs.map(d=>({id:d.id,...d.data()}))}catch(e){return[]}},
 /* ---- admin adds a student (second Firebase app, so the admin stays logged in) ---- */
 async addStudent(name,email,pw,sendReset){
  const a2=initializeApp(window.FIREBASE_CONFIG,'adder'+Date.now());const au2=getAuth(a2);
  try{
   const c=await createUserWithEmailAndPassword(au2,email,pw);
   await updateProfile(c.user,{displayName:name});
   await setDoc(doc(db,'users',c.user.uid),{name,email:c.user.email,createdAt:serverTimestamp(),addedBy:auth.currentUser?auth.currentUser.uid:''});
   try{await signOut(au2)}catch(e){}
   if(sendReset){try{await sendPasswordResetEmail(auth,email)}catch(e){}}
   return c.user.uid;
  }finally{try{await signOut(au2)}catch(e){}}},
 /* ---- doubts / Q&A ---- */
 askDoubt(u,d){const id=u.uid+'_'+Date.now();return setDoc(doc(db,'doubts',id),{uid:u.uid,name:u.name||'',email:u.email||'',subject:d.subject,topic:d.topic||'',question:d.question,status:'open',createdAt:Date.now()})},
 async myDoubts(uid){const q=await getDocs(query(collection(db,'doubts'),where('uid','==',uid)));return q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.createdAt-a.createdAt)},
 deleteDoubt(id){return deleteDoc(doc(db,'doubts',id))},
 async listDoubts(){return (await getDocs(collection(db,'doubts'))).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.createdAt-a.createdAt)},
 answerDoubt(id,answer,by){return updateDoc(doc(db,'doubts',id),{answer,status:'answered',answeredAt:Date.now(),answeredBy:by||''})},
 reopenDoubt(id){return updateDoc(doc(db,'doubts',id),{status:'open',answer:deleteField(),answeredAt:deleteField()})},
 async listUsers(){return (await getDocs(collection(db,'users'))).docs.map(d=>({id:d.id,...d.data()}))},
 async listUsage(){return (await getDocs(collection(db,'usage'))).docs.map(d=>d.data())}
};

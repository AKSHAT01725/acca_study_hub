/* ACCA Study Hub: static app (accounts, 15 papers, AA practice, PDF libraries). */
(function(){
"use strict";

const mem={};
let U=null,NAME='',EMAIL='',poll=null;
const dirty={};let dTimer=null;
function cloudQueue(k,v){if(!U||!window.CLOUD)return;dirty[k]=JSON.stringify(v);clearTimeout(dTimer);dTimer=setTimeout(cloudFlush,2000)}
function cloudFlush(){clearTimeout(dTimer);const m=Object.assign({},dirty);if(!U||!Object.keys(m).length)return;Object.keys(m).forEach(k=>delete dirty[k]);CLOUD.saveProgress(U,m).catch(()=>Object.assign(dirty,m,dirty))}
let aaPending=null,aaTimer=null;
function aaFlush(){clearTimeout(aaTimer);if(!U||!aaPending)return;const p=aaPending;aaPending=null;CLOUD.saveAA(U,p.json,p.ts,p.code).catch(()=>{if(!aaPending)aaPending=p})}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){cloudFlush();aaFlush()}});
/* count every time a student leaves the tab while a practice screen is open (shown in the admin student report) */
(()=>{let t0=0,sub='';addEventListener('visibilitychange',()=>{const w=document.getElementById('aaWrap'),on=w&&!w.classList.contains('hide');
  if(document.visibilityState==='hidden'){t0=on?Date.now():0;sub=String(typeof CUR!=='undefined'?CUR:'')}
  else if(t0){const away=(Date.now()-t0)/1000;t0=0;if(away>=1&&window.CLOUD&&CLOUD.noteSwitch)CLOUD.noteSwitch({s:sub,a:away})}})})();addEventListener('pagehide',()=>{cloudFlush();aaFlush()});
const ld=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?(k in mem?mem[k]:d):JSON.parse(v)}catch(e){return k in mem?mem[k]:d}};
const sv=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(U&&(k==='ash_sub_'+U||k==='ash_lib_'+U||k==='ash_plan_'+U||k==='ash_set_'+U||k.indexOf('ash_fc_'+U+'_')===0||k.indexOf('ash_prog_'+U+'_')===0))cloudQueue(k,v)};
const $=s=>document.querySelector(s);
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,'');

const LV=[
 {t:'Applied Knowledge',s:'3 compulsory papers',c:'#0a7ec2',k:'k3'},
 {t:'Applied Skills',s:'6 compulsory papers',c:'#08a8b0'},
 {t:'Strategic Professional · Essentials',s:'Both compulsory',c:'#5b4bd6'},
 {t:'Strategic Professional · Options',s:'Choose any two',c:'#d9822b'}];
const S=[
 [0,'BT','Business and Technology',['Business organisation & structure','Governance, ethics & compliance','Technology & data in business','Finance & accounting function']],
 [0,'MA','Management Accounting',['Cost classification & behaviour','Marginal & absorption costing','Budgeting & standard costing','Performance measures']],
 [0,'FA','Financial Accounting',['Conceptual framework','Double entry & ledgers','Trial balance & adjustments','Financial statements']],
 [1,'LW','Corporate and Business Law',['Legal system','Contract law','Employment law','Company law & governance']],
 [1,'PM','Performance Management',['Costing & budgeting','Decision-making techniques','Variance analysis','Risk & uncertainty']],
 [1,'TX','Taxation',['Income tax','Corporation tax','Chargeable gains','VAT & administration']],
 [1,'FR','Financial Reporting',['Tangible & intangible assets','Group accounts','Cash flow statements','Interpretation of statements']],
 [1,'AA','Audit and Assurance',['Audit framework & ethics','Risk assessment','Internal controls','Evidence & reporting']],
 [1,'FM','Financial Management',['Investment appraisal (NPV, IRR)','Cost of capital (WACC)','Working capital','Risk management']],
 [2,'SBL','Strategic Business Leader',['Governance & ethics','Strategy & leadership','Risk & technology','Change management']],
 [2,'SBR','Strategic Business Reporting',['Group reporting','Financial instruments','Performance reporting','Ethical & current issues']],
 [3,'AFM','Advanced Financial Management',['Investment decisions','Business valuation','Mergers & acquisitions','Treasury & risk']],
 [3,'APM','Advanced Performance Management',['Strategic performance','Performance measurement','Risk & behaviour','Integrated reporting']],
 [3,'ATX','Advanced Taxation',['Personal tax planning','Corporate tax & groups','Inheritance tax','Overseas aspects']],
 [3,'AAA','Advanced Audit and Assurance',['Quality control & ethics','Planning & risk','Evidence & specialist areas','Reporting & assurance']]
].map(a=>({l:a[0],c:a[1],n:a[2],tp:a[3]}));

const show=id=>{const b=$('#boot');if(b)b.remove();['auth','app'].forEach(x=>$('#'+x).classList.toggle('hide',x!==id))};
const note=(id,t,ok)=>{const e=$(id);e.textContent=t;e.className='msg'+(ok?' ok':'')};
const tab=t=>{$('#fLogin').classList.toggle('hide',t!=='login');$('#fSign').classList.toggle('hide',t!=='signup');$('#fForgot').classList.toggle('hide',t!=='forgot');$('#tabs').classList.toggle('hide',t==='forgot');document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('.msg').forEach(m=>m.className='msg hide')};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>tab(b.dataset.t));
$('#toForgot').onclick=()=>tab('forgot');$('#toLogin').onclick=()=>tab('login');
document.querySelectorAll('.eye').forEach(b=>b.onclick=()=>{const i=b.previousElementSibling;i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?'Show':'Hide'});

const busy=(f,on)=>{const b=f.querySelector('.go');b.disabled=on;b.style.opacity=on?.6:1};
$('#fSign').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);
 try{const u=await CLOUD.signup($('#sn').value.trim(),$('#sid').value.trim(),$('#spw').value,true);await begin(u)}
 catch(x){note('#mS',CLOUD.nice(x))}busy(f,false)};
$('#fLogin').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);
 try{const u=await CLOUD.login($('#lid').value.trim(),$('#lpw').value,true);await begin(u)}
 catch(x){note('#mL',CLOUD.nice(x))}busy(f,false)};
$('#fForgot').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);
 try{await CLOUD.reset($('#fid').value.trim());note('#mF','Reset link sent to '+$('#fid').value.trim()+'. Wait a minute, then check Inbox, Spam/Junk and Promotions. In Spam, press “Report not spam” so the link is clickable.',true)}
 catch(x){note('#mF',CLOUD.nice(x))}busy(f,false)};
let LIB={subjects:{},documents:[],extra:[]};
let CUR='';
const TITLES={notes:'Study Notes',rev:'Smart Revision'};
const PANEL={'study-material':'notes','practice-questions':'notes','revision-notes':'rev','mock-exams':'rev'};
const GROUP={'study-material':'Core study notes','practice-questions':'Question banks and exam kits','revision-notes':'Revision notes','mock-exams':'Mock papers and solutions'};
const fmtMB=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(b>=10485760?0:1)+' MB';
const libDocs=(code,kind)=>LIB.documents.filter(d=>d.subject===String(code).toLowerCase()&&(!kind||PANEL[d.cat]===kind));
function loadLib(){
 return fetch('assets/data/library.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('library');return r.json()}).then(j=>{
  LIB=j;
  if((j.extra||[]).length&&!LV.some(v=>v.t==='More subjects'))LV.push({t:'More subjects',s:'Added by your administrator',c:'#7a5af8'});
  (j.extra||[]).forEach(x=>{const c=String(x.code).toUpperCase();if(!S.some(s=>s.c===c))S.push({l:LV.length-1,c:c,n:x.name,tp:x.topics&&x.topics.length?x.topics:['Study material','Revision notes','Practice questions','Mock exams']})});
 }).catch(()=>{});
}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let LIBBASE=null;
/* merge the admin-managed list (Firestore) into the built-in library.json list */
async function mergeLib(){
 if(!LIB||!window.CLOUD||!CLOUD.listLibraryDocs)return;
 if(!LIBBASE)LIBBASE=JSON.parse(JSON.stringify(LIB.documents||[]));
 let l=[];try{l=await CLOUD.listLibraryDocs()}catch(e){return}
 const base=LIBBASE.map(d=>Object.assign({},d)),by={};base.forEach(d=>by[d.id]=d);
 l.forEach(x=>{const b=by[x.id];
  if(b){['subject','cat','title','desc','tags','hidden'].forEach(k=>{if(x[k]!==undefined)b[k]=x[k]})}
  else if(x.file&&x.subject&&x.title)base.push(x)});
 LIB.documents=base.filter(d=>!d.hidden)}
function viewPdf(d){try{if(!(LIBBASE||[]).some(x=>x.id===d.id))localStorage.setItem('ash_vdoc_'+d.id,JSON.stringify(d))}catch(e){}location.href='viewer.html?doc='+encodeURIComponent(d.id)}
function openLib(kind){
 const el=$('#subj'),code=CUR,rows=libDocs(code,kind);
 const groups=[...new Set(rows.map(r=>GROUP[r.cat]||r.group||'Other'))];let q='',g='All';
 sv('ash_lib_'+U,kind);
 el.innerHTML=`<button class="back" id="bk2">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} ${TITLES[kind]}</h1><p class="lead" style="margin:4px 0 0">${rows.length} PDF${rows.length===1?'':'s'} · tap any file to open it instantly</p></div><input class="srch" id="qs" type="search" placeholder="Search ${TITLES[kind].toLowerCase()}…" aria-label="Search"></div><div class="chips" id="ch"></div><div id="dl"></div>`;
 $('#bk2').onclick=()=>openSub(code);
 if(!rows.length){$('#dl').innerHTML=`<div class="libnote"><b>No PDFs are available for ${esc(code)} here yet.</b><br>New material is added regularly, please check back soon.</div>`;scrollTo(0,0);return}
 const draw=()=>{
  $('#ch').innerHTML=['All',...groups].map(x=>`<button type="button" class="${x===g?'on':''}" data-g="${esc(x)}">${esc(x)}</button>`).join('');
  $('#ch').querySelectorAll('button').forEach(b=>b.onclick=()=>{g=b.dataset.g;draw()});
  const list=rows.filter(r=>(g==='All'||(GROUP[r.cat]||r.group)===g)&&(!q||(r.title+' '+(r.desc||'')+' '+(r.tags||'')).toLowerCase().includes(q)));
  $('#dl').innerHTML=list.length?groups.filter(x=>list.some(r=>(GROUP[r.cat]||r.group)===x)).map(x=>`<h3 class="gh">${esc(x)} <small>· ${list.filter(r=>(GROUP[r.cat]||r.group)===x).length}</small></h3><div class="docs">${list.filter(r=>(GROUP[r.cat]||r.group)===x).map(r=>`<button type="button" class="doc" data-id="${esc(r.id)}"><div class="pi"><img loading="lazy" alt="" src="${esc(r.thumb||'')}" onerror="this.replaceWith(document.createTextNode('PDF'))"></div><div><b>${esc(r.title)}</b><span>${esc(r.desc||'')}</span><em>${[r.pages?r.pages+' page'+(r.pages===1?'':'s'):'',r.size?fmtMB(r.size):''].filter(Boolean).join(' · ')||'PDF'}</em></div></button>`).join('')}</div>`).join(''):'<p class="empty">No PDFs match your search.</p>';
  $('#dl').querySelectorAll('.doc').forEach(b=>{const r=rows.find(x=>x.id===b.dataset.id);b.onclick=()=>viewPdf(r)})};
 $('#qs').oninput=e=>{q=e.target.value.trim().toLowerCase();draw()};draw();scrollTo(0,0)}
function closeAA(){const se=document.querySelector('#side [data-aa=engine].on');if(se)se.classList.remove('on');const nv=$('#nav');nv&&nv.classList.remove('hide');const w=$('#aaWrap');w.innerHTML='';w.classList.add('hide');document.querySelector('main').classList.remove('hide');document.querySelector('footer').classList.remove('hide')}
function launchAA(){
 if(!U)return;
 const subject=String(CUR||'AA').toLowerCase();
 const f=document.createElement('iframe');
 f.title=subject.toUpperCase()+' Exam Practice';
 f.src='practice/'+subject+'.html?v=20270102f&uid='+encodeURIComponent(U)+'&name='+encodeURIComponent(NAME);
 const w=$('#aaWrap');w.innerHTML='';w.appendChild(f);
 f.addEventListener('load',()=>{
  /* subject bar at the top of the practice screen */
  try{const doc=f.contentDocument,app=doc.getElementById('app'),b=subBar(doc,subject.toUpperCase());app.parentNode.insertBefore(b,app);
   b.style.cssText='max-width:1148px;margin:14px auto 0;width:calc(100% - 32px);box-sizing:border-box';
   b.querySelector('select').onchange=e=>{const c=e.target.value;closeAA();openSub(c);if(PRACT.includes(c))launchAA()}}catch(e){}
  if(subject==='aa'){
   try{CLOUD.watch(f.contentDocument)}catch(e){}
   setTimeout(pullGrades,1500);
  }
 });
 document.querySelector('main').classList.add('hide');
 document.querySelector('footer').classList.add('hide');
 $('#nav').classList.add('hide');
 w.style.top=document.querySelector('.top').getBoundingClientRect().bottom+'px';
 w.classList.remove('hide');scrollTo(0,0);
}
function aaSend(m){const f=document.querySelector('#aaWrap iframe');try{f&&f.contentWindow.postMessage(m,'*')}catch(e){}}
function pullGrades(){if(!U)return;CLOUD.fetchResults(U).then(list=>{if(list&&list.length)aaSend({ash:'grades',list})}).catch(()=>{})}
setInterval(()=>{if(document.querySelector('#aaWrap iframe'))pullGrades()},60000);
addEventListener('message',e=>{const f=document.querySelector('#aaWrap iframe');if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='bsubmit'&&U){const d=e.data;CLOUD.submitB(U,NAME,EMAIL,Object.assign({},d,{subject:CUR})).then(()=>aaSend({ash:'bsubmitted',n:d.n,subAt:d.subAt})).catch(x=>console.warn('submit',x))}
 if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='pullgrades')pullGrades();
 if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='back')closeAA();if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='state'&&U&&typeof e.data.json==='string'){aaPending={json:e.data.json,ts:e.data.ts||Date.now(),code:CUR||'AA'};clearTimeout(aaTimer);aaTimer=setTimeout(aaFlush,3000)}});
addEventListener('resize',()=>{const w=$('#aaWrap');if(!w.classList.contains('hide'))w.style.top=document.querySelector('.top').getBoundingClientRect().bottom+'px'});
$('#logout').onclick=async()=>{closeAA();cloudFlush();aaFlush();try{await CLOUD.logout()}catch(e){}U=null;NAME='';tab('login');show('auth')};

async function begin(user){
 /* bring saved progress from the cloud into this browser, then open the app */
 const ss=await CLOUD.userStatus(user.uid);
 if(ss.blocked){await CLOUD.logout();U=null;show('auth');const e=new Error('blocked');e.code='app/blocked-'+ss.kind;throw e}
 const st=await CLOUD.loadState(user.uid);
 Object.keys(st.data||{}).forEach(k=>{try{localStorage.setItem(k,st.data[k]);mem[k]=JSON.parse(st.data[k])}catch(e){}});
 const restore=(code,x)=>{if(!x||!x.json)return;try{const key='ash-'+code.toLowerCase()+'-ot-v1-'+user.uid,loc=JSON.parse(localStorage.getItem(key)||'null');if(!loc||(loc._ts||0)<=(x.ts||0))localStorage.setItem(key,x.json)}catch(e){}};
 restore('AA',st.aa);Object.keys(st.subs||{}).forEach(c=>restore(c,st.subs[c]));
 enter(user)}

setTimeout(()=>{if($('#boot')&&!U)show('auth')},9000);
/* footer / deep links: index.html#practice etc. open the right screen once logged in */
/* scroll so the heading lands just below the header; repeat once in case the dashboard above is still loading */
function goTo(get){const run=()=>{const t=get();if(!t||!t.offsetParent)return;scrollTo({top:t.getBoundingClientRect().top+scrollY-document.querySelector('.top').offsetHeight-16,behavior:'smooth'})};setTimeout(run,80);setTimeout(run,700)}
const subjHead=()=>$('#rows').previousElementSibling;
function route(){const h=location.hash.replace('#','');if(!U||!h)return;
 const m={subjects:()=>{closeAA();pick();goTo(subjHead)},home:()=>{pick();scrollTo(0,0)},
  doubt:()=>{if(!CUR&&$('#pick').classList.contains('hide'))pick();doubtModal()},practice:()=>{pick();subjectPicker('Which subject do you want to practise?',PRACT,()=>launchAA())},mocks:()=>{pick();subjectPicker('Which subject’s mock exams do you want to see?',null,c=>openLive(c))},progress:()=>{pick();subjectPicker('Which subject’s learning progress do you want to see?',null,c=>openPerf(c))},study:()=>{pick();subjectPicker('Which subject do you want to study?',null,()=>openLib('notes'))}};
 const g=/^grp-\d$/.test(h);if(g){closeAA();pick();goTo(()=>document.getElementById(h));history.replaceState(null,'',location.pathname+location.search);return}
 if(m[h]){history.replaceState(null,'',location.pathname+location.search);m[h]()}}
addEventListener('hashchange',route);
/* logo in the header always returns to the dashboard */
(()=>{const l=document.getElementById('brandLink');if(l)l.addEventListener('click',e=>{if(!U)return;e.preventDefault();closeAA();pick();scrollTo(0,0)})})();
async function enter(user){
 if(U===user.uid&&!$('#app').classList.contains('hide'))return;
 U=user.uid;EMAIL=user.email||'';NAME=user.displayName||(user.email||'Student').split('@')[0];
 $('#uname').textContent=NAME;$('#av').textContent=NAME.trim().charAt(0).toUpperCase();
 $('#hello').textContent='Hello, '+NAME.split(' ')[0]+'! 👋';
 CLOUD.startUsage(user);
 await mergeLib();
 CLOUD.isAdmin(user.uid).then(ok=>$('#adminLink').classList.toggle('hide',!ok));
 const cur=ld('ash_sub_'+U,null),lib=ld('ash_lib_'+U,null);
 if(cur&&S.find(s=>s.c===cur)){openSub(cur);if(lib==='notes'||lib==='rev')openLib(lib)}else pick();show('app');route();refreshNotes();clearInterval(NPOLL);NPOLL=setInterval(refreshNotes,180000)}


/* ================= notifications: marks released, doubts answered (in-app) ================= */
let NOTES=[],NPOLL=null;
const nSeen=()=>{const v=ld('ash_ns_'+U,null);return v==null?Date.now()-7*864e5:+v};
const nTime=ms=>{const d=Date.now()-ms,h=Math.floor(d/36e5);return h<1?Math.max(1,Math.floor(d/6e4))+' min ago':h<24?h+' h ago':h<48?'yesterday':fdt(ms)};
async function refreshNotes(){
 if(!U)return;
 const [rs,sb,db]=await Promise.all([CLOUD.myMockResults(U).catch(()=>[]),CLOUD.fetchResults(U).catch(()=>[]),CLOUD.myDoubts(U).catch(()=>[])]);
 const n=[];
 /* which subject each result belongs to */
 await Promise.all(rs.map(async r=>{try{const m=await CLOUD.getMock(r.mockId);if(m)r.subject=m.subject}catch(e){}}));
 sb.forEach(r=>{r.subject=r.subject||sbSubject(r)});
 rs.forEach(r=>n.push({t:r.releasedAt||0,k:'mock',ic:'📝',title:(r.subject?esc(subFull(r.subject))+' · ':'')+esc(r.title||'Mock')+': marks released',sub:(r.subject?esc(subName(r.subject))+' · ':'')+esc(r.total)+' / '+esc(r.max)+(r.model?' · model answer attached':''),r}));
 sb.forEach(r=>n.push({t:r.releasedAt||r.gradedAt||0,k:'sb',ic:'✍️',title:(r.subject?esc(subFull(r.subject))+' · ':'')+'Section B marks released (Q'+esc(r.n)+')',sub:(r.subject?esc(subName(r.subject))+' · ':'')+'Score '+esc(r.score)+'. Tap to read your tutor’s comments.',r}));
 db.filter(d=>d.status==='answered'&&d.answeredAt).forEach(d=>n.push({t:d.answeredAt,k:'doubt',ic:'💬',title:'Your tutor answered your doubt',sub:esc((d.subject?subName(d.subject):'')+(d.topic?' · '+d.topic:''))}));
 NOTES=n.filter(x=>x.t).sort((a,b)=>b.t-a.t);drawNotes()}
function drawNotes(openNow){
 const seen=nSeen(),un=NOTES.filter(x=>x.t>seen),bn=$('#bellN');
 if(bn){bn.textContent=un.length>9?'9+':un.length;bn.classList.toggle('hide',!un.length)}
 const nt=$('#dNote');
 if(nt){nt.innerHTML=un.length?`<div class="nbanner"><span class="nbi">🔔</span><div><b>${un.length===1?un[0].title:un.length+' new updates for you'}</b><small>${un.length===1?un[0].sub:un.slice(0,3).map(x=>x.title).join(' · ')}</small></div><button type="button" class="mkb pri" id="nbV">View</button><button type="button" class="nbx" id="nbD" aria-label="Dismiss">✕</button></div>`:'';
  const v=$('#nbV');if(v)v.onclick=()=>openBell();const d=$('#nbD');if(d)d.onclick=()=>{sv('ash_ns_'+U,Date.now());drawNotes()}}
 const p=$('#bellP');if(p&&openNow){
  p.innerHTML=`<div class="bph"><b>Notifications</b></div>`+(NOTES.length?NOTES.slice(0,12).map((x,i)=>`<button type="button" class="bni${x.t>seen?' nw':''}" data-i="${i}"><span class="bic">${x.ic}</span><span><b>${x.title}</b><small>${x.sub}</small><em>${nTime(x.t)}</em></span></button>`).join(''):'<p class="bpe">No updates yet. When your tutor releases marks or answers a doubt, it shows up here.</p>');
  p.querySelectorAll('.bni').forEach(b=>b.onclick=()=>{const x=NOTES[+b.dataset.i];closeBell();if(!x)return;if(x.k==='mock'&&x.r)viewResult(x.r);else if(x.k==='sb')viewSB(x.r);else if(x.k==='doubt')doubtModal('mine')})}}
const subFull=c=>{const x=S.find(y=>y.c===String(c).toUpperCase());return x?x.n:String(c)};
const subName=c=>{const x=S.find(y=>y.c===String(c).toUpperCase());return x?x.c+' - '+x.n:String(c)};
/* open a subject page; tool is the sidebar item to open on it */
function goSubject(code,tool){closeAA();openSub(code);const t=tool&&document.querySelector('#side [data-aa="'+tool+'"]');if(t)t.click();scrollTo(0,0)}
/* subject of a marked Section B answer: matched from the practice history saved on this device */
function sbSubject(r){for(let i=0;i<localStorage.length;i++){const m=(localStorage.key(i)||'').match(/^ash-([a-z]+)-ot-v1-(.+)$/);if(!m||m[2]!==U)continue;
 try{const a=JSON.parse(localStorage.getItem(m[0])).bAns[r.n];if(a&&+a.sub===+r.subAt)return m[1].toUpperCase()}catch(e){}}return (window.BQS&&(BQS.byNT(r.n,r.title)||BQS.byN(r.n)))||null}
function viewSB(r){const known=r.subject||sbSubject(r),txt=v=>`<p style="white-space:pre-wrap">${esc(v)}</p>`;
 const fb=Object.entries(r.feedback||{}).filter(x=>x[1]).map(([k,v])=>`<h3>Part (${esc(k)})${r.marks&&r.marks[k]!=null?' · '+esc(r.marks[k])+' marks':''}</h3>${txt(v)}`).join('');
 const pickSub='';
 const o=mkModal(`<h2>${known?esc(subFull(known))+' · ':''}Section B marks · Question ${esc(r.n)}</h2><p class="mkbig">${esc(r.score)} marks</p>${r.releasedAt?`<p>Released: ${esc(fdt(r.releasedAt))}</p>`:''}${r.overall?`<h3>Tutor comment</h3>${txt(r.overall)}`:''}${fb||(r.overall?'':'<p>Your tutor did not add written comments.</p>')}${pickSub}<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">${known?`<button type="button" class="mkb pri" id="sbo">Open ${esc(known)} marks</button>`:''}<button type="button" class="mkb" id="sbx">Close</button></div>`);
 o.querySelector('#sbx').onclick=()=>o.remove();
 const sbo=o.querySelector('#sbo');if(sbo)sbo.onclick=()=>{const code=known;o.remove();goSubject(code);launchAA();
  const f=document.querySelector('#aaWrap iframe');f&&f.addEventListener('load',()=>setTimeout(()=>{const d=f.contentDocument,app=d&&d.getElementById('app');if(!app)return;
   const tap=(act,k,v)=>{const b=d.createElement('button');b.dataset.act=act;b.dataset[k]=v;app.appendChild(b);b.click();b.remove()};tap('sec','s','B');if(d.querySelector('[data-act=bopen][data-n="'+CSS.escape(String(r.n))+'"]'))tap('bopen','n',r.n)},1800))}}

function openBell(){const p=$('#bellP');if(!p)return;drawNotes(true);p.classList.remove('hide');$('#bell').setAttribute('aria-expanded','true');
 /* everything shown now counts as seen; the blue highlight stays until the panel closes */
 sv('ash_ns_'+U,Date.now());const bn=$('#bellN');if(bn)bn.classList.add('hide');const nt=$('#dNote');if(nt)nt.innerHTML=''}
function closeBell(){const p=$('#bellP');if(p)p.classList.add('hide');const b=$('#bell');if(b)b.setAttribute('aria-expanded','false')}
document.addEventListener('click',e=>{const b=$('#bell');if(!b)return;if(e.target.closest('#bell')){const p=$('#bellP');p.classList.contains('hide')?openBell():closeBell()}else if(!e.target.closest('#bellP'))closeBell()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeBell()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&U)refreshNotes()});

/* ================= flashcards ================= */
const FCC={};
async function openCards(code){
 closeAA();const el=$('#subj');
 el.innerHTML=`<button class="back" id="bkc">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} · Flashcards</h1><p class="lead" style="margin:4px 0 0">Flip each card, then tell us if you know it. Cards you are still learning come back until you do.</p></div></div><div id="fcw"><p>Loading cards…</p></div>`;
 $('#bkc').onclick=()=>openSub(code);scrollTo(0,0);
 try{if(!FCC[code]){const r=await fetch('assets/data/flashcards/'+code.toLowerCase()+'.json?v=20261227g');if(!r.ok)throw 0;FCC[code]=(await r.json()).cards}}
 catch(e){const w=$('#fcw');if(w)w.innerHTML='<p>Flashcards for this subject could not be loaded. Please try again.</p>';return}
 if(CUR!==code||!$('#fcw'))return;
 const cards=FCC[code],key='ash_fc_'+U+'_'+code,topics=[...new Set(cards.map(c=>c.topic))],diffs=['Foundation','Applied','Exam-level'].filter(d=>cards.some(c=>c.difficulty===d));
 const St={topic:'',diff:'',mode:'all',i:0,flip:false,order:null,list:[]};
 const prog=()=>ld(key,{});
 const build=()=>{const pr=prog();let l=cards.filter(c=>(!St.topic||c.topic===St.topic)&&(!St.diff||c.difficulty===St.diff)&&(St.mode==='all'||(St.mode==='new'?!pr[c.id]:St.mode==='l'?pr[c.id]==='l':pr[c.id]==='k')));
  if(St.order){const o=St.order;l=l.slice().sort((x,y)=>(o[x.id]||0)-(o[y.id]||0))}St.list=l;if(St.i>=l.length)St.i=Math.max(0,l.length-1)};
 const draw=()=>{const w=$('#fcw');if(!w)return;build();const pr=prog(),k=cards.filter(c=>pr[c.id]==='k').length,l=cards.filter(c=>pr[c.id]==='l').length,n=cards.length-k-l,c=St.list[St.i];
  w.innerHTML=`<div class="fcs"><span class="fk">✓ Known ${k}</span><span class="fl">↻ Learning ${l}</span><span class="fn">● New ${n}</span><div class="gb" style="flex:1;min-width:120px;margin:0"><i style="width:${Math.round(k/cards.length*100)}%"></i></div><span style="color:#5b6b86;font-size:13px">${Math.round(k/cards.length*100)}% of ${cards.length}</span></div>
  <div class="fcf"><select id="fT" aria-label="Topic"><option value="">All topics</option>${topics.map(t=>`<option ${t===St.topic?'selected':''}>${esc(t)}</option>`).join('')}</select><select id="fD" aria-label="Difficulty"><option value="">All levels</option>${diffs.map(d=>`<option ${d===St.diff?'selected':''}>${d}</option>`).join('')}</select><select id="fM" aria-label="Show"><option value="all">All cards</option><option value="new" ${St.mode==='new'?'selected':''}>Not seen yet</option><option value="l" ${St.mode==='l'?'selected':''}>Still learning</option><option value="k" ${St.mode==='k'?'selected':''}>Known</option></select><button class="mkb" type="button" id="fSh">🔀 Shuffle</button></div>
  ${c?`<div class="fct"><span>Card ${St.i+1} of ${St.list.length}</span><span class="fch">${esc(c.topic)} · ${esc(c.difficulty)}</span></div>
  <div class="fcard ${St.flip?'back':''}" id="fCard" role="button" tabindex="0" aria-label="Flip card"><div class="fside"><small>${St.flip?'ANSWER':'QUESTION'}</small><p>${esc(St.flip?c.back:c.front)}</p><em>${St.flip?'':'Tap or press Space to see the answer'}</em></div></div>
  <div class="fbt"><button class="mkb" type="button" id="fPv" ${St.i?'':'disabled'}>‹ Previous</button>${St.flip?`<button class="mkb fl2" type="button" id="fL">↻ Still learning <small>(1)</small></button><button class="mkb pri" type="button" id="fK">✓ I know it <small>(2)</small></button>`:`<button class="mkb pri" type="button" id="fF">Show answer</button>`}<button class="mkb" type="button" id="fNx" ${St.i<St.list.length-1?'':'disabled'}>Next ›</button></div>
  ${pr[c.id]?`<p class="dn" style="text-align:center">Marked as ${pr[c.id]==='k'?'known':'still learning'}.</p>`:''}`
  :`<div class="fcard"><div class="fside"><p>${cards.length&&St.mode==='all'&&!St.topic&&!St.diff?'No cards.':'No cards match these filters.'}</p><em>${St.mode!=='all'?'Try "All cards" or another topic.':''}</em></div></div>`}
  <div style="margin-top:14px;text-align:center"><button class="mkb" type="button" id="fRs">Reset my progress for ${esc(code)}</button></div>`;
  $('#fT').onchange=e=>{St.topic=e.target.value;St.i=0;St.flip=false;draw()};$('#fD').onchange=e=>{St.diff=e.target.value;St.i=0;St.flip=false;draw()};$('#fM').onchange=e=>{St.mode=e.target.value;St.i=0;St.flip=false;draw()};
  $('#fSh').onclick=()=>{St.order={};cards.forEach(c=>St.order[c.id]=Math.random());St.i=0;St.flip=false;draw()};
  $('#fRs').onclick=()=>{if(confirm('Reset all flashcard progress for '+code+'?')){sv(key,{});St.i=0;St.flip=false;draw()}};
  if(c){const f=()=>{St.flip=!St.flip;draw()};$('#fCard').onclick=f;$('#fCard').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();f()}};
   if($('#fF'))$('#fF').onclick=f;if($('#fPv'))$('#fPv').onclick=()=>{St.i--;St.flip=false;draw()};if($('#fNx'))$('#fNx').onclick=()=>{St.i++;St.flip=false;draw()};
   if($('#fK'))$('#fK').onclick=()=>mark('k');if($('#fL'))$('#fL').onclick=()=>mark('l')}};
 const mark=v=>{const c=St.list[St.i];if(!c)return;const pr=Object.assign({},prog());pr[c.id]=v;sv(key,pr);St.flip=false;
  /* in a filtered view the marked card may leave the list; then the next card slides into the same place */
  const leaves=St.mode==='new'||(St.mode==='l'&&v==='k')||(St.mode==='k'&&v==='l');if(!leaves)St.i=Math.min(St.i+1,St.list.length-1);draw()};
 /* keyboard: Space flips, arrows move, 1 / 2 mark */
 const kd=e=>{if(!document.body.contains($('#fcw'))||CUR!==code){document.removeEventListener('keydown',kd);return}
  if(/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName))return;
  if(e.key===' '&&St.list.length){e.preventDefault();St.flip=!St.flip;draw()}
  else if(e.key==='ArrowRight'&&St.i<St.list.length-1){St.i++;St.flip=false;draw()}else if(e.key==='ArrowLeft'&&St.i>0){St.i--;St.flip=false;draw()}
  else if(St.flip&&e.key==='1')mark('l');else if(St.flip&&e.key==='2')mark('k')};
 document.addEventListener('keydown',kd);draw()}

/* ---------- ask a doubt (question to the tutor) ---------- */
async function openDoubts(code){
 const el=$('#subj');
 el.innerHTML=`<button class="back" id="bkd">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} · Ask a Doubt</h1><p class="lead" style="margin:4px 0 0">Stuck on something? Send your question to your tutor. The answer appears here.</p></div></div>
 <div class="dq" id="dform"></div><h2 class="s">Your questions</h2><div id="dl"><p>Loading…</p></div>`;
 $('#bkd').onclick=()=>openSub(code);scrollTo(0,0);
 const st=await CLOUD.getSettings();
 if(CUR!==code||!$('#dform'))return;
 if(st.doubtsOpen===false)$('#dform').innerHTML='<p>Asking doubts is switched off right now. Please contact your tutor directly.</p>';
 else{$('#dform').innerHTML=`<label>Topic (optional)<input id="dT" maxlength="120" placeholder="e.g. Audit risk, Group accounts"></label><label>Your question<textarea id="dQ" maxlength="4000" placeholder="Write your question clearly. Mention the chapter or question number if you can."></textarea></label><button class="mkb pri" id="dSend" type="button">Send to tutor</button> <span id="dMsg" class="msg"></span>`;
  $('#dSend').onclick=async()=>{const q=$('#dQ').value.trim();if(!q){note('#dMsg','Please write your question.');return}
   $('#dSend').disabled=true;try{await CLOUD.askDoubt({uid:U,name:NAME,email:EMAIL},{subject:code,topic:$('#dT').value.trim(),question:q});$('#dQ').value='';$('#dT').value='';note('#dMsg','Sent. Your tutor will answer here.',true);listDoubts(code)}catch(e){note('#dMsg',CLOUD.nice(e))}$('#dSend').disabled=false}}
 listDoubts(code)}
async function listDoubts(code){
 let l;try{l=(await CLOUD.myDoubts(U)).filter(d=>d.subject===code)}catch(e){if($('#dl'))$('#dl').innerHTML='<p>Could not load your questions. Please try again.</p>';return}
 if(CUR!==code||!$('#dl'))return;
 $('#dl').innerHTML=l.length?l.map(d=>`<div class="rvp"><div class="rvh"><b>${esc(d.topic||'Question')}</b><span class="rvm" style="color:${d.status==='answered'?'#0b6b3a':'#8a5a00'}">${d.status==='answered'?'Answered':'Waiting for tutor'}</span></div><div class="rvq">${esc(d.question)}</div><small style="color:#5d6b82">Asked ${fdt(d.createdAt)}</small>${d.answer?`<div class="rvl">Tutor's answer</div><div class="rvf">${esc(d.answer)}</div>`:`<div style="margin-top:6px"><button class="mkb" data-x="${esc(d.id)}" type="button">Delete</button></div>`}</div>`).join(''):'<p>You have not asked anything in '+esc(code)+' yet.</p>';
 $('#dl').querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this question?'))return;try{await CLOUD.deleteDoubt(b.dataset.x);listDoubts(code)}catch(e){alert(CLOUD.nice(e))}})}

/* ================= floating "Ask a Doubt" button (works from any screen) ================= */
window.ashDoubt=()=>{if(U)doubtModal()};
function doubtModal(tab){
 if(!U)return;const old=document.querySelector('.mkov.dbm');if(old)old.remove();
 const o=mkModal(`<h2>💬 Ask a Doubt</h2><div class="dtabs"><button type="button" data-t="ask">Ask a question</button><button type="button" data-t="mine">My questions</button></div><div id="dmB"></div>`);
 o.classList.add('dbm');o.firstChild.classList.add('wide');
 const body=o.querySelector('#dmB'),tabs=o.querySelectorAll('.dtabs button');
 const show=async t=>{tabs.forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  if(t==='ask'){body.innerHTML='<p>Loading…</p>';let st={};try{st=await CLOUD.getSettings()}catch(e){}
   if(st.doubtsOpen===false){body.innerHTML='<p>Asking doubts is switched off right now. Please contact your tutor directly.</p>';return}
   body.innerHTML=`<div class="dq"><label>Subject<select id="dmS"><option value="">Select a subject</option>${S.map(s=>`<option value="${esc(s.c)}" ${s.c===CUR?'selected':''}>${esc(s.c)} · ${esc(s.n)}</option>`).join('')}</select></label><label>Topic (optional)<input id="dmT" maxlength="120" placeholder="e.g. Audit risk, Group accounts"></label><label>Your question<textarea id="dmQ" maxlength="4000" placeholder="Write your question clearly. Mention the chapter or question number if you can."></textarea></label><button class="mkb pri" type="button" id="dmSend">Send to tutor</button> <button class="mkb" type="button" id="dmX">Close</button> <span id="dmMsg" class="msg"></span></div>`;
   body.querySelector('#dmX').onclick=()=>o.remove();
   body.querySelector('#dmSend').onclick=async()=>{const sub=body.querySelector('#dmS').value,q=body.querySelector('#dmQ').value.trim(),m=body.querySelector('#dmMsg');
    if(!sub){m.className='msg';m.textContent='Please choose a subject.';return}if(!q){m.className='msg';m.textContent='Please write your question.';return}
    const b=body.querySelector('#dmSend');b.disabled=true;
    try{await CLOUD.askDoubt({uid:U,name:NAME,email:EMAIL},{subject:sub,topic:body.querySelector('#dmT').value.trim(),question:q});show('mine')}catch(e){m.className='msg';m.textContent=CLOUD.nice(e);b.disabled=false}}}
  else{body.innerHTML='<p>Loading…</p>';let l=[];try{l=await CLOUD.myDoubts(U)}catch(e){body.innerHTML='<p>Could not load your questions. Please try again.</p>';return}
   body.innerHTML=(tab==='sent'?'':'')+(l.length?l.map(d=>`<div class="rvp"><div class="rvh"><b>${esc(d.subject)}${d.topic?' · '+esc(d.topic):''}</b><span class="rvm" style="color:${d.status==='answered'?'#0b6b3a':'#8a5a00'}">${d.status==='answered'?'Answered':'Waiting for tutor'}</span></div><div class="rvq">${esc(d.question)}</div><small style="color:#5d6b82">Asked ${fdt(d.createdAt)}</small>${d.answer?`<div class="rvl">Tutor's answer</div><div class="rvf">${esc(d.answer)}</div>`:`<div style="margin-top:6px"><button class="mkb" data-x="${esc(d.id)}" type="button">Delete</button></div>`}</div>`).join(''):'<p>You have not asked anything yet.</p>')+'<div style="margin-top:12px"><button class="mkb" type="button" id="dmX2">Close</button></div>';
   body.querySelector('#dmX2').onclick=()=>o.remove();
   body.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this question?'))return;try{await CLOUD.deleteDoubt(b.dataset.x);show('mine')}catch(e){alert(CLOUD.nice(e))}})}};
 tabs.forEach(b=>b.onclick=()=>show(b.dataset.t));show(tab||'ask')}

/* ---------- announcement banner (set by admin) ---------- */
CLOUD.getSettings().then(s=>{document.body.classList.toggle('nodoubt',s.doubtsOpen===false);if(!s.announceOn||!s.announce)return;const d=document.createElement('div');d.className='ann '+(s.announceStyle==='warn'?'warn':'');d.textContent=s.announce;document.body.insertBefore(d,document.body.firstChild)}).catch(()=>{});

/* ================= student dashboard, planner, profile ================= */
const FCS=['AA','PM','FR','FM','AFM','SBR','ATX'];/* subjects with a flashcard deck in assets/data/flashcards */
const PRACT=['AA','BT','AFM','ATX','FR','FM','AAA','MA','PM','SBL','SBR','TX'];/* subjects that have a practice page in /practice */
const DAYMS=864e5,dkey=t=>new Date(t).toLocaleDateString('en-CA');
const getSet=()=>Object.assign({goal:60,examSubj:'',examDate:''},ld('ash_set_'+U,{}));
const fmtMin=sec=>{sec=Math.round(sec||0);const h=Math.floor(sec/3600),m=Math.round(sec%3600/60);return h?h+'h '+m+'m':m+'m'};
const lvColor=code=>{const s=S.find(x=>x.c===code);return s?LV[s.l].c:'#5b6b86'};
function hideViews(){['pick','subj','plan','prof'].forEach(x=>$('#'+x).classList.add('hide'))}
function setNav(v){document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v))}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>{const v=b.dataset.v;closeAA();
 if(v==='home'){pick()}else if(v==='subjects'){pick();setNav('subjects');goTo(subjHead)}else if(v==='plan')openPlan();else openProf()});

let DASHC=null;
/* below the subject cards: upcoming mocks, latest results, performance by subject */
let MOCKC={t:0,u:'',list:[]};
async function renderMore(perf){
 let el=$('#more');if(!el){el=document.createElement('div');el.id='more';$('#rows').after(el)}
 const done=perf.filter(x=>x.n).map(x=>Object.assign(x,{p:Math.round(x.ok/x.n*100)})).sort((a,b)=>a.p-b.p);
 const weak=done.find(x=>x.n>=5&&x.p<100);
 const perfHtml=done.length?done.map(x=>`<li class="${x===weak?'weak':''}"><div class="mrt"><b>${esc(subName(x.c))}</b>${x===weak?'<em>Weakest</em>':''}<small>${x.n} attempted · ${x.p}% correct</small><div class="lvb"><i style="width:${x.p}%"></i></div></div><button type="button" class="mbtn" data-pr="${x.c}">Practise now</button></li>`).join(''):'<li class="mpty">Answer some practice questions and your score for each subject shows here.</li>';
 el.innerHTML=`<div class="mgrid"><section class="mcard"><h2>Upcoming live mocks</h2><ul id="mUp"><li class="mpty">Loading…</li></ul></section>
  <section class="mcard"><h2>Latest results and feedback</h2><ul id="mRes"><li class="mpty">Loading…</li></ul></section></div>
  <section class="mcard"><h2>Performance by subject</h2><ul>${perfHtml}</ul></section>`;
 el.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{goSubject(b.dataset.pr);launchAA()});
 const me=U;
 (async()=>{try{if(MOCKC.u!==me||Date.now()-MOCKC.t>3e5){let failed=0;const l=await Promise.all(S.map(x=>CLOUD.listMocks(x.c).catch(()=>{failed++;return []})));if(failed===S.length)throw 0;MOCKC={t:Date.now(),u:me,list:l.flat()}}
  const now=Date.now(),up=MOCKC.list.filter(m=>m.endMs>now).sort((a,b)=>a.startMs-b.startMs).slice(0,4),box=el.querySelector('#mUp');if(!box)return;
  box.innerHTML=up.length?up.map(m=>{const live=m.startMs<=now,h=Math.ceil((m.startMs-now)/36e5),when=live?'Open now':h<24?'Starts in '+h+' h':'In '+Math.ceil(h/24)+' days';return `<li><div class="mrt"><b>${esc(m.title)}</b><em class="${live?'go':''}">${when}</em><small>${esc(subName(m.subject))} · ${esc(fdt(m.startMs))}</small></div><button type="button" class="mbtn" data-mk="${esc(m.subject)}">${live?'Open':'View'}</button></li>`}).join(''):'<li class="mpty">No live mocks are scheduled.</li>';
  box.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>goSubject(b.dataset.mk,'live'))}
  catch(e){const box=el.querySelector('#mUp');if(box)box.innerHTML='<li class="mpty">Could not load mocks. Refresh to try again.</li>'}})();
 await refreshNotes().catch(()=>{});
 const box=el.querySelector('#mRes');if(!box)return;
 const res=NOTES.filter(x=>x.k==='mock'||x.k==='sb').slice(0,3);
 box.innerHTML=res.length?res.map((x,i)=>`<li><div class="mrt"><b>${x.title}</b><small>${x.k==='mock'?x.sub:(x.r.subject?esc(subName(x.r.subject))+' · ':'')+'Score '+esc(x.r.score)} · ${nTime(x.t)}</small></div><button type="button" class="mbtn" data-rs="${i}">View feedback</button></li>`).join(''):'<li class="mpty">Released marks and tutor comments show here.</li>';
 box.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{const x=res[+b.dataset.rs];x.k==='mock'?viewResult(x.r):viewSB(x.r)})}
async function renderDash(){
 const el=$('#dash');if(!el||!U)return;
 const set=getSet();let td=0,ta=0;S.forEach(s=>{ta+=s.tp.length;td+=ld('ash_prog_'+U+'_'+s.c,[]).length});
 const pct=ta?Math.round(td/ta*100):0;let fcK=0;FCS.forEach(c=>{const m=ld('ash_fc_'+U+'_'+c,{});fcK+=Object.values(m).filter(v=>v==='k').length});
 const perf=PRACT.map(c=>{let v=null;try{v=JSON.parse(localStorage.getItem('ash-'+c.toLowerCase()+'-ot-v1-'+U)||'null')}catch(e){}const L=v&&Array.isArray(v.log)?v.log:[];return {c,n:L.length,ok:L.filter(x=>x.c).length,m:v&&Array.isArray(v.mocks)?v.mocks.length:0}});
 const q=perf.reduce((n,x)=>n+x.n,0),ok=perf.reduce((n,x)=>n+x.ok,0),aaM=perf.reduce((n,x)=>n+x.m,0);
 const plan=ld('ash_plan_'+U,[]),today=dkey(Date.now()),tp=plan.filter(x=>x.d===today);
 const ex=set.examDate?Math.ceil((new Date(set.examDate+'T00:00:00')-new Date(today+'T00:00:00'))/DAYMS):null;
 const last=localStorage.getItem('ash_last_'+U),ls=last&&S.find(x=>x.c===last),lp=ls?Math.round(ld('ash_prog_'+U+'_'+ls.c,[]).length/ls.tp.length*100):0;
 const hc=$('#hCd');if(hc){const ic='<span class="hci" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><circle cx="12" cy="15.2" r="3"/><path d="M12 13.6v1.7l1.1.7"/></svg></span>';hc.innerHTML=ic+'<div class="hct">'+(ex==null?'<small>Exam countdown</small><button type="button" id="hEx">Set exam date</button>':`<small>Exam countdown${set.examSubj?' · '+esc(set.examSubj):''}</small><b>${ex>0?ex+' day'+(ex===1?'':'s'):ex===0?'Today':'Passed'}</b>`)+'</div>'}
 const he=$('#hEx');if(he)he.onclick=openProf;
 const lv=[];S.forEach(x=>{const g=lv[x.l]||(lv[x.l]={c:lvColor(x.c),d:0,t:0});g.t+=x.tp.length;g.d+=ld('ash_prog_'+U+'_'+x.c,[]).length});
 const lvRows=Object.entries(lv).map(([l,g])=>`<li><div><span>${esc(LV[l].t)}</span><em>${g.d} of ${g.t}</em></div><div class="lvb"><i style="width:${g.t?g.d/g.t*100:0}%;background:${g.c}"></i></div></li>`).join('');
 el.innerHTML=`<div class="kp4">
  <div class="st c1"><span class="sti"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg></span><span class="stl">Total study time</span><b id="dTm">–</b><small>Across all subjects</small></div>
  <div class="st c2"><span class="sti"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg></span><span class="stl">Questions attempted</span><b>${q}</b><small>${q?Math.round(ok/q*100)+'% correct':'Start practising'}</small></div>
  <div class="st c3"><span class="sti"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h8l4 4v14H7zM15 3v4h4M10 13l2 2 4-4"/></svg></span><span class="stl">Mocks completed</span><b id="dMk">–</b><small>Live and practice mocks</small></div>
  <div class="st c4"><span class="sti"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="14" height="12" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v10"/></svg></span><span class="stl">Flashcards known</span><b>${fcK}</b><small>${fcK?'Keep revising':'Open a deck to begin'}</small></div>
</div>
 ${ls?`<div class="cont"><span class="ctile">${ls.c}</span><div class="t"><small>Continue where you left off</small><h3>${esc(ls.n)}</h3><div class="cbr"><div class="cb"><i style="width:${lp}%"></i></div><em>${lp}% complete</em></div></div><button type="button" id="dCont">Resume ${ls.c} →</button></div>`:''}
 <div class="dsh">
  <div class="dc prog"><h2>Your learning progress</h2><div class="pg"><div class="ring" style="--p:${pct}"><b>${pct}%</b><small>syllabus</small></div>
   <div class="pgi"><b>${td} / ${ta}</b><span>syllabus topics ticked</span></div></div><ul class="lvl2">${lvRows}</ul></div>
  <div class="dc wk"><div class="wkh"><h2>Study time, last 7 days</h2><span id="dWt"></span></div><div class="wb" id="dWk"><p class="dn">Loading…</p></div><div class="goal"><div class="gb"><i id="dGb" style="width:0%"></i></div><span id="dGt">Today: – of ${set.goal} min goal</span></div></div>
  <div class="dc tdy"><h2>Today’s plan</h2>${tp.length?'<ul class="tl2">'+tp.slice(0,5).map(x=>`<li class="${x.done?'dn2':''}"><span class="chip2" style="background:${lvColor(x.s)}">${esc(x.s||'•')}</span>${esc(x.t)}</li>`).join('')+'</ul>'+(tp.length>5?`<p class="dn">+${tp.length-5} more</p>`:''):'<p class="dn">Nothing planned for today.</p>'}<button class="mkb" type="button" id="dPl">Open study planner</button></div>
  <div class="dc exm"><h2>Exam countdown</h2>${ex==null?'<p class="dn">Set your exam date to see the days left.</p><button class="mkb" type="button" id="dEx">Set exam date</button>':`<div class="big">${ex>0?ex:ex===0?'Today':'–'}</div><p class="dn">${ex>0?'day'+(ex===1?'':'s')+' to go':ex===0?'Good luck!':'exam date has passed'}${set.examSubj?' · '+esc(set.examSubj):''}</p>`}</div></div>`;
 renderMore(perf);
 $('#dPl').onclick=openPlan;const de=$('#dEx');if(de)de.onclick=openProf;const dc=$('#dCont');if(dc)dc.onclick=()=>openSub(last);
 let us=[],rs=[],pr=[];try{[us,rs,pr]=await Promise.all([CLOUD.myUsage(U),CLOUD.myMockResults(U).catch(()=>[]),CLOUD.myPractice(U).catch(()=>[])])}catch(e){if($('#dWk'))$('#dWk').innerHTML='<p class="dn">Could not load study time.</p>';return}
 if(!$('#dWk')||$('#dash')!==el)return;
 const by={};let all=0;us.forEach(u=>{by[u.date]=(by[u.date]||0)+u.seconds;all+=u.seconds});
 const days=[];for(let i=6;i>=0;i--){const t=Date.now()-i*DAYMS,k=dkey(t);days.push({k,l:new Date(t).toLocaleDateString([], {weekday:'short'}).slice(0,3),v:by[k]||0})}
 const mx=Math.max(1,...days.map(x=>x.v));
 $('#dWk').innerHTML=days.map((x,i)=>`<div class="${i===6?'now':''}" title="${esc(x.k+': '+fmtMin(x.v))}"><em>${x.v?fmtMin(x.v):''}</em><span><i style="height:${x.v?Math.max(6,Math.round(x.v/mx*100)):3}%"></i></span><small>${x.l}</small></div>`).join('');
 $('#dWt').textContent=fmtMin(days.reduce((n,x)=>n+x.v,0))+' this week';
 const tdy=by[today]||0,gp=Math.min(100,Math.round(tdy/60/set.goal*100));
 $('#dGb').style.width=gp+'%';$('#dGt').textContent='Today: '+fmtMin(tdy)+' of '+set.goal+' min goal'+(gp>=100?' ✓':'');
 $('#dTm').textContent=fmtMin(all);
 let st=0;for(let i=0;;i++){const k=dkey(Date.now()-i*DAYMS);if(by[k]>0)st++;else if(i===0)continue;else break}
 $('#dMk').textContent=rs.length+pr.filter(x=>x.status!=='in-progress').length+aaM;
 if(st>1){const g=document.createElement('small');g.className='streak';g.textContent='🔥 '+st+'-day study streak';$('#dGt').after(g)}
 const hs=$('#helloSub');if(hs)hs.textContent=st>1?'You have studied '+st+' days in a row. Keep it going!':td||q?'Welcome back. Pick up where you left off.':'Welcome! Choose a subject below to begin.'}

/* ---- study planner ---- */
let PWK=0,PSEL=dkey(Date.now());
const wkStart=off=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7)+off*7);return d};
function openPlan(){closeAA();hideViews();$('#plan').classList.remove('hide');setNav('plan');drawPlan();scrollTo(0,0)}
function drawPlan(){
 const el=$('#plan'),plan=ld('ash_plan_'+U,[]),today=dkey(Date.now()),ws=wkStart(PWK);
 const days=[...Array(7)].map((_,i)=>{const d=new Date(ws);d.setDate(d.getDate()+i);return{d,k:dkey(d)}});
 const wt=plan.filter(x=>x.d>=days[0].k&&x.d<=days[6].k),wd=wt.filter(x=>x.done).length,wp=wt.length?Math.round(wd/wt.length*100):0;
 const lbl=days[0].d.toLocaleDateString([], {day:'numeric',month:'short'})+' – '+days[6].d.toLocaleDateString([], {day:'numeric',month:'short',year:'numeric'});
 const sel=PSEL,list=plan.filter(x=>x.d===sel).sort((a,b)=>(a.done-b.done)||a.id-b.id),over=plan.filter(x=>x.d<today&&!x.done);
 const selD=new Date(sel+'T00:00:00').toLocaleDateString([], {weekday:'long',day:'numeric',month:'long'});
 const item=x=>`<li class="${x.done?'dn2':''}"><label class="ck"><input type="checkbox" data-t="${x.id}" ${x.done?'checked':''}><span></span></label><div class="ti"><b>${esc(x.t)}</b><small>${x.s?`<em class="chip2" style="background:${lvColor(x.s)}">${esc(x.s)}</em>`:''}${x.m?x.m+' min':''}</small></div><button type="button" class="x" data-x="${x.id}" aria-label="Delete task">✕</button></li>`;
 el.innerHTML=`<h1>Study Planner</h1><p class="lead">Plan your week, tick tasks off, and keep a steady routine.</p>
 <div class="pwk"><div class="pwh"><button class="mkb" type="button" id="pPv" aria-label="Previous week">‹</button><b>${lbl}</b><button class="mkb" type="button" id="pNx" aria-label="Next week">›</button><button class="mkb" type="button" id="pTd">Today</button></div>
 <div class="pdays">${days.map(x=>{const n=plan.filter(t=>t.d===x.k).length,dn=plan.filter(t=>t.d===x.k&&t.done).length;return `<button type="button" data-d="${x.k}" class="${x.k===sel?'on':''}${x.k===today?' td':''}"><small>${x.d.toLocaleDateString([], {weekday:'short'}).slice(0,3)}</small><b>${x.d.getDate()}</b><i class="${n?(dn===n?'all':'some'):''}"></i></button>`}).join('')}</div>
 <div class="goal" style="margin-top:12px"><div class="gb"><i style="width:${wp}%"></i></div><span>${wd} of ${wt.length} tasks done this week${wt.length?' · '+wp+'%':''}</span></div></div>
 ${over.length?`<div class="dc over"><h2>Overdue (${over.length})</h2><ul class="tl3">${over.slice(0,6).map(x=>`<li><span><b>${esc(x.t)}</b><small>${esc(x.d)}${x.s?' · '+esc(x.s):''}</small></span><button type="button" class="mkb" data-mv="${x.id}">Move to today</button></li>`).join('')}</ul></div>`:''}
 <div class="dc"><h2>${esc(selD)}</h2>${list.length?`<ul class="tl3 chk">${list.map(item).join('')}</ul>`:'<p class="dn">No tasks for this day yet.</p>'}
 <form id="pAdd" class="padd"><input id="pT" maxlength="120" placeholder="Add a task, e.g. Revise audit evidence" required><select id="pS"><option value="">General</option>${S.map(s=>`<option value="${s.c}">${s.c}</option>`).join('')}</select><input id="pM" type="number" min="5" max="600" step="5" placeholder="Min"><button class="mkb pri" type="submit">Add</button></form></div>`;
 const save=p=>{sv('ash_plan_'+U,p);drawPlan()};
 $('#pPv').onclick=()=>{PWK--;PSEL=dkey(wkStart(PWK));drawPlan()};$('#pNx').onclick=()=>{PWK++;PSEL=dkey(wkStart(PWK));drawPlan()};$('#pTd').onclick=()=>{PWK=0;PSEL=today;drawPlan()};
 el.querySelectorAll('.pdays [data-d]').forEach(b=>b.onclick=()=>{PSEL=b.dataset.d;drawPlan()});
 el.querySelectorAll('input[data-t]').forEach(c=>c.onchange=()=>save(plan.map(x=>x.id==c.dataset.t?Object.assign({},x,{done:c.checked}):x)));
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>save(plan.filter(x=>x.id!=b.dataset.x)));
 el.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>save(plan.map(x=>x.id==b.dataset.mv?Object.assign({},x,{d:today}):x)));
 $('#pAdd').onsubmit=e=>{e.preventDefault();const t=$('#pT').value.trim();if(!t)return;save(plan.concat([{id:Date.now(),d:sel,t,s:$('#pS').value,m:parseInt($('#pM').value,10)||0,done:false}]))}}

/* ---- profile and settings ---- */
function openProf(){closeAA();hideViews();$('#prof').classList.remove('hide');setNav('prof');drawProf();scrollTo(0,0)}
function drawProf(){
 const set=getSet(),inf=CLOUD.accountInfo?CLOUD.accountInfo():{},fd2=s=>s?new Date(s).toLocaleDateString([], {dateStyle:'medium'}):'–';
 const ic=p=>`<span class="pfi"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></span>`;
 const head=(p,t,d)=>`<div class="pfh">${ic(p)}<div><h2>${t}</h2><p>${d}</p></div></div>`;
 const left=set.examDate?Math.ceil((new Date(set.examDate+'T00:00:00')-new Date(dkey(Date.now())+'T00:00:00'))/DAYMS):null;
 const pw=(id,label,auto,extra)=>`<label>${label}<span class="pwf"><input id="${id}" type="password" autocomplete="${auto}" ${extra} required><button type="button" data-eye="${id}" aria-label="Show ${label.toLowerCase()}">Show</button></span></label>`;
 const link=(h,t)=>`<a href="${h}"><span>${t}</span><b aria-hidden="true">›</b></a>`;
 $('#prof').innerHTML=`<div class="pfhero"><div class="pfav">${esc(NAME.trim().charAt(0).toUpperCase())}</div><div class="pfwho"><h1>${esc(NAME)}</h1><p>${esc(EMAIL)}</p></div>
  <dl><div><dt>Member since</dt><dd>${fd2(inf.created)}</dd></div><div><dt>Last login</dt><dd>${fd2(inf.last)}</dd></div><div><dt>Daily goal</dt><dd>${esc(set.goal)} min</dd></div><div><dt>Exam${set.examSubj?' · '+esc(set.examSubj):''}</dt><dd>${left==null?'Not set':left>0?left+' day'+(left===1?'':'s')+' left':left===0?'Today':'Passed'}</dd></div></dl></div>
 <div class="pfgrid"><div class="pfcol">
  <section class="pfc">${head('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>','Personal details','The name your tutor sees.')}
   <form id="fNm" class="frm col"><label>Full name<input id="nmI" maxlength="60" value="${esc(NAME)}" required></label><label>Email<input value="${esc(EMAIL)}" disabled></label><button class="mkb pri" type="submit">Save name</button></form><span id="nmM" class="msg hide" role="status"></span></section>
  <section class="pfc">${head('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>','Study settings','Used for your goal and exam countdown.')}
   <form id="fSt" class="frm col"><label>Daily study goal<select id="stG">${[30,45,60,90,120,180].map(m=>`<option value="${m}" ${m===+set.goal?'selected':''}>${m} minutes</option>`).join('')}</select></label>
   <label>Exam subject<select id="stS"><option value="">Not set</option>${S.map(s=>`<option value="${s.c}" ${s.c===set.examSubj?'selected':''}>${s.c} · ${esc(s.n)}</option>`).join('')}</select></label>
   <label>Exam date<input id="stD" type="date" value="${esc(set.examDate)}"></label><button class="mkb pri" type="submit">Save settings</button></form><span id="stM" class="msg hide" role="status"></span></section></div>
  <div class="pfcol">
  <section class="pfc">${head('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>','Password','Use at least 6 characters.')}
   <form id="fPw" class="frm col" autocomplete="off">${pw('pwO','Current password','current-password','')}${pw('pwN','New password','new-password','minlength="6"')}${pw('pwR','Repeat new password','new-password','minlength="6"')}<button class="mkb pri" type="submit">Update password</button></form><span id="pwM" class="msg hide" role="status"></span></section>
  <section class="pfc">${head('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>','Help &amp; account','Answers, contact and policies.')}
   <div class="pflinks">${link('faq.html','FAQ')}${link('contact.html','Contact us')}${link('privacy.html','Privacy policy')}${link('terms.html','Terms &amp; conditions')}</div><button class="pfout" type="button" id="pfOut">Log out</button></section></div></div>`;
 $('#prof').querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{const i=$('#'+b.dataset.eye),on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'Hide':'Show'});
 const msg=(id,t,ok)=>{const e=$(id);e.textContent=t;e.className='msg'+(ok?' ok':'')};
 $('#fNm').onsubmit=async e=>{e.preventDefault();const n=$('#nmI').value.trim();if(!n)return;try{await CLOUD.updateName(n);NAME=n;$('#uname').textContent=n;$('#av').textContent=n.charAt(0).toUpperCase();$('#hello').textContent='Hello, '+n.split(' ')[0]+'! 👋';drawProf();msg('#nmM','Name updated.',true)}catch(x){msg('#nmM',CLOUD.nice(x))}};
 $('#fSt').onsubmit=e=>{e.preventDefault();sv('ash_set_'+U,{goal:+$('#stG').value,examSubj:$('#stS').value,examDate:$('#stD').value});drawProf();msg('#stM','Settings saved.',true)};
 $('#fPw').onsubmit=async e=>{e.preventDefault();if($('#pwN').value!==$('#pwR').value){msg('#pwM',CLOUD.nice({code:'app/password-mismatch'}));return}try{await CLOUD.changePassword($('#pwO').value,$('#pwN').value);$('#fPw').reset();msg('#pwM','Password updated.',true)}catch(x){msg('#pwM',CLOUD.nice(x))}};
 $('#pfOut').onclick=()=>$('#logout').click()}

/* ---------- timed mock exams (admin-scheduled) ---------- */
const fdt=ms=>new Date(ms).toLocaleString([], {dateStyle:'medium',timeStyle:'short'});
/* footer / deep links: choose a subject first, then open that tool for the subject */
function subjectPicker(title,codes,go){const list=(codes||S.map(s=>s.c)).map(c=>S.find(s=>s.c===c)).filter(Boolean);
 const o=mkModal(`<h2>Choose a subject</h2><p style="margin:0">${esc(title)}</p><div class="pkgrid">${list.map(s=>`<button type="button" class="pks" data-c="${esc(s.c)}"><b style="background:${lvColor(s.c)}">${esc(s.c)}</b><span>${esc(s.n)}</span></button>`).join('')}</div><button class="mkb" type="button" id="pkX">Cancel</button>`);
 o.querySelectorAll('.pks').forEach(b=>b.onclick=()=>{o.remove();openSub(b.dataset.c);go(b.dataset.c)});
 o.querySelector('#pkX').onclick=()=>o.remove()}
function mkModal(html){const o=document.createElement('div');o.className='mkov';o.innerHTML='<div class="mkbox">'+html+'</div>';document.body.appendChild(o);o.addEventListener('click',e=>{if(e.target===o)o.remove()});return o}
function viewResult(r){
 const pct=r.max?Math.round(r.total/r.max*100):0;
 const rows=(r.review||[]).map(x=>`<tr><td>${esc(x.q)}</td><td>${esc(x.your||'–')}</td><td>${esc(x.key||'–')}</td><td>${x.ok?'✓':'✗'}</td><td>${x.marks!=null?esc(x.marks)+' / '+esc(x.max):''}</td></tr>`).join('');
 const parts=(r.parts||[]).map(p=>`<div class="rvp"><div class="rvh"><b>${esc(p.label)}</b><span class="rvm">${esc(p.marks)} / ${esc(p.max)} marks</span></div>${p.text?`<details><summary>Question / requirement</summary><div class="rvq">${esc(p.text)}</div></details>`:''}<div class="rvl">Your answer</div><div class="rva">${p.answer?esc(p.answer):'<i>No answer given</i>'}</div>${p.feedback?`<div class="rvl">Tutor comment</div><div class="rvf">${esc(p.feedback)}</div>`:''}</div>`).join('');
 const o=mkModal(`<h2>${esc(r.title||'Mock result')}</h2>${r.subject?`<p><b>Subject:</b> ${esc(subName(r.subject))}</p><button type="button" class="mkb pri" id="mkg">Go to ${esc(r.subject)} mocks</button>`:''}<p class="mkbig">${esc(r.total)} / ${esc(r.max)} <small style="font-size:16px;color:#5d6b82">(${pct}%)</small></p><p>Objective: ${esc(r.mcqScore)} / ${esc(r.mcqMax)}${r.writtenMax?` · Written: ${esc(r.writtenScore)} / ${esc(r.writtenMax)}`:''}</p>${r.overall?`<p style="white-space:pre-wrap"><b>Tutor comment:</b> ${esc(r.overall)}</p>`:''}${rows?`<h3 style="margin:14px 0 6px">Objective questions</h3><div style="overflow:auto;max-height:36vh"><table class="mkt"><thead><tr><th>Q</th><th>Your answer</th><th>Correct</th><th></th><th>Marks</th></tr></thead><tbody>${rows}</tbody></table></div>`:''}${parts?`<h3 style="margin:14px 0 6px">Written answers and marks</h3>${parts}`:(r.writtenMax?'<p class="sub" style="color:#5d6b82">Your tutor’s per-answer detail is not available for this older result. Ask your tutor to release it again to see each answer with its marks.</p>':'')}<div class="mkrow">${r.model&&r.mockId?'<button class="mkb pri" id="mkm">📄 Model answer (PDF)</button>':''}<button class="mkb" id="mkx">Close</button></div>`);
 o.firstChild.classList.add('wide');o.querySelector('#mkx').onclick=()=>o.remove();
 const mg=o.querySelector('#mkg');if(mg)mg.onclick=()=>{o.remove();goSubject(r.subject,'live')};
 const mb=o.querySelector('#mkm');if(mb)mb.onclick=async()=>{const t0=mb.textContent;mb.disabled=true;mb.textContent='Opening…';const w=window.open('','_blank');try{const by=await CLOUD.getModel(r.mockId);const u=URL.createObjectURL(new Blob([by],{type:'application/pdf'}));if(w)w.location=u;else{const l=document.createElement('a');l.href=u;l.download='Model answer.pdf';l.click()}}catch(e){if(w)w.close();alert('Could not open the model answer ('+(e.code||e.message)+'). Try again in a moment.')}mb.disabled=false;mb.textContent=t0}}
async function mockData(code){
 const [mocks,att,res]=await Promise.all([CLOUD.listMocks(code),CLOUD.myAttempts(U),CLOUD.myMockResults(U)]);
 const AT={},RS={};att.forEach(x=>AT[x.mockId]=x);res.forEach(x=>RS[x.mockId]=x);
 return {mocks:mocks.sort((x,y)=>y.startMs-x.startMs),AT,RS}}
function mockCard(m,AT,RS){
 const t=Date.now(),at=AT[m.id],rs=RS[m.id],open=t>=m.startMs&&t<=m.endMs;let st,btn='';
 if(rs){st='Result released: <b>'+esc(rs.total)+' / '+esc(rs.max)+'</b>';btn='<button class="mkb" data-r="'+esc(m.id)+'">View result</button>'}
 else if(at&&at.status!=='in-progress'){st='Submitted · waiting for your tutor to release marks'}
 else if(at){const dl=at.deadlineAt&&at.deadlineAt.toMillis?at.deadlineAt.toMillis():m.endMs,live=t<=dl;st=live?(at.deadlineAt?'<b style="color:#0b6b3a">Unlocked by your tutor</b> · continue until '+fdt(dl):'In progress'):'Time over · answers saved';btn=(live?'<a class="mkb pri" href="mock.html?id='+encodeURIComponent(m.id)+'">Resume</a>':'')}
 else if(open){st='<b style="color:#0b6b3a">Open now</b> until '+fdt(m.endMs);btn='<a class="mkb pri" href="mock.html?id='+encodeURIComponent(m.id)+'">Start mock</a>'}
 else if(t<m.startMs){st='Opens '+fdt(m.startMs)}else{st='Closed '+fdt(m.endMs)}
 return `<div class="mkitem"><div><b>${esc(m.title)}</b><small>${esc(m.durationMin)} minutes · window ${fdt(m.startMs)} to ${fdt(m.endMs)}</small><span>${st}</span></div>${btn}</div>`}
/* the Live Mocks area of a subject: the only place mocks are listed */
async function openLive(code){
 const el=$('#subj');
 el.innerHTML=`<button class="back" id="bk3">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} Live Mocks</h1><p class="lead" style="margin:4px 0 0">Mocks scheduled by your tutor. A mock can be started only while its window is open.</p></div></div><div id="mkl" class="mklist"><p>Loading…</p></div>`;
 $('#bk3').onclick=()=>openSub(code);scrollTo(0,0);
 let d;try{d=await mockData(code)}catch(e){if(CUR===code&&$('#mkl'))$('#mkl').innerHTML='<p>Could not load mocks. Please check your internet and try again.</p>';return}
 if(CUR!==code||!$('#mkl'))return;
 $('#mkl').innerHTML=d.mocks.length?d.mocks.map(m=>mockCard(m,d.AT,d.RS)).join(''):'<div class="libnote"><b>No mocks yet for '+esc(code)+'.</b><br>When your tutor schedules a mock it will appear here.</div>';
 $('#mkl').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>viewResult(d.RS[b.dataset.r]))}
/* Mock Exams: every live mock whose window has closed, to practise again */
async function openMockExams(code){
 const el=$('#subj');
 el.innerHTML=`<button class="back" id="bk3">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} Mock Exams</h1><p class="lead" style="margin:4px 0 0">Live mocks move here after their window closes. Practise them again whenever you like. Objective answers are marked straight away; written answers are saved but not marked.</p></div></div>${code==='AA'?'<div class="mkitem" style="margin-bottom:10px"><div><b>AA built-in timed mocks</b><small>Question-bank mocks with an instant score, inside AA Exam Practice</small></div><button class="mkb" id="aaMk">Open AA mocks</button></div>':''}<div id="mkl" class="mklist"><p>Loading…</p></div>`;
 $('#bk3').onclick=()=>openSub(code);scrollTo(0,0);
 if($('#aaMk'))$('#aaMk').onclick=launchAA;
 let d,pr=[];try{d=await mockData(code);pr=await CLOUD.myPractice(U)}catch(e){if(CUR===code&&$('#mkl'))$('#mkl').innerHTML='<p>Could not load mocks. Please check your internet and try again.</p>';return}
 if(CUR!==code||!$('#mkl'))return;
 const PR={};pr.forEach(x=>PR[x.mockId]=x);const t=Date.now();
 const done=d.mocks.filter(m=>t>m.endMs+20000);
 $('#mkl').innerHTML=done.length?done.map(m=>{
  const p=PR[m.id],rs=d.RS[m.id],ok=m.practice!==false;
  let st=ok?'Not practised yet':'Practice is not open for this mock';
  if(p&&p.status!=='in-progress'){st='Last practice: '+(p.mcqMax?'<b>'+esc(p.mcqScore)+' / '+esc(p.mcqMax)+'</b> objective':'completed')+' · '+esc(p.tries||1)+' attempt'+((p.tries||1)===1?'':'s')}else if(p){st='Practice in progress'}
  if(rs)st+='<br>Live result: <b>'+esc(rs.total)+' / '+esc(rs.max)+'</b>';
  return `<div class="mkitem"><div><b>${esc(m.title)}</b><small>${esc(m.durationMin)} minutes · live window ended ${fdt(m.endMs)}</small><span>${st}</span></div><div style="display:flex;gap:8px;flex-wrap:wrap">${rs?'<button class="mkb" data-r="'+esc(m.id)+'">Live result</button>':''}${ok?'<a class="mkb pri" href="mock.html?id='+encodeURIComponent(m.id)+'&practice=1">'+(p&&p.status==='in-progress'?'Continue':p?'Practise again':'Practise')+'</a>':''}</div></div>`}).join(''):'<div class="libnote"><b>No finished mocks yet for '+esc(code)+'.</b><br>When a live mock’s window closes it will appear here for practice.</div>';
 $('#mkl').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>viewResult(d.RS[b.dataset.r]))}
/* My Performance: one dashboard from live mock marks, mock practice, AA question practice and topic progress */
async function openPerf(code){
 const el=$('#subj'),sj=S.find(x=>x.c===code);
 el.innerHTML=`<button class="back" id="bk3">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} My Performance</h1><p class="lead" style="margin:4px 0 0">Your marks, accuracy and progress in this subject.</p></div></div><div id="pf"><p>Loading…</p></div>`;
 $('#bk3').onclick=()=>openSub(code);scrollTo(0,0);
 let d={mocks:[],RS:{}},pr=[];try{d=await mockData(code);pr=(await CLOUD.myPractice(U)).filter(x=>x.subject===code)}catch(e){}
 if(CUR!==code||!$('#pf'))return;
 const pc=(a,b)=>b?Math.round(a/b*100):0,fmtT=sec=>{sec=Math.round(sec||0);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);return h?h+' h '+m+' min':m+' min'};
 const res=d.mocks.filter(m=>d.RS[m.id]).map(m=>({m,r:d.RS[m.id]})).sort((a,b)=>(a.r.releasedAt||0)-(b.r.releasedAt||0));
 const prd=pr.filter(x=>x.status!=='in-progress'&&x.mcqMax);
 let aa=null;
 try{const st=JSON.parse(localStorage.getItem('ash-'+code.toLowerCase()+'-ot-v1-'+U)||'null');if(st&&((st.log||[]).length||(st.blog||[]).length||(st.mocks||[]).length||Object.keys(st.bAns||{}).some(k=>st.bAns[k]&&st.bAns[k].submitted)))aa=st}catch(e){}
 const WL=aa?(aa.blog||[]):[],WSUB=aa?Object.keys(aa.bAns||{}).filter(k=>aa.bAns[k]&&aa.bAns[k].submitted&&!aa.bAns[k].scored).length:0;
 const tpDone=ld('ash_prog_'+U+'_'+code,[]).length,tpAll=sj?sj.tp.length:0;
 const kpi=(v,l,sub)=>`<div class="kpi"><b>${v}</b><span>${l}</span>${sub?`<small>${sub}</small>`:''}</div>`;
 const bars=(arr,mx)=>`<div class="pbars">${arr.map(x=>`<div class="pb1" title="${esc(x.t)}"><i style="height:${Math.max(3,Math.round(x.v/(mx||1)*100))}%;background:${x.c||'#08a8b0'}"></i><small>${esc(x.l)}</small></div>`).join('')}</div>`;
 let h='<div class="kpis">';
 h+=kpi(res.length?pc(res.reduce((a,x)=>a+x.r.total,0),res.reduce((a,x)=>a+x.r.max,0))+'%':'–','Live mock average',res.length+' released result'+(res.length===1?'':'s'));
 h+=kpi(prd.length?pc(prd.reduce((a,x)=>a+x.mcqScore,0),prd.reduce((a,x)=>a+x.mcqMax,0))+'%':'–','Mock practice (objective)',prd.length+' practice attempt'+(prd.length===1?'':'s'));
 if(aa){const L=aa.log||[],ok=L.filter(x=>x.c).length;h+=kpi(L.length?pc(ok,L.length)+'%':'–','Section A accuracy (objective)',L.length+' question'+(L.length===1?'':'s')+' attempted');
  h+=kpi(WL.length?pc(WL.reduce((a,x)=>a+(+x.score||0),0),WL.reduce((a,x)=>a+(+x.max||0),0))+'%':'–','Written answers (Section B / C)',WL.length+' marked'+(WSUB?' · '+WSUB+' awaiting marks':''))}
 h+=kpi(tpAll?pc(tpDone,tpAll)+'%':'–','Syllabus topics completed',tpDone+' of '+tpAll);
 h+='</div>';
 if(res.length){h+='<h3 class="ph">Live mock marks</h3>'+bars(res.map(x=>({v:pc(x.r.total,x.r.max),l:pc(x.r.total,x.r.max)+'%',t:x.m.title+': '+x.r.total+' / '+x.r.max})),100)+'<div class="mklist">'+res.slice().reverse().map(x=>`<div class="mkitem"><div><b>${esc(x.m.title)}</b><small>Objective ${esc(x.r.mcqScore)} / ${esc(x.r.mcqMax)}${x.r.writtenMax?' · Written '+esc(x.r.writtenScore)+' / '+esc(x.r.writtenMax):''}</small></div><div><b style="font-size:18px">${esc(x.r.total)} / ${esc(x.r.max)}</b> <button class="mkb" data-r="${esc(x.m.id)}">Details</button></div></div>`).join('')+'</div>'}
 if(prd.length){h+='<h3 class="ph">Mock practice</h3><div class="mklist">'+prd.slice().sort((a,b)=>(b.submittedMs||0)-(a.submittedMs||0)).map(x=>`<div class="mkitem"><div><b>${esc(x.title)}</b><small>${esc(x.tries||1)} attempt${(x.tries||1)===1?'':'s'} · ${x.submittedMs?fdt(x.submittedMs):''}</small></div><b style="font-size:18px">${esc(x.mcqScore)} / ${esc(x.mcqMax)}</b></div>`).join('')+'</div>'}
 if(aa){
  const L=aa.log||[],days={};L.forEach(x=>{const k=new Date(x.t).toLocaleDateString('en-CA');(days[k]=days[k]||{n:0,c:0}).n++;if(x.c)days[k].c++});
  const last=[];for(let i=13;i>=0;i--){const dt=new Date(Date.now()-i*864e5),k=dt.toLocaleDateString('en-CA'),v=days[k]||{n:0,c:0};last.push({v:v.n,l:dt.getDate()+'',t:dt.toDateString()+': '+v.n+' question'+(v.n===1?'':'s')+(v.n?', '+pc(v.c,v.n)+'% correct':''),c:v.n&&pc(v.c,v.n)<50?'#d97706':'#08a8b0'})}
  const mx=Math.max(1,...last.map(x=>x.v)),pm=L.filter(x=>x.m==='practice'),mm=L.filter(x=>x.m==='mock');
  h+=(L.length?'<h3 class="ph">Section A question practice, last 14 days</h3>'+bars(last,mx)+'<p class="sub" style="color:#5d6b82;font-size:12px;margin:4px 0 0">Bar height = questions answered that day. Amber = under 50% correct.</p>':'');
  if(L.length)h+='<div class="kpis" style="margin-top:12px">'+kpi(pm.length?pc(pm.filter(x=>x.c).length,pm.length)+'%':'–','Practice mode accuracy',pm.length+' answered')+kpi(mm.length?pc(mm.filter(x=>x.c).length,mm.length)+'%':'–','Built-in mock accuracy',mm.length+' answered')+kpi(fmtT(L.reduce((a,x)=>a+(x.s||0),0)),'Time on questions')+'</div>';

  if(WL.length||WSUB){h+='<h3 class="ph">Written answers (Section B / C)</h3>';
   if(WL.length){const wl=WL.slice().sort((x,y)=>(y.t||0)-(x.t||0));h+='<div class="mklist">'+wl.slice(0,12).map(x=>{const p=pc(+x.score||0,+x.max||0);return `<div class="mkitem"><div><b>Q${esc(x.n)}${x.parts?'':''}</b><small>${x.t?fdt(x.t):''}${x.s?' · '+fmtT(x.s):''}${x.parts?' · '+esc(String(x.parts).slice(0,90)):''}</small></div><b style="font-size:18px;${p<50?'color:#d97706':''}">${esc(x.score)} / ${esc(x.max)} (${p}%)</b></div>`}).join('')+'</div>'}
   if(WSUB)h+=`<p class="sub" style="font-size:13px;margin:8px 0 0">${WSUB} submitted answer${WSUB===1?' is':'s are'} waiting for your tutor to mark.</p>`}
  if((aa.mocks||[]).length)h+='<h3 class="ph">'+esc(code)+' built-in mocks</h3><div class="mklist">'+aa.mocks.slice().reverse().slice(0,8).map(x=>`<div class="mkitem"><div><b>${fdt(x.t)}</b><small>${esc(x.q)} questions · ${fmtT(x.secs)}</small></div><b style="font-size:18px">${esc(x.ok)} / ${esc(x.q)} (${pc(x.ok,x.q)}%)</b></div>`).join('')+'</div>'}
 if(!res.length&&!prd.length&&!aa)h+=`<div class="libnote"><b>No ${esc(code)} results yet.</b><br>Your marks and accuracy will appear here after you answer questions in Practice Questions (Section A or written Section B / C), finish a live mock (once your tutor releases the marks), or practise a finished mock under Mock Exams.</div>`;
 $('#pf').innerHTML=h;
 $('#pf').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>viewResult(d.RS[b.dataset.r]))}
/* on opening a subject: show how many mocks are open on the tile, and the start popup */
async function loadMocks(code){
 if(!U||!window.CLOUD)return;let d;
 try{d=await mockData(code)}catch(e){return}
 if(CUR!==code)return;const t=Date.now();
 const live=d.mocks.filter(m=>t>=m.startMs&&t<=m.endMs&&!d.AT[m.id]);
 const resume=d.mocks.filter(m=>d.AT[m.id]&&d.AT[m.id].status==='in-progress'&&t<=(d.AT[m.id].deadlineAt&&d.AT[m.id].deadlineAt.toMillis?d.AT[m.id].deadlineAt.toMillis():m.endMs));
 const em=$('#liveEm');if(em)em.innerHTML=live.length?'<b style="color:#0b6b3a">'+live.length+' open now ›</b>':resume.length?'In progress ›':d.mocks.length?d.mocks.length+' mock'+(d.mocks.length===1?'':'s')+' ›':'Open ›';
 let seen={};try{seen=JSON.parse(sessionStorage.getItem('ash_mkseen')||'{}')}catch(e){}
 const m=live.find(x=>!seen[x.id]);
 if(m){
  const o=mkModal(`<h2>📝 Mock exam available</h2><p><b>${esc(m.title)}</b> (${esc(code)}) is open now until ${fdt(m.endMs)}.</p><p>It lasts <b>${esc(m.durationMin)} minutes</b>. The timer starts when you press Start and cannot be paused. Your answers save automatically and the mock closes by itself when time is up.</p><p>Do you want to give this mock now?</p><div class="mkrow"><button class="mkb" id="mkno">Not now</button><a class="mkb pri" href="mock.html?id=${encodeURIComponent(m.id)}">Yes, start mock</a></div>`);
  o.querySelector('#mkno').onclick=()=>{seen[m.id]=1;try{sessionStorage.setItem('ash_mkseen',JSON.stringify(seen))}catch(e){}o.remove()}}
}

function pick(){
 closeAA();
 sv('ash_sub_'+U,null);sv('ash_lib_'+U,null);$('#subj').classList.add('hide');$('#plan').classList.add('hide');$('#prof').classList.add('hide');$('#pick').classList.remove('hide');setNav('home');
 $('#rows').innerHTML=LV.map((v,i)=>`<div class="lvl" id="grp-${i}" style="--c:${v.c}"><i></i>${v.t} <small>· ${v.s}</small></div>
 <div class="grid ${v.k||''}">${S.filter(s=>s.l===i).map(s=>{const d=ld('ash_prog_'+U+'_'+s.c,[]).length,p=Math.round(d/s.tp.length*100);return `<button type="button" class="sc" style="--c:${v.c}" data-c="${s.c}"><span class="cd">${s.c}</span><h3>${s.n}</h3><p>${s.tp.slice(0,2).join(' · ')}</p><div class="pb"><i style="width:${p}%"></i></div><div class="ft"><span>${p?p+'% of topics done':'Not started'}</span><b>Open →</b></div></button>`}).join('')}</div>`).join('');
 document.querySelectorAll('.sc').forEach(c=>{c.onclick=()=>openSub(c.dataset.c)});renderDash()}

/* keep the sidebar just below the header, also when the page was still hidden at load */
new ResizeObserver(()=>{const h=document.querySelector('.top').offsetHeight;if(h)document.documentElement.style.setProperty('--hdr',h+'px')}).observe(document.querySelector('.top'));

/* subject bar shown while a subject is open (dashboard and exam practice) */
function subBar(doc,code){
 const d=doc.createElement('div');d.className='subbar';
 const when=c=>'For exams from '+(c==='TX'||c==='ATX'?'June 2026 to March 2027, and June 2027':'September 2026 to June 2027');
 const cur=S.find(x=>x.c===code)||{c:code,n:''};
 d.innerHTML=`<span aria-hidden="true">📖</span><span class="sbt" aria-hidden="true"><b>(${cur.c}) ${cur.n}</b><small>${when(cur.c)}</small></span><i class="sbv" aria-hidden="true">▾</i><select aria-label="Change subject">`+S.map(x=>`<option value="${x.c}"${x.c===code?' selected':''}>${when(x.c)} - (${x.c}) ${x.n}</option>`).join('')+'</select>';
 return d}

function openSub(code){
 const s=S.find(x=>x.c===code),v=LV[s.l];CUR=code;sv('ash_sub_'+U,code);try{localStorage.setItem('ash_last_'+U,code)}catch(e){}sv('ash_lib_'+U,null);
 const key='ash_prog_'+U+'_'+code,done=ld(key,[]);
 $('#pick').classList.add('hide');$('#plan').classList.add('hide');$('#prof').classList.add('hide');setNav('home');const el=$('#subj');el.classList.remove('hide');
 const pct=()=>Math.round(ld(key,[]).length/s.tp.length*100);
 el.innerHTML=`<div class="sidelay"><aside class="sidenav">
 <h2 class="s">Your ${s.c} study tools</h2>
 <div class="tools">${[['📘','Study Notes','Notes, exam kits and question banks','notes'],['📝','Practice Questions','Topic-wise MCQs and written','engine'],['🎯','Live Mocks','Mocks scheduled by your tutor','live'],['🧠','Flashcards','Definitions and formulae','cards'],['⏱','Mock Exams','Finished live mocks to practise again','mockex'],['🔁','Smart Revision','Revision notes, quick sheets and mock papers','rev'],['📊','My Performance','Marks, accuracy and progress','perf'],['💬','Ask a Doubt','Ask your tutor a question','doubt']].map(t=>{const lib=t[3]==='notes'||t[3]==='rev',n=lib?libDocs(code,t[3]).length:0,on=(lib&&n>0)||t[3]==='live'||t[3]==='mockex'||t[3]==='perf'||t[3]==='doubt'||(t[3]==='cards'&&FCS.includes(code))||(t[3]==='engine'&&PRACT.includes(code));return `<div class="tool${on?' live':''}" ${on?'role="button" tabindex="0" data-aa="'+t[3]+'"':''}><div class="ic">${t[0]}</div><b>${t[1]}</b><span>${t[2]}</span><br><em${t[3]==='live'?' id="liveEm"':''}>${on?(lib?n+' PDF'+(n===1?'':'s')+' ›':'Open ›'):(lib?'Coming soon':'Coming next')}</em></div>`}).join('')}</div>
 </aside><div class="sidemain">
 <button class="back" id="bk">← Change subject</button>
 <div class="sh" style="--c:${v.c}"><div class="code">${s.c}</div><div style="flex:1;min-width:220px"><h1>${s.n}</h1><p>${v.t}</p><div class="bar"><b id="pb"></b></div><p id="pt" style="font-size:13px"></p></div></div>
 ${code==='AA'?'<p class="aanote">AA Exam Practice includes 314 exam-style objective test questions, 77 written scenarios, timed mocks, a scoreboard and a study planner. Study Notes and Smart Revision hold your AA PDF library.</p>':''}
 <h2 class="s">Syllabus topics · tick when completed</h2>
 <div id="tl">${s.tp.map((t,i)=>`<label class="tp ${done.includes(i)?'d':''}"><input type="checkbox" data-i="${i}" ${done.includes(i)?'checked':''}><span>${t}</span></label>`).join('')}</div></div></div>`;
 const side=el.querySelector('.sidenav'),old=$('#side');if(old)old.remove();side.id='side';$('#app').insertBefore(side,document.querySelector('main'));
 const main=document.querySelector('main'),ob=main.querySelector(':scope>.subbar');if(ob)ob.remove();
 const bar=subBar(document,code);main.appendChild(bar);bar.style.order='-1';
 bar.querySelector('select').onchange=e=>openSub(e.target.value);
 side.querySelectorAll('[data-aa]').forEach(t=>t.addEventListener('click',()=>side.querySelectorAll('.tool').forEach(x=>x.classList.toggle('on',x===t))));
 /* phones: study tools are cards inside the subject page, above the syllabus; wider screens: left sidebar */
 const mq=matchMedia('(max-width: 899px)'),syl=$('#tl').previousElementSibling,before=el.querySelector('.aanote')||syl;
 const place=()=>{if(mq.matches){if(before.isConnected)before.before(side)}else if(side.isConnected)$('#app').insertBefore(side,main)};
 mq.onchange=place;place();
 const upd=()=>{$('#pb').style.width=pct()+'%';$('#pt').textContent=pct()+'% of topics completed'};upd();
 loadMocks(code);
 $('#bk').onclick=pick;
 side.querySelectorAll('[data-aa]').forEach(t=>{const go=()=>t.dataset.aa==='engine'?launchAA():t.dataset.aa==='live'?openLive(code):t.dataset.aa==='mockex'?openMockExams(code):t.dataset.aa==='perf'?openPerf(code):t.dataset.aa==='doubt'?openDoubts(code):t.dataset.aa==='cards'?openCards(code):openLib(t.dataset.aa);t.onclick=go;t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
 el.querySelectorAll('#tl input').forEach(c=>c.onchange=()=>{let d=ld(key,[]);const i=+c.dataset.i;d=c.checked?[...new Set([...d,i])]:d.filter(x=>x!==i);sv(key,d);c.parentElement.classList.toggle('d',c.checked);upd()});
 scrollTo(0,0)}

loadLib().then(()=>{
 if(!window.CLOUD){note('#mL','Could not load the login service. Please refresh.');show('auth');return}
 CLOUD.onUser(async user=>{if(user){if(U!==user.uid){try{await begin(user)}catch(x){if(x&&x.code&&String(x.code).indexOf('app/blocked')===0)note('#mL',CLOUD.nice(x));else throw x}}}else{U=null;show('auth')}})});

})();

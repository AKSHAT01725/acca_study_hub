/* ACCA Study Hub: static app (accounts, 15 papers, AA practice, PDF libraries). */
(function(){
"use strict";

const mem={};
let U=null,NAME='',EMAIL='',poll=null;
const dirty={};let dTimer=null;
function cloudQueue(k,v){if(!U||!window.CLOUD)return;dirty[k]=JSON.stringify(v);clearTimeout(dTimer);dTimer=setTimeout(cloudFlush,2000)}
function cloudFlush(){clearTimeout(dTimer);const m=Object.assign({},dirty);if(!U||!Object.keys(m).length)return;Object.keys(m).forEach(k=>delete dirty[k]);CLOUD.saveProgress(U,m).catch(()=>Object.assign(dirty,m,dirty))}
let aaPending=null,aaTimer=null;
function aaFlush(){clearTimeout(aaTimer);if(!U||!aaPending)return;const p=aaPending;aaPending=null;CLOUD.saveAA(U,p.json,p.ts).catch(()=>{if(!aaPending)aaPending=p})}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){cloudFlush();aaFlush()}});addEventListener('pagehide',()=>{cloudFlush();aaFlush()});
const ld=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?(k in mem?mem[k]:d):JSON.parse(v)}catch(e){return k in mem?mem[k]:d}};
const sv=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(U&&(k==='ash_sub_'+U||k==='ash_lib_'+U||k.indexOf('ash_prog_'+U+'_')===0))cloudQueue(k,v)};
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

const show=id=>{['auth','app'].forEach(x=>$('#'+x).classList.toggle('hide',x!==id))};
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
 try{const u=await CLOUD.login($('#lid').value.trim(),$('#lpw').value,$('#rem').checked);await begin(u)}
 catch(x){note('#mL',CLOUD.nice(x))}busy(f,false)};
$('#fForgot').onsubmit=async e=>{e.preventDefault();const f=e.target;busy(f,true);
 try{await CLOUD.reset($('#fid').value.trim());note('#mF','Reset link sent. Check your email inbox (and spam folder).',true)}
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
function viewPdf(d){location.href='viewer.html?doc='+encodeURIComponent(d.id)}
function openLib(kind){
 const el=$('#subj'),code=CUR,rows=libDocs(code,kind);
 const groups=[...new Set(rows.map(r=>GROUP[r.cat]||r.group||'Other'))];let q='',g='All';
 sv('ash_lib_'+U,kind);
 el.innerHTML=`<button class="back" id="bk2">← Back to ${esc(code)}</button><div class="lib-h"><div><h1>${esc(code)} ${TITLES[kind]}</h1><p class="lead" style="margin:4px 0 0">${rows.length} PDF${rows.length===1?'':'s'} · tap any file to open it instantly</p></div><input class="srch" id="qs" type="search" placeholder="Search ${TITLES[kind].toLowerCase()}…" aria-label="Search"></div><div class="chips" id="ch"></div><div id="dl"></div>`;
 $('#bk2').onclick=()=>openSub(code);
 if(!rows.length){$('#dl').innerHTML=`<div class="libnote"><b>No PDFs have been added for ${esc(code)} yet.</b><br>Put PDF files in <code>pdfs/${esc(code.toLowerCase())}/study-material/</code> (or <code>revision-notes</code>, <code>practice-questions</code>, <code>mock-exams</code>), then run <code>python tools/build_library.py</code> and upload the changes to GitHub. See the README.</div>`;scrollTo(0,0);return}
 const draw=()=>{
  $('#ch').innerHTML=['All',...groups].map(x=>`<button type="button" class="${x===g?'on':''}" data-g="${esc(x)}">${esc(x)}</button>`).join('');
  $('#ch').querySelectorAll('button').forEach(b=>b.onclick=()=>{g=b.dataset.g;draw()});
  const list=rows.filter(r=>(g==='All'||(GROUP[r.cat]||r.group)===g)&&(!q||(r.title+' '+(r.desc||'')+' '+(r.tags||'')).toLowerCase().includes(q)));
  $('#dl').innerHTML=list.length?groups.filter(x=>list.some(r=>(GROUP[r.cat]||r.group)===x)).map(x=>`<h3 class="gh">${esc(x)} <small>· ${list.filter(r=>(GROUP[r.cat]||r.group)===x).length}</small></h3><div class="docs">${list.filter(r=>(GROUP[r.cat]||r.group)===x).map(r=>`<button type="button" class="doc" data-id="${esc(r.id)}"><div class="pi"><img loading="lazy" alt="" src="${esc(r.thumb||'')}" onerror="this.replaceWith(document.createTextNode('PDF'))"></div><div><b>${esc(r.title)}</b><span>${esc(r.desc||'')}</span><em>${r.pages} page${r.pages===1?'':'s'} · ${fmtMB(r.size)}</em></div></button>`).join('')}</div>`).join(''):'<p class="empty">No PDFs match your search.</p>';
  $('#dl').querySelectorAll('.doc').forEach(b=>{const r=rows.find(x=>x.id===b.dataset.id);b.onclick=()=>viewPdf(r)})};
 $('#qs').oninput=e=>{q=e.target.value.trim().toLowerCase();draw()};draw();scrollTo(0,0)}
function closeAA(){const w=$('#aaWrap');w.innerHTML='';w.classList.add('hide');document.querySelector('main').classList.remove('hide');document.querySelector('footer').classList.remove('hide')}
function launchAA(){
 if(!U)return;
 const f=document.createElement('iframe');f.title='AA Exam Practice';
 f.src='practice/aa.html?uid='+encodeURIComponent(U)+'&name='+encodeURIComponent(NAME);
 const w=$('#aaWrap');w.innerHTML='';w.appendChild(f);f.addEventListener('load',()=>{try{CLOUD.watch(f.contentDocument)}catch(e){}setTimeout(pullGrades,1500)});
 document.querySelector('main').classList.add('hide');document.querySelector('footer').classList.add('hide');
 w.style.top=document.querySelector('.top').getBoundingClientRect().bottom+'px';w.classList.remove('hide');scrollTo(0,0)}
function aaSend(m){const f=document.querySelector('#aaWrap iframe');try{f&&f.contentWindow.postMessage(m,'*')}catch(e){}}
function pullGrades(){if(!U)return;CLOUD.fetchResults(U).then(list=>{if(list&&list.length)aaSend({ash:'grades',list})}).catch(()=>{})}
setInterval(()=>{if(document.querySelector('#aaWrap iframe'))pullGrades()},60000);
addEventListener('message',e=>{const f=document.querySelector('#aaWrap iframe');if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='bsubmit'&&U){const d=e.data;CLOUD.submitB(U,NAME,EMAIL,d).then(()=>aaSend({ash:'bsubmitted',n:d.n,subAt:d.subAt})).catch(x=>console.warn('submit',x))}
 if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='pullgrades')pullGrades();
 if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='back')closeAA();if(f&&e.source===f.contentWindow&&e.data&&e.data.ash==='state'&&U&&typeof e.data.json==='string'){aaPending={json:e.data.json,ts:e.data.ts||Date.now()};clearTimeout(aaTimer);aaTimer=setTimeout(aaFlush,3000)}});
addEventListener('resize',()=>{const w=$('#aaWrap');if(!w.classList.contains('hide'))w.style.top=document.querySelector('.top').getBoundingClientRect().bottom+'px'});
$('#logout').onclick=async()=>{closeAA();cloudFlush();aaFlush();try{await CLOUD.logout()}catch(e){}U=null;NAME='';tab('login');show('auth')};

async function begin(user){
 /* bring saved progress from the cloud into this browser, then open the app */
 const st=await CLOUD.loadState(user.uid);
 Object.keys(st.data||{}).forEach(k=>{try{localStorage.setItem(k,st.data[k]);mem[k]=JSON.parse(st.data[k])}catch(e){}});
 if(st.aa&&st.aa.json){try{const key='ash-aa-ot-v1-'+user.uid,loc=JSON.parse(localStorage.getItem(key)||'null');if(!loc||(loc._ts||0)<=(st.aa.ts||0))localStorage.setItem(key,st.aa.json)}catch(e){}}
 enter(user)}
async function enter(user){
 if(U===user.uid&&!$('#app').classList.contains('hide'))return;
 U=user.uid;EMAIL=user.email||'';NAME=user.displayName||(user.email||'Student').split('@')[0];
 $('#uname').textContent=NAME;$('#av').textContent=NAME.trim().charAt(0).toUpperCase();
 $('#hello').textContent='Hello, '+NAME.split(' ')[0]+'! 👋';
 CLOUD.startUsage(user);
 CLOUD.isAdmin(user.uid).then(ok=>$('#adminLink').classList.toggle('hide',!ok));
 const cur=ld('ash_sub_'+U,null),lib=ld('ash_lib_'+U,null);
 if(cur&&S.find(s=>s.c===cur)){openSub(cur);if(lib==='notes'||lib==='rev')openLib(lib)}else pick();show('app')}


/* ---------- timed mock exams (admin-scheduled) ---------- */
const fdt=ms=>new Date(ms).toLocaleString([], {dateStyle:'medium',timeStyle:'short'});
function mkModal(html){const o=document.createElement('div');o.className='mkov';o.innerHTML='<div class="mkbox">'+html+'</div>';document.body.appendChild(o);o.addEventListener('click',e=>{if(e.target===o)o.remove()});return o}
function viewResult(r){
 const rows=(r.review||[]).map(x=>`<tr><td>${esc(x.q)}</td><td>${esc(x.your||'–')}</td><td>${esc(x.key||'–')}</td><td>${x.ok?'✓':'✗'}</td></tr>`).join('');
 const o=mkModal(`<h2>${esc(r.title||'Mock result')}</h2><p class="mkbig">${esc(r.total)} / ${esc(r.max)}</p><p>Objective: ${esc(r.mcqScore)} / ${esc(r.mcqMax)}${r.writtenMax?` · Written: ${esc(r.writtenScore)} / ${esc(r.writtenMax)}`:''}</p>${r.overall?`<p style="white-space:pre-wrap"><b>Tutor comment:</b> ${esc(r.overall)}</p>`:''}${rows?`<div style="overflow:auto;max-height:40vh"><table class="mkt"><thead><tr><th>Q</th><th>Your answer</th><th>Correct</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:''}<div class="mkrow"><button class="mkb" id="mkx">Close</button></div>`);
 o.querySelector('#mkx').onclick=()=>o.remove()}
async function mockData(code){
 const [mocks,att,res]=await Promise.all([CLOUD.listMocks(code),CLOUD.myAttempts(U),CLOUD.myMockResults(U)]);
 const AT={},RS={};att.forEach(x=>AT[x.mockId]=x);res.forEach(x=>RS[x.mockId]=x);
 return {mocks:mocks.sort((x,y)=>y.startMs-x.startMs),AT,RS}}
function mockCard(m,AT,RS){
 const t=Date.now(),at=AT[m.id],rs=RS[m.id],open=t>=m.startMs&&t<=m.endMs;let st,btn='';
 if(rs){st='Result released: <b>'+esc(rs.total)+' / '+esc(rs.max)+'</b>';btn='<button class="mkb" data-r="'+esc(m.id)+'">View result</button>'}
 else if(at&&at.status!=='in-progress'){st='Submitted · waiting for your tutor to release marks'}
 else if(at){st=t<=m.endMs+20000?'In progress':'Time over · answers saved';btn=(t<=m.endMs?'<a class="mkb pri" href="mock.html?id='+encodeURIComponent(m.id)+'">Resume</a>':'')}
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
/* on opening a subject: show how many mocks are open on the tile, and the start popup */
async function loadMocks(code){
 if(!U||!window.CLOUD)return;let d;
 try{d=await mockData(code)}catch(e){return}
 if(CUR!==code)return;const t=Date.now();
 const live=d.mocks.filter(m=>t>=m.startMs&&t<=m.endMs&&!d.AT[m.id]);
 const resume=d.mocks.filter(m=>d.AT[m.id]&&d.AT[m.id].status==='in-progress'&&t<=m.endMs);
 const em=$('#liveEm');if(em)em.innerHTML=live.length?'<b style="color:#0b6b3a">'+live.length+' open now ›</b>':resume.length?'In progress ›':d.mocks.length?d.mocks.length+' mock'+(d.mocks.length===1?'':'s')+' ›':'Open ›';
 let seen={};try{seen=JSON.parse(sessionStorage.getItem('ash_mkseen')||'{}')}catch(e){}
 const m=live.find(x=>!seen[x.id]);
 if(m){
  const o=mkModal(`<h2>📝 Mock exam available</h2><p><b>${esc(m.title)}</b> (${esc(code)}) is open now until ${fdt(m.endMs)}.</p><p>It lasts <b>${esc(m.durationMin)} minutes</b>. The timer starts when you press Start and cannot be paused. Your answers save automatically and the mock closes by itself when time is up.</p><p>Do you want to give this mock now?</p><div class="mkrow"><button class="mkb" id="mkno">Not now</button><a class="mkb pri" href="mock.html?id=${encodeURIComponent(m.id)}">Yes, start mock</a></div>`);
  o.querySelector('#mkno').onclick=()=>{seen[m.id]=1;try{sessionStorage.setItem('ash_mkseen',JSON.stringify(seen))}catch(e){}o.remove()}}
}

function pick(){
 closeAA();
 sv('ash_sub_'+U,null);sv('ash_lib_'+U,null);$('#subj').classList.add('hide');$('#pick').classList.remove('hide');
 $('#rows').innerHTML=LV.map((v,i)=>`<div class="lvl" style="--c:${v.c}"><i></i>${v.t} <small>· ${v.s}</small></div>
 <div class="grid ${v.k||''}">${S.filter(s=>s.l===i).map(s=>`<div class="card" tabindex="0" style="--c:${v.c}" data-c="${s.c}">
 <div class="in"><div class="f"><div><div class="code">${s.c}</div><h3>${s.n}</h3></div><span>Tap to flip ↻</span></div>
 <div class="b"><b>${s.c} · Key areas</b><ul>${s.tp.slice(0,3).map(t=>`<li>${t}</li>`).join('')}</ul><button data-open="${s.c}">Open ${s.c} →</button></div></div></div>`).join('')}</div>`).join('');
 document.querySelectorAll('.card').forEach(c=>{c.onclick=e=>{const o=e.target.closest('[data-open]');if(o)return openSub(o.dataset.open);document.querySelectorAll('.card.flip').forEach(x=>x!==c&&x.classList.remove('flip'));c.classList.toggle('flip')};
  c.onkeydown=e=>{if(e.key==='Enter'&&e.target===c)openSub(c.dataset.c)}})}

function openSub(code){
 const s=S.find(x=>x.c===code),v=LV[s.l];CUR=code;sv('ash_sub_'+U,code);sv('ash_lib_'+U,null);
 const key='ash_prog_'+U+'_'+code,done=ld(key,[]);
 $('#pick').classList.add('hide');const el=$('#subj');el.classList.remove('hide');
 const pct=()=>Math.round(ld(key,[]).length/s.tp.length*100);
 el.innerHTML=`<button class="back" id="bk">← Change subject</button>
 <div class="sh" style="--c:${v.c}"><div class="code">${s.c}</div><div style="flex:1;min-width:220px"><h1>${s.n}</h1><p>${v.t}</p><div class="bar"><b id="pb"></b></div><p id="pt" style="font-size:13px"></p></div></div>
 <h2 class="s">Your ${s.c} study tools</h2>
 <div class="tools">${[['📘','Study Notes','Notes, exam kits and question banks','notes'],['📝','Practice Questions','Topic-wise MCQs and written','engine'],['🎯','Live Mocks','Mocks scheduled by your tutor','live'],['🧠','Flashcards','Definitions and formulae',0],['⏱','Mock Exams','Timed exam simulation','engine'],['🔁','Smart Revision','Revision notes, quick sheets and mock papers','rev'],['📊','My Performance','Accuracy and progress','engine']].map(t=>{const lib=t[3]==='notes'||t[3]==='rev',on=lib||t[3]==='live'||(t[3]==='engine'&&code==='AA'),n=lib?libDocs(code,t[3]).length:0;return `<div class="tool${on?' live':''}" ${on?'role="button" tabindex="0" data-aa="'+t[3]+'"':''}><div class="ic">${t[0]}</div><b>${t[1]}</b><span>${t[2]}</span><br><em${t[3]==='live'?' id="liveEm"':''}>${on?(lib?(n?n+' PDF'+(n===1?'':'s')+' ›':'Add PDFs ›'):'Open ›'):'Coming next'}</em></div>`}).join('')}</div>
 ${code==='AA'?'<p class="aanote">AA Exam Practice includes 314 exam-style objective test questions, 77 written scenarios, timed mocks, a scoreboard and a study planner. Study Notes and Smart Revision hold your AA PDF library.</p>':''}
 <h2 class="s">Syllabus topics · tick when completed</h2>
 <div id="tl">${s.tp.map((t,i)=>`<label class="tp ${done.includes(i)?'d':''}"><input type="checkbox" data-i="${i}" ${done.includes(i)?'checked':''}><span>${t}</span></label>`).join('')}</div>`;
 const upd=()=>{$('#pb').style.width=pct()+'%';$('#pt').textContent=pct()+'% of topics completed'};upd();
 loadMocks(code);
 $('#bk').onclick=pick;
 el.querySelectorAll('[data-aa]').forEach(t=>{const go=()=>t.dataset.aa==='engine'?launchAA():t.dataset.aa==='live'?openLive(code):openLib(t.dataset.aa);t.onclick=go;t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
 el.querySelectorAll('#tl input').forEach(c=>c.onchange=()=>{let d=ld(key,[]);const i=+c.dataset.i;d=c.checked?[...new Set([...d,i])]:d.filter(x=>x!==i);sv(key,d);c.parentElement.classList.toggle('d',c.checked);upd()});
 scrollTo(0,0)}

loadLib().then(()=>{
 if(!window.CLOUD){note('#mL','Could not load the login service. Please refresh.');show('auth');return}
 CLOUD.onUser(async user=>{if(user){if(U!==user.uid)await begin(user)}else{U=null;show('auth')}})});

})();

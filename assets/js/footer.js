/* Shared footer. Edit the 3 values below; every page picks them up. */
(function(){
 var CONTACT_EMAIL='info.accastudyhub@gmail.com';
 var CONTACT_PAGE='contact.html';
 var yr=new Date().getFullYear();
 /* site root, so the footer also works on pages inside folders */
 var ROOT=((document.currentScript||{}).src||'').split('assets/js/footer.js')[0];
 function rebase(el){if(!ROOT)return;[].forEach.call(el.querySelectorAll('a[href],img[src]'),function(x){var k=x.tagName==='A'?'href':'src',v=x.getAttribute(k);if(!/^([a-z]+:|#|\/)/i.test(v))x.setAttribute(k,ROOT+v)})}
 var I={mail:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'};
 var h=''
 +'<div class="in"><div class="cols">'
 +'<div><div class="brand"><img src="assets/img/icon.webp" alt="ACCA Study Hub logo"><div><b>ACCA Study Hub</b><small>Independent Student Learning &amp; Practice Platform</small></div></div>'
 +'<p>Supporting independent learning, examination practice and student progress through technology.</p>'
 +'<div class="ct"><a href="mailto:'+CONTACT_EMAIL+'" aria-label="Email ACCA Study Hub">'+I.mail+' '+CONTACT_EMAIL+'</a></div></div>'
 +'<nav aria-label="Quick links"><h2>Quick links</h2><ul>'
 +'<li><a href="index.html">Home</a></li><li><a href="about-us.html">About Us</a></li>'
 +'<li><a href="index.html#subjects">All ACCA Subjects</a></li>'
 +'<li class="stu"><a href="index.html#practice">Practice Questions</a></li><li class="stu"><a href="index.html#mocks">Mock Examinations</a></li><li class="stu"><a href="index.html#home">Student Dashboard</a></li>'
 +'<li class="guest"><a href="index.html">Log in / Create account</a></li>'
 +'<li><a href="'+CONTACT_PAGE+'">Contact Us</a></li></ul></nav>'
 +'<nav aria-label="Student resources"><h2>Student resources</h2><ul>'
 +'<li class="stu"><a href="index.html#grp-0">Applied Knowledge</a></li><li class="stu"><a href="index.html#grp-1">Applied Skills</a></li><li class="stu"><a href="index.html#grp-2">Strategic Professional</a></li>'
 +'<li class="stu"><a href="index.html#study">Study &amp; Practice</a></li><li class="stu"><a href="index.html#progress">Learning Progress</a></li>'
 +'<li><a href="acca-subjects/">ACCA Subject Guides</a></li><li><a href="acca-exam-structure/">ACCA Exam Structure</a></li><li><a href="acca-study-plan/">ACCA Study Plan</a></li><li><a href="acca-exam-tips/">ACCA Exam Tips</a></li><li><a href="acca-2027-changes/">ACCA 2027 Changes</a></li><li><a href="faq.html">Frequently Asked Questions</a></li></ul></nav>'
 +'<nav aria-label="Legal and policies"><h2>Legal &amp; policies</h2><ul>'
 +'<li><a href="independence-disclaimer.html">Independence Disclaimer</a></li><li><a href="terms.html">Terms &amp; Conditions</a></li><li><a href="privacy.html">Privacy Policy</a></li>'
 +'<li><a href="refund-policy.html">Refund Policy</a></li><li><a href="cancellation-policy.html">Cancellation Policy</a></li>'
 +'<li><a href="cookies.html">Cookie Policy</a></li><li><a href="copyright.html">Copyright &amp; Intellectual Property</a></li><li><a href="content-removal.html">Content Removal / Copyright Requests</a></li></ul></nav>'
 +'</div>'
 +'<div class="note" role="note"><span class="ni" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M12 8.5v.01M12 11.5v4"/></svg></span><div><h3>Independent Educational Platform</h3><p>ACCA Study Hub is an independent educational support platform. It is not affiliated with, associated with, authorised by, endorsed by or officially connected with ACCA (the Association of Chartered Certified Accountants). ACCA is a trademark of its respective owner.</p></div></div>'
 +'<nav class="pol" aria-label="More policies"><a href="disclaimer.html">Disclaimer</a><a href="academic-disclaimer.html">Academic Disclaimer</a><a href="grievance-redressal.html">Grievance Redressal</a><a href="account-deletion.html">Account Deletion</a><a href="data-protection.html">Data Protection</a><a href="accessibility.html">Accessibility</a></nav>'
 +'<div class="copy"><p>&copy; '+yr+' ACCA Study Hub. All Rights Reserved.</p><p>Independently operated student learning and practice platform.</p></div></div>';
 var f=document.createElement('footer');f.id='sf';f.setAttribute('aria-label','Site footer');f.innerHTML=h;
 rebase(f);
 document.body.appendChild(f);
 /* student-only links: shown when a login is remembered on this device (Firebase keeps it in browser storage) */
 function remembered(){try{for(var i=0;i<localStorage.length;i++)if(localStorage.key(i).indexOf('firebase:authUser:')===0)return true;for(var j=0;j<sessionStorage.length;j++)if(sessionStorage.key(j).indexOf('firebase:authUser:')===0)return true}catch(e){}return false}
 window.ashLoggedIn=remembered;
 /* floating "Ask a Doubt" button, on every page, for logged-in students */
 var fab=document.createElement('a');fab.id='fab';fab.className='fab';fab.href='index.html#doubt';fab.setAttribute('aria-label','Ask a Doubt');
 fab.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.5A8 8 0 1 1 21 12z"/><path d="M9 10h6M9 13.5h4"/></svg><span>Ask a Doubt</span>';
 fab.addEventListener('click',function(e){if(window.ashDoubt){e.preventDefault();window.ashDoubt()}});
 if(ROOT)fab.href=ROOT+'index.html#doubt';
 document.body.appendChild(fab);
 var app=document.getElementById('app');
 function sync(){document.body.classList.toggle('ash-in',app?!app.classList.contains('hide'):remembered())}
 sync();if(app)new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});
 /* jump to a level group when arriving from a footer link (after login) */
 function jump(){var m=location.hash.match(/^#(grp-\d)$/);if(!m)return;var t=document.getElementById(m[1]);if(t&&!window.goTo)t.scrollIntoView({behavior:'smooth',block:'start'})}
 if(app)new MutationObserver(function(){setTimeout(jump,300)}).observe(app,{attributes:true,attributeFilter:['class']});
 window.addEventListener('hashchange',jump);
})();

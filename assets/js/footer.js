/* Shared footer. Edit the 3 values below; every page picks them up. */
(function(){
 var CONTACT_EMAIL='info.accastudyhub@gmail.com';
 var CONTACT_PAGE='contact.html';
 var yr=new Date().getFullYear();
 var I={mail:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'};
 var h=''
 +'<div class="in"><div class="cols">'
 +'<div><div class="brand"><img src="assets/img/icon.webp" alt="ACCA Study Hub logo"><div><b>ACCA Study Hub</b><small>Independent Student Learning &amp; Practice Platform</small></div></div>'
 +'<p>Supporting independent learning, examination practice and student progress through technology.</p>'
 +'<div class="ct"><a href="mailto:'+CONTACT_EMAIL+'" aria-label="Email ACCA Study Hub">'+I.mail+' '+CONTACT_EMAIL+'</a></div></div>'
 +'<nav aria-label="Quick links"><h2>Quick links</h2><ul>'
 +'<li><a href="index.html">Home</a></li><li><a href="about-us.html">About Us</a></li>'
 +'<li><a href="index.html">All ACCA Subjects</a></li>'
 +'<li class="stu"><a href="index.html">Practice Questions</a></li><li class="stu"><a href="index.html">Mock Examinations</a></li><li class="stu"><a href="index.html">Student Dashboard</a></li>'
 +'<li class="guest"><a href="index.html">Log in / Create account</a></li>'
 +'<li><a href="'+CONTACT_PAGE+'">Contact Us</a></li></ul></nav>'
 +'<nav aria-label="Student resources"><h2>Student resources</h2><ul>'
 +'<li class="stu"><a href="index.html#grp-0">Applied Knowledge</a></li><li class="stu"><a href="index.html#grp-1">Applied Skills</a></li><li class="stu"><a href="index.html#grp-2">Strategic Professional</a></li>'
 +'<li class="stu"><a href="index.html">Study &amp; Practice</a></li><li class="stu"><a href="index.html">Learning Progress</a></li>'
 +'<li><a href="faq.html">Frequently Asked Questions</a></li></ul></nav>'
 +'<nav aria-label="Legal and policies"><h2>Legal &amp; policies</h2><ul>'
 +'<li><a href="independence-disclaimer.html">Independence Disclaimer</a></li><li><a href="terms.html">Terms &amp; Conditions</a></li><li><a href="privacy.html">Privacy Policy</a></li>'
 +'<li><a href="cookies.html">Cookie Policy</a></li><li><a href="copyright.html">Copyright &amp; Intellectual Property</a></li><li><a href="content-removal.html">Content Removal / Copyright Requests</a></li></ul></nav>'
 +'</div>'
 +'<div class="note" role="note"><h3>Independent Educational Platform</h3><p>ACCA Study Hub is an independent educational support platform. It is not affiliated with, associated with, authorised by, endorsed by or officially connected with ACCA (the Association of Chartered Certified Accountants). ACCA is a trademark of its respective owner.</p></div>'
 +'<div class="copy"><p>&copy; '+yr+' ACCA Study Hub. All Rights Reserved.</p><p>Independently operated student learning and practice platform.</p></div></div>';
 var f=document.createElement('footer');f.id='sf';f.setAttribute('aria-label','Site footer');f.innerHTML=h;
 document.body.appendChild(f);
 /* show student-only links when the student is logged in (the app section is visible) */
 var app=document.getElementById('app');
 function sync(){document.body.classList.toggle('in',!!app&&!app.classList.contains('hide'))}
 if(app){sync();new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']})}
 /* jump to a level group when arriving from a footer link (after login) */
 function jump(){var m=location.hash.match(/^#(grp-\d)$/);if(!m)return;var t=document.getElementById(m[1]);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})}
 if(app)new MutationObserver(function(){setTimeout(jump,300)}).observe(app,{attributes:true,attributeFilter:['class']});
 window.addEventListener('hashchange',jump);
})();

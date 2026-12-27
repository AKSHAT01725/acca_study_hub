/* Behaviour for the info / legal pages: mobile menu, login-aware button, on-this-page list, back to top */
(function(){
 var $=function(s,r){return (r||document).querySelector(s)};
 var mb=$('.mb'),nav=$('#mn');
 if(mb&&nav){mb.onclick=function(){var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)};
  document.addEventListener('click',function(e){if(!e.target.closest('.lh'))nav.classList.remove('open')})}
 var here=location.pathname.split('/').pop()||'index.html';
 document.querySelectorAll('#mn a').forEach(function(a){if(a.getAttribute('href')===here)a.setAttribute('aria-current','page')});
 /* login-aware button: one login works on the whole site, so a logged-in student just goes back to the app */
 var cta=$('#cta');
 function sync(){var on=window.ashLoggedIn&&window.ashLoggedIn();if(cta)cta.textContent=on?'Open my dashboard':'Log in'}
 window.addEventListener('load',sync);sync();
 /* on this page */
 var hs=[].slice.call(document.querySelectorAll('.lm h2')),toc=$('#toc'),lw=$('.lw');
 if(toc&&hs.length>=3){
  var h='<b>On this page</b><nav aria-label="On this page">';
  hs.forEach(function(x,i){if(!x.id)x.id='s'+(i+1);h+='<a href="#'+x.id+'">'+x.textContent.replace(/^\d+\.\s*/,'')+'</a>'});
  toc.innerHTML=h+'</nav>';
  var links=[].slice.call(toc.querySelectorAll('a'));
  function spy(){var y=scrollY+120,cur=0;hs.forEach(function(x,i){if(x.offsetTop+x.offsetParent.offsetTop<=y)cur=i});links.forEach(function(a,i){a.classList.toggle('on',i===cur)})}
  addEventListener('scroll',spy,{passive:true});spy()
 }else{if(toc)toc.remove();if(lw)lw.classList.add('nt')}
 /* back to top */
 var t=document.createElement('button');t.id='top';t.type='button';t.setAttribute('aria-label','Back to top');t.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>';
 document.body.appendChild(t);t.onclick=function(){scrollTo({top:0,behavior:'smooth'})};
 addEventListener('scroll',function(){t.classList.toggle('on',scrollY>500)},{passive:true});
})();

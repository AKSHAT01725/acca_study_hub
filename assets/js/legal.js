/* Operator details shown on the legal pages. Fill in ONLY verified details; leave a value empty to show
   "Not yet published by the operator". Every page that has a data-legal="key" element picks these up. */
window.ASH_LEGAL={
 operatorName:'',        /* registered name of the person or company that runs the website */
 officerName:'',         /* Grievance Officer's name */
 officerDesignation:'',  /* Grievance Officer's designation */
 address:'',             /* business address */
 phone:''                /* contact number */
};
(function(){
 function fill(){
  var c=window.ASH_LEGAL||{};
  [].forEach.call(document.querySelectorAll('[data-legal]'),function(el){
   var v=c[el.getAttribute('data-legal')];
   if(v&&String(v).trim()){el.textContent=String(v).trim();el.classList.remove('pend')}
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fill);else fill();
})();

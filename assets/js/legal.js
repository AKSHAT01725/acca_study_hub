/* Operator details shown on the grievance page. Fill in ONLY verified details.
   A row stays hidden until its value is filled in. Leave a value empty to keep it off the page. */
window.ASH_LEGAL={
 operatorName:'',        /* registered name of the person or company that runs the website */
 officerName:'',         /* Grievance Officer's name (only if one is appointed) */
 officerDesignation:'',  /* Grievance Officer's designation */
 address:'',             /* business address */
 phone:''                /* contact number approved for public display */
};
(function(){
 function fill(){
  var c=window.ASH_LEGAL||{};
  [].forEach.call(document.querySelectorAll('[data-legal]'),function(el){
   var v=c[el.getAttribute('data-legal')];
   if(v&&String(v).trim()){el.textContent=String(v).trim();var row=el.closest('[data-legal-row]');if(row)row.hidden=false}
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fill);else fill();
})();

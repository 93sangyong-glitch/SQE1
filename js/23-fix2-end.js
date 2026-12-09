/* fix2-end */
(function(){
  function sync(){
    var en=!document.body.classList.contains('kr');
    document.querySelectorAll('.pane').forEach(function(p){p.lang=en?'en':'ko'});
    var q=document.querySelector('.pane[data-tab="tab15"]');
    if(q){var n=q.querySelectorAll(':scope>h3').length,em=q.querySelector(':scope>p>em');
      if(n&&em&&/\d+\s*문항/.test(em.textContent)&&!/전체/.test(em.textContent)&&em.textContent.indexOf(n+'문항')<0) em.textContent=em.textContent.replace(/\d+\s*문항/,n+'문항');}
  }
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  sync(); setTimeout(sync,3000); setTimeout(sync,8000);
})();
(function(){
  var q=0;
  function prev(x){var p=x.previousSibling;while(p&&p.nodeType===3&&p.textContent==='')p=p.previousSibling;return p}
  function tag(){q=0;[].forEach.call(document.querySelectorAll('.pane'),function(pn){if(!pn.getClientRects().length)return;pn.querySelectorAll('sup.eg').forEach(function(x){var p=prev(x);x.classList.toggle('egz',!!(p&&p.nodeType===1&&p.tagName==='STRONG'))})})}
  function later(){if(!q){q=1;requestAnimationFrame(tag)}}
  new MutationObserver(later).observe(document.body,{childList:true,subtree:true});new MutationObserver(later).observe(document.body,{attributes:true,attributeFilter:['class']});document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-tab],[data-t]'))setTimeout(later,60);},true);
  tag();
  document.addEventListener('click',function(e){
    if(!document.body.classList.contains('clz'))return;
    var x=e.target.closest&&e.target.closest('.pane:not([data-tab="tab15"]) sup.eg.egz');if(!x)return;
    var st=prev(x);if(!st||st.tagName!=='STRONG'||st.classList.contains('kw'))return;
    e.stopPropagation();e.preventDefault();st.classList.toggle('rev');
  },true);
})();

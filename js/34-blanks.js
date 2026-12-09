/* 빈칸: 라벨(요건①: 등)과 한 줄 전체가 굵은 머리말은 가리지 않음 */
(function(){
  var LAB=/^\s*([가-힣]{1,6}\s?[①-⑳]|(요건|예외|예시|경우|단계|항변|요소|Element|Requirement|Exception|Example|Step)\s?[①-⑩\d]*)\s*:?\s*$/;
  function own(el){ var t=''; el.childNodes.forEach(function(n){ if(n.nodeType===3) t+=n.nodeValue; else if(n.nodeType===1 && !n.matches('ul,ol,sup,.mn,.kx,.cl')){ var cc=n.cloneNode(true); cc.querySelectorAll('sup,.mn').forEach(function(x){x.remove()}); t+=cc.textContent; } }); return t.replace(/\s+/g,' ').trim(); }
  function mark(){
    document.querySelectorAll('.pane strong').forEach(function(st){
      var txt=st.textContent.replace(/\s+/g,' ').trim();
      if(LAB.test(txt)){ st.classList.add('nb'); return; }
      var host=st.parentElement; if(!host) return;
      if(host.matches('.ko,.en')){ var o=own(host); var c=st.cloneNode(true); c.querySelectorAll('sup').forEach(function(x){x.remove()}); if(o && o===c.textContent.replace(/\s+/g,' ').trim()) st.classList.add('nb'); }
    });
  }
  new MutationObserver(function(){ if(document.body.classList.contains('clz')) mark(); }).observe(document.body,{attributes:true,attributeFilter:['class']});
})();

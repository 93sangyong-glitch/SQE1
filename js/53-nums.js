/* 숫자ㆍ기한 모음 표: 같은 '부분'이 이어지면 첫 줄에만 보이게 */
(function(){
  function run(){
    document.querySelectorAll('.pane h2#nums').forEach(function(h){
      var t=null, n=h.nextElementSibling; while(n&&!t&&n.tagName!=='H2'){ t=n.tagName==='TABLE'?n:n.querySelector&&n.querySelector('table'); n=n.nextElementSibling; }
      if(!t) return; t.classList.add('numtbl');
      var prev=null;
      t.querySelectorAll('tbody tr').forEach(function(tr){
        var c=tr.cells[0]; if(!c) return; var v=c.textContent.replace(/\s+/g,' ').trim();
        tr.classList.toggle('nm-rep',v===prev); tr.classList.toggle('nm-first',v!==prev&&prev!==null); prev=v;
      });
    });
  }
  var tm; function q(){ clearTimeout(tm); tm=setTimeout(run,300); }
  setTimeout(run,1500); setTimeout(run,4000);
  new MutationObserver(function(ms){ if(ms.some(function(m){return m.target.closest&&m.target.closest('table')})) q(); }).observe(document.body,{childList:true,subtree:true,characterData:true});
  new MutationObserver(q).observe(document.body,{attributes:true,attributeFilter:['class']});
})();
/* 2026-12-09: 과목 제목 아래 영어 이름(한국어 화면에서만) */
(function(){ function run(){ document.querySelectorAll('.pane p.subj > em[data-en]').forEach(function(e){ var p=e.parentElement; if(p.querySelector('.subj-en')) return; var t=e.dataset.en.split(' · ')[0].trim(); if(!t) return; var s=document.createElement('span'); s.className='subj-en'; s.textContent=t; p.append(s); }); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run); else run(); setTimeout(run,1500); })();

/* 넓은 화면: 목차가 버튼 묶음 바로 위에서 끝나게 */
(function(){
  var raf=0;
  function fit(){ raf=0; var t=[].find.call(document.querySelectorAll('.toc'),function(x){return x.offsetParent!==null});
    if(innerWidth<1180){ if(t) t.style.removeProperty('max-height'); return; }
    var f=document.querySelector('.fab'); if(!f||!t) return;
    var h=Math.max(160,Math.round(f.getBoundingClientRect().top-t.getBoundingClientRect().top-14));
    if(t._mh!==h){ t._mh=h; t.style.setProperty('max-height',h+'px','important'); } }
  function q(){ if(!raf) raf=requestAnimationFrame(fit); }
  addEventListener('resize',q); addEventListener('scroll',q,{passive:true}); addEventListener('load',function(){ q(); setTimeout(q,1500); });
  document.addEventListener('click',function(){ setTimeout(q,50); },true);
})();
/* 2026-12-09 휴대폰 아래 바: 글자 선택이 남아 있으면 iOS가 첫 탭을 선택 해제에만 쓰고 click을 안 보냄. touchend에서 바로 누름 처리 */
(function(){
  var b0=null,x0=0,y0=0;
  document.addEventListener('touchstart',function(e){var b=e.target.closest&&e.target.closest('.bb button');if(!b||e.touches.length>1){b0=null;return}b0=b;x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true,capture:true});
  document.addEventListener('touchend',function(e){var b=b0;b0=null;if(!b)return;var t=e.changedTouches[0];if(Math.abs(t.clientX-x0)>12||Math.abs(t.clientY-y0)>12)return;var el=document.elementFromPoint(t.clientX,t.clientY);if(!el||!b.contains(el))return;e.preventDefault();b.click()},{passive:false,capture:true});
})();
/* 영어 모드에서 표 머리칸ㆍ과목 머리줄에 남던 한국어를 영어로 보이게(2026-12-09). 글자 자체는 그대로 두고(번역 해시 보존) ::before로 영어만 보인다 */
(function(){ var TH={'부분':'Part','숫자':'Number','규칙':'Rule','구분':'Category','내용':'Content'};
  var RP=[[/FLK1·FLK2 공통/,'FLK1 & FLK2'],[/세션\s*(\d)/,'Session $1'],[/문제에서 자주 묻는 쟁점/,'Frequently Tested Issues']];
  function enOf(t,isTh){ var s=t.trim(); if(isTh) return TH[s]||null; var o=t; RP.forEach(function(r){ o=o.replace(r[0],r[1]); }); return (o!==t&&!/[가-힣]/.test(o))?o:null; }
  function wrap(n,en){ var w=document.createElement('span'); w.className='koh'; w.dataset.en=en; var k=document.createElement('span'); k.className='kt'; n.parentNode.insertBefore(w,n); k.append(n); w.append(k); }
  function run(){ document.querySelectorAll('.pane:not([data-tab="tab0"])').forEach(function(p){
      var ns=[]; p.querySelectorAll('th, :scope > p, .pk-wrap > h2').forEach(function(e){ if(e.closest('.ko,.koh')) return; var tw=document.createTreeWalker(e,4); var n; while(n=tw.nextNode()){ if(/[가-힣]/.test(n.data)&&!n.parentElement.closest('.ko,.koh,.mn,sup')) ns.push([n,e.tagName==='TH']); } });
      ns.forEach(function(z){ var en=enOf(z[0].data,z[1]); if(en) wrap(z[0],en); }); }); }
  var css=document.createElement('style'); css.textContent='body:not(.kr) .koh > .kt{display:none}body:not(.kr) .koh::before{content:attr(data-en)}'; document.head.append(css);
  [600,2000,5000].forEach(function(t){ setTimeout(run,t); });
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('[data-tab]:not(.pane)')) setTimeout(run,1200); },true);
})();

/* 틀렸던 문제를 해당 아웃라인 여백에 연필로 */
(function(){
  var TABS={}; document.querySelectorAll('button[data-tab]').forEach(function(b){ TABS[b.textContent.replace(/\d+\/?\d*$/,'').replace(/^\d+\s*/,'').replace(/공통$/,'').trim()]=b.dataset.tab; });
  function norm(t){ return (t||'').replace(/\s+/g,' ').trim().toLowerCase(); }
  function paint(){
    if(!window.IA||!IA.Q) return;
    var st=IA.st, by={};
    IA.Q.forEach(function(q){ var a=st.quiz&&st.quiz[q.n]; if(!a||a===q.ans||!q.det) return;
      var m=/아웃라인:\s*([A-Za-z ]+?)\s*탭\s*›\s*([IVX]+(?:\.[A-Z0-9]+)*)\s+([^\n]+?)(?=아웃라인|Question|$)/.exec(q.det.textContent); if(!m) return;
      var tab=TABS[m[1].trim()]; if(!tab) return; var key=tab+'|'+m[3].trim(); (by[key]=by[key]||[]).push(q.n); });
    document.querySelectorAll('.mn.wrong').forEach(function(x){ x.remove(); });
    Object.keys(by).forEach(function(key){ var tab=key.split('|')[0], title=norm(key.split('|')[1]);
      var pane=document.querySelector('.pane[data-tab="'+tab+'"]'); if(!pane) return;
      var h=[].slice.call(pane.querySelectorAll('h2,h3,h4')).find(function(x){ return norm(x.textContent).indexOf(title)>=0; }); if(!h) return;
      var n=h.nextElementSibling; while(n && !/^(UL|P|OL|BLOCKQUOTE)$/.test(n.tagName)) n=n.nextElementSibling; if(!n) return;
      var host=n.tagName==='UL'||n.tagName==='OL'? n.querySelector('li') : n.tagName==='BLOCKQUOTE'? (n.querySelector('li,p')||n) : n; if(!host) return;
      var sp=document.createElement('span'); sp.className='mn wrong'; sp.textContent='✗ 틀렸던 문제 Q'+by[key].join(', Q'); host.appendChild(sp); });
    if(window.mnLayout) setTimeout(mnLayout,200);
  }
  document.addEventListener('sqe-pick',function(){ setTimeout(paint,300); });
  setTimeout(paint,2500);
  window.SQWRONG={paint:paint};
})();

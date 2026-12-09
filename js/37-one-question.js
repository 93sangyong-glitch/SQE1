/* 연습문제: 한 문제씩 풀기 */
(function init(n){
  var pane=document.querySelector('.pane[data-tab="tab15"]');
  if(!pane||!pane.querySelector('h3')){ if(n<40) setTimeout(function(){init(n+1)},300); return; }
  var K='sqe-oneq', st={on:true,i:0}; try{ var s=JSON.parse(localStorage.getItem(K)||'null'); if(s) st=s; }catch(e){}
  function blocks(){ var out=[], cur=null, h2=null, kb=null; [].forEach.call(pane.children,function(el){
      if(el.tagName==='H2'){ h2=el; kb=null; cur=null; return; }
      if(el.classList.contains('kobar')){ kb=el; return; }
      if(el.tagName==='H3'){ cur={h3:el,h2:h2,kb:kb,els:[el]}; out.push(cur); return; }
      if(cur && !el.classList.contains('oneq-nav')) cur.els.push(el);
    }); return out; }
  var B=blocks();
  var nav=document.createElement('div'); nav.className='oneq-nav';
  nav.innerHTML='<button type="button" data-a="prev">◀ 이전</button><span class="pos"></span><button type="button" class="go" data-a="next">다음 ▶</button><button type="button" class="rnd" data-a="rnd" title="다음 문제를 무작위로">🔀 랜덤</button><button type="button" class="all" data-a="all"></button>';
  pane.append(nav);
  function vis(b){ if(b.h3.classList.contains('flkoff')||(b.h2&&b.h2.classList.contains('flkoff'))) return false; return !(b.h3.classList.contains('qoff')||b.els.some(function(e){return e.classList&&e.classList.contains('qoff')})); }
  function save(){ try{ localStorage.setItem(K,JSON.stringify(st)); }catch(e){} }
  function paint(scroll){
    pane.classList.toggle('oneq',st.on);
    pane.querySelectorAll('.qcur').forEach(function(e){e.classList.remove('qcur')});
    nav.querySelector('[data-a="all"]').textContent=innerWidth<600?(st.on?'전체':'한 문제'):(st.on?'전체 보기':'한 문제씩'); var rb=nav.querySelector('[data-a="rnd"]'); rb.classList.toggle('on',!!st.rnd); rb.textContent=st.rnd?'🔀 랜덤 켜짐':'🔀 랜덤';
    nav.querySelector('[data-a="prev"]').style.display=nav.querySelector('[data-a="next"]').style.display=nav.querySelector('.pos').style.display=st.on?'':'none';
    if(!st.on) return;
    var V=B.filter(vis); if(!V.length) V=B; if(st.i>=B.length) st.i=0;
    var b=B[st.i]; if(!vis(b)){ var nx=V.find(function(x){return B.indexOf(x)>st.i})||V[0]; b=nx; st.i=B.indexOf(b); }
    b.els.forEach(function(e){e.classList.add('qcur')}); if(b.h2) b.h2.classList.add('qcur'); if(b.kb) b.kb.classList.add('qcur');
    nav.querySelector('.pos').textContent=(V.indexOf(b)+1)+' / '+V.length;
    if(scroll){ var y=(b.h2||b.h3).getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh'))||120)-10; scrollTo({top:Math.max(0,y)}); }
    save();
  }
  var HIST=[];
  function step(dir){ var V=B.filter(vis); var b=B[st.i]; var k=V.indexOf(b);
    if(st.rnd){ if(dir<0){ var pv=HIST.pop(); if(pv!=null){ st.i=pv; paint(true); } return; } var Q=st.rnd2==='new'?V.filter(function(x){ return !(window.IA&&IA.st&&IA.st.quiz&&x.h3&&(function(){var m=/Question (\d+)/.exec(x.h3.textContent);return m&&IA.st.quiz[m[1]];})()); }):V; if(!Q.length) Q=V; var pick=Q[Math.floor(Math.random()*Q.length)]; if(Q.length>1) while(pick===b) pick=Q[Math.floor(Math.random()*Q.length)]; HIST.push(st.i); st.i=B.indexOf(pick); save(); paint(true); return; } var nb=V[Math.max(0,Math.min(V.length-1,k+dir))]; if(nb){ st.i=B.indexOf(nb); paint(true); } }
  nav.addEventListener('click',function(e){ var a=e.target.dataset&&e.target.dataset.a; if(a==='prev') step(-1); if(a==='next') step(1); if(a==='all'){ st.on=!st.on; paint(true); } if(a==='rnd'){ st.rnd=!st.rnd; if(st.rnd){ st.on=true; st.rnd2='new'; } save(); paint(false); if(st.rnd) step(1); } });
  document.addEventListener('keydown',function(e){ if(!st.on||!pane.classList.contains('on')||/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')||document.body.classList.contains('editing')) return; if(e.key==='ArrowRight') step(1); if(e.key==='ArrowLeft') step(-1); });
  // 목차에서 문제를 고르면 그 문제로
  document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[data-go]'); if(!a||!st.on) return; var id=a.dataset.go; var k=B.findIndex(function(b){return b.h3.id===id||(b.h2&&b.h2.id===id)}); if(k>=0){ st.i=k; setTimeout(function(){paint(true)},0); } },true);
  new MutationObserver(function(ms){ if(!ms.some(function(m){ return /\bqoff\b/.test(m.oldValue||'')!==m.target.classList.contains('qoff') || /\bflkoff\b/.test(m.oldValue||'')!==m.target.classList.contains('flkoff'); })) return; clearTimeout(init.t); init.t=setTimeout(function(){paint(false)},120); }).observe(pane,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class']});
  paint(false);
})(0);

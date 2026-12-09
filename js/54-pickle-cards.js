/* 쟁점 카드: 공개 문항 1,627개를 쟁점 단위로 새로 쓴 요약(피클 정리)을 과목 끝에 붙인다 */
(function(){
  var TABS=['tab1','tab2','tab3','tab4','tab5','tab6','tab7','tab8','tab9','tab10','tab11','tab12','tab13','tab14'];
  var KEY='sqe-pkc', OPT='sqe-pkc-opt';
  var known={}, opt={sort:'f',min:1,hideKnown:false};
  try{ known=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){}
  try{ Object.assign(opt,JSON.parse(localStorage.getItem(OPT)||'{}')||{}); }catch(e){}
  function saveK(){ try{ localStorage.setItem(KEY,JSON.stringify(known)); }catch(e){} }
  function saveO(){ try{ localStorage.setItem(OPT,JSON.stringify(opt)); }catch(e){} }
  var data=null, loading=null;
  function load(){ if(data) return Promise.resolve(data); if(!loading) loading=fetch('cards.json').then(function(r){return r.json();}).then(function(d){ data=d; return d; }); return loading; }
  function esc(s){ return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function fmt(s){ return esc(s).replace(/~~/g,'~').replace(/⟦(.+?)⟧/g,'<sup class="eg">$1</sup>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'$1').replace(/([가-힣)])\. (?=[^\s])/g,'$1.&nbsp; '); }

  function EN(){ return !document.body.classList.contains('kr'); }
  function F(o,f){ return EN()&&o[f+'_en']?o[f+'_en']:o[f]; }
  function W(ko,en){ return EN()?en:ko; }
  function knT(k){ return k?W('외웠어요 ✓','Got it ✓'):W('외웠어요','Got it'); }
  function kcT(c){ return W('외운 카드 ','Memorised ')+c.kn+' / '+c.n; }
  var CTL={'sort:f':['많이 나온 순','Most tested'],'sort:t':['목차 순','Outline order'],'min:1':['전부','All'],'min:2':['2번 이상','2+ times'],'min:3':['3번 이상','3+ times'],'hideKnown:1':['안 외운 것만','Not memorised']};
  function paintCtl(box){ box.querySelectorAll('.pk-ctl [data-o]').forEach(function(b){ var t=CTL[b.dataset.o+':'+b.dataset.v]; if(t) b.textContent=W(t[0],t[1]); }); var a=box.querySelector('.pk-ctl [data-act="open"]'); if(a) a.textContent=W('모두 펼치기','Expand all'); }
  function cardHTML(c){
    var k=!!known[c.id];
    return '<details class="pkc'+(k?' known':'')+'" data-id="'+esc(c.id)+'">'+
      '<summary><span class="fq" title="'+W('이 쟁점을 물은 문항 수','Questions testing this issue')+'">'+c.f+'</span><span class="tt">'+fmt(F(c,'t'))+'</span>'+
      '<button type="button" class="kn" aria-pressed="'+k+'" title="'+W('외웠으면 눌러 두세요','Mark when memorised')+'">'+knT(k)+'</button></summary>'+
      '<dl><dt>'+W('핵심','Core')+'</dt><dd>'+fmt(F(c,'c'))+'</dd><dt>'+W('근거','Authority')+'</dt><dd class="lb">'+fmt(F(c,'b'))+'</dd><dt>'+W('함정','Traps')+'</dt><dd class="tr">'+fmt(F(c,'x'))+'</dd><dt>'+W('사례','Example')+'</dt><dd class="ex">'+fmt(F(c,'e'))+'</dd></dl></details>';
  }
  function listHTML(T){
    var ok=function(c){ return c.f>=opt.min && !(opt.hideKnown&&known[c.id]); };
    if(opt.sort==='f'){
      var all=[]; T.secs.forEach(function(s){ s.cards.forEach(function(c){ all.push(c); }); });
      all=all.filter(ok).sort(function(a,b){ return b.f-a.f; });
      return all.length? all.map(cardHTML).join('') : '<p class="none">'+W('조건에 맞는 카드가 없어요.','No cards match.')+'</p>';
    }
    var h=T.secs.map(function(s){ var cs=s.cards.filter(ok); return cs.length? '<p class="sh">'+fmt(F(s,'h'))+'</p>'+cs.map(cardHTML).join('') : ''; }).join('');
    return h||'<p class="none">'+W('조건에 맞는 카드가 없어요.','No cards match.')+'</p>';
  }
  function count(T){ var n=0,q=0,kn=0; T.secs.forEach(function(s){ s.cards.forEach(function(c){ n++; q+=c.f; if(known[c.id]) kn++; }); }); return {n:n,q:q,kn:kn}; }
  function render(box,tab){
    var T=data&&data[tab]; if(!T){ box.querySelector('.pk-body').innerHTML='<p class="none">카드를 불러오지 못했어요.</p>'; return; }
    var c=count(T);
    box.querySelector('.pk-lead').innerHTML=W('공개 문항 <b>'+c.q+'</b>개가 무엇을 묻는지 쟁점 <b>'+c.n+'</b>개로 묶었어요.  숫자는 그 쟁점을 물은 문항 수예요.  ','<b>'+c.q+'</b> published questions grouped into <b>'+c.n+'</b> issues.  The number is how many questions tested each issue.  ')+'<span class="kc">'+kcT(c)+'</span>'; paintCtl(box);
    box.querySelectorAll('.pk-ctl [data-o]').forEach(function(b){ var o=b.dataset.o, v=b.dataset.v; var on=o==='hideKnown'?opt.hideKnown:String(opt[o])===v; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
    box.querySelector('.pk-body').innerHTML=listHTML(T);
    box.dataset.done='1';
  }
  function shell(tab){
    var sec=document.createElement('section'); sec.className='pk-wrap'; sec.dataset.tab=tab; sec.setAttribute('data-nokr','');
    sec.innerHTML='<h2 id="pkcards">문제에서 자주 묻는 쟁점<small>ISSUE CARDS</small></h2>'+
      '<p class="pk-lead">카드를 불러오는 중이에요…</p>'+
      '<div class="pk-ctl" role="toolbar" aria-label="쟁점 카드 보기 방식">'+
        '<span class="grp"><button type="button" data-o="sort" data-v="f">많이 나온 순</button><button type="button" data-o="sort" data-v="t">목차 순</button></span>'+
        '<span class="grp"><button type="button" data-o="min" data-v="1">전부</button><button type="button" data-o="min" data-v="2">2번 이상</button><button type="button" data-o="min" data-v="3">3번 이상</button></span>'+
        '<span class="grp"><button type="button" data-o="hideKnown" data-v="1">안 외운 것만</button><button type="button" class="all" data-act="open">모두 펼치기</button></span>'+
      '</div><div class="pk-body"></div>';
    return sec;
  }
  function refreshAll(){ document.querySelectorAll('.pk-wrap[data-done]').forEach(function(b){ render(b,b.dataset.tab); }); }

  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; var b=e.target; io.unobserve(b); load().then(function(){ render(b,b.dataset.tab); }).catch(function(){ render(b,''); }); }); },{rootMargin:'1200px 0px'});

  function init(){
    TABS.forEach(function(tab){
      var p=document.querySelector('article.pane[data-tab="'+tab+'"]'); if(!p||p.querySelector('.pk-wrap')) return;
      var s=shell(tab); p.append(s); io.observe(s);
      var nav=document.querySelector('nav.toc[data-tab="'+tab+'"]');
      if(nav&&!nav.querySelector('[data-go="pkcards"]')){ var a=document.createElement('a'); a.href='#'; a.dataset.go='pkcards'; a.textContent='쟁점 카드'; nav.append(a); }
    });
  }

  document.addEventListener('click',function(e){
    var box=e.target.closest('.pk-wrap'); if(!box) return;
    var kn=e.target.closest('.kn');
    if(kn){ e.preventDefault(); e.stopPropagation(); var d=kn.closest('.pkc'), id=d.dataset.id; if(known[id]) delete known[id]; else known[id]=Date.now(); saveK();
      d.classList.toggle('known',!!known[id]); kn.setAttribute('aria-pressed',!!known[id]); kn.textContent=knT(!!known[id]);
      var T=data&&data[box.dataset.tab]; if(T){ var c=count(T); var kc=box.querySelector('.kc'); if(kc) kc.textContent=kcT(c); }
      return; }
    var b=e.target.closest('.pk-ctl button'); if(!b) return;
    if(b.dataset.act==='open'){ var ds=box.querySelectorAll('.pkc'); var anyClosed=[].some.call(ds,function(d){return !d.open;}); ds.forEach(function(d){ d.open=anyClosed; }); b.textContent=anyClosed?W('모두 접기','Collapse all'):W('모두 펼치기','Expand all'); return; }
    var o=b.dataset.o;
    if(o==='hideKnown') opt.hideKnown=!opt.hideKnown; else if(o==='min') opt.min=+b.dataset.v; else opt[o]=b.dataset.v;
    saveO(); refreshAll();
  },true);
  (function(){ var last=document.body.classList.contains('kr'); new MutationObserver(function(){ var k=document.body.classList.contains('kr'); if(k===last) return; last=k; refreshAll(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); })();
  window.addEventListener('storage',function(e){ if(e.key===KEY){ try{ known=JSON.parse(e.newValue||'{}')||{}; }catch(x){} refreshAll(); } });

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ setTimeout(init,800); }); else setTimeout(init,800);
})();

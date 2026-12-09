/* 편집 모드에서 부연설명(점선 밑줄 풀이ㆍ목차 요지) 고치기 */
(function(){
  var GL=window.__GL||[], db=null, OV={}, LK='sqe-gled';
  var norm=function(s){return String(s||'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase()};
  function hid(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
  function idOf(src){return src.kind+'_'+hid(src.key)}
  function srcOf(el){
    if(!el) return null;
    if(el.matches('.hsx')&&el.dataset.hs) return {kind:'h',key:el.dataset.hs};
    if(el.dataset&&el.dataset.g!=null&&GL[+el.dataset.g]) return {kind:'g',key:GL[+el.dataset.g][0][0],i:+el.dataset.g};
    return null;
  }
  function getText(src){ if(src.kind==='h') return (window.__HS||{})[src.key]||''; var i=findG(src.key); return i<0?'':GL[i][1]; }
  function findG(key){ var n=norm(key); for(var i=0;i<GL.length;i++) if(norm(GL[i][0][0])===n) return i; return -1; }
  function setText(src,t){ if(src.kind==='h'){ if(window.__HS) window.__HS[src.key]=t; } else { var i=findG(src.key); if(i>=0) GL[i][1]=t; } }
  function applyAll(){ Object.keys(OV).forEach(function(id){ var v=OV[id]; if(v&&v.text) setText(v,v.text); }); }
  try{ OV=JSON.parse(localStorage.getItem(LK)||'{}')||{}; }catch(e){ OV={}; }
  applyAll(); setTimeout(applyAll,1500);
  (async function(){
    try{ if(window.claude&&claude.use) db=await claude.use('db'); }catch(e){ db=null; }
    if(!db) return;
    try{ var qs=await db.collection('gledits').get(); (qs.docs||[]).forEach(function(d){ var v=d.data?d.data():null; if(!v||!v.key) return; var id=d.id; if(!OV[id]||(OV[id].at||'')<=(v.at||'')) OV[id]=v; }); }catch(e){}
    try{ localStorage.setItem(LK,JSON.stringify(OV)); }catch(e){}
    applyAll();
  })();
  var last=null;
  document.addEventListener('click',function(e){
    if(!e.target.closest) return;
    var el=e.target.closest('.pane .gx, .pane strong.gt, .pane .hsx');
    if(el){ last=el; setTimeout(decorate,30); }
  },true);
  function popOpen(){ var ps=[].slice.call(document.querySelectorAll('.gloss-pop.on,.gx-pop.on')); return ps.find(function(p){return p.getBoundingClientRect().height>0})||null; }
  function decorate(){
    if(!document.body.classList.contains('editing')||!last) return;
    var pop=popOpen(), src=srcOf(last); if(!pop||!src||pop.querySelector('.gle-b')) return;
    var b=document.createElement('button'); b.type='button'; b.className='gle-b'; b.textContent='✎ 풀이 고치기';
    b.addEventListener('click',function(ev){ ev.stopPropagation(); edit(pop,src); });
    pop.append(b);
  }
  function edit(pop,src){
    var t=getText(src); pop.classList.add('gle-on');
    pop.innerHTML='';
    var h=document.createElement('div'); h.className='gle-h'; h.textContent=src.kind==='h'?'목차 요지 고치기':'풀이 고치기'; pop.append(h);
    var ta=document.createElement('textarea'); ta.className='gle-t'; ta.value=t; ta.rows=Math.min(14,Math.max(4,Math.ceil(t.length/34))); pop.append(ta);
    var tip=document.createElement('div'); tip.className='gle-tip'; tip.textContent='맨 앞 "제목: " 뒤가 본문 · ①②로 나누면 번호 목록 · • 로 나누면 불릿'; pop.append(tip);
    var row=document.createElement('div'); row.className='gle-r';
    var ok=document.createElement('button'); ok.type='button'; ok.textContent='저장';
    var no=document.createElement('button'); no.type='button'; no.textContent='취소';
    var rs=document.createElement('button'); rs.type='button'; rs.textContent='원래대로';
    var stt=document.createElement('span'); stt.className='gle-s';
    row.append(ok,no,rs,stt); pop.append(row);
    [ta,row].forEach(function(x){ x.addEventListener('click',function(ev){ev.stopPropagation()}); });
    ta.addEventListener('keydown',function(ev){ ev.stopPropagation(); if(ev.key==='Escape'){ close(); } if((ev.ctrlKey||ev.metaKey)&&ev.key==='Enter'){ ok.click(); } });
    setTimeout(function(){ta.focus()},0);
    function close(){ pop.classList.remove('gle-on'); try{ window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); }catch(e){} pop.classList.remove('on'); }
    no.onclick=function(ev){ ev.stopPropagation(); close(); };
    ok.onclick=async function(ev){ ev.stopPropagation(); var v=ta.value.trim(); if(!v) return; if(OV[idOf(src)]==null) OV[idOf(src)]={orig:t};
      var rec={kind:src.kind,key:src.key,text:v,orig:OV[idOf(src)].orig||t,at:new Date().toISOString()}; OV[idOf(src)]=rec; setText(src,v);
      try{ localStorage.setItem(LK,JSON.stringify(OV)); }catch(e){}
      stt.textContent='저장 중…';
      if(db){ try{ await db.doc('gledits/'+idOf(src)).set(rec); stt.textContent='저장됨'; }catch(e){ stt.textContent='이 기기에만 저장됨'; } } else stt.textContent='이 기기에만 저장됨';
      setTimeout(close,700); };
    rs.onclick=async function(ev){ ev.stopPropagation(); var o=OV[idOf(src)]; if(!o||!o.orig){ stt.textContent='고친 적 없음'; return; } setText(src,o.orig); delete OV[idOf(src)];
      try{ localStorage.setItem(LK,JSON.stringify(OV)); }catch(e){} if(db){ try{ await db.doc('gledits/'+idOf(src)).delete(); }catch(e){} } stt.textContent='원래대로 돌림'; setTimeout(close,700); };
  }
  var css=document.createElement('style'); css.textContent='.gle-b{display:block;margin:8px 0 0 auto;font:600 12px/1.2 system-ui,sans-serif;padding:4px 9px;border:1px solid color-mix(in srgb,var(--ink,#222) 25%,transparent);border-radius:6px;background:transparent;color:var(--ink,#222);cursor:pointer}.gle-on{max-width:min(520px,calc(100vw - 24px))!important;width:min(520px,calc(100vw - 24px))!important}.gle-h{font:700 13px/1.3 system-ui,sans-serif;margin-bottom:6px}.gle-t{width:100%;box-sizing:border-box;font-family:inherit;font-size:14px;line-height:1.55;padding:8px;border:1px solid color-mix(in srgb,var(--ink,#222) 25%,transparent);border-radius:6px;background:var(--paper,#fff);color:var(--ink,#222);resize:vertical}.gle-tip{font-size:11.5px;opacity:.65;margin:4px 0 6px}.gle-r{display:flex;gap:6px;align-items:center}.gle-r button{font:600 12.5px system-ui,sans-serif;padding:5px 11px;border-radius:6px;border:1px solid color-mix(in srgb,var(--ink,#222) 25%,transparent);background:transparent;color:var(--ink,#222);cursor:pointer}.gle-r button:first-child{background:var(--ink,#222);color:var(--paper,#fff)}.gle-s{font-size:12px;opacity:.7;margin-left:4px}';
  document.head.append(css);
})();

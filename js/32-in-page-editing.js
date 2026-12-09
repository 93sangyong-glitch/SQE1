/* in-page editing */
(function(){
  var db=null, EDITS={}, on=false;
  var BAKED=['en_tab0-p2_18','ko_tab0-p2_18','en_tab0-p2_75','ko_tab0-p2_75','en_tab0-p2_77','ko_tab0-p2_77','en_tab0-p2_80','ko_tab0-p2_80','en_tab0-p2_82','ko_tab0-p2_82','en_tab0-p2_14','en_tab0-p2_19','en_tab0-p2_20','en_tab0-p2_22','en_tab0-p2_28','en_tab0-p2_29','en_tab0-p2_32','en_tab0-p2_33','en_tab0-p2_34','en_tab0-p2_40','en_tab0-p2_41','en_tab0-p2_42','en_tab0-p2_46','ko_tab0-p2_14','ko_tab0-p2_19','ko_tab0-p2_20','ko_tab0-p2_22','ko_tab0-p2_28','ko_tab0-p2_29','ko_tab0-p2_32','ko_tab0-p2_33','ko_tab0-p2_34','ko_tab0-p2_40','ko_tab0-p2_41','ko_tab0-p2_42','ko_tab0-p2_46','en_tab6-p1_10','en_tab6-p1_15','en_tab6-p1_22','en_tab6-p1_3','en_tab6-p1_6','en_tab6-p1_9','ko_tab6-p1_3','ko_tab6-p1_39','ko_tab6-p1_6'];
  var bar=document.createElement('div'); bar.className='ed-bar';
  bar.innerHTML='<span class="fmt"><button type="button" data-f="blk" title="검정 글씨(색 빼기)" style="color:var(--ink);font-weight:700">검정</button><button type="button" data-f="hl" data-k="Alt+1" title="핵심어(파랑)" style="color:#0b57d0;font-weight:700">파랑</button><button type="button" data-f="kw" data-k="Alt+2" title="부정어(빨강)" style="color:#c8371e;font-weight:700">빨강</button><button type="button" data-f="b" data-k="Alt+3" style="font-weight:800">굵게</button><button type="button" data-f="eg" data-k="Alt+4" title="윗첨자로 올리기(영어 병기) — 다시 누르면 풀림">x²</button><button type="button" data-f="nosup" title="윗첨자를 일반 글자로 내리기">일반 문자</button><button type="button" data-f="up" data-k="Alt+5">크게</button><button type="button" data-f="dn" data-k="Alt+6">작게</button><button type="button" data-f="mn" data-k="Alt+M" title="여백 손글씨 메모로" style="font-style:italic">메모</button><button type="button" data-f="plain" data-k="Alt+0" title="서식 지우기">지우기</button><button type="button" data-f="tri" title="세모 넣기 (Alt+T)">△</button><button type="button" data-f="circ" title="원문자 넣기 (Alt+N)">①…</button><span class="circs" hidden>①②③④⑤⑥⑦⑧⑨⑩</span></span><span class="st"></span><span class="hint" style="opacity:.7">Tab 하위 불릿 · Shift+Tab 상위 불릿 · Alt+1 파랑 · Alt+2 빨강 · Alt+4 위첨자 · Alt+M 메모 · Alt+T 세모 · Alt+N 원문자</span><button type="button" data-a="log">편집 기록</button><button type="button" data-a="undo">이 줄 되돌리기</button><button type="button" data-a="done">편집 끝 (Esc)</button>';
  document.body.append(bar);
  var st=bar.querySelector('.st');
  var KEEP={STRONG:1,B:1,EM:1,I:1,SUP:1,BR:1,SPAN:1};
  function clean(el){
    var c=el.cloneNode(true);
    c.querySelectorAll('svg,.gx-pop,button').forEach(function(x){x.remove()});
    (function walk(n){ [].slice.call(n.children).forEach(function(ch){ walk(ch);
      var keep=KEEP[ch.tagName] && (ch.tagName!=='SPAN' || /\b(mn|cl|tri|fz-up|fz-dn)\b/.test(ch.className)) && (ch.tagName!=='SUP' || /\beg\b/.test(ch.className));
      if(!keep){ ch.replaceWith.apply(ch,[].slice.call(ch.childNodes)); return; }
      [].slice.call(ch.attributes).forEach(function(a){ if(a.name!=='class') ch.removeAttribute(a.name); });
      if(ch.tagName==='STRONG') ch.className=(ch.className.match(/\b(hl|neg|lng|kw)\b/g)||[]).join(' ');
      if(ch.tagName==='SPAN') ch.className=(ch.className.match(/\b(mn|cl|tri|fz-up|fz-dn)\b/g)||[]).join(' ');
      /* 원문자 표지 안으로 글자가 들어가면(표지 앞에서 입력) 표지만 남기고 나머지는 밖으로 */
      if(ch.tagName==='SPAN'&&/\bcl\b/.test(ch.className)&&!/^\s*[①-⑳]?:?\s*$/.test(ch.textContent)){ var mk=/[①-⑳]/.exec(ch.textContent); var html=ch.innerHTML; if(mk){ var i=html.lastIndexOf(mk[0]); var pre=html.slice(0,i), post=html.slice(i+1); var t=document.createElement('template'); t.innerHTML=pre+'<span class="cl">'+mk[0]+'</span>'+post; ch.replaceWith(t.content); } else ch.replaceWith.apply(ch,[].slice.call(ch.childNodes)); }
    }); })(c);
    return c.innerHTML.replace(/​/g,'');
  }
  function targets(){
    var out=[], kr=document.body.classList.contains('kr');
    if(!window.SQE) return out;
    SQE.secs.forEach(function(s){ (s.items||[]).forEach(function(it,i){
      var el=it.el, t=kr?el.querySelector(':scope > .ko'):(el.querySelector(':scope > .en')||null);
      if(!t && !kr && !el.querySelector(':scope > ul,:scope > ol')) t=el;
      if(t) out.push({id:(kr?'ko':'en')+'_'+s.key+'_'+i, t:t});
    }); });
    return out;
  }
  /* 서식ㆍ따옴표ㆍ띄어쓰기만 달라진 원문은 같은 줄로 본다(본문 손질 뒤에도 편집본이 살아 있게) */
  function edNorm(h){ var d=document.createElement('div'); d.innerHTML=h||''; d.querySelectorAll('svg').forEach(function(z){z.remove()}); return d.textContent.replace(/[\s\u00a0\u200b“”"'‘’·ㆍ:]/g,''); }
  /* 손편집이 우선: 본문이 바뀌었어도 같은 줄로 보이면(글자 겹침 45% 이상) 손편집을 그대로 씀. 줄 번호가 밀려 전혀 다른 줄일 때만 건너뜀 */
  function edSim(a,b){ if(a===b) return 1; if(!a||!b) return 0; var g=function(t){ var m={}; for(var i=0;i<t.length-1;i++){ var k=t.substr(i,2); m[k]=(m[k]||0)+1; } return m; }, A=g(a), B=g(b), n=0, ta=0, tb=0, k; for(k in A){ ta+=A[k]; if(B[k]) n+=Math.min(A[k],B[k]); } for(k in B) tb+=B[k]; return ta+tb?2*n/(ta+tb):0; }
  function apply(){
    targets().forEach(function(x){ var e=EDITS[x.id]; if(e && x.t.dataset.applied!==e.at){ if(!x.t.dataset.applied && e.orig && clean(x.t)!==e.orig && edSim(edNorm(clean(x.t)),edNorm(e.orig))<0.45){ if(BAKED.indexOf(x.id)>=0){ delete EDITS[x.id]; try{localStorage.removeItem('sqe-ed-'+x.id)}catch(er){} if(db) db.doc('edits/'+x.id).delete().catch(function(){}); } return; } if(!x.t.dataset.orig) x.t.dataset.orig=clean(x.t); x.t.innerHTML=e.html; x.t.dataset.applied=e.at; } });
    if(window.mnLayout) setTimeout(mnLayout,50);
  }
  async function save(x){
    var html=clean(x.t);
    if(!x.t.dataset.orig) return;
    if(html===x.t.dataset.orig && !EDITS[x.id]){ return; }
    var v={orig:x.t.dataset.orig, html:html, at:new Date().toISOString(), lang:x.id.slice(0,2), key:x.id.slice(3).replace(/_\d+$/,''), i:+x.id.match(/_(\d+)$/)[1], text:x.t.textContent.trim().slice(0,400)};
    EDITS[x.id]=v; x.t.dataset.applied=v.at;
    try{ localStorage.setItem('sqe-ed-'+x.id, JSON.stringify(v)); }catch(e){}
    st.textContent='저장 중…';
    if(db){ try{ v.synced=1; await db.doc('edits/'+x.id).set(v); st.textContent='저장됨'; }catch(e){ st.textContent='이 기기에만 저장됨'; } }
    else st.textContent='이 기기에만 저장됨';
    if(!x.mirror){ QUEUE[x.id]={x:{id:x.id,t:x.t},v:v}; st.textContent='저장됨 · 다른 언어는 편집 끝낼 때 한 번에 맞춰요'; }
  }
  function toMd(el){ var c=el.cloneNode(true); c.querySelectorAll('svg,button').forEach(function(z){z.remove()});
    c.querySelectorAll('sup.eg').forEach(function(z){ z.replaceWith('⟦'+z.textContent+'⟧'); });
    c.querySelectorAll('.mn').forEach(function(z){ z.replaceWith('⟪'+z.textContent+'⟫'); });
    c.querySelectorAll('strong,b').forEach(function(z){ z.replaceWith('**'+z.textContent+'**'); });
    return c.textContent.replace(/\s+/g,' ').trim(); }
  function mdHtml(t){ var e=function(x){return x.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};
    return e(t).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/⟦(.+?)⟧/g,'<sup class="eg">$1</sup>').replace(/⟪(.+?)⟫/g,'<span class="mn">$1</span>'); }
  function otherOf(x){ var m=x.id.match(/^(ko|en)_(.+)_(\d+)$/); if(!m||!window.SQE) return null; var s=SQE.secs.find(function(q){return q.key===m[2]}); if(!s||!s.items[+m[3]]) return null;
    var el=s.items[+m[3]].el, lang=m[1]==='ko'?'en':'ko';
    var t= lang==='ko' ? el.querySelector(':scope > .ko') : (el.querySelector(':scope > .en') || (!el.querySelector(':scope > ul,:scope > ol') ? el : null));
    return t ? {id:lang+'_'+m[2]+'_'+m[3], t:t, lang:lang} : null; }
  var SM=null, QUEUE={};
  // 편집 끝: 화면은 바로 닫고, 다른 언어 맞추기ㆍ패턴 찾기는 뒤에서 조용히(동시에 4개씩)
  async function flush(){ var ids=Object.keys(QUEUE); if(!ids.length){ setTimeout(autoPatterns,0); return; }
    var jobs=ids.map(function(id){ var q=QUEUE[id]; delete QUEUE[id]; return q; }), k=0, done=0;
    async function worker(){ while(k<jobs.length){ var q=jobs[k++]; try{ await mirror(q.x,q.v); }catch(e){} done++; } }
    var ws=[]; for(var w=0;w<Math.min(4,jobs.length);w++) ws.push(worker());
    await Promise.all(ws); toast('다른 언어에도 '+done+'곳 맞췄어요'); autoPatterns(); }
  async function autoPatterns(){
    var fresh=Object.keys(EDITS).filter(function(id){ return !EDITS[id].analyzed && !EDITS[id].mirrored; });
    if(fresh.length<8) return;
    try{ if(!SM && window.claude && claude.use) SM=await claude.use('sample'); }catch(e){}
    if(!SM) return;
    var strip=function(h){var d=document.createElement('div');d.innerHTML=h||'';d.querySelectorAll('sup,.mn').forEach(function(x){x.remove()});return d.textContent.trim()};
    var all=Object.keys(EDITS).filter(function(id){return !EDITS[id].mirrored}).slice(-60).map(function(id){var v=EDITS[id];var a=strip(v.orig),b=strip(v.html),i=0;while(i<a.length&&a[i]===b[i])i++;var j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;var c=Math.max(0,i-12);return [a.slice(c,a.length-j+12),b.slice(c,b.length-j+12)]}).filter(function(z){return z[0]!==z[1]});
    st.textContent='고친 것들에서 패턴 찾는 중…';
    var prompt=['아래는 사용자가 영국 SQE1 공부 노트에서 직접 고친 부분들이다. 각 항목은 [고치기 전 조각, 고친 뒤 조각]이다.',
      '여러 곳에 반복해서 나타나는 수정 습관ㆍ규칙(용어 선택, 표기, 강조, 문장 구조, 영어 병기, 괄호, 라벨 등)을 찾아라. 한 번만 있는 단순 오타 수정은 빼라.',
      '각 패턴마다 title(짧은 규칙 한 줄), desc(무엇을 어떻게 바꾸는지), examples(실제 예 1~3개, "전 → 후")를 써라.',
      '출력: [{"title":"","desc":"","examples":[""]}] JSON 배열만. 최대 8개. 없으면 [].', JSON.stringify(all)].join('\n');
    try{ var arr=await SM.json(prompt); if(!Array.isArray(arr)) return; var n=0;
      for(var i=0;i<arr.length;i++){ var p=arr[i]; if(!p||!p.title) continue; var id='p'+Math.abs([].reduce.call(p.title,function(h,c){return (h*31+c.charCodeAt(0))|0},7)).toString(36);
        var v={title:p.title,desc:p.desc||'',examples:p.examples||[],apply:false,remember:false,status:'pending',at:new Date().toISOString()};
        try{ if(localStorage.getItem('sqe-pat-'+id)) continue; }catch(e){}
        if(db){ try{ var ex=await db.doc('patterns/'+id).get(); if(ex&&ex.exists) continue; await db.doc('patterns/'+id).set(v); }catch(e){ continue; } }
        try{ localStorage.setItem('sqe-pat-'+id,JSON.stringify(v)); }catch(e){} n++; }
      fresh.forEach(function(id){ EDITS[id].analyzed=1; try{localStorage.setItem('sqe-ed-'+id,JSON.stringify(EDITS[id]))}catch(e){} if(db) db.doc('edits/'+id).set(EDITS[id]).catch(function(){}); });
      if(n) st.textContent='새 패턴 '+n+'개 — 편집 기록에서 체크해 주세요';
    }catch(e){}
  }
  async function mirror(x, v){
    var o=otherOf(x); if(!o) return;
    try{ if(!SM && window.claude && claude.use) SM=await claude.use('sample'); }catch(e){ SM=null; }
    if(!SM){ return; }
    var src=x.id.slice(0,2)==='ko'?'한국어':'영어', dst=o.lang==='ko'?'한국어':'영어';
    var before=(function(){var d=document.createElement('div'); d.innerHTML=v.orig||''; return toMd(d)})(), after=toMd(x.t), other=toMd(o.t);
    if(before===after) return;
    var plain=function(z){ return z.replace(/\*\*|⟦[^⟧]*⟧|⟪[^⟫]*⟫/g,'').replace(/[\s.,;:·ㆍ'"“”‘’()\[\]-]/g,''); };
    if(plain(before)===plain(after)) return;
    var p=['너는 영국 SQE1 공부 노트의 '+src+'ㆍ'+dst+' 대응 문장을 맞추는 편집자다.',
      '사용자가 '+src+' 문장을 고쳤다. 같은 내용이 되도록 '+dst+' 문장을 최소한으로 고쳐라. 고친 부분과 관계없는 곳은 그대로 둔다.',
      '표기 규칙: **굵게**, ⟦영어 병기⟧(한국어 문장에서 용어 바로 뒤), ⟪여백 손글씨 메모⟫ 표시를 그대로 지키고 대응시킨다. 한국어는 "~다"체, 짧게.',
      '고치기 전 '+src+': '+before, '고친 뒤 '+src+': '+after, '지금 '+dst+': '+other,
      '출력: {"text": "고친 '+dst+' 문장"} JSON 하나만.'].join('\n');
    try{ var r=await SM.json(p); var nt=r&&r.text; if(typeof nt!=='string'||!nt.trim()) throw 0; if(dst==='영어'&&/[가-힣]{2}/.test(nt.replace(/⟪[^⟫]*⟫/g,''))) throw 0; /* 번역 대신 안내문이 오면 버림 */
      var keep=o.t.dataset.orig || (function(){ var d=o.t.cloneNode(true); return clean(d); })(); if(!o.t.dataset.orig) o.t.dataset.orig=clean(o.t);
      o.t.innerHTML=mdHtml(nt.trim()); await save({id:o.id, t:o.t, mirror:true});
      if(EDITS[o.id]) EDITS[o.id].mirrored=1;
    }catch(e){ }
  }
  function setOn(v){
    if(!v && on && typeof sendBatch==='function') sendBatch();
    on=v; document.body.classList.toggle('editing',on);
    if(!on) document.querySelectorAll('.pane .edmv').forEach(function(z){ z.removeAttribute('contenteditable'); z.removeAttribute('data-ed'); });
    else document.querySelectorAll('.pane .edmv').forEach(function(z,i){ z.setAttribute('contenteditable','true'); z.setAttribute('data-ed','mv_'+i+'_'+Date.now()); });
    targets().forEach(function(x){
      if(on){ x.t.setAttribute('contenteditable','true'); x.t.setAttribute('data-ed',x.id); x.t.spellcheck=false; if(!x.t.dataset.orig) x.t.dataset.orig=clean(x.t); }
      else { x.t.removeAttribute('contenteditable'); x.t.removeAttribute('data-ed'); }
    });
    if(!on) flush();
    if(btn) btn.textContent=on?'편집 끝':'편집'; var fb=document.querySelector('.fab [data-f="edit"]'); if(fb) fb.textContent=on?'편집 끝':'편집';
    st.textContent='';
  }
  function cur(){ var a=document.activeElement; return a&&a.dataset&&a.dataset.ed?{id:a.dataset.ed,t:a}:null; }
  document.addEventListener('focusout',function(e){ var t=e.target; if(on&&t.dataset&&t.dataset.ed) save({id:t.dataset.ed,t:t}); },true);
  document.addEventListener('keydown',function(e){ var t=e.target; if(!on||!t.dataset||!t.dataset.ed) return;
    if(e.key==='Enter'){ var sl=getSelection(), an=sl.anchorNode; an=an&&(an.nodeType===3?an.parentElement:an); if(an&&an.closest&&an.closest('.mn')) return; }
    if(e.key==='Enter'&&e.shiftKey){ e.preventDefault(); document.execCommand('insertLineBreak'); }
    else if(e.key==='Enter'&&!e.isComposing&&!t.closest('li')){ e.preventDefault(); document.execCommand('insertLineBreak'); }
  },true);
  document.addEventListener('keydown',function(e){ if(on && e.key==='Escape'){ e.preventDefault(); var a=document.activeElement; if(a&&a.dataset&&a.dataset.ed) a.blur(); setOn(false); } },true);
  document.addEventListener('click',function(e){ if(!on) return; var t=e.target.closest&&e.target.closest('[data-ed]'); if(t){ e.stopPropagation(); } },true);
  // 잘라내기ㆍ복사ㆍ붙여넣기: 굵게ㆍ빨간 부정어ㆍ영문 병기 같은 노트 서식을 그대로 옮김(바깥 글의 글꼴ㆍ색은 지움)
  function selHtml(){ var s=getSelection(); if(!s.rangeCount||s.isCollapsed) return ''; var d=document.createElement('div'); d.append(s.getRangeAt(0).cloneContents()); return clean(d); }
  function inEd(e){ var n=e.target; n=n&&(n.nodeType===3?n.parentElement:n); return on&&n&&n.closest&&n.closest('[data-ed]'); }
  ['copy','cut'].forEach(function(ev){ document.addEventListener(ev,function(e){ if(!inEd(e)||!e.clipboardData) return; var h=selHtml(); if(!h) return; e.preventDefault(); e.clipboardData.setData('text/html',h); e.clipboardData.setData('text/plain',getSelection().toString()); if(ev==='cut') document.execCommand('delete'); },true); });
  /* 원문자ㆍ세모 표지 안에 커서가 들어가 있으면 표지 바로 뒤로 옮김(표지 안에 글자가 섞이지 않게) */
  window.__edFixCaret=function(ed){ var s=getSelection(); if(!s.rangeCount||!s.isCollapsed) return; var n=s.anchorNode; n=n&&(n.nodeType===3?n.parentElement:n); var m=n&&n.closest&&n.closest('.ein,.cl,.tri,.hn'); if(!m||!ed.contains(m)) return; m=m.closest('.ein')||m; var nx=m.nextSibling; if(!nx||nx.nodeType!==3){ nx=document.createTextNode('\u200b'); m.after(nx); } var r=document.createRange(); r.setStart(nx,nx.data.charAt(0)==='\u200b'?1:0); r.collapse(true); s.removeAllRanges(); s.addRange(r); };
  /* 표지(①ㆍ△) 안으로 글자가 들어갔으면 표지 뒤로 빼고 커서도 그 글자 끝에 둠(한글 입력이 끝난 뒤에만) */
  function fixMarks(ed){ var s=getSelection(); [].slice.call(ed.querySelectorAll('.ein, .cl:not(.ein .cl), .tri:not(.ein .tri)')).forEach(function(m){
      var tx=m.textContent, mk=/[①-⑳△]/.exec(tx); if(!mk) return; var pre=tx.slice(0,mk.index).replace(/​/g,''), post=tx.slice(mk.index+1).replace(/​/g,''); if(!pre&&!post) return;
      var caretIn=s.rangeCount&&m.contains(s.anchorNode); var inner=m.querySelector('.cl,.tri'); if(inner){ inner.textContent=mk[0]; m.textContent=''; m.append(inner); } else m.textContent=mk[0];
      var txt=(post+pre).replace(/^ /,' '); var nx=m.nextSibling; var node;
      if(nx&&nx.nodeType===3){ nx.data=txt+nx.data; node=nx; } else { node=document.createTextNode(txt); m.after(node); }
      if(caretIn){ var r=document.createRange(); r.setStart(node,txt.length); r.collapse(true); s.removeAllRanges(); s.addRange(r); } }); }
  var compOn=false; document.addEventListener('compositionstart',function(){ compOn=true; },true);
  document.addEventListener('compositionend',function(e){ compOn=false; var t=e.target.closest&&e.target.closest('[data-ed]'); if(on&&t) setTimeout(function(){ fixMarks(t); },0); },true);
  document.addEventListener('input',function(e){ if(!on||compOn||e.isComposing) return; var t=e.target.closest&&e.target.closest('[data-ed]'); if(t) fixMarks(t); },true);
  document.addEventListener('selectionchange',function(){ if(!on) return; var a=document.activeElement; if(a&&a.dataset&&a.dataset.ed) window.__edFixCaret(a); });
  document.addEventListener('keydown',function(e){ if(!on||e.ctrlKey||e.metaKey||e.altKey) return; var a=document.activeElement; if(a&&a.dataset&&a.dataset.ed&&(e.key.length===1||e.key==='Process')) window.__edFixCaret(a); },true);
  document.addEventListener('paste',function(e){ if(!inEd(e)) return; e.preventDefault(); window.__edFixCaret(inEd(e)); if(window.__edSnap) __edSnap(inEd(e)); var cd=e.clipboardData||window.clipboardData; var h=cd.getData('text/html'); if(h){ h=h.replace(/^[\s\S]*<!--StartFragment-->|<!--EndFragment-->[\s\S]*$/g,''); var d=new DOMParser().parseFromString('<body>'+h,'text/html').body; d.querySelectorAll('style,script,meta,link,title').forEach(function(x){x.remove()}); d.querySelectorAll('p,div,li,tr,h1,h2,h3,h4').forEach(function(x){ if(x.nextSibling) x.after(document.createTextNode(' ')); }); var c=clean(d).replace(/\s+/g,' ').trim(); if(c){ document.execCommand('insertHTML',false,c); return; } } document.execCommand('insertText',false,cd.getData('text/plain')); },true);
  bar.addEventListener('mousedown',function(e){ e.preventDefault(); });
  function insertAtCaret(node){ var sel=getSelection(); if(!sel.rangeCount) return false; var rg=sel.getRangeAt(0), host=rg.commonAncestorContainer; host=host.nodeType===3?host.parentElement:host; var ed=host&&host.closest('[data-ed]'); if(!ed){ st.textContent='넣을 자리를 먼저 누르세요'; return false; }
    if(window.__edSnap) __edSnap(ed); rg.deleteContents(); var sp=document.createTextNode(' '); rg.insertNode(sp); rg.insertNode(node); var r2=document.createRange(); r2.setStartAfter(sp); r2.collapse(true); sel.removeAllRanges(); sel.addRange(r2); save({id:ed.dataset.ed,t:ed}); return true; }
  function insTri(){ var e=document.createElement('span'); e.className='tri'; e.textContent='△'; insertAtCaret(e); }
  function insCirc(ch){ var e=document.createElement('span'); e.className='cl'; e.textContent=ch; insertAtCaret(e); }
  /* 워드처럼: 같은 종류 서식은 겹치지 않고 바뀌며(파랑→빨강), 이미 그 서식이면 다시 누를 때 풀림 */
  var FAM={
    color:function(x){ return x.tagName==='STRONG'&&/\b(hl|kw|blk|neg)\b/.test(x.className); },
    b:function(x){ return x.tagName==='STRONG'&&!/\b(hl|kw|blk|neg)\b/.test(x.className); },
    eg:function(x){ return x.tagName==='SUP'&&/\beg\b/.test(x.className); },
    size:function(x){ return x.tagName==='SPAN'&&/\bfz-(up|dn)\b/.test(x.className); },
    mn:function(x){ return x.tagName==='SPAN'&&/\bmn\b/.test(x.className); },
    any:function(x){ return FAM.color(x)||FAM.b(x)||FAM.eg(x)||FAM.size(x)||FAM.mn(x)||x.tagName==='B'||x.tagName==='EM'||x.tagName==='I'||x.tagName==='MARK'&&!/\bhlq\b/.test(x.className); }
  };
  var KT={hl:function(x){return x.tagName==='STRONG'&&/\bhl\b/.test(x.className)}, kw:function(x){return x.tagName==='STRONG'&&/\b(kw|neg)\b/.test(x.className)}, blk:function(x){return x.tagName==='STRONG'&&/\bblk\b/.test(x.className)}, b:FAM.b, eg:FAM.eg, up:function(x){return x.tagName==='SPAN'&&/\bfz-up\b/.test(x.className)}, dn:function(x){return x.tagName==='SPAN'&&/\bfz-dn\b/.test(x.className)}, mn:FAM.mn};
  var KF={hl:'color',kw:'color',blk:'color',b:'b',eg:'eg',nosup:'eg',up:'size',dn:'size',mn:'mn',plain:'any'};
  function upTo(n,ed,test){ n=n&&(n.nodeType===3?n.parentElement:n); for(var x=n;x&&x!==ed;x=x.parentElement){ if(test(x)) return x; } return null; }
  function allIn(rg,ed,test){ var w=document.createTreeWalker(rg.commonAncestorContainer.nodeType===3?rg.commonAncestorContainer.parentNode:rg.commonAncestorContainer,4), n, any=false;
    while(n=w.nextNode()){ if(!rg.intersectsNode(n)) continue; var t=n.data; if(n===rg.startContainer) t=t.slice(rg.startOffset); if(n===rg.endContainer) t=t.slice(0,rg.endOffset-(n===rg.startContainer?rg.startOffset:0)); if(!t.replace(/[\s​]/g,'')) continue; any=true; if(!upTo(n,ed,test)) return false; } return any; }
  function liftOut(rg,ed,test){
    for(var g=0;g<12;g++){ var a=upTo(rg.commonAncestorContainer,ed,test); if(!a) return rg;
      var pre=document.createRange(); pre.setStart(a,0); pre.setEnd(rg.startContainer,rg.startOffset);
      var post=document.createRange(); post.setStart(rg.endContainer,rg.endOffset); post.setEnd(a,a.childNodes.length);
      var pf=pre.extractContents(), qf=post.extractContents(), has=function(f){ return f.textContent.replace(/​/g,'').length>0; };
      var mid=[].slice.call(a.childNodes); if(!mid.length){ a.remove(); return null; }
      if(has(qf)){ var c2=a.cloneNode(false); c2.append(qf); a.after(c2); }
      if(has(pf)){ var c1=a.cloneNode(false); c1.append(pf); a.before(c1); }
      a.replaceWith.apply(a,mid); rg=document.createRange(); rg.setStartBefore(mid[0]); rg.setEndAfter(mid[mid.length-1]); }
    return rg; }
  function unwrapIn(root,test){ [].slice.call(root.querySelectorAll('*')).reverse().forEach(function(x){ if(test(x)) x.replaceWith.apply(x,[].slice.call(x.childNodes)); }); }
  function fmt(kind){
    if(kind==='tri'){ insTri(); return; }
    if(kind==='circ'){ var c=bar.querySelector('.circs'); c.hidden=!c.hidden; return; }
    var sel=getSelection(); if(!sel.rangeCount) { st.textContent='꾸밀 글자를 먼저 드래그하세요'; return; }
    var rg=sel.getRangeAt(0), host=rg.commonAncestorContainer; host=host.nodeType===3?host.parentElement:host; var ed=host&&host.closest('[data-ed]');
    if(!ed||rg.collapsed){ st.textContent='꾸밀 글자를 먼저 드래그하세요'; return; }
    if(window.__edSnap) __edSnap(ed);
    var fam=FAM[KF[kind]], off=kind!=='plain'&&kind!=='nosup'&&allIn(rg,ed,KT[kind]);
    rg=liftOut(rg,ed,fam); if(!rg) return;
    var frag=rg.extractContents(); var tmp=document.createElement('div'); tmp.append(frag); unwrapIn(tmp,fam);
    var nodes=[].slice.call(tmp.childNodes), el=null;
    if(kind==='eg'&&!off){ var tt=tmp.textContent.trim(); if(/^[(（].*[)）]$/.test(tt)){ var tw=document.createTreeWalker(tmp,4),a=null,z=null,n0; while(n0=tw.nextNode()){ if(n0.data.trim()){ if(!a) a=n0; z=n0; } } if(a){ a.data=a.data.replace(/^(\s*)[(（]/,'$1'); } if(z){ z.data=z.data.replace(/[)）](\s*)$/,'$1'); } nodes=[].slice.call(tmp.childNodes); } }
    if(kind!=='plain'&&kind!=='nosup'&&!off){
      el = kind==='eg' ? document.createElement('sup') : (kind==='up'||kind==='dn'||kind==='mn') ? document.createElement('span') : document.createElement('strong');
      el.className={blk:'blk',hl:'hl',kw:'kw',eg:'eg',up:'fz-up',dn:'fz-dn',mn:'mn',b:''}[kind]; if(!el.className) el.removeAttribute('class');
      el.append.apply(el,nodes); nodes=[el]; }
    var fr=document.createDocumentFragment(); nodes.forEach(function(n){ fr.append(n); }); rg.insertNode(fr);
    [].slice.call(ed.querySelectorAll('strong,sup,span.mn,span.fz-up,span.fz-dn')).forEach(function(x){ if(!x.textContent&&!x.querySelector('br,img')) x.remove(); });
    sel.removeAllRanges(); if(nodes.length){ var r2=document.createRange(); r2.setStartBefore(nodes[0]); r2.setEndAfter(nodes[nodes.length-1]); sel.addRange(r2); }
    st.textContent=off?'서식을 풀었어요':'';
    save({id:ed.dataset.ed, t:ed});
  }
  bar.addEventListener('click',function(e){ var f=e.target.dataset&&e.target.dataset.f; if(f) fmt(f); var c=e.target.dataset&&e.target.dataset.c; if(c){ insCirc(c); bar.querySelector('.circs').hidden=true; } });
  (function(){ var c=bar.querySelector('.circs'); var t=c.textContent; c.textContent=''; [].forEach.call(t,function(ch){ var b=document.createElement('button'); b.type='button'; b.dataset.c=ch; b.textContent=ch; c.append(b); }); })();
  // 단축키ㆍ줄 이동ㆍ자동 저장
  var KEYS={'1':'hl','2':'kw','3':'b','4':'eg','5':'up','6':'dn','m':'mn','0':'plain','t':'tri','n':'circ'};
  document.addEventListener('keydown',function(e){ if(!on) return; var t=e.target; if(!t.dataset||!t.dataset.ed) return;
    if(e.altKey && KEYS[e.key.toLowerCase()]){ e.preventDefault(); fmt(KEYS[e.key.toLowerCase()]); return; }
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==='b'||e.key==='B')){ e.preventDefault(); fmt('b'); return; }
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==='i'||e.key==='I'||e.key==='u'||e.key==='U')){ e.preventDefault(); return; }
    if(e.key==='Tab'&&t.closest('li')&&window.__liShift){ e.preventDefault(); window.__liShift(t, e.shiftKey?-1:1); if(window.mnLayout) setTimeout(mnLayout,80); return; }
    if(e.key==='Tab'){ e.preventDefault(); var all=[].slice.call(document.querySelectorAll('[data-ed]')).filter(function(x){return x.offsetParent}); var i=all.indexOf(t), nx=all[i+(e.shiftKey?-1:1)]; if(nx){ t.blur(); nx.focus(); var r=document.createRange(); r.selectNodeContents(nx); r.collapse(false); var sl=getSelection(); sl.removeAllRanges(); sl.addRange(r); nx.scrollIntoView({block:'nearest'}); } }
  },true);
  var autoT; document.addEventListener('input',function(e){ var t=e.target; if(!on||!t.dataset||!t.dataset.ed) return; t.classList.add('ed-dirty'); clearTimeout(autoT); var eid=t.dataset.ed; autoT=setTimeout(function(){ t.classList.remove('ed-dirty'); if(eid) save({id:eid,t:t}); },1500); },true);
  bar.addEventListener('click',async function(e){ var a=e.target.dataset&&e.target.dataset.a; if(!a) return;
    if(a==='done') setOn(false);
    if(a==='log'&&window.SQSET&&SQSET.openLog) SQSET.openLog();
    if(a==='undo'){ var x=cur()||window.__edLast; if(!x) { st.textContent='되돌릴 줄을 먼저 누르세요'; return; }
      delete EDITS[x.id]; try{localStorage.removeItem('sqe-ed-'+x.id)}catch(err){}
      if(db){ try{ await db.doc('edits/'+x.id).delete(); }catch(err){} }
      st.textContent='새로고침하면 원래대로 돌아가요'; } });
  document.addEventListener('focusin',function(e){ var t=e.target; if(t.dataset&&t.dataset.ed) window.__edLast={id:t.dataset.ed,t:t}; },true);
  var btn=null;
  function addButtons(){
    if(!window.SQS){ setTimeout(addButtons,300); return; }
    try{ var n=SQS.tb('편집',function(){ setOn(!on); }); btn=n.parentElement; btn.firstChild.nodeValue='편집'; }catch(e){}
    try{ var be=SQS.bbtn('study','편집',function(){ setOn(!on); }).parentElement; var sv2=be.querySelector('svg'); if(sv2) sv2.outerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 3.5l3 3L7 16H4v-3z"/><path d="M11.5 5.5l3 3"/></svg>'; }catch(e){}
  }
  addButtons();
  // load local first, then shared
  /* 입력 도중 잘린 채 저장된 편집(2026-12-09): 이 시각의 저장본은 지우고 원문으로 */
  var REVOKE={'ko_tab6-p1_63':'2026-12-08T16:59:03.676Z','en_tab6-p1_63':'2026-12-08T16:59:05.691Z','ko_tab0-p2_89':'2026-12-08T16:55:46.071Z'};
  try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('sqe-ed-')===0){ var v=JSON.parse(localStorage.getItem(k)); EDITS[k.slice(7)]=v; } } }catch(e){}
  Object.keys(REVOKE).forEach(function(id){ if(EDITS[id]&&EDITS[id].at<=REVOKE[id]){ delete EDITS[id]; try{localStorage.removeItem('sqe-ed-'+id)}catch(e){} } });
  (async function(){
    try{ if(window.claude&&claude.use) db=await claude.use('db'); }catch(e){ db=null; }
    if(db){ try{ var qs=await db.collection('edits').get(); var docs=qs.docs||[]; if(!docs.length&&qs.forEach){ qs.forEach(function(d){docs.push(d)}) }
      docs.forEach(function(d){ var v=d.data?d.data():d; var id=d.id||(v.lang+'_'+v.key+'_'+v.i); if(REVOKE[id]&&v&&v.at<=REVOKE[id]) return; if(v&&v.html&&(!EDITS[id]||EDITS[id].at<=v.at)) EDITS[id]=v; }); }catch(e){} }
    apply();
    if(db){ Object.keys(EDITS).forEach(function(id){ var v=EDITS[id]; if(v && !v.synced){ v.synced=1; db.doc('edits/'+id).set(v).catch(function(){}); } }); }
  })();
  var tm, lastCls=''; new MutationObserver(function(){ var c=document.body.classList.contains('kr')?'kr':'en'; if(c===lastCls) return; lastCls=c; clearTimeout(tm); tm=setTimeout(function(){ apply(); if(on) setOn(true); },200); }).observe(document.body,{attributes:true,attributeFilter:['class']});
  setTimeout(apply,1500); setTimeout(apply,4000);
  // 말로 고치기 (바이브 편집): 고칠 줄을 누르고 → 아래 입력창에 원하는 걸 말하면 Claude가 고친 안을 보여 주고, 적용을 누르면 반영
  var VB=document.createElement('div'); VB.className='vi-bar';
  VB.innerHTML='<span class="vi-ic">✦</span><input type="text" enterkeyhint="send" autocomplete="off" placeholder="Claude에게 — 줄을 누르고 고칠 점을 적어 보내요 (예: 요건을 ①②로 나누고 영어 병기)"><button type="button" class="vi-go">보내기</button>';
  document.body.append(VB);
  var VC=document.createElement('div'); VC.className='vi-card'; VC.hidden=true; document.body.append(VC);
  var vIn=VB.querySelector('input'), vGo=VB.querySelector('.vi-go'), vSel='', vTgt=null, vBusy=null, vProp=null, vHist=[];
  document.addEventListener('selectionchange',function(){ if(!on) return; var s=getSelection(); if(!s.rangeCount||s.isCollapsed) return; var n=s.anchorNode; n=n&&(n.nodeType===3?n.parentElement:n); var ed=n&&n.closest&&n.closest('[data-ed]'); if(ed) vSel=s.toString().trim(); });
  document.addEventListener('focusin',function(e){ var t=e.target; if(t.dataset&&t.dataset.ed){ if(!vTgt||vTgt.t!==t) vSel=''; markT({id:t.dataset.ed,t:t}); } },true);
  function markT(x){ if(vTgt&&vTgt.t!==x.t) vTgt.t.classList.remove('vi-tgt'); vTgt=x; x.t.classList.add('vi-tgt'); VB.classList.add('armed'); vIn.placeholder=vSel?'고른 부분, Claude에게 어떻게 고쳐 달랄까요?':'이 줄, Claude에게 어떻게 고쳐 달랄까요?'; }
  function safeHtml(h){ var d=new DOMParser().parseFromString('<body>'+String(h||''),'text/html').body; return clean(d); }
  function secTitle(t){ var a=t.closest('article,section,.pane'); var h=a&&a.querySelector('h2,h3'); return h?h.textContent.replace(/\s+/g,' ').trim().slice(0,80):''; }
  function nb(t,dir){ var li=t.closest('li'); var s=li&&(dir<0?li.previousElementSibling:li.nextElementSibling); if(!s) return ''; var k=document.body.classList.contains('kr')?s.querySelector(':scope > .ko'):s; return k?k.textContent.replace(/\s+/g,' ').trim().slice(0,200):''; }
  function closeCard(){ VC.hidden=true; VC.innerHTML=''; vProp=null; }
  // 고치기 칸 = Claude에게 보내는 메시지(이 줄에 댓글로 달리고, 답도 그 댓글에 옴). 보낼 수 없는 화면에서만 그 자리에서 바로 고친다.
  var CM=null;
  function toast(t){ var d=document.createElement('div'); d.className='set-toast'; d.textContent=t; document.body.append(d); setTimeout(function(){d.remove()},3200); }
  async function toClaude(el,q,sel,raw){
    if(!CM){ try{ if(window.claude&&claude.use) CM=await claude.use('comments'); }catch(e){ CM=null; } }
    if(!CM||!CM.sendToClaude) return false;
    if(CAN!=='available'){ try{ CAN=await CM.canSendToClaude(); }catch(e){} if(CAN!=='available') return false; }
    var host=(el.closest&&el.closest('li,p,h2,h3,h4'))||el, text=raw?q:q+(sel?'\n\n(고른 부분: "'+sel.slice(0,300)+'")':'');
    try{ var an=await CM.anchorFor(host); await CM.sendToClaude({anchor:an,text:text}); toast('Claude에게 보냈어요 — 답은 이 줄 댓글에 달려요'); return true; }
    catch(e){ var c=e&&e.code;
      if(c==='rate_limited'){ toast('잠시 뒤에 다시 보내 주세요'); return true; }
      // 권한 창이 안 뜨거나 막히면: 댓글 창을 그 줄에 열고, 적은 글은 클립보드에 넣어 둔다
      if(c==='consent_required'||c==='forbidden'||c==='claude_unavailable'||c==='unavailable'||c==='upstream_error'){
        try{ navigator.clipboard&&navigator.clipboard.writeText(text).catch(function(){}); }catch(x){}
        var op=null; try{ op=await CM.openComposer({element:host}); }catch(x){}
        toast(op&&op.opened?'댓글 창을 열었어요 — 붙여넣기(Ctrl+V) 후 「Claude에게 보내기」를 눌러 주세요':'보내지 못했어요 — 적은 글은 복사해 뒀어요');
        return true; }
      return false; }
  }
  // 편집 모드에서는 바로 보내지 않고 모아 두었다가 편집을 끝낼 때 한 번에 보낸다
  var PEND=[];
  // 줄 옮기기ㆍ불릿 올리기/내리기ㆍ고른 부분 하위로 — Claude에게 보내지 않고 워드프로세서처럼 바로 바꾸고 저장한다
  (function(){ var fb=bar.querySelector('.fmt'); if(!fb) return;
    var SOPS=[]; try{ SOPS=JSON.parse(localStorage.getItem('sqe-struct')||'[]'); }catch(e){}
    /* 번호표가 빠진 채 만들어졌던 새 불릿(2026-12-08 버그) 기록은 무시: 내용은 본문에 되살려 넣음 */
    var SREV={mxeyfiyl248l:1,mxey1j43gi5b:1,mxexwywkyadh:1,mxexwz0zs5wa:1,mxeydhfedcwi:1,mxexxbmciwtq:1,mxeydyg9wshc:1}; SOPS=SOPS.filter(function(o){ return o&&!SREV[o.oid]&&o.id!=='mv:undefined'; });
    function persist(){ try{ localStorage.setItem('sqe-struct',JSON.stringify(SOPS)); }catch(e){} }
    function itemId(li){ if(!li) return null; if(li.dataset.sid) return 'mv:'+li.dataset.sid; if(!window.SQE) return null; for(var a=0;a<SQE.secs.length;a++){ var its=SQE.secs[a].items||[]; for(var b=0;b<its.length;b++){ if(its[b].el===li) return SQE.secs[a].key+'_'+b; } } return null; }
    function liOf(id){ if(!id) return null; if(id.indexOf('mv:')===0) return document.querySelector('li[data-sid="'+id.slice(3)+'"]'); var m=/^(.+)_(\d+)$/.exec(id); if(!m||!window.SQE) return null; var s0=SQE.secs.find(function(z){ return z.key===m[1]; }); var it=s0&&s0.items&&s0.items[+m[2]]; return it&&it.el&&it.el.tagName==='LI'?it.el:null; }
    function newOid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
    function rec(op){ op.oid=op.oid||newOid(); op.at=Date.now(); SOPS.push(op); persist(); if(db) db.doc('struct/'+op.oid).set(op).catch(function(){}); return op; }
    function cut(n){ var gone=[]; while(SOPS.length>n){ var o=SOPS.pop(); gone.push(o); if(db) db.doc('struct/'+o.oid).delete().catch(function(){}); } persist(); return gone; }
    function subUl(li,first){ var ul=li.querySelector(':scope > ul'); if(!ul){ ul=document.createElement('ul'); li.append(ul); } return ul; }
    function doOp(o){ var li=liOf(o.id); if(!li) return false;
      if(o.op==='in'){ var prev=li.previousElementSibling; if(!prev||prev.tagName!=='LI') return false; subUl(prev).append(li); }
      else if(o.op==='out'){ var pul=li.parentElement, pli=pul&&pul.closest('li'); if(!pli||!pli.closest('.pane')) return false;
        /* 워드처럼: 올린 줄 뒤에 있던 같은 단계 줄들은 올린 줄의 하위로 따라감(2026-12-09부터 기록된 동작만) */
        var ad=[]; if(o.v>=2){ var nx=li.nextElementSibling; while(nx){ var n2=nx.nextElementSibling; if(nx.tagName==='LI') ad.push(nx); nx=n2; } if(ad.length){ var su=subUl(li); ad.forEach(function(a){ su.append(a); }); } }
        li._adopt=ad; pli.after(li); }
      else if(o.op==='up'){ var a=li.previousElementSibling; if(!a||a.tagName!=='LI') return false; a.before(li); }
      else if(o.op==='down'){ var z=li.nextElementSibling; if(!z||z.tagName!=='LI') return false; z.after(li); }
      else if(o.op==='del'){ li.hidden=true; li.classList.add('ed-del'); }
      else if(o.op==='add'||o.op==='addb'){ if(document.querySelector('li[data-sid="'+o.oid+'"]')) return true; var al=document.createElement('li'); al.dataset.sid=o.oid; var as=mkMv(o); al.append(as); if(as._en) al.append(as._en); if(o.op==='addb') li.before(al); else li.after(al); if(on){ as.setAttribute('contenteditable','true'); as.setAttribute('data-ed','mv_'+o.oid); if(as._en){ as._en.setAttribute('contenteditable','true'); as._en.setAttribute('data-ed','mve_'+o.oid); } } }
      else if(o.op==='split'){ if(document.querySelector('li[data-sid="'+o.oid+'"]')) return true; var nl=document.createElement('li'); nl.dataset.sid=o.oid; var sp=mkMv(o); nl.append(sp); if(sp._en) nl.append(sp._en); subUl(li).prepend(nl); if(on){ sp.setAttribute('contenteditable','true'); sp.setAttribute('data-ed','mv_'+o.oid); if(sp._en){ sp._en.setAttribute('contenteditable','true'); sp._en.setAttribute('data-ed','mve_'+o.oid); } } }
      return true; }
    /* 손으로 만든 줄: 한국어(html)와 영어(en)를 따로 두고, 영어 모드에선 en을 보인다(2026-12-09). en이 없으면 두 모드 모두 html */
    function mkMv(o){ var sp=document.createElement('span'); sp.className='edmv'; sp.innerHTML=o.html||''; if(o.en){ sp.classList.add('ko'); var e=document.createElement('span'); e.className='edmv en'; e.innerHTML=o.en; sp._en=e; } return sp; }
    async function trStruct(o){ if(!o||!o.html||(o.en&&!o.enAuto)) return; try{ if(!SM && window.claude && claude.use) SM=await claude.use('sample'); }catch(e){ SM=null; } if(!SM) return;
      var d=document.createElement('div'); d.innerHTML=o.html; var src=toMd(d); if(!/[가-힣]/.test(src.replace(/⟦[^⟧]*⟧|⟪[^⟫]*⟫/g,''))) return;
      var p=['너는 영국 SQE1 공부 노트의 한국어 줄을 영어 본문 문체로 옮기는 편집자다. 시험 노트 영어로 짧고 정확하게.','표기: **굵게**는 대응 영어 낱말에 그대로. ⟦영어 병기⟧는 본문 영어에 녹이고 따로 쓰지 마라. ⟪메모⟫는 ⟪영어 메모⟫로.','한국어: '+src,'출력: {"text": "English line"} JSON 하나만.'].join('\n');
      try{ var r=await SM.json(p); var nt=r&&r.text; if(typeof nt!=='string'||!nt.trim()||/[가-힣]{2}/.test(nt)) return; o.en=mdHtml(nt.trim()); o.enAuto=1; o.eat=Date.now(); persist(); if(db) db.doc('struct/'+o.oid).set(o).catch(function(){});
        var li=document.querySelector('li[data-sid="'+o.oid+'"]'); var k=li&&li.querySelector(':scope > .edmv:not(.en)'); if(k){ var old=li.querySelector(':scope > .edmv.en'); if(old) old.innerHTML=o.en; else { k.classList.add('ko'); var e=document.createElement('span'); e.className='edmv en'; e.innerHTML=o.en; if(on){ e.setAttribute('contenteditable','true'); e.setAttribute('data-ed','mve_'+o.oid); } k.after(e); } } }catch(e){} }
    var TRT={};
    var replayed=false;
    function replay(){ if(replayed) return; if(!window.SQE||!SQE.secs||!SQE.secs.length){ setTimeout(replay,500); return; } replayed=true; SOPS.sort(function(a,b){ return a.at-b.at; }).forEach(function(o){ try{ doOp(o); }catch(e){} }); if(window.mnLayout) setTimeout(mnLayout,100); }
    (async function(){ var dbx=null; try{ if(window.claude&&claude.use) dbx=await claude.use('db'); }catch(e){}
      if(dbx){ try{ var qs=await dbx.collection('struct').get(); var docs=qs.docs||[]; if(!docs.length&&qs.forEach) qs.forEach(function(d){ docs.push(d); }); var have={}; SOPS.forEach(function(o){ have[o.oid]=1; }); docs.forEach(function(d){ var v=d.data?d.data():d; if(v&&(SREV[v.oid]||v.id==='mv:undefined')) return; if(v&&v.oid&&!have[v.oid]){ SOPS.push(v); have[v.oid]=1; } else if(v&&v.oid){ var lo=SOPS.find(function(z){ return z.oid===v.oid; }); if(lo){ if(v.v&&!lo.v) lo.v=v.v; if(v.html!=null&&(v.hat||0)>(lo.hat||0)){ lo.html=v.html; lo.hat=v.hat; } if(v.en!=null&&(v.eat||0)>(lo.eat||0)){ lo.en=v.en; lo.eat=v.eat; lo.enAuto=v.enAuto; } } } }); persist(); }catch(e){} }
      setTimeout(replay,900); })();
    // 서식 바뀐 split 줄의 글자도 저장
    var stT; document.addEventListener('input',function(e){ var t=e.target; if(!t||!t.classList||!t.classList.contains('edmv')) return; var li=t.closest('li[data-sid]'); if(!li) return; clearTimeout(stT); stT=setTimeout(function(){ var o=SOPS.find(function(z){ return z.oid===li.dataset.sid; }); if(o){ if(t.classList.contains('en')){ o.en=t.innerHTML; o.eat=Date.now(); o.enAuto=0; } else { o.html=t.innerHTML; o.hat=Date.now(); } persist(); if(db) db.doc('struct/'+o.oid).set(o).catch(function(){}); if(!t.classList.contains('en')){ clearTimeout(TRT[o.oid]); TRT[o.oid]=setTimeout(function(){ trStruct(o); },2500); } } },800); },true);
    function curLi(){ var sel=getSelection(); if(!sel.rangeCount) return null; var n=sel.getRangeAt(0).commonAncestorContainer; n=n.nodeType===3?n.parentElement:n; var ed=n&&n.closest&&n.closest('[data-ed]'); return ed?{ed:ed,li:ed.closest('li')}:null; }
    function run(op,ed,msgFail){ var li=ed&&ed.closest('li'); if(!li){ st.textContent='불릿 줄을 먼저 누르세요'; return false; } var id=itemId(li); if(!id){ st.textContent='이 줄은 옮길 수 없어요'; return false; }
      if(window.__edSnap) __edSnap(ed); var o={id:id,op:op,oid:newOid(),v:2}; if(!doOp(o)){ st.textContent=msgFail; return false; } rec(o); li.classList.add('ed-moved'); setTimeout(function(){ li.classList.remove('ed-moved'); },1200); st.textContent='옮겼어요 · 바로 저장됨'; try{ ed.focus(); }catch(x){} if(window.mnLayout) setTimeout(mnLayout,60); return true; }
    function shift(ed,dir){ return run(dir>0?'in':'out',ed,dir>0?'위에 같은 단계 불릿이 있어야 하위로 넣을 수 있어요':'이미 맨 위 단계예요'); }
    window.__liShift=shift;
    window.__edStruct={ itemId:itemId, op:function(op,li,html){ var id=itemId(li); if(!id) return null; var o={id:id,op:op,oid:newOid(),v:2}; if(html!=null) o.html=html; if(!doOp(o)) return null; rec(o); if(window.mnLayout) setTimeout(mnLayout,60); return o; } };
    window.__SQSTRUCT={len:function(){ return SOPS.length; }, cut:cut, ops:function(){ return SOPS; }, liOf:liOf,
      remove:function(oid){ var k=SOPS.findIndex(function(o){ return o.oid===oid; }); if(k<0) return false; SOPS.splice(k,1); persist(); if(db) db.doc('struct/'+oid).delete().catch(function(){}); return true; }};
    function btn(label,title,fn){ var b=document.createElement('button'); b.type='button'; b.textContent=label; b.title=title; b.addEventListener('click',fn); fb.append(b); return b; }
    btn('← 상위 불릿','이 불릿을 한 단계 위로 (Shift+Tab)',function(){ var c=curLi(); if(!c){ st.textContent='옮길 줄을 먼저 누르세요'; return; } shift(c.ed,-1); if(window.mnLayout) setTimeout(mnLayout,80); });
    btn('→ 하위 불릿','이 불릿을 바로 위 불릿의 하위로 (Tab)',function(){ var c=curLi(); if(!c){ st.textContent='옮길 줄을 먼저 누르세요'; return; } shift(c.ed,1); if(window.mnLayout) setTimeout(mnLayout,80); });
    btn('↳ 고른 부분만 하위로','드래그한 부분을 떼어 바로 아래 하위 불릿으로',function(){ var sel=getSelection(); if(!sel.rangeCount||sel.isCollapsed){ st.textContent='하위 불릿으로 내릴 부분을 먼저 드래그하세요'; return; }
      var c=curLi(); if(!c||!c.li){ st.textContent='불릿 줄 안에서 드래그하세요'; return; } var id=itemId(c.li); if(!id){ st.textContent='이 줄은 나눌 수 없어요'; return; }
      if(window.__edSnap) __edSnap(c.ed); var rg=sel.getRangeAt(0), frag=rg.extractContents(); var tmp=document.createElement('div'); tmp.append(frag); var html=tmp.innerHTML.trim(); if(!html) return;
      var o={id:id,op:'split',html:html}; rec(o); doOp(o); try{ save({id:c.ed.dataset.ed,t:c.ed}); }catch(x){}
      sel.removeAllRanges(); var nw=document.querySelector('li[data-sid="'+o.oid+'"] .edmv'); if(nw){ nw.focus(); var r=document.createRange(); r.selectNodeContents(nw); r.collapse(false); sel.addRange(r); }
      st.textContent='하위 불릿으로 나눴어요 · 바로 저장됨'; if(window.mnLayout) setTimeout(mnLayout,60); });
    btn('↑ 위로','이 불릿을 한 칸 위로',function(){ var c=curLi(); if(!c){ st.textContent='옮길 줄을 먼저 누르세요'; return; } run('up',c.ed,'맨 위 줄이에요'); });
    btn('↓ 아래로','이 불릿을 한 칸 아래로',function(){ var c=curLi(); if(!c){ st.textContent='옮길 줄을 먼저 누르세요'; return; } run('down',c.ed,'맨 아래 줄이에요'); });
  })();
  function paintPend(){ vGo.textContent=PEND.length?'모아 둠 '+PEND.length:'보내기'; st.textContent=PEND.length?'요청 '+PEND.length+'개 모아 둠 — 편집 끝낼 때 한꺼번에 보내요':''; }
  function sendBatch(){ if(!PEND.length) return; var L=PEND.slice(); PEND=[]; paintPend();
    var t='편집 모드에서 모아 보낸 요청 '+L.length+'개\n'; L.forEach(function(r,i){ var s='\n'+(i+1)+'. 줄: "'+r.line+'"\n   요청: '+r.q+(r.sel?'\n   고른 부분: "'+r.sel.slice(0,150)+'"':'')+'\n'; if((t+s).length<3600) t+=s; });
    toClaude(L[0].el,t,'',true).then(function(ok){ if(!ok){ PEND=L.concat(PEND); paintPend(); toast('보내지 못했어요 — 다음에 편집 끝낼 때 다시 보내요'); } }); }
  /* ===== 편집 개선: 모아 둔 요청 목록 · 한 단계 되돌리기 · 줄 옆 미니 도구 · 영어 원문 보기 · 반영 기록 ===== */
  (function(){
    // 1) 모아 둔 요청 목록
    var PL=document.createElement('div'); PL.className='pend-list'; PL.hidden=true; document.body.append(PL);
    PL.addEventListener('mousedown',function(e){ e.preventDefault(); });
    function placePL(){ var vbx=document.querySelector('.vi-bar'); var r=(vbx&&vbx.getClientRects().length?vbx:bar).getBoundingClientRect(); PL.style.bottom=(innerHeight-r.top+8)+'px'; }
    function renderPL(){ PL.innerHTML=''; if(!PEND.length){ PL.hidden=true; return; }
      var h=document.createElement('div'); h.className='pl-h'; h.textContent='모아 둔 요청 '+PEND.length+'개 · 편집 끝낼 때 한꺼번에 보내요'; PL.append(h);
      PEND.forEach(function(r,i){ var row=document.createElement('div'); row.className='pl-r';
        var tx=document.createElement('div'); tx.className='pl-t'; var a=document.createElement('b'); a.textContent=r.q; var c=document.createElement('span'); c.textContent=(r.line||'').slice(0,46)+((r.line||'').length>46?'…':''); tx.append(a,c);
        var x=document.createElement('button'); x.type='button'; x.textContent='✕'; x.title='이 요청 빼기';
        x.addEventListener('click',function(ev){ ev.stopPropagation(); PEND.splice(i,1); paintPend(); });
        row.append(tx,x); PL.append(row); }); placePL(); }
    var _pp=paintPend; paintPend=function(){ _pp(); if(PEND.length) st.textContent='요청 '+PEND.length+'개 모아 둠 · 눌러서 보기'; st.classList.toggle('has',!!PEND.length); if(!PL.hidden) renderPL(); };
    st.addEventListener('click',function(){ if(!PEND.length) return; PL.hidden=!PL.hidden; if(!PL.hidden) renderPL(); });
    document.addEventListener('click',function(e){ if(!PL.hidden && !PL.contains(e.target) && e.target!==st) PL.hidden=true; });

    // 2) 한 단계 되돌리기 (서식ㆍ줄 옮기기ㆍ글자 입력)
    var UND=[], lastSnap=0;
    function curEd(){ var s=getSelection(); if(s.rangeCount){ var n=s.getRangeAt(0).commonAncestorContainer; n=n.nodeType===3?n.parentElement:n; var e=n&&n.closest&&n.closest('[data-ed]'); if(e) return e; } var a=document.activeElement; return a&&a.dataset&&a.dataset.ed?a:null; }
    function boxOf(ed){ var li=ed.closest('li'); if(!li) return ed; var top=li; while(top.parentElement){ var up=top.parentElement.closest('li'); if(!up||!up.closest('.pane')) break; top=up; } return top.parentElement||ed; }
    function cOff(ed){ var s=getSelection(); if(!s.rangeCount||!ed.contains(s.anchorNode)) return -1; var r=document.createRange(); r.selectNodeContents(ed); r.setEnd(s.anchorNode,s.anchorOffset); return r.toString().length; }
    function cSet(ed,n){ ed.focus(); var w=document.createTreeWalker(ed,4), t, last=null, r=document.createRange(); if(n<0){ r.selectNodeContents(ed); r.collapse(false); } else { while(t=w.nextNode()){ last=t; if(n<=t.data.length){ r.setStart(t,n); break; } n-=t.data.length; } if(!t){ if(last) r.setStart(last,last.data.length); else r.selectNodeContents(ed); } r.collapse(true); } var s=getSelection(); s.removeAllRanges(); s.addRange(r); }
    var REDO=[];
    function snap(ed,stc){ ed=ed||curEd(); if(!ed) return; var li=ed.closest('li'); UND.push({ed:ed,html:ed.innerHTML,c:cOff(ed),li:li,par:li&&li.parentElement,next:li&&li.nextSibling,n:PEND.length,sn:window.__SQSTRUCT?__SQSTRUCT.len():0,st:!!stc}); if(UND.length>200) UND.shift(); REDO.length=0; paintU(); }
    var UB=document.createElement('button'); UB.type='button'; UB.className='ed-und'; UB.textContent='↶ 한 단계'; UB.title='바로 앞 동작 하나 되돌리기 (Ctrl+Z가 안 먹는 서식ㆍ줄 옮기기도)';
    function paintU(){ UB.disabled=!UND.length; }
    UB.addEventListener('click',function(){ var u=UND.pop(); paintU(); if(!u||!document.contains(u.ed)){ st.textContent='되돌릴 동작이 없어요'; return; }
      if(window.__SQSTRUCT){ var gone=__SQSTRUCT.cut(u.sn); gone.forEach(function(o){ if(o.op==='del'){ var dl=__SQSTRUCT.liOf(o.id); if(dl){ dl.hidden=false; dl.classList.remove('ed-del'); } } if(o.op==='split'||o.op==='add'||o.op==='addb'){ var x=document.querySelector('li[data-sid="'+o.oid+'"]'); if(x) x.remove(); } }); }
      var adp=(u.li&&u.li._adopt)||[];
      if(u.li&&u.par&&(u.li.parentElement!==u.par||u.li.nextSibling!==u.next)){ try{ u.par.insertBefore(u.li,u.next&&u.next.parentElement===u.par?u.next:null); }catch(e){} }
      if(adp.length){ var rf=u.li; adp.forEach(function(a){ rf.after(a); rf=a; }); u.li._adopt=[]; var eu=u.li.querySelector(':scope > ul'); if(eu&&!eu.children.length) eu.remove(); }
      if(!u.st) REDO.push({ed:u.ed,html:u.ed.innerHTML,c:cOff(u.ed)}); window.__edUndoing=Date.now();
      if(u.ed.innerHTML!==u.html){ u.ed.innerHTML=u.html; if(u.ed.dataset.orig){ try{ save({id:u.ed.dataset.ed,t:u.ed}); }catch(e){} } }
      if(PEND.length>u.n) PEND.length=u.n; paintPend();
      if(document.contains(u.ed)){ if(u.st){ cSet(u.ed,-1); } else cSet(u.ed,u.c); }
      if(window.mnLayout) setTimeout(mnLayout,60); st.textContent='한 단계 되돌렸어요'; });
    var lg=bar.querySelector('[data-a="log"]'); bar.insertBefore(UB,lg); paintU();
    bar.addEventListener('mousedown',function(e){ var b=e.target.closest('button'); if(!b||b===UB||b.dataset.a||b.dataset.f||b.dataset.c) return; if(b.closest('.fmt')&&!/상위 불릿|하위 불릿|하위로|위로|아래로|줄 지우기/.test(b.textContent)) snap(); },true);
    window.__edSnap=snap;
    /* Ctrl+Z: 바로 앞이 새 불릿ㆍ불릿 지우기ㆍ합치기ㆍ메모 나누기 같은 줄 구조 동작이면 그것을 되돌림(글자 입력은 브라우저 기본 되돌리기) */
    /* Ctrl+Z / Ctrl+Y: 워드처럼 글자 입력ㆍ서식ㆍ새 불릿ㆍ줄 옮기기를 한 줄의 되돌리기 목록으로 차례대로 되돌림 */
    document.addEventListener('keydown',function(e){ if(!on||!(e.ctrlKey||e.metaKey)||e.altKey) return; var k=e.key.toLowerCase();
      var isU=k==='z'&&!e.shiftKey, isR=(k==='y'&&!e.shiftKey)||(k==='z'&&e.shiftKey); if(!isU&&!isR) return;
      var t=e.target&&e.target.closest&&e.target.closest('[data-ed]'); if(!t&&!(isU&&UND.length)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if(isU){ if(UND.length) UB.click(); else st.textContent='되돌릴 동작이 없어요'; return; }
      var r=REDO.pop(); if(!r||!document.contains(r.ed)){ st.textContent='다시 할 동작이 없어요'; return; }
      UND.push({ed:r.ed,html:r.ed.innerHTML,c:cOff(r.ed),li:null,n:PEND.length,sn:window.__SQSTRUCT?__SQSTRUCT.len():0,st:false}); paintU();
      r.ed.innerHTML=r.html; cSet(r.ed,r.c); try{ save({id:r.ed.dataset.ed,t:r.ed}); }catch(_){} st.textContent='다시 했어요'; },true);
    var lastKind='';
    document.addEventListener('beforeinput',function(e){ if(!on) return; var t=e.target.closest&&e.target.closest('[data-ed]'); if(!t) return; if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){ e.preventDefault(); return; } if(window.__edFixCaret) __edFixCaret(t);
      var kind=/^delete/.test(e.inputType)?'d':'i', now=Date.now(), prev=UND[UND.length-1];
      if(now-lastSnap>1000||kind!==lastKind||!prev||prev.ed!==t||prev.st||(kind==='i'&&e.data===' '&&now-lastSnap>300)) snap(t);
      lastSnap=now; lastKind=kind; },true);
    document.addEventListener('keydown',function(e){ if(!on||!(e.ctrlKey||e.metaKey)||e.key!=='Tab') return; },true);

    // 3) 줄 옆 미니 도구 + 아래 바 접기
    var MB=document.createElement('div'); MB.className='ed-mini'; MB.hidden=true; document.body.append(MB);
    [['f:hl','파랑',''],['f:kw','빨강',''],['f:b','굵게',''],['f:mn','메모',''],['m:상위 불릿','상위 불릿',''],['m:하위 불릿','하위 불릿',''],['m:하위로','고른 부분 하위로',''],['ask','Claude에게','']].forEach(function(o){
      var b=document.createElement('button'); b.type='button'; b.textContent=o[1]; if(o[2]) b.setAttribute('style',o[2]);
      b.title={'m:상위 불릿':'상위 불릿으로','m:하위 불릿':'하위 불릿으로','m:하위로':'고른 부분만 하위 불릿으로','ask':'이 줄, Claude에게 고쳐 달라고 하기'}[o[0]]||o[1];
      b.addEventListener('click',function(){ var k=o[0];
        if(k==='ask'){ vIn.focus(); return; }
        if(k.indexOf('f:')===0){ var t=bar.querySelector('.fmt [data-f="'+k.slice(2)+'"]'); if(t){ t.click(); } return; }
        var lab=k.slice(2); var t2=[].slice.call(bar.querySelectorAll('.fmt button')).find(function(x){ return x.textContent.indexOf(lab)>=0; }); if(t2){ t2.click(); } placeMB(); });
      MB.append(b); });
    MB.addEventListener('mousedown',function(e){ e.preventDefault(); });
    var TG=document.createElement('button'); TG.type='button'; TG.className='ed-tg'; TG.title='글자 모양ㆍ줄 옮기기 도구 접기/펴기';
    function paintTG(){ var m=document.body.classList.contains('edbar-min'); TG.textContent=m?'도구 펴기 ▴':'도구 접기 ▾'; }
    var pref=null; try{ pref=localStorage.getItem('sqe-edbar-min'); }catch(e){}
    if(pref==='1'||(pref===null&&innerWidth<700)) document.body.classList.add('edbar-min'); paintTG();
    TG.addEventListener('click',function(){ var m=document.body.classList.toggle('edbar-min'); try{ localStorage.setItem('sqe-edbar-min',m?'1':'0'); }catch(e){} paintTG(); });
    bar.insertBefore(TG,lg);
    var mbEd=null;
    function placeMB(){ var ed=on&&curEd(); if(!ed||!ed.offsetParent||!ed.closest('.pane')||document.querySelector('.qcv.on,.qcfg.on,.qst.on')){ MB.hidden=true; PK.hidden=true; mbEd=null; return; }
      mbEd=ed; MB.hidden=false; var r=ed.getBoundingClientRect(), h=MB.offsetHeight||36, w=MB.offsetWidth||300;
      var y=r.top-h-8; if(y<64) y=r.bottom+8; var x=Math.min(innerWidth-w-8,Math.max(8,r.left));
      MB.style.top=y+'px'; MB.style.left=x+'px'; placePK(ed,r,y<r.top); }
    // 4) 영어(또는 한국어) 원문 같이 보기
    var PK=document.createElement('div'); PK.className='en-peek'; PK.hidden=true; document.body.append(PK);
    function otherText(id){ var m=/^(ko|en)_(.+)_(\d+)$/.exec(id||''); if(!m||!window.SQE) return ''; var s=SQE.secs.find(function(z){ return z.key===m[2]; }); var it=s&&s.items&&s.items[+m[3]]; if(!it) return '';
      var o=it.el.querySelector(m[1]==='ko'?':scope > .en':':scope > .ko'); if(!o&&m[1]==='ko'){ var c0=it.el.cloneNode(true); c0.querySelectorAll('.ko,ul,ol,.mn').forEach(function(z){z.remove()}); return c0.textContent.replace(/\s+/g,' ').trim(); }
      if(!o) return ''; var c=o.cloneNode(true); c.querySelectorAll('.mn').forEach(function(z){z.remove()}); return c.textContent.replace(/\s+/g,' ').trim(); }
    function placePK(ed,r,above){ var tx=otherText(ed.dataset.ed); if(!tx||document.body.classList.contains('kbd')){ PK.hidden=true; return; }
      PK.textContent=tx; PK.dataset.l=/^ko_/.test(ed.dataset.ed)?'EN':'KR'; PK.hidden=false; PK.style.maxWidth=Math.max(260,Math.min(r.width,640))+'px'; PK.style.left=Math.max(8,r.left)+'px';
      var ph=PK.offsetHeight, mbr=MB.getBoundingClientRect(); var y=above?r.bottom+6:(r.top-ph-6); if(!above&&y<64) y=mbr.bottom+6;
      var lim=innerHeight; ['.vi-bar','.ed-bar','.pend-list'].forEach(function(q){ var e=document.querySelector(q); if(e&&e.getClientRects().length&&!e.hidden){ var t=e.getBoundingClientRect().top; if(t>0&&t<lim) lim=t; } });
      if(y+ph>lim-8){ y=Math.min(r.top,mbr.top)-ph-6; }
      var o1={t:y,b:y+ph}; if(o1.t<mbr.bottom&&o1.b>mbr.top){ y=mbr.top-ph-6; }
      if(y<56){ PK.hidden=true; return; } PK.style.top=y+'px'; }
    var raf=0; function q(){ if(raf) return; raf=requestAnimationFrame(function(){ raf=0; placeMB(); }); }
    document.addEventListener('selectionchange',function(){ if(on) q(); }); document.addEventListener('focusin',q); document.addEventListener('scroll',function(){ if(on&&!MB.hidden) q(); },true); addEventListener('resize',q);
    document.addEventListener('focusout',function(){ setTimeout(function(){ if(!curEd()){ MB.hidden=true; PK.hidden=true; } },150); });
    new MutationObserver(function(){ if(!document.body.classList.contains('editing')){ MB.hidden=true; PK.hidden=true; PL.hidden=true; } }).observe(document.body,{attributes:true,attributeFilter:['class']});

    // 5) 보낸 요청 기록 → 반영되면 그 줄에 표시
    var _sb=sendBatch; sendBatch=function(){ try{ var L=JSON.parse(localStorage.getItem('sqe-sent')||'[]'); PEND.forEach(function(r){ var id=r.el&&r.el.dataset&&r.el.dataset.ed; if(!id||!/^(ko|en)_/.test(id)) return; L.push({id:id,cur:(r.el.textContent||'').replace(/\s+/g,''),q:r.q,at:Date.now()}); }); localStorage.setItem('sqe-sent',JSON.stringify(L.slice(-120))); }catch(e){} return _sb(); };
  })();
  var CAN=null; setTimeout(function(){ (async function(){ try{ if(window.claude&&claude.use) CM=await claude.use('comments'); if(CM&&CM.canSendToClaude) CAN=await CM.canSendToClaude(); }catch(e){} })(); },1500);

  async function ask(again){
    var q=vIn.value.trim(); if(!q && !again){ vIn.focus(); return; }
    var x=vTgt; if(!x||!document.contains(x.t)){ st.textContent='고칠 줄을 먼저 누르세요'; vIn.placeholder='고칠 줄을 먼저 눌러 주세요'; return; }
    if(again && vHist.length) q=vHist[vHist.length-1].q;
    if(!again && on && CAN==='available'){ var ln=x.t.cloneNode(true); ln.querySelectorAll('sup,.mn,svg').forEach(function(z){z.remove()});
      PEND.push({el:x.t,q:q,sel:vSel,line:ln.textContent.replace(/\s+/g,' ').trim().slice(0,70)}); vIn.value=''; vSel=''; paintPend(); return; }
    if(!again){ var sent=await toClaude(x.t,q,vSel); if(sent){ vIn.value=''; vSel=''; return; } }
    try{ if(!SM && window.claude && claude.use) SM=await claude.use('sample'); }catch(e){ SM=null; }
    if(!SM){ st.textContent='이 화면에서는 Claude를 부를 수 없어요'; return; }
    if(vBusy) vBusy.abort(); vBusy=new AbortController();
    var kr=x.id.slice(0,2)==='ko', o=otherOf(x), cur=clean(x.t);
    VC.hidden=false; VC.innerHTML='<div class="vi-wait">✦ 고치는 중…</div>'; placeCard(x.t);
    var p=['너는 영국 SQE1 공부 노트를 함께 다듬는 편집자다. 독자는 영국법을 처음 공부하는 한국 변호사다. 사용자의 요청대로 아래 한 줄('+(kr?'한국어':'영어')+')을 고쳐라. 요청과 관계없는 부분은 그대로 둔다.',
      '허용 마크업만 쓴다: <strong class="hl">핵심어(파랑)</strong>, <strong class="kw">부정어(빨강)</strong>, <strong>덜 중요한 키워드(볼드)</strong>, <sup class="eg">영어 병기</sup>(한국어 용어 바로 뒤), <span class="mn">여백 손글씨 메모</span>, <span class="cl">①</span>(원문자), <span class="tri">△</span>(긴 문장 쪼개기), <br>. 다른 태그ㆍ속성은 쓰지 않는다.',
      '문체 원칙: 한국어는 "~다"체로 짧게, 괄호는 웬만하면 문장 안으로 풀고, 지시어를 줄이고 대구를 맞춘다. "것" 같은 막연한 말 대신 구체적 명사. 묶음 머리말은 숫자를 앞세운다("4가지 요건"). 판례명은 규칙 설명 뒤 문장 끝 괄호로. 영어는 관사ㆍ가주어 it을 줄이고 간결하게, △ 쪼개기는 유지.',
      '이 줄은 노트의 한 항목이라 새 불릿을 만들 수 없다. 불릿을 나누라는 요청처럼 한 줄로 못 하는 일은 할 수 있는 만큼만 하고 note에 짧게 알려라.',
      '장: '+secTitle(x.t), nb(x.t,-1)?'앞 줄: '+nb(x.t,-1):'', nb(x.t,1)?'뒤 줄: '+nb(x.t,1):'',
      o?('같은 줄의 '+(kr?'영어':'한국어')+' 원문(참고만): '+toMd(o.t)):'',
      '지금 줄(HTML): '+cur,
      vSel?'사용자가 고른 부분: "'+vSel+'" — 이 부분을 중심으로 고친다.':'',
      again?'직전 제안은 마음에 안 들었다. 다른 방식으로 다시 고쳐라. 직전 제안: '+(vHist[vHist.length-1].html||''):'',
      '요청: '+q,
      '출력: {"html":"고친 줄 HTML","note":"무엇을 바꿨는지 한 줄(없으면 빈 문자열)"} JSON 하나만.'].filter(Boolean).join('\n');
    var mine=vBusy;
    try{ var r=await SM.json(p,{signal:mine.signal,modelTier:'default',cache:false}); if(mine!==vBusy) return;
      var nh=r&&typeof r.html==='string'?safeHtml(r.html.trim()):''; if(!nh) throw {message:'빈 답'};
      vProp={x:x,html:nh,q:q,note:(r.note||'')+''}; vHist.push({q:q,html:nh}); showCard(x,cur,nh,vProp.note);
    }catch(e){ if(mine!==vBusy) return; if(e&&e.name==='AbortError') return;
      VC.innerHTML=''; var w=document.createElement('div'); w.className='vi-wait'; w.textContent=(e&&e.code==='rate_limited')?'잠시 뒤에 다시 해 주세요':(e&&e.code==='not_granted')?'Claude 호출이 허용되지 않았어요':'고치지 못했어요 — 다시 해 주세요'; VC.append(w); setTimeout(closeCard,2500); }
    finally{ if(mine===vBusy) vBusy=null; }
  }
  function showCard(x,before,after,note){
    VC.innerHTML='<div class="vi-lb">지금</div><div class="vi-b"></div><div class="vi-lb">고친 안</div><div class="vi-a"></div><div class="vi-n"></div><div class="vi-act"><button type="button" data-v="ok" class="ok">적용 ↵</button><button type="button" data-v="again">다시</button><button type="button" data-v="no">취소 Esc</button></div>';
    VC.querySelector('.vi-b').innerHTML=before; VC.querySelector('.vi-a').innerHTML=after;
    var n=VC.querySelector('.vi-n'); n.textContent=note||''; if(!note) n.remove();
    VC.hidden=false; placeCard(x.t);
  }
  function placeCard(t){ var r=t.getBoundingClientRect(), h=VC.offsetHeight||160, top=r.bottom+8; if(top+h>innerHeight-130) top=Math.max(8,r.top-h-8); VC.style.top=top+'px'; VC.style.left=Math.max(8,Math.min(r.left,innerWidth-VC.offsetWidth-8))+'px'; }
  async function accept(){ if(!vProp) return; var p=vProp, x=p.x; if(!x.t.dataset.orig) x.t.dataset.orig=clean(x.t);
    x.t.innerHTML=p.html; closeCard(); vIn.value=''; vSel='';
    await save({id:x.id,t:x.t}); if(EDITS[x.id]){ EDITS[x.id].asks=(EDITS[x.id].asks||[]).concat([p.q]).slice(-10); try{localStorage.setItem('sqe-ed-'+x.id,JSON.stringify(EDITS[x.id]))}catch(e){} if(db) db.doc('edits/'+x.id).set(EDITS[x.id]).catch(function(){}); }
    x.t.classList.add('vi-done'); setTimeout(function(){x.t.classList.remove('vi-done')},1200); st.textContent='말로 고친 내용 저장됨'; if(!on){ x.t.classList.remove('vi-tgt'); vTgt=null; flush(); } }
  vGo.addEventListener('click',function(){ ask(false); });
  vIn.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); if(vProp&&!vIn.value.trim()) accept(); else ask(false); } if(e.key==='Escape'){ e.preventDefault(); if(!VC.hidden) closeCard(); else vIn.blur(); } });
  VB.addEventListener('mousedown',function(e){ if(e.target!==vIn) e.preventDefault(); });
  VC.addEventListener('mousedown',function(e){ if(e.target.closest('button')) e.preventDefault(); });
  VC.addEventListener('click',function(e){ var v=e.target.dataset&&e.target.dataset.v; if(v==='ok') accept(); if(v==='again') ask(true); if(v==='no'){ if(vBusy){vBusy.abort();vBusy=null;} closeCard(); } });
  document.addEventListener('keydown',function(e){ if(!vProp||VC.hidden) return; if(e.key==='Enter'&&document.activeElement!==vIn&&!(document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.ed)){ e.preventDefault(); accept(); } },true);
  addEventListener('scroll',function(){ if(!VC.hidden&&vTgt) placeCard(vTgt.t); },{passive:true});
  function vbPos(){ if(!document.body.classList.contains('editing')) return; var r=bar.getBoundingClientRect(); if(r.height) VB.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'; }
  addEventListener('resize',vbPos); if(window.ResizeObserver) new ResizeObserver(vbPos).observe(bar);
  var wasEd=false; new MutationObserver(function(){ var e=document.body.classList.contains('editing'); if(e) requestAnimationFrame(vbPos); if(wasEd&&!e){ closeCard(); if(vTgt) vTgt.t.classList.remove('vi-tgt'); vTgt=null; VB.classList.remove('armed'); } wasEd=e; }).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('pointerdown',function(e){ if(!on&&!VC.hidden&&!vBusy&&!e.target.closest('.vi-card,.selpop')){ closeCard(); if(vTgt){ vTgt.t.classList.remove('vi-tgt'); vTgt=null; } } },true);
  function vibeFrom(line,text,q){ var xs=targets(), x=null; for(var i=0;i<xs.length;i++){ var t=xs[i].t; if(t===line||t.contains(line)||line.contains(t)){ x=xs[i]; break; } }
    if(!x){ toClaude(line,q,(text||'').trim()); return false; } if(!x.t.dataset.orig) x.t.dataset.orig=clean(x.t); vTgt=x; vSel=(text||'').trim(); vIn.value=q; ask(false); return true; }
  window.SQEDIT={vibe:vibeFrom, apply:apply, edits:function(){return EDITS}, toggle:function(){ setOn(!on); }, isOn:function(){return on},
    undo:async function(id){ delete EDITS[id]; try{localStorage.removeItem('sqe-ed-'+id)}catch(e){} if(db){ try{ await db.doc('edits/'+id).delete(); }catch(e){} } var t=document.querySelector('[data-applied]'); },
    synced:function(){ return !!db; } };
})();

/* ===== 워드처럼 편집: Enter로 새 불릿, 맨 앞 Backspace로 지우기ㆍ합치기, 위아래 화살표로 줄 넘나들기, 도움창 줄이기 ===== */
(function(){
  function editing(){ return document.body.classList.contains('editing'); }
  function stEl(){ return document.querySelector('.ed-bar .st'); }
  function say(t){ var s=stEl(); if(s) s.textContent=t; }
  function edOf(n){ n=n&&(n.nodeType===3?n.parentElement:n); return n&&n.closest?n.closest('[data-ed]'):null; }
  function curEd(){ var s=getSelection(); return s.rangeCount?edOf(s.getRangeAt(0).startContainer):null; }
  function eds(){ return [].slice.call(document.querySelectorAll('.pane [data-ed]')).filter(function(x){ return x.offsetParent&&!x.closest('li[hidden]'); }); }
  function near(ed,d){ var all=eds(), i=all.indexOf(ed); return i<0?null:all[i+d]||null; }
  function atEdge(ed,end){ var s=getSelection(); if(!s.rangeCount||!s.isCollapsed) return false; var r=s.getRangeAt(0), x=document.createRange(); x.selectNodeContents(ed); if(end) x.setStart(r.endContainer,r.endOffset); else x.setEnd(r.startContainer,r.startOffset); var f=x.cloneContents(), d=document.createElement('div'); d.append(f); d.querySelectorAll('sup.eg,.mn').forEach(function(z){ if(z.textContent.trim()) z.replaceWith('x'); }); return !d.textContent.replace(/[\s​]/g,'').length; }
  function caretTo(ed,end){ ed.focus(); var r=document.createRange(); r.selectNodeContents(ed); r.collapse(!end); var s=getSelection(); s.removeAllRanges(); s.addRange(r); ed.scrollIntoView({block:'nearest'}); }
  function liOf(ed){ var li=ed&&ed.closest('li'); return li&&li.closest('.pane')?li:null; }
  function kids(li){ return [].slice.call(li.querySelectorAll(':scope > ul > li, :scope > ol > li')).filter(function(k){ return !k.hidden; }).length; }
  function saveEd(ed){ ed.dispatchEvent(new Event('input',{bubbles:true})); if(ed.dataset.ed&&!/^mv_/.test(ed.dataset.ed)){ ed.dispatchEvent(new FocusEvent('focusout',{bubbles:true})); } }
  function snap(ed){ if(window.__edSnap) __edSnap(ed,true); }
  function newBullet(ed){ var li=liOf(ed); if(!li||!window.__edStruct) return false; var s=getSelection(); if(!s.rangeCount) return false;
    /* 워드처럼: 글자가 있는 줄 맨 앞에서 Enter는 위에 빈 줄을 만들고 커서는 제자리 */
    if(s.isCollapsed&&atEdge(ed,false)&&ed.textContent.replace(/[\s\u200b]/g,'').length){ snap(ed); var ob=__edStruct.op('addb',li,''); if(ob){ say('위에 빈 줄을 만들었어요'); } return true; }
    snap(ed); var r=s.getRangeAt(0); r.deleteContents(); var tail=document.createRange(); tail.selectNodeContents(ed); tail.setStart(r.startContainer,r.startOffset); var d=document.createElement('div'); d.append(tail.extractContents()); var html=d.innerHTML.replace(/^(\s|&nbsp;)+/,'');
    var o=__edStruct.op(kids(li)?'split':'add',li,html);  /* 하위 불릿이 있는 줄이면 바로 아래(첫 하위 불릿)에 */ if(!o){ var bk=document.createRange(); bk.setStart(r.startContainer,r.startOffset); bk.collapse(true); var fr=document.createRange().createContextualFragment(d.innerHTML); var lastN=fr.lastChild; bk.insertNode(fr); if(lastN){ var c2=document.createRange(); c2.setStartBefore(d.firstChild?ed.firstChild:lastN); } saveEd(ed); say('이 줄 뒤에는 새 불릿을 만들 수 없어요'); return true; } saveEd(ed);
    var nw=document.querySelector('li[data-sid="'+o.oid+'"] .edmv'); if(nw){ nw.setAttribute('contenteditable','true'); nw.setAttribute('data-ed','mv_'+o.oid); caretTo(nw,false); } say('새 불릿 · 바로 저장됨'); return true; }
  function splitNote(ed,mn){ snap(ed); var s=getSelection(), r=s.getRangeAt(0); r.deleteContents(); var t=document.createRange(); t.selectNodeContents(mn); t.setStart(r.startContainer,r.startOffset);
    var frag=t.extractContents(), nw=document.createElement('span'); nw.className='mn'; nw.append(frag); var tx=nw.textContent.replace(/^\s+/,''); nw.textContent=tx||'\u200b'; mn.after(nw);
    if(!mn.textContent.trim()) mn.remove(); saveEd(ed); var c=document.createRange(); c.setStart(nw.firstChild,0); c.collapse(true); s.removeAllRanges(); s.addRange(c);
    if(window.mnLayout) setTimeout(mnLayout,60); say('메모를 나눴어요 · 같은 줄에 붙어 있어요'); }
  function delBullet(ed,focusPrev){ var li=liOf(ed); if(!li||!window.__edStruct) return false; var pv=near(ed,-1), nx=near(ed,1); snap(ed); var o=__edStruct.op('del',li); if(!o){ say('이 줄은 지울 수 없어요'); return true; } var go=focusPrev?(pv||nx):(nx||pv); if(go) caretTo(go,focusPrev); say('불릿을 지웠어요 · ↶ 한 단계로 되돌릴 수 있어요'); return true; }
  function mergeInto(prev,ed){ var li=liOf(ed); if(!li||!liOf(prev)) return false; if(kids(li)){ say('하위 불릿이 있는 줄은 합칠 수 없어요 · 하위 불릿을 먼저 옮기거나 지우세요'); return true; }
    snap(prev); var mark=document.createElement('span'); mark.id='ed-join'; var c=ed.cloneNode(true); c.querySelectorAll('ul,ol').forEach(function(z){ z.remove(); }); var txt=c.innerHTML.trim(); prev.append(mark); if(txt){ var sp=document.createTextNode(/\s$/.test(prev.textContent)?'':' '); mark.before(sp); mark.insertAdjacentHTML('afterend',txt); }
    var o=__edStruct.op('del',li); if(!o){ mark.remove(); say('이 줄은 합칠 수 없어요'); return true; } saveEd(prev);
    prev.focus(); var r=document.createRange(); r.setStartAfter(mark); r.collapse(true); mark.remove(); var s=getSelection(); s.removeAllRanges(); s.addRange(r); say('윗줄과 합쳤어요'); return true; }
  var compEnd=0; document.addEventListener('compositionend',function(){ compEnd=Date.now(); },true);
  document.addEventListener('keydown',function(e){ if(!editing()) return; if(e.isComposing||e.keyCode===229){ if(e.key==='Enter') compEnd=Date.now(); return; } var ed=edOf(e.target); if(!ed||!ed.closest('.pane')) return;
    if(e.key==='Enter'&&Date.now()-compEnd<120){ e.preventDefault(); e.stopImmediatePropagation(); return; }  /* 한글 입력을 마치는 Enter는 줄을 나누지 않음 */
    var li=liOf(ed);
    if(e.key==='Enter'){ var sl=getSelection(), mn=sl.rangeCount&&sl.anchorNode&&(sl.anchorNode.nodeType===3?sl.anchorNode.parentElement:sl.anchorNode).closest('.mn');
      if(mn&&ed.contains(mn)){ e.preventDefault(); e.stopImmediatePropagation(); splitNote(ed,mn); return; } }  /* 손글씨 메모 안 Enter: 같은 줄에 붙은 메모를 하나 더 */
    if(e.key==='Enter'&&!e.shiftKey&&li){ e.preventDefault(); e.stopImmediatePropagation(); newBullet(ed); return; }
    if(e.key==='Backspace'&&li&&atEdge(ed,false)){ var pv=near(ed,-1); if(!ed.textContent.replace(/[\s​]/g,'').length&&!kids(li)){ e.preventDefault(); delBullet(ed,true); return; } e.preventDefault(); return; }  /* 내용 있는 줄 맨 앞에서는 윗줄과 합치지 않음 */
    if(e.key==='Delete'&&li&&atEdge(ed,true)){ var nx=near(ed,1); if(nx&&liOf(nx)){ e.preventDefault(); mergeInto(ed,nx); } return; }
    if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='K'||e.key==='k')&&li){ e.preventDefault(); delBullet(ed,false); return; }
    if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.shiftKey&&!e.altKey){ var s=getSelection(); if(!s.rangeCount) return; var rr=s.getRangeAt(0).getClientRects()[0], er=ed.getBoundingClientRect(), lh=parseFloat(getComputedStyle(ed).lineHeight)||22;
      var up=e.key==='ArrowUp', edge=rr?(up?rr.top-er.top<lh*0.8:er.bottom-rr.bottom<lh*0.8):atEdge(ed,!up);
      if(edge){ var t=near(ed,up?-1:1); if(t){ e.preventDefault(); caretTo(t,up); } } }
  },true);
  // 줄 지우기 버튼
  var tries=0, iv=setInterval(function(){ var f=document.querySelector('.ed-bar .fmt'); if(!f){ if(++tries>60) clearInterval(iv); return; } clearInterval(iv);
    var b=document.createElement('button'); b.type='button'; b.textContent='✕ 줄 지우기'; b.title='이 불릿 지우기 (Ctrl+Shift+K) · 빈 줄에서 Backspace로도 지워져요'; b.addEventListener('mousedown',function(e){ e.preventDefault(); }); b.addEventListener('click',function(){ var ed=curEd(); if(!ed){ say('지울 줄을 먼저 누르세요'); return; } delBullet(ed,false); }); f.append(b);
    // 도움창(줄 옆 도구ㆍ원문 보기ㆍClaude 요청창) 켜고 끄기
    var bar=document.querySelector('.ed-bar'), lg=bar.querySelector('[data-a="log"]'); var q=document.createElement('button'); q.type='button'; q.className='ed-quiet-tg';
    function paint(){ var on=!document.body.classList.contains('ed-quiet'); q.textContent=on?'도움창 끄기':'도움창 켜기'; q.title=on?'줄 옆 도구ㆍ원문 보기ㆍClaude 요청창을 숨겨요':'줄 옆 도구ㆍ원문 보기ㆍClaude 요청창을 다시 보여요'; }
    var pref=null; try{ pref=localStorage.getItem('sqe-ed-quiet'); }catch(e){} if(pref!=='0') document.body.classList.add('ed-quiet'); paint();
    q.addEventListener('mousedown',function(e){ e.preventDefault(); }); q.addEventListener('click',function(){ var v=document.body.classList.toggle('ed-quiet'); try{ localStorage.setItem('sqe-ed-quiet',v?'1':'0'); }catch(e){} paint(); });
    if(lg) bar.insertBefore(q,lg); else bar.append(q);
  },250);
  // 조용한 모드: 글자를 드래그했을 때만 줄 옆 도구가 뜬다
  document.addEventListener('selectionchange',function(){ var s=getSelection(); document.body.classList.toggle('ed-sel',!!(editing()&&s.rangeCount&&!s.isCollapsed&&curEd())); });
  var css=document.createElement('style'); css.textContent='body.editing.ed-quiet:not(.ed-sel) .ed-mini,body.editing.ed-quiet .en-peek,body.editing.ed-quiet:not(.vi-open) .vi-bar,body.editing.ed-quiet:not(.vi-open) .vi-card{display:none!important}body.editing.ed-quiet.ed-sel .ed-mini{display:flex!important}li.ed-del{display:none!important}.pane [data-ed]:focus{outline:none;background:color-mix(in srgb,var(--acc,#0b57d0) 6%,transparent);border-radius:4px}';
  document.head.append(css);
  // 줄 옆 도구의 '✦ 고치기'를 누르면 조용한 모드에서도 Claude 요청창을 연다
  document.addEventListener('mousedown',function(e){ var b=e.target.closest&&e.target.closest('.ed-mini button'); if(b&&/고치기|Claude/.test(b.textContent)) document.body.classList.add('vi-open'); },true);
  new MutationObserver(function(){ var c=document.body.classList; if(!editing()&&(c.contains('vi-open')||c.contains('ed-sel'))) c.remove('vi-open','ed-sel'); }).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&document.body.classList.contains('vi-open')){ document.body.classList.remove('vi-open'); } },true);
})();
/* ===== 편집 도구줄 모양 통일(2026-12-09): 기호ㆍ색 글씨를 빼고 같은 말투ㆍ같은 단추로 ===== */
(function(){
  var MAP={'x²':'윗첨자','①…':'원문자','✕ 줄 지우기':'줄 지우기','← 상위 불릿':'상위 불릿','→ 하위 불릿':'하위 불릿','↳ 고른 부분만 하위로':'고른 부분 하위로','↑ 위로':'위로','↓ 아래로':'아래로','↶ 한 단계':'되돌리기','편집 끝 (Esc)':'편집 끝','이 줄 되돌리기':'이 줄 원래대로','△':'세모'};
  function tidy(){ var bar=document.querySelector('.ed-bar'); if(!bar) return;
    bar.querySelectorAll('button').forEach(function(b){ var t=b.textContent.trim(); if(MAP[t]) b.textContent=MAP[t]; else if(/^도구 (접기|펴기)/.test(t)) b.textContent=t.replace(/\s*[▾▴]$/,'');
      if(b.dataset.f&&b.getAttribute('style')) b.removeAttribute('style'); }); }
  setTimeout(tidy,0); setTimeout(tidy,1200); setTimeout(tidy,3500);
  new MutationObserver(function(){ if(document.body.classList.contains('editing')) tidy(); }).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.ed-bar')) setTimeout(tidy,0); },true);
})();
/* ===== 2026-12-09: 버튼마다 아이콘, Claude 입력창은 도구줄 맨 아래 줄로(같은 판 안) ===== */
(function(){
  var P={'윗첨자':'M4 5h7 M7.5 3v2 M5.5 9c1.5 3 3.5 5 5.5 6 M10 5c-1 4-3 7-6 9 M13 20l4-9 4 9 M14.5 17h5','일반 문자':'M4 7V5h16v2 M12 5v14 M9 19h6','굵게':'M6 4h7a4 4 0 0 1 0 8H6z M6 12h8a4 4 0 0 1 0 8H6z','영어 병기':'M4 5h7 M7.5 3v2 M5.5 9c1.5 3 3.5 5 5.5 6 M10 5c-1 4-3 7-6 9 M13 20l4-9 4 9 M14.5 17h5','크게':'M3 20l5-14 5 14 M5 15h6 M18 8v6 M15 11h6','작게':'M3 20l5-14 5 14 M5 15h6 M15 11h6','메모':'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z','지우기':'M4 7V4h16v3 M9 20h6 M12 4v16 M3 3l18 18','세모':'M12 4L3 20h18z','원문자':'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M10.5 9.5l2-1.5v9','줄 지우기':'M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14','상위 불릿':'M3 6h18 M11 12h10 M11 18h10 M7 9l-3 3 3 3','하위 불릿':'M3 6h18 M11 12h10 M11 18h10 M3 9l3 3-3 3','고른 부분 하위로':'M5 4v8a4 4 0 0 0 4 4h10 M15 12l4 4-4 4','위로':'M12 19V5 M5 12l7-7 7 7','아래로':'M12 5v14 M5 12l7 7 7-7','되돌리기':'M9 14L4 9l5-5 M4 9h11a5 5 0 0 1 0 10h-3','다시 하기':'M15 14l5-5-5-5 M20 9H9a5 5 0 0 0 0 10h3','도구 접기':'M6 9l6 6 6-6','도구 펴기':'M6 15l6-6 6 6','도움창 끄기':'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z M3 3l18 18','도움창 켜기':'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z','편집 기록':'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 7v5l3 2','이 줄 원래대로':'M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5','편집 끝':'M20 6L9 17l-5-5','보내기':'M22 2L11 13 M22 2l-7 20-4-9-9-4z'};
  var NS='http://www.w3.org/2000/svg';
  function ic(d){ var s=document.createElementNS(NS,'svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','eic'); s.setAttribute('aria-hidden','true'); var p=document.createElementNS(NS,'path'); p.setAttribute('d',d); s.append(p); return s; }
  function run(){ var bar=document.querySelector('.ed-bar'); if(!bar) return;
    bar.querySelectorAll('button').forEach(function(b){ if(b.dataset.c) return; var t=b.textContent.trim(), d=P[t]; var old=b.querySelector(':scope > svg.eic');
      if(!d){ if(old) old.remove(); return; } if(old&&old.dataset.t===t) return; if(old) old.remove(); var s=ic(d); s.dataset.t=t; b.prepend(s); });
    var vb=document.querySelector('.vi-bar'); if(vb&&vb.parentElement!==bar){ bar.append(vb); }
    var ico=vb&&vb.querySelector('.vi-ic'); if(ico&&!ico.querySelector('svg')){ ico.textContent=''; ico.append(ic('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z')); } }
  setTimeout(run,300); setTimeout(run,1400); setTimeout(run,3600);
  new MutationObserver(function(){ if(document.body.classList.contains('editing')) setTimeout(run,0); }).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.ed-bar')) setTimeout(run,30); },true);
})();

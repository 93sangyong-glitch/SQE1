/* 노트 점검: 번역 연결ㆍ조문 요지ㆍ편집 기록을 노트가 스스로 확인 */
(function(){
  function run(){
    var out={secs:[],sref:{},edits:0,struct:0};
    if(window.SQE){ var E=SQE.emb||{}; SQE.secs.forEach(function(s){ var v=E[s.key]; var why=!v?'한국어 없음':(v.h!==s.hash?'해시 불일치(원문 바뀜)':(!Array.isArray(v.items)?'형식 오류':(v.items.length!==s.items.length?'줄 수 다름 '+v.items.length+'/'+s.items.length:''))); if(why) out.secs.push([s.key,why]); }); }
    if(window.__SREF){ var S=__SREF.S; document.querySelectorAll('.pane .sref2').forEach(function(sp){ var k=sp.dataset.a+'-'+sp.dataset.n; if(!S[k]){ out.sref[k]=(out.sref[k]||0)+1; } }); }
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('sqe-ed-')===0) out.edits++; } out.struct=JSON.parse(localStorage.getItem('sqe-struct')||'[]').length; }catch(e){}
    try{ var qx=(window.IA&&IA.st&&IA.st.qx)||{}; out.bad=Object.keys(qx).filter(function(k){ return qx[k]&&qx[k].bad; }); }catch(e){ out.bad=[]; }
    return out;
  }
  var pn=document.createElement('div'); pn.className='selfchk'; pn.hidden=true; document.body.append(pn);
  pn.addEventListener('click',function(e){ if(e.target===pn) pn.hidden=true; });
  // 내보내기는 바뀐 조각만(앞뒤 몇 글자 문맥 포함) · 지난번 내보낸 뒤 것만 → Claude가 읽을 토큰을 줄인다
  function diff(a,b){ a=a||''; b=b||''; var i=0; while(i<a.length&&i<b.length&&a[i]===b[i]) i++; var j=0; while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j]) j++; var c=Math.max(0,i-15); return [a.slice(c,a.length-j+15), b.slice(c,b.length-j+15)]; }
  async function exportEdits(btn,all){
    var since=0; try{ since=all?0:+(localStorage.getItem('sqe-export-at')||0); }catch(e){}
    var raw={edits:[],struct:[]};
    try{ var db=await claude.use('db'); for(var c of ['edits','struct']){ var qs=await db.collection(c).get(); var docs=qs.docs||[]; if(!docs.length&&qs.forEach) qs.forEach(function(d){docs.push(d)}); docs.forEach(function(d){ var v=d.data?d.data():d; raw[c].push(Object.assign({id:d.id},v)); }); } }catch(e){}
    if(!raw.edits.length&&!raw.struct.length){ try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('sqe-ed-')===0){ raw.edits.push(Object.assign({id:k.slice(7)},JSON.parse(localStorage.getItem(k)))); } } raw.struct=JSON.parse(localStorage.getItem('sqe-struct')||'[]'); }catch(e){} }
    var t=function(x){ return x&&x.at?(typeof x.at==='number'?x.at:Date.parse(x.at)):0; };
    var E=raw.edits.filter(function(v){ return t(v)>since&&v.html!==v.orig; }).map(function(v){ var d=diff(v.orig,v.html); return [v.id].concat(d).concat(v.mirrored?['m']:[]); });
    var S=raw.struct.filter(function(o){ return t(o)>since; }).sort(function(a,b){ return t(a)-t(b); }).map(function(o){ return [o.id,o.op,o.oid].concat(o.html?[o.html]:[]); });
    var txt='SQE 노트 편집 기록 · 형식 e=[줄id, 바뀐 부분 전, 후(, m=자동 번역)] s=[줄id, 동작, 새 줄id(, 내용)]\n'+JSON.stringify({e:E,s:S});
    try{ await navigator.clipboard.writeText(txt); try{ localStorage.setItem('sqe-export-at',String(Date.now())); }catch(e){} btn.textContent='복사했어요 · 글자 '+E.length+' · 줄 '+S.length+(since&&!all?' (지난번 뒤 것만)':''); }catch(e){ btn.textContent='복사 실패, 다시 눌러 주세요'; }
  }
  function open(){
    var r=run(); var sk=Object.keys(r.sref);
    pn.innerHTML='<div class="box"><div class="hd"><b>노트 점검</b><button type="button" class="x">닫기</button></div>'+
      '<p class="lab">번역 연결 <small>'+(r.secs.length?r.secs.length+'곳 문제':'모두 정상')+'</small></p>'+(r.secs.length?'<ul>'+r.secs.map(function(x){return '<li><code>'+x[0]+'</code> '+x[1]+'</li>'}).join('')+'</ul>':'')+
      '<p class="lab">조문 점선 요지 <small>'+(sk.length?sk.length+'종 요지 없음':'모두 있음')+'</small></p>'+(sk.length?'<p class="ks">'+sk.sort().map(function(k){return '<code>'+k+'</code>'}).join(' ')+'</p>':'')+
      '<p class="lab">오류 신고한 문제 <small>'+(r.bad.length?r.bad.length+'개':'없음')+'</small></p>'+(r.bad.length?'<p class="ks">'+r.bad.map(function(k){return '<code>'+k+'</code>'}).join(' ')+'</p>':'')+
      '<p class="lab">편집 기록 <small>이 기기: 글자 편집 '+r.edits+' · 줄 옮김 '+r.struct+'</small></p>'+
      '<p class="note">고친 내용은 지금도 노트에 바로 보여요.  원본 파일에 합치려면 아래 버튼으로 복사해 Claude나 피클에게 붙여 넣으면 스크립트로 한 번에 합쳐요.</p>'+
      '<button type="button" class="ex">편집 기록 복사(새로 고친 것만)</button><button type="button" class="ex-all">전부 복사</button><button type="button" class="cp">점검 결과 복사</button></div>';
    pn.querySelector('.x').onclick=function(){ pn.hidden=true; };
    pn.querySelector('.ex').onclick=function(){ exportEdits(this); }; pn.querySelector('.ex-all').onclick=function(){ exportEdits(this,true); };
    pn.querySelector('.cp').onclick=function(){ var b=this; navigator.clipboard.writeText(JSON.stringify(r)).then(function(){ b.textContent='복사했어요'; }).catch(function(){}); };
    pn.hidden=false;
  }
  window.SQCHECK={run:run,open:open};
  // 설정 패널 맨 아래에 입구
  new MutationObserver(function(){ var sp=document.querySelector('.set-pn'); if(sp&&sp.offsetParent&&!sp.querySelector('.selfchk-go')){ var b=document.createElement('button'); b.type='button'; b.className='selfchk-go'; b.textContent='노트 점검 · 편집 기록 내보내기'; b.onclick=function(e){ e.stopPropagation(); open(); }; sp.append(b); } }).observe(document.body,{childList:true,subtree:true});
})();

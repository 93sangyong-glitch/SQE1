/* 설정 */
(function(){
  var K='sqe-set', D={ko:'noto',en:'schibsted',hw:'GyuriDiary',hws:1,hwc:'#4f68b4',bg:'cream',pp:'cream',mode:'auto',eg:'on'};
  var S; try{S=Object.assign({},D,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S=Object.assign({},D)}
  var KO={noto:['Noto Sans KR (기존)',"'Noto Sans KR'"],kopub:['KoPub 돋움',"'KoPubDotum'"]};
  var EN={schibsted:['Schibsted Grotesk (기존)',"'Schibsted Grotesk'"],noto:['Noto Sans',"'Noto Sans'"],kopub:['KoPub 돋움',"'KoPubDotum'"]};
  var HW=[['GyuriDiary','규리의 일기'],['HwDdaddeus','따뜻한 작별'],['HwDasisijak','다시 시작해'],['HwSaranghae','사랑해 아들'],['HwOenson','왼손잡이도 예뻐']];
  var INK=[['#4f68b4','파란 펜'],['#1f3a93','진한 파랑'],['#2f3f7a','남색'],['#1c2340','먹색 남색'],['#d9607f','분홍'],['#b0284f','진한 분홍'],['#c0392b','빨간 펜'],['#e07a2f','주황'],['#3f8a6a','초록'],['#1f5c43','진한 초록'],['#7a5bb5','보라'],['#4b2c7f','진한 보라'],['#8a5a3c','갈색'],['#6e6a64','연필'],['#2b2a28','검정 펜']];
  var BG={cream:['기본 베이지',null],gray:['연회색','#dcdcd8'],green:['연두','#dde6d4'],sky:['하늘','#dbe4ee'],pink:['연분홍','#efe1e1'],deep:['진회색','#b9b6b0']};
  var PP={cream:['미색',null],white:['흰색','#ffffff'],ivory:['아이보리','#fffaf0'],yellow:['연노랑','#fdf6d8'],gray:['연회색','#f3f3f0'],green:['연두','#f2f7ec'],sky:['하늘','#eff5fb'],pink:['연분홍','#fcf1f2']};
  var st=document.createElement('style'); st.id='set-live'; document.head.append(st);
  function needGoogle(fam){ var id='gf-'+fam.replace(/\s/g,''); if(document.getElementById(id))return; var l=document.createElement('link'); l.id=id; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family='+fam.replace(/\s/g,'+')+':wght@400;600;700&display=swap'; document.head.append(l); }
  function paint(){
    document.documentElement.dataset.design = (S.design==='classic'||S.design==='pickle') ? S.design : 'pickle-blue';
    if(S.en==='noto') needGoogle('Noto Sans');
    var css='body{font-family:'+EN[S.en][1]+','+KO[S.ko][1]+',system-ui,sans-serif!important}';
    var b=BG[S.bg]||BG.cream;
    if(S.bg==='dark'){ S.bg='cream'; S.mode='dark'; }
    document.documentElement.style.colorScheme = S.mode==='auto' ? '' : S.mode;
    var isDark = S.mode==='dark' || (S.mode==='auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    if(!isDark){ var PK=':root[data-design^="pickle"]'; if(b[1]) css+=':root{--bg:'+b[1]+'!important}body{background:'+b[1]+'}'+PK+' body{background:'+b[1]+'!important}'; var pp=PP[S.pp]||PP.cream; if(pp[1]){ var mx=function(n){return 'color-mix(in srgb,'+pp[1]+' '+n+'%,transparent)!important'}; css+=':root{--paper:'+pp[1]+'!important}'+PK+'{--glass:'+mx(84)+';--glass-hi:'+mx(90)+';--gl-bg:'+mx(84)+';--gl-bg2:'+mx(92)+'}'; } if(S.hwcSet||S.hwc!=='#4f68b4') css+=PK+' .pane .mn:not(.mn-tip):not(.mn-inl){--hwc:'+S.hwc+'!important}'; }
    css+='body.no-eg .pane .ko sup.eg,body.no-eg .pane .ko .eg{display:none!important}';
    document.body.classList.toggle('no-eg',S.eg==='off');
    st.textContent=css;
    var r=document.documentElement.style; r.setProperty('--hwf',"'"+S.hw+"'"); r.setProperty('--hws',S.hws); r.setProperty('--hww',S.hwb==='on'?'700':'400'); r.setProperty('--hwc',isDark?'#9fb3ee':S.hwc);
    if(window.mnLayout) setTimeout(mnLayout,250);
  }
  var SNAP=null, DIRTY=false;
  function save(){ DIRTY=true; paint(); render(); }
  function commit(){ try{localStorage.setItem(K,JSON.stringify(S))}catch(e){} SNAP=JSON.stringify(S); DIRTY=false; ov.classList.remove('on'); var t=document.createElement('div'); t.className='set-toast'; t.textContent='설정을 저장했어요'; document.body.append(t); setTimeout(function(){t.remove()},1800); }
  function cancel(){ if(DIRTY&&SNAP){ S=JSON.parse(SNAP); paint(); } DIRTY=false; ov.classList.remove('on'); }
  paint();
  var ov=document.createElement('div'); ov.className='set-ov'; var pn=document.createElement('div'); pn.className='set-pn'; ov.append(pn); document.body.append(ov);
  ov.addEventListener('click',function(e){ if(e.target===ov) cancel(); });
  function opts(list,cur,fn,cls){ var d=document.createElement('div'); d.className='opts '+(cls||''); list.forEach(function(o){ var b=document.createElement('button'); b.type='button'; b.textContent=o[1]; if(o[2]) b.setAttribute('style',o[2]); if(o[0]===cur) b.classList.add('on'); b.onclick=function(){fn(o[0])}; if(o[3]) b.title=o[3]; d.append(b); }); return d; }
  function sec(t,el){ var d=document.createElement('div'); d.className='sec'; var l=document.createElement('div'); l.className='lb'; l.textContent=t; d.append(l,el); return d; }
  function render(){
    pn.innerHTML='';
    pn.dataset.mode=MODE; var h=document.createElement('h3'); h.innerHTML='<span>'+(MODE==='log'?'편집 기록':'설정')+'</span>'; var x=document.createElement('button'); x.textContent='×'; x.onclick=cancel; h.append(x); pn.append(h);
    // 본문 크기: 기존 글씨 크기 버튼과 연동
    var fz=document.createElement('div'); fz.className='opts';
    var sw=document.querySelector('.fzsw'); if(sw){ [].slice.call(sw.querySelectorAll('button')).forEach(function(b){ var c=document.createElement('button'); c.type='button'; c.textContent=b.textContent; c.onclick=function(){ b.click(); setTimeout(render,50); if(window.mnLayout) setTimeout(mnLayout,300); }; fz.append(c); }); }
    pn.append(sec('화면 모드',opts([['light','밝게'],['dark','어둡게 (다크 모드)'],['auto','기기 설정 따라']],S.mode,function(v){S.mode=v;save()})));
    pn.append(sec('디자인 언어',opts([['pickle-blue','피클 블루'],['pickle','피클 핑크'],['classic','클로드 베이지']],(S.design==='classic'||S.design==='pickle')?S.design:'pickle-blue',function(v){S.design=v;save()})));
    var tl=document.createElement('div'); tl.className='opts';
    [['한 줄씩 읽기','header .frbtn'],['빈칸','header .tools > .kobtn:not(.srchbtn):not(.xpchip):not(.stud):not(.qall):not(.frbtn)'],['같이 묻기','header .qall']].forEach(function(o){ var src=document.querySelector(o[1]); if(!src) return; var b=document.createElement('button'); b.type='button'; b.textContent=src.textContent.trim().replace(/\s+/g,' ')||o[0]; if(src.getAttribute('aria-pressed')==='true'||src.classList.contains('on')) b.classList.add('on'); b.onclick=function(){ ov.classList.remove('on'); src.click(); }; tl.append(b); });
    pn.append(sec('학습 도구',tl));
    var xb=document.createElement('div'); xb.className='opts'; var xbtn=document.createElement('button'); xbtn.type='button'; xbtn.textContent='손편집 내보내기 (JSON)'; xbtn.onclick=function(){ exportEdits(xbtn); }; xb.append(xbtn); pn.append(sec('내보내기',xb));
    if(window.SQEDIT){ var E=SQEDIT.edits(), ids0=Object.keys(E);
      var SO=(window.__SQSTRUCT&&__SQSTRUCT.ops())||[];
      var LOG=ids0.map(function(id){ return {k:'e',id:id,t:Date.parse(E[id].at||0)||0}; }).concat(SO.map(function(o){ return {k:'s',o:o,t:o.at||0}; })).sort(function(a,b){ return b.t-a.t; });
      var ids=ids0;
      var FK=[['strong.hl','파랑'],['strong.kw','빨강'],['strong.blk','검정'],['strong:not(.hl):not(.kw):not(.blk):not(.subj)','굵게'],['sup.eg','위첨자'],['span.fz-up','크게'],['span.fz-dn','작게'],['.mn','메모'],['.tri','△'],['.cl','원문자']];
      var fmtDiff=function(a,b){ var A=document.createElement('div'),B=document.createElement('div'); A.innerHTML=a||''; B.innerHTML=b||''; var out=[];
        FK.forEach(function(f){ var ta=[].map.call(A.querySelectorAll(f[0]),function(x){return x.textContent.trim()}), tb=[].map.call(B.querySelectorAll(f[0]),function(x){return x.textContent.trim()});
          tb.forEach(function(t){ var i=ta.indexOf(t); if(i>=0) ta.splice(i,1); else if(t) out.push(f[1]+' 넣음 「'+t.slice(0,24)+'」'); });
          ta.forEach(function(t){ if(t) out.push(f[1]+' 뺌 「'+t.slice(0,24)+'」'); }); });
        return out.filter(function(x,i){return out.indexOf(x)===i}); };
      var OPN={'in':'하위 불릿으로 내림','out':'상위 불릿으로 올림','up':'한 칸 위로','down':'한 칸 아래로','split':'고른 부분을 하위 불릿으로 나눔'};
      var lg=document.createElement('div'); lg.style.cssText='max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:13px';
      if(!LOG.length) lg.textContent='아직 고친 곳이 없어요. 편집 모드에서 고치면 여기에 쌓이고, Claude가 나중에 점검해요.';
      var strip=function(h){var d=document.createElement('div');d.innerHTML=h||'';d.querySelectorAll('sup,.mn').forEach(function(x){x.remove()});return d.textContent.trim()};
      LOG.slice(0,120).forEach(function(it){ if(it.k==='s'){ var o=it.o, row=document.createElement('div'); row.style.cssText='padding:6px 0;border-bottom:1px dashed var(--line)';
          var hd=document.createElement('div'); hd.style.cssText='color:var(--sub);font-size:12px'; var d=new Date(o.at||0); hd.textContent='줄 옮김 · '+String(o.id||'').replace(/_\d+$/,'')+' · '+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
          var li=__SQSTRUCT.liOf&&__SQSTRUCT.liOf(o.id), lt=o.op==='split'?strip(o.html):(li?strip(li.querySelector(':scope > .ko,:scope > .en')?(document.body.classList.contains('kr')?(li.querySelector(':scope > .ko')||li).innerHTML:(li.querySelector(':scope > .en')||li).innerHTML):li.innerHTML):'');
          var ds=document.createElement('div'); ds.innerHTML='<b style="color:var(--acc)">'+(OPN[o.op]||o.op)+'</b>'; var tx=document.createElement('div'); tx.style.cssText='opacity:.8'; tx.textContent=(lt||'').slice(0,80);
          var ub=document.createElement('button'); ub.type='button'; ub.textContent='되돌리기'; ub.style.cssText='margin-top:3px;font-size:12px;padding:2px 8px;border:1px solid var(--line);border-radius:6px;background:none;color:inherit;cursor:pointer';
          ub.onclick=function(){ __SQSTRUCT.remove(o.oid); row.style.opacity=.4; ub.textContent='되돌림 · 새로고침하면 반영'; ub.disabled=true; };
          row.append(hd,ds,tx,ub); lg.append(row); return; }
        var id=it.id, v=E[id], row=document.createElement('div'); row.style.cssText='padding:6px 0;border-bottom:1px dashed var(--line)';
        var hd=document.createElement('div'); hd.style.cssText='color:var(--sub);font-size:12px'; hd.textContent=(v.lang==='ko'?'KR':'EN')+' · '+(v.key||'')+' · '+(function(d){return isNaN(d)?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})(new Date(v.at))+(v.checked?' · 점검 완료':'')+(v.synced?'':' · 이 기기에만');
        var bf=document.createElement('div'); bf.style.cssText='text-decoration:line-through;opacity:.6'; bf.textContent=strip(v.orig);
        var af=document.createElement('div'); af.textContent=strip(v.html);
        var ub=document.createElement('button'); ub.type='button'; ub.textContent='되돌리기'; ub.style.cssText='margin-top:3px;font-size:12px;padding:2px 8px;border:1px solid var(--line);border-radius:6px;background:none;color:inherit;cursor:pointer';
        ub.onclick=function(){ SQEDIT.undo(id); row.style.opacity=.4; ub.textContent='되돌림 · 새로고침하면 반영'; ub.disabled=true; };
        var fd=fmtDiff(v.orig,v.html); if(strip(v.orig)===strip(v.html)){ bf.style.display='none'; af.style.opacity='.8'; }
        var fm=document.createElement('div'); fm.style.cssText='font-size:12.5px;color:var(--acc);margin-top:2px'; fm.textContent=fd.length?'서식: '+fd.join(' · '):'';
        row.append(hd,bf,af,fm,ub); lg.append(row); });
      pn.append(sec('내가 고친 곳 ('+LOG.length+')',lg)); pn.lastChild.classList.add('lg');
      // 고친 패턴: Claude가 찾고, 사용자가 전체 적용ㆍ기억 여부를 체크
      var pw=document.createElement('div'); pw.style.cssText='font-size:13px';
      var pb=document.createElement('button'); pb.type='button'; pb.textContent='고친 것들에서 패턴 찾기'; pb.style.cssText='border:1px solid var(--line);border-radius:8px;padding:5px 10px;background:none;color:inherit;cursor:pointer';
      var pst=document.createElement('span'); pst.style.cssText='margin-left:8px;color:var(--sub)';
      var plist=document.createElement('div'); plist.style.cssText='margin-top:8px';
      pw.append(pb,pst,plist); pn.append(sec('고친 패턴 — 전체 적용ㆍ기억할 것 체크',pw)); pn.lastChild.classList.add('lg');
      var PDB=null, PAT={};
      var DONEP=['pdm6u6m','pelz6hw','pl3xj7m','poza1l4','puf8f1s','p345hqe','p48w1r','p1vmws4','p2syj9l','p11ynxk','pd12qwh'];
      async function loadP(){ if(!PDB) return; try{ var q=await PDB.collection('patterns').get(); (q.docs||[]).forEach(function(d){ var v=Object.assign({},d.data()), l=PAT[d.id]; if(!l || (v.mt||0)>=(l.mt||0)) PAT[d.id]=v; }); }catch(e){}
        DONEP.forEach(function(id){ var p=PAT[id]; if(p && !p.done){ p.done=true; p.apply=true; p.remember=true; p.status='approved'; p.mt=Date.now(); putP(id); } }); }
      async function putP(id){ try{ localStorage.setItem('sqe-pat-'+id,JSON.stringify(PAT[id])) }catch(e){} if(PDB){ try{ await PDB.doc('patterns/'+id).set(PAT[id]); }catch(e){} } }
      async function drawP(){ try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('sqe-pat-')===0) PAT[k.slice(8)]=JSON.parse(localStorage.getItem(k)); } }catch(e){}
        await loadP(); plist.innerHTML='';
        var ks=Object.keys(PAT).sort(function(a,b){return (PAT[b].at||'').localeCompare(PAT[a].at||'')});
        if(!ks.length){ plist.textContent=ids.length<2?'두 곳 이상 고치면 패턴을 찾을 수 있어요.':'아직 찾은 패턴이 없어요.'; return; }
        ks.forEach(function(id){ var p=PAT[id], row=document.createElement('div'); row.style.cssText='border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:6px 0';
          var t=document.createElement('div'); t.style.fontWeight='700'; t.textContent=p.title; var d=document.createElement('div'); d.style.cssText='margin:3px 0;color:var(--sub)'; d.textContent=p.desc||'';
          var ex=document.createElement('div'); ex.style.cssText='font-size:12px;margin:3px 0'; ex.textContent=(p.examples||[]).slice(0,3).join('  /  ');
          var ctl=document.createElement('div'); ctl.style.cssText='display:flex;gap:14px;flex-wrap:wrap;margin-top:4px';
          [['apply','노트 전체에 적용'],['remember','앞으로도 기억']].forEach(function(o){ var l=document.createElement('label'); var c=document.createElement('input'); c.type='checkbox'; c.checked=!!p[o[0]]; c.onchange=function(){ p[o[0]]=c.checked; p.mt=Date.now(); p.status=(p.apply||p.remember)?'approved':'pending'; putP(id); }; l.append(c,' '+o[1]); ctl.append(l); });
          var del=document.createElement('button'); del.type='button'; del.textContent='아님(삭제)'; del.style.cssText='margin-left:auto;font-size:12px;border:0;background:none;color:var(--sub);cursor:pointer;text-decoration:underline';
          del.onclick=async function(){ delete PAT[id]; try{localStorage.removeItem('sqe-pat-'+id)}catch(e){} if(PDB){ try{ await PDB.doc('patterns/'+id).delete(); }catch(e){} } row.remove(); };
          ctl.append(del);
          var stx=document.createElement('div'); stx.style.cssText='font-size:12px;color:var(--sub)'; stx.textContent=p.done?'Claude가 반영 완료':(p.apply||p.remember?'체크됨 — Claude가 다음에 반영해요':'');
          row.append(t,d,ex,ctl,stx); plist.append(row); }); }
      pb.onclick=async function(){ if(ids.length<2){ pst.textContent='두 곳 이상 고친 뒤에 눌러 주세요'; return; }
        var SMP=null; try{ SMP=await claude.use('sample'); }catch(e){}
        if(!SMP){ pst.textContent='이 화면에서는 Claude를 쓸 수 없어요 — 채팅에서 "패턴 찾아줘"라고 하면 제가 찾아요'; return; }
        pst.textContent='찾는 중…';
        var items=ids.slice(0,60).map(function(id){ var v=E[id]; return {lang:v.lang, before:strip(v.orig), after:strip(v.html)}; });
        var prompt=['아래는 사용자가 영국 SQE1 공부 노트에서 직접 고친 문장들이다(고치기 전 → 고친 뒤).',
          '여러 곳에 반복해서 나타나는 수정 습관ㆍ규칙(용어 선택, 표기, 강조, 문장 구조, 영어 병기, 괄호, 라벨 등)을 찾아라. 한 번만 있는 단순 오타 수정은 빼라.',
          '각 패턴마다 title(짧은 규칙 한 줄), desc(무엇을 어떻게 바꾸는지), examples(실제 예 1~3개, "전 → 후" 형식)를 써라.',
          '출력: [{"title":"","desc":"","examples":[""]}] JSON 배열만. 최대 8개.', JSON.stringify(items)].join('\n');
        try{ var arr=await SMP.json(prompt); if(!Array.isArray(arr)) throw 0; var n=0;
          arr.forEach(function(p){ if(!p||!p.title) return; var id='p'+Math.abs([].reduce.call(p.title,function(h,c){return (h*31+c.charCodeAt(0))|0},7)).toString(36); if(PAT[id]) return; PAT[id]={title:p.title,desc:p.desc||'',examples:p.examples||[],apply:false,remember:false,status:'pending',at:new Date().toISOString()}; putP(id); n++; });
          pst.textContent=n?('패턴 '+n+'개를 찾았어요. 맞는 것만 체크하세요.'):'새 패턴이 없어요'; drawP();
        }catch(e){ pst.textContent='찾지 못했어요. 잠시 뒤 다시 눌러 주세요'; } };
      (async function(){ try{ if(window.claude&&claude.use) PDB=await claude.use('db'); }catch(e){} drawP(); })();
    }
    pn.append(sec('한국어 화면의 영어 병기',opts([['on','보이기'],['off','숨기기']],S.eg,function(v){S.eg=v;save()})));
    pn.append(sec('본문 글씨 크기',fz));
    pn.append(sec('한글 본문 글꼴',opts(Object.keys(KO).map(function(k){return [k,KO[k][0],'font-family:'+KO[k][1]]}),S.ko,function(v){S.ko=v;save()})));
    pn.append(sec('영문 본문 글꼴',opts(Object.keys(EN).map(function(k){if(k==='noto')needGoogle('Noto Sans');return [k,EN[k][0],'font-family:'+EN[k][1]]}),S.en,function(v){S.en=v;save()})));
    pn.append(sec('여백 손글씨',opts(HW.map(function(o){return [o[0],o[1],"font-family:'"+o[0]+"';color:"+S.hwc]}),S.hw,function(v){S.hw=v;save()},'hw')));
    var r=document.createElement('div'); r.className='row'; var rg=document.createElement('input'); rg.type='range'; rg.min=0.7; rg.max=1.5; rg.step=0.05; rg.value=S.hws; var rv=document.createElement('span'); rv.textContent=Math.round(S.hws*100)+'%';
    rg.oninput=function(){ S.hws=+rg.value; rv.textContent=Math.round(S.hws*100)+'%'; document.documentElement.style.setProperty('--hws',S.hws); pvx.style.fontSize=(1.275*S.hws)+'em'; };
    rg.onchange=function(){ save(); };
    r.append(rg,rv); pn.append(sec('손글씨 크기',r));
    pn.append(sec('손글씨 굵기',opts([['off','보통'],['on','굵게']],S.hwb||'off',function(v){S.hwb=v;save()})));
    var pv=document.createElement('div'); pv.className='pv'; var pvx=document.createElement('span'); pvx.style.cssText="font-family:'"+S.hw+"';color:"+S.hwc+";font-size:"+(1.275*S.hws)+"em;font-weight:"+(S.hwb==='on'?700:400); pvx.textContent='예: 술 취한 조종사인 줄 알면서 탄 승객 — Morris v Murray'; pv.append('미리보기  ',pvx); pn.append(pv);
    pn.append(sec('손글씨 색',opts(INK.map(function(o){return [o[0],'','background:'+o[0],o[1]]}),S.hwc,function(v){S.hwc=v;S.hwcSet=1;save()})));
    pn.lastChild.querySelectorAll('button').forEach(function(b){b.classList.add('sw')});
    pn.append(sec('종이 색',opts(Object.keys(PP).map(function(k){return [k,PP[k][0],PP[k][1]?'background:'+PP[k][1]:'background:#fbf8f1']}),S.pp,function(v){S.pp=v;if(S.mode==='dark')S.mode='light';save()})));
    pn.append(sec('바깥 배경',opts(Object.keys(BG).map(function(k){return [k,BG[k][0],BG[k][1]&&BG[k][1]!=='dark'?'background:'+BG[k][1]:'background:#e8e3d9']}),S.bg,function(v){S.bg=v;if(S.mode==='dark')S.mode='light';save()})));
    var rs=document.createElement('div'); rs.className='opts'; var rb=document.createElement('button'); rb.type='button'; rb.textContent='처음 설정으로'; rb.onclick=function(){S=Object.assign({},D);save()}; rs.append(rb); pn.append(sec('',rs));
    var ft=document.createElement('div'); ft.className='set-ft'; ft.innerHTML='<span>'+(DIRTY?'바꾼 설정이 있어요':'')+'</span><button type="button" class="cx">취소</button><button type="button" class="ok">저장</button>'; ft.querySelector('.cx').onclick=cancel; ft.querySelector('.ok').onclick=commit; pn.append(ft);
  }
  var MODE='set';
  function open(){ MODE='set'; SNAP=JSON.stringify(S); DIRTY=false; render(); ov.classList.add('on'); }
  function openLog(){ MODE='log'; SNAP=JSON.stringify(S); DIRTY=false; render(); ov.classList.add('on'); }
  function add(){ if(!window.SQS){ setTimeout(add,300); return; }
    try{ var lgb=SQS.tb('편집 기록',openLog); lgb.parentElement.firstChild.nodeValue='편집 기록'; }catch(e){}
    try{ var n=SQS.tb('설정',open); n.parentElement.firstChild.nodeValue='설정'; }catch(e){}
    try{ var bn=SQS.bbtn('study','설정',open).parentElement; var sv=bn.querySelector('svg'); if(sv) sv.outerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="2.6"/><path d="M10 1.8v2.1M10 16.1v2.1M18.2 10h-2.1M3.9 10H1.8M15.8 4.2l-1.5 1.5M5.7 14.3l-1.5 1.5M15.8 15.8l-1.5-1.5M5.7 5.7L4.2 4.2"/><circle cx="10" cy="10" r="5.6"/></svg>'; }catch(e){} }
  add();
  window.SQSET={open:open, openLog:openLog};
  (function hideStudy(n){ var b=[].slice.call(document.querySelectorAll('nav button')).find(function(x){var sp=x.querySelector('span'); return sp&&sp.textContent.trim()==='공부'}); if(b) b.style.display='none'; else if(n<20) setTimeout(function(){hideStudy(n+1)},300); })(0);

  /* 손편집 내보내기: db edits/struct/gledits + 이 기기에만 있는 sqe-ed-* 를 JSON 파일 하나로 */
  async function exportEdits(btn){
    var old=btn.textContent; btn.textContent='모으는 중…'; btn.disabled=true;
    var out={exported:new Date().toISOString(),artifact:'ffc58889-155e-4acd-a5c6-23ae092973aa',note:'edits=줄 손편집(id=lang_절키_줄번호), struct=줄 나누기·새 줄·불릿 이동 기록, gledits=용어 풀이 손편집, localOnly=이 기기에만 저장된 편집. 무시 목록 REVOKE/SREV는 js/32-in-page-editing.js 참조',collections:{},localOnly:{}};
    try{
      var db=(window.claude&&claude.use)?await claude.use('db'):null;
      if(db){ for(var c of ['edits','struct','gledits']){ try{ var qs=await db.collection(c).get(); var docs=qs.docs||[]; if(!docs.length&&qs.forEach) qs.forEach(function(d){docs.push(d)}); out.collections[c]=docs.map(function(d){ return {id:d.id,data:d.data?d.data():d}; }); }catch(e){ out.collections[c]={error:String(e)}; } } }
      for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(/^sqe-ed-/.test(k)){ var id=k.slice(7), inDb=(out.collections.edits||[]).some&&out.collections.edits.some(function(x){return x.id===id}); if(!inDb){ try{ out.localOnly[id]=JSON.parse(localStorage.getItem(k)); }catch(e){ out.localOnly[id]=localStorage.getItem(k); } } } }
      var txt=JSON.stringify(out,null,1), name='sqe1-hand-edits-'+out.exported.slice(0,10)+'.json';
      var ok=false; try{ var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'})); a.download=name; document.body.append(a); a.click(); a.remove(); ok=true; }catch(e){}
      try{ await navigator.clipboard.writeText(txt); btn.textContent=(ok?'파일 저장 + ':'')+'클립보드 복사됨'; }catch(e){ btn.textContent=ok?'파일로 저장됨':'저장 실패'; }
      var n=Object.keys(out.collections).map(function(c){ var v=out.collections[c]; return c+' '+(v.length||0); }).join(', ');
      btn.title=n; btn.textContent+=' ('+n+')';
    }catch(e){ btn.textContent='실패: '+e; }
    btn.disabled=false; setTimeout(function(){ btn.textContent=old; },8000);
  }
})();

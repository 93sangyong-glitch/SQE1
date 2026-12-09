/* qcard-end */
(function(){
  var CODE={tab1:'BLP',tab2:'DR',tab3:'LS',tab4:'ETH',tab5:'CON',tab6:'TORT',tab7:'LSYS',tab8:'WILL',tab9:'TRST',tab10:'LAND',tab11:'ACC',tab12:'PROP',tab13:'CRIM',tab14:'CRPR'};
  var FLK1=['tab1','tab2','tab5','tab6','tab7'],FLK2=['tab8','tab9','tab10','tab11','tab12','tab13','tab14','tab3','tab4'];
  var ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var kr=function(){return document.body.classList.contains('kr')};
  var LAB={},Q=[];
  var NAME={tab1:'BLP',tab2:'DR',tab3:'Legal Services',tab4:'Ethics',tab5:'Contract',tab6:'Tort',tab7:'Legal System',tab8:'Wills',tab9:'Trusts',tab10:'Land',tab11:'Accounts',tab12:'Property',tab13:'Crim Liability',tab14:'Crim Practice'};
  function tabName(t){return NAME[t]||t}
  function subLabel(sub,ko){return sub.key+' '+headText(sub.t,ko).replace(/^([IVX]+|[A-Z])\.\s*/,'')}
  function subHead(tab,rom,let){
    var pane=$('.pane[data-tab="'+tab+'"]');if(!pane)return null;
    var ri=ROM.indexOf(rom);if(ri<0)return null;var h2=pane.querySelector(':scope>h2#p'+(ri+1));if(!h2)return null;
    if(!let)return {el:h2,key:rom,t:h2};
    var li=let.charCodeAt(0)-65,x=h2.nextElementSibling,n=-1;
    while(x&&x.tagName!=='H2'){if(x.tagName==='H3'){n++;if(n===li)return {el:x,key:rom+'.'+let,t:x}}x=x.nextElementSibling}
    return {el:h2,key:rom,t:h2};
  }
  function headText(el,ko){var c=el.cloneNode(true);$$('sup,button,.qid,.qsub,.hn',c).forEach(function(x){x.remove()});var k=ko&&c.querySelector('.ko');var t=(k||c).textContent;if(!k){var e=c.querySelector('.en');if(e)t=e.textContent}return t.replace(/\s+/g,' ').trim()}
  function build(){
    if(!window.IA||!IA.Q||!IA.Q.length)return false;
    var rev={};Object.keys(NAME).forEach(function(t){rev[NAME[t]]=t});
    var keepPK=Q.filter(function(x){return x.pk});
    Q=IA.Q.map(function(q){
      var sid=(q.sec&&q.sec.id||'').replace(/[bc]$/,'');var tab='tab'+sid.slice(1);
      var refP=null;$$('p',q.det).forEach(function(p){if(/아웃라인:/.test(p.textContent))refP=p});
      var ref=refP?refP.textContent.replace(/^[\s\S]*?아웃라인:\s*/,'').trim():'';
      var m=ref.match(/^(.*?)\s*탭\s*›\s*([IVX]+)(?:\.([A-Z]))?/),sub=null;
      if(m){var t2=rev[m[1].trim()]||tab;sub=subHead(t2,m[2],m[3]);if(sub)sub.tab=t2}
      return {q:q,n:+q.n,tab:tab,id:(CODE[tab]||'Q')+'-'+String(q.n).padStart(3,'0'),sub:sub,refP:refP};
    });
    Q.forEach(function(x){
      if(x.q.h.querySelector('.qid'))return;
      var id=document.createElement('span');id.className='qid';id.textContent=x.id;
      x.q.h.insertBefore(id,x.q.again||null);
      if(x.sub){var a=document.createElement('a');a.className='qsub';a.textContent=subLabel(x.sub,false);a.onclick=function(e){e.preventDefault();e.stopPropagation();var h=x.q.h;IA.goEl(x.sub.el);if(window.SQBACK)SQBACK.show('문제로 돌아가기 · '+x.id,function(){h.scrollIntoView({block:'start',behavior:'smooth'})})};x.q.h.insertBefore(a,x.q.again||null)}
    });
    if(keepPK.length)Array.prototype.push.apply(Q,keepPK);
    return true;
  }
  // ---------- 설정 ----------
  var st=function(){return IA.st},cfg=function(){var s=st();s.qcard=s.qcard||{tabs:[],subs:[],order:'seq',scope:'new',n:20};if(!s.qcard.v2){s.qcard.v2=1;if(s.qcard.scope==='all')s.qcard.scope='new';}return s.qcard};
  var cf=document.createElement('div');cf.className='qcfg';document.body.append(cf);
  cf.onclick=function(e){if(e.target===cf)cf.classList.remove('on')};
  function pool(c){return Q.filter(function(x){if(c.tabs.length&&c.tabs.indexOf(x.tab)<0)return false;if(c.tabs.length===1&&c.subs.length&&!(x.sub&&c.subs.indexOf(x.sub.key)>=0))return false;var p=st().quiz[x.q.n];if(c.scope==='new'&&p)return false;if(c.scope==='wrong'&&!(p&&p!==x.q.ans))return false;if(c.scope==='flag'&&!(QX()[x.q.n]&&QX()[x.q.n].f))return false;return true})}
  function openCfg(){
    if(!Q.length&&!build())return;var c=cfg();
    var tabs=Object.keys(CODE);
    var chip=function(on,html,fn,cls){var b=document.createElement('button');b.type='button';b.className=on?'on':'';b.innerHTML=html;b.onclick=fn;return b};
    function draw(){
      cf.innerHTML='<div class="pn"><div style="display:flex;justify-content:space-between;align-items:center"><h4>문제 카드로 풀기</h4><button class="x" type="button">닫기</button></div><p style="margin:0;color:var(--sub);font-size:13.5px">과목과 소목차를 고르고, 순서대로나 랜덤으로 한 장씩 풀어요.</p><div class="lab">과목</div><div class="chips sj"></div><div class="subw"></div><div class="lab">순서</div><div class="chips od"></div><div class="lab">어떤 문제</div><div class="chips sc"></div><div class="lab">몇 문제</div><div class="chips nn"></div><div class="foot"><span class="cnt"></span><button class="go" type="button">시작</button></div></div>';
      $('.x',cf).onclick=function(){cf.classList.remove('on')};
      var sj=$('.sj',cf);
      sj.append(chip(!c.tabs.length,'전체',function(){c.tabs=[];c.subs=[];draw()}));
      sj.append(chip(c.tabs.length&&FLK1.every(function(t){return c.tabs.indexOf(t)>=0})&&c.tabs.length===FLK1.length,'FLK1',function(){c.tabs=FLK1.slice();c.subs=[];draw()}));
      sj.append(chip(c.tabs.length&&FLK2.every(function(t){return c.tabs.indexOf(t)>=0})&&c.tabs.length===FLK2.length,'FLK2',function(){c.tabs=FLK2.slice();c.subs=[];draw()}));
      tabs.forEach(function(t){var n=Q.filter(function(x){return x.tab===t}).length;sj.append(chip(c.tabs.indexOf(t)>=0,esc(tabName(t))+'<small>'+n+'</small>',function(){var i=c.tabs.indexOf(t);if(i>=0)c.tabs.splice(i,1);else c.tabs.push(t);c.subs=[];draw()}))});
      if(c.tabs.length===1){
        var w=$('.subw',cf);w.innerHTML='<div class="lab">소목차 <small style="font-weight:500;color:var(--sub)">안 고르면 전체</small></div><div class="chips sub"></div>';var sb=$('.sub',w);var seen={};
        Q.filter(function(x){return x.tab===c.tabs[0]&&x.sub}).forEach(function(x){var k=x.sub.key;if(!seen[k])seen[k]={n:0,t:x.sub.t};seen[k].n++});
        Object.keys(seen).sort(function(a,b){var pa=a.split('.'),pb=b.split('.');return ROM.indexOf(pa[0])-ROM.indexOf(pb[0])||(pa[1]||'').localeCompare(pb[1]||'')}).forEach(function(k){
          sb.append(chip(c.subs.indexOf(k)>=0,esc(subLabel({key:k,t:seen[k].t},kr()))+'<small>'+seen[k].n+'</small>',function(){var i=c.subs.indexOf(k);if(i>=0)c.subs.splice(i,1);else c.subs.push(k);draw()}))});
      }
      [['seq','순서대로'],['rand','랜덤']].forEach(function(o){$('.od',cf).append(chip(c.order===o[0],o[1],function(){c.order=o[0];draw()}))});$('.od',cf).append(chip(!!c.exam,c.exam?'시험 모드 ✓':'시험 모드',function(){c.exam=!c.exam;draw()}));c.src='all';
      [['all','전체'],['new','안 푼 것'],['wrong','틀린 것'],['flag','⚑ 표시한 것']].forEach(function(o){$('.sc',cf).append(chip(c.scope===o[0],o[1],function(){c.scope=o[0];draw()}))});
      [[10,'10'],[20,'20'],[50,'50'],[0,'전부']].forEach(function(o){$('.nn',cf).append(chip(c.n===o[0],o[1],function(){c.n=o[0];draw()}))});
      var P=pool(c),k=c.n?Math.min(c.n,P.length):P.length;
      $('.cnt',cf).textContent='해당 '+P.length+'문제 · '+k+'장';$('.go',cf).disabled=!k;
      $('.go',cf).onclick=function(){IA.save();cf.classList.remove('on');var S=P.slice();if(c.order==='rand')S.sort(function(){return Math.random()-.5});else S.sort(function(a,b){return a.n-b.n});run(c.n?S.slice(0,c.n):S,{exam:!!c.exam})};
    }
    draw();cf.classList.add('on');
  }
  // ---------- 카드 ----------
  var cv=document.createElement('div');cv.className='qcv';cv.innerHTML='<div class="top"><button class="x" type="button">✕</button><div class="pr"><i></i></div><span class="meta"></span></div><div class="stage"></div><div class="nav"><button class="ghost pv" type="button">이전</button><button class="nx" type="button">다음</button></div>';document.body.append(cv);
  var S=[],i=0,res={},dir=1;
  function close(){cv.classList.remove('on');document.documentElement.style.overflow='';try{clearInterval(tick);ap.hidden=true;gv.hidden=true}catch(e){}}
  $('.x',cv).onclick=close;
  function run(set,opt){S=set;i=0;res={};dir=1;exam=!!(opt&&opt.exam);examDone=false;tStart=Date.now();QT={};cv.classList.add('on');document.documentElement.style.overflow='hidden';draw()}
  function clone(el){var c=el.cloneNode(true);$$('button,.qid,.qsub',c).forEach(function(x){x.remove()});$$('[contenteditable],[data-ed]',c).concat([c]).forEach(function(z){z.removeAttribute('contenteditable');z.removeAttribute('data-ed');z.classList&&z.classList.remove('vi-tgt','ed-dirty','sel','x')});return c.innerHTML}
  function draw(){
    var stg=$('.stage',cv);stg.scrollTop=0;
    if(i>=S.length){return end()}
    var x=S[i],q=x.q;$('.meta',cv).textContent=(i+1)+' / '+S.length;$('.pr i',cv).style.width=(i/S.length*100)+'%';
    var subt=x.sub?subLabel(x.sub,kr()):'';
    var html='<div class="card'+(dir<0?' back':'')+'"><div class="hd"><span class="id">'+esc(x.id)+'</span><span class="sj">'+esc(tabName(x.tab))+'</span>'+(subt?'<span class="sb">'+esc(subt)+'</span>':'')+'</div><div class="stem">'+q.els.map(function(e){return e.matches('ul,ol,details,h3')?'':'<p>'+clone(e)+'</p>'}).join('')+'</div><ul class="o">'+q.opts.map(function(li){return '<li data-l="'+li.dataset.l+'">'+clone(li)+'</li>'}).join('')+'</ul><div class="ex" hidden></div></div>';
    stg.innerHTML=html;
    var out=function(){var keep=i,K=S;close();IA.goEl(x.sub.el);if(window.SQBACK)SQBACK.show('문제로 돌아가기 · '+x.id+' ('+(keep+1)+'/'+K.length+')',function(){S=K;i=keep;dir=1;cv.classList.add('on');document.documentElement.style.overflow='hidden';draw()})};
    var sb=$('.sb',stg);if(sb)sb.onclick=out;
    var ul=$('ul.o',stg);
    var show=function(l){
      ul.classList.add('done');$$('li',ul).forEach(function(li){li.classList.toggle('right',li.dataset.l===q.ans);li.classList.toggle('wrong',li.dataset.l===l&&l!==q.ans)});
      var ex=$('.ex',stg);ex.hidden=false;ex.innerHTML=[].slice.call(q.det.children).filter(function(e){return e.tagName!=='SUMMARY'}).map(function(e){return e===x.refP?'<p class="ref">'+clone(e)+'</p>':'<p>'+clone(e)+'</p>'}).join('');
      var ax=qx(q.n).annx;if(ax)ex.innerHTML=ax;
      var r=$('.ref',ex);if(r&&x.sub)r.onclick=out;
      if(l!==undefined&&!draw._re)setTimeout(function(){stg.scrollTo({top:Math.max(0,ex.offsetTop-ul.offsetHeight*0.35),behavior:'smooth'})},60);
    };
    var curL=null,cb=document.createElement('button');cb.type='button';cb.className='qconfirm';cb.textContent='확정';cb.disabled=true;ul.after(cb);
    $$('li',ul).forEach(function(li){var xb=document.createElement('button');xb.type='button';xb.className='ox';xb.title='오답 지우기';xb.setAttribute('aria-label','오답 지우기');
      xb.onclick=function(e){e.stopPropagation();if(ul.classList.contains('done'))return;li.classList.toggle('x');if(li.classList.contains('x')&&curL===li){li.classList.remove('sel');curL=null}cb.disabled=!curL};li.append(xb);
      li.onclick=function(){if(ul.classList.contains('done')||li.classList.contains('x'))return;if(curL)curL.classList.remove('sel');curL=li;li.classList.add('sel');cb.disabled=false}});
    if(exam&&!examDone)cb.textContent='답 저장';
    cb.onclick=function(){if(!curL)return;var l=curL.dataset.l;res[x.n]=l;QT[x.n]=(QT[x.n]||0)+Math.round((Date.now()-qStart)/1000);qStart=Date.now();if(exam&&!examDone){cb.textContent='저장됨 ✓';cb.disabled=true;setTimeout(function(){if(i+1<S.length){i++;dir=1;draw()}},350);return}var s=st();var first=!s.quiz[q.n];if(first){s.quiz[q.n]=l;try{IA.paintQ(q)}catch(e){}}IA.save();document.dispatchEvent(new CustomEvent('sqe-pick',{detail:{n:q.n,ok:l===q.ans,src:'card',first:first,sec:QT[x.n]}}));cb.remove();show(l);confRow(x,stg)};
    if(res[x.n]){if(exam&&!examDone){var sl=$('li[data-l="'+res[x.n]+'"]',ul);if(sl){sl.classList.add('sel');curL=sl}cb.textContent='답 바꾸기';cb.disabled=false}else{cb.remove();draw._re=1;show(res[x.n]);draw._re=0}}
    qAfter(x,stg);
    $('.pv',cv).disabled=i===0;$('.nx',cv).textContent=i+1<S.length?'다음':'결과 보기';$('.nav',cv).style.display='';
  }
  function end(){if(exam&&!examDone){examDone=true;S.forEach(function(x){var l=res[x.n];if(!l)return;var s0=st();var first=!s0.quiz[x.q.n];if(first){s0.quiz[x.q.n]=l;try{IA.paintQ(x.q)}catch(e){}}document.dispatchEvent(new CustomEvent('sqe-pick',{detail:{n:x.q.n,ok:l===x.q.ans,src:'exam',first:first,sec:QT[x.n]}}))});IA.save()}
    clearInterval(tick);
    $('.pr i',cv).style.width='100%';$('.meta',cv).textContent='끝';$('.nav',cv).style.display='none';
    var ok=S.filter(function(x){return res[x.n]===x.q.ans}).length,miss=S.filter(function(x){return res[x.n]&&res[x.n]!==x.q.ans}),skip=S.filter(function(x){return !res[x.n]}).length;
    var stg=$('.stage',cv);stg.innerHTML='<div class="end"><p style="margin:0;color:var(--sub)">맞힌 문제</p><p class="big">'+ok+' / '+S.length+'</p>'+(skip?'<p style="color:var(--sub);margin:0">안 푼 카드 '+skip+'장</p>':'')+(miss.length?'<p style="margin-top:18px;font-weight:700">틀린 문제 — 누르면 그 카드로</p><div class="miss"></div>':'<p style="margin-top:18px">틀린 문제가 없어요.</p>')+'<p style="display:flex;gap:10px;justify-content:center;margin-top:20px"></p></div>';
    var mw=$('.miss',stg);miss.forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x.id;b.onclick=function(){i=S.indexOf(x);dir=-1;draw()};mw.append(b)});
    var row=stg.querySelector('.end>p:last-child');
    var mk=function(t,cls,fn){var b=document.createElement('button');b.type='button';b.textContent=t;b.className=cls;b.style.cssText='border:2px solid var(--ink);border-radius:99px;padding:9px 18px;font:700 14px/1 inherit;font-family:inherit;cursor:pointer;'+(cls==='pri'?'background:var(--ink);color:var(--paper)':'background:var(--paper);color:var(--ink)');b.onclick=fn;row.append(b)};
    if(miss.length)mk('틀린 것만 다시','pri',function(){run(miss)});
    mk('학습 통계','',function(){close();openStats()});mk('다른 범위로','',function(){close();openCfg()});mk('닫기','',close);
  }
  $('.pv',cv).onclick=function(){if(i>0){i--;dir=-1;draw()}};
  $('.nx',cv).onclick=function(){i++;dir=1;draw()};
  addEventListener('keydown',function(e){if(!cv.classList.contains('on'))return;if(e.key==='Escape')close();if(e.key==='ArrowRight'&&i<S.length){i++;dir=1;draw()}if(e.key==='ArrowLeft'&&i>0){i--;dir=-1;draw()}if(/^[a-eA-E]$/.test(e.key)){var li=$('.stage ul.o li[data-l="'+e.key.toUpperCase()+'"]',cv);li&&li.click()}if(e.key==='Enter'){var c=$('.stage .qconfirm',cv);if(c&&!c.disabled){e.preventDefault();c.click()}}});
  var sx=0,sy=0;cv.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
  cv.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5){if(dx<0&&i<S.length){i++;dir=1;draw()}else if(dx>0&&i>0){i--;dir=-1;draw()}}},{passive:true});
  new MutationObserver(function(){if(cv.classList.contains('on')&&i<S.length){var y=$('.stage',cv).scrollTop;draw();$('.stage',cv).scrollTop=y}if(cf.classList.contains('on'))openCfg()}).observe(document.body,{attributes:true,attributeFilter:['class']});
  // ---------- 학습 기록ㆍ통계 ----------
  function qlog(){var s=st();if(!Array.isArray(s.qlog))s.qlog=[];return s.qlog}
  document.addEventListener('sqe-pick',function(e){var d=e.detail||{};if(!d.n)return;var L=qlog();L.push([isNaN(+d.n)?d.n:+d.n,d.ok?1:0,Math.floor(Date.now()/1000),d.sec||0]);if(L.length>6000)L.splice(0,L.length-6000);try{IA.save()}catch(x){}});
  function dk(ts){var d=new Date(ts*1000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function dlab(k){var p=k.split('-');var t=dk(Date.now()/1000),y=dk(Date.now()/1000-86400);return k===t?'오늘':k===y?'어제':(+p[1])+'. '+(+p[2])+'.'}
  var sv=document.createElement('div');sv.className='qst';document.body.append(sv);
  sv.onclick=function(e){if(e.target===sv)sv.classList.remove('on')};
  var selDay=null;
  function pct(a,b){return b?Math.round(a/b*100):0}
  function openStats(){
    if(!Q.length&&!build())return;
    var byN={};Q.forEach(function(x){byN[x.n]=x});
    var L=qlog(),today=dk(Date.now()/1000);
    var days={};L.forEach(function(r){var k=dk(r[2]);(days[k]=days[k]||[]).push(r)});
    var dkeys=Object.keys(days).sort();
    if(!selDay||!days[selDay])selDay=days[today]?today:dkeys[dkeys.length-1]||today;
    var streak=0;for(var d=0;d<400;d++){var k=dk(Date.now()/1000-d*86400);if(days[k])streak++;else if(d>0)break}
    var tot=L.length,ok=L.filter(function(r){return r[1]}).length;
    var tD=days[today]||[],tOk=tD.filter(function(r){return r[1]}).length;
    var firstOk=0,firstN=0;Object.keys(st().quiz||{}).forEach(function(n){var x=byN[n];if(!x)return;firstN++;if(st().quiz[n]===x.q.ans)firstOk++});
    // 최근 14일
    var bars='';var mx=1;var rng=[];for(var d2=13;d2>=0;d2--){var k2=dk(Date.now()/1000-d2*86400);var a=days[k2]||[];rng.push([k2,a.length,a.filter(function(r){return r[1]}).length]);mx=Math.max(mx,a.length)}
    rng.forEach(function(z){var h=Math.round(z[1]/mx*64),hr=z[1]?Math.round(z[2]/z[1]*h):0;bars+='<button type="button" class="bc'+(z[0]===selDay?' on':'')+'" data-d="'+z[0]+'" title="'+dlab(z[0])+' · '+z[1]+'문제 · 정답률 '+pct(z[2],z[1])+'%"><span class="bw" style="height:'+h+'px"><i style="height:'+hr+'px"></i></span><small>'+(+z[0].slice(8))+'</small></button>'});
    // 과목별
    var sj={};L.forEach(function(r){var x=byN[r[0]];if(!x)return;var o=sj[x.tab]=sj[x.tab]||{a:0,o:0,u:{}};o.a++;o.o+=r[1];o.u[r[0]]=1});
    var sjRows=Object.keys(CODE).filter(function(t){return sj[t]}).map(function(t){var o=sj[t],all=Q.filter(function(x){return x.tab===t}).length,u=Object.keys(o.u).length,p=pct(o.o,o.a);return '<div class="row"><span class="nm">'+esc(tabName(t))+'</span><span class="mt"><i style="width:'+p+'%" class="'+(p<60?'lo':p<80?'mid':'hi')+'"></i></span><span class="pc">'+p+'%</span><span class="sm">'+o.a+'회 · '+u+'/'+all+'문제</span></div>'}).join('');
    // 약한 소목차
    var sb={};L.forEach(function(r){var x=byN[r[0]];if(!x||!x.sub)return;var k=x.tab+'|'+x.sub.key;var o=sb[k]=sb[k]||{a:0,o:0,x:x};o.a++;o.o+=r[1]});
    var weak=Object.keys(sb).filter(function(k){return sb[k].a>=3}).sort(function(a,b){return sb[a].o/sb[a].a-sb[b].o/sb[b].a||sb[b].a-sb[a].a}).slice(0,6);
    var wkRows=weak.map(function(k){var o=sb[k],p=pct(o.o,o.a);return '<button type="button" class="wk" data-k="'+esc(k)+'"><b>'+esc(tabName(o.x.tab))+'</b> '+esc(subLabel(o.x.sub,kr()))+'<span>'+p+'% · '+o.a+'회</span></button>'}).join('');
    // 고른 날의 문제
    var dl=(days[selDay]||[]).slice().reverse();var seen={};
    var dayRows=dl.map(function(r){var x=byN[r[0]];if(!x)return '';return '<button type="button" class="dq '+(r[1]?'ok':'ng')+'" data-n="'+r[0]+'" title="'+new Date(r[2]*1000).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})+'">'+(r[1]?'✓ ':'✗ ')+esc(x.id)+'</button>'}).join('');
    var dWrong=dl.filter(function(r){return !r[1]&&byN[r[0]]}).map(function(r){return byN[r[0]]}).filter(function(x){if(seen[x.n])return false;seen[x.n]=1;return true});
    var sd=days[selDay]||[],sdOk=sd.filter(function(r){return r[1]}).length;
    sv.innerHTML='<div class="pn"><div class="hdr"><h4>학습 통계</h4><button class="x" type="button">닫기</button></div>'+
      (tot?'':'<p class="note">문제를 확정하면 그날그날 기록이 쌓여요.  기록은 이 기능을 넣은 오늘부터 남아요.</p>')+
      '<div class="kp"><div><small>오늘</small><b>'+tD.length+'</b><em>'+(tD.length?pct(tOk,tD.length)+'%':'—')+'</em></div><div><small>연속 학습</small><b>'+streak+'일</b><em>&nbsp;</em></div><div><small>누적 풀이</small><b>'+tot+'</b><em>'+(tot?pct(ok,tot)+'%':'—')+'</em></div><div><small>첫 시도 정답률</small><b>'+(firstN?pct(firstOk,firstN)+'%':'—')+'</b><em>'+firstN+' / '+Q.length+'문제</em></div></div>'+
      '<div class="lab">최근 14일 <small>막대 = 푼 수, 진한 부분 = 맞힌 수 · 누르면 그날 문제</small></div><div class="bars">'+bars+'</div>'+
      '<div class="lab">'+dlab(selDay)+'에 푼 문제 <small>'+(sd.length?sd.length+'문제 · 정답률 '+pct(sdOk,sd.length)+'%':'기록 없음')+'</small></div><div class="dqs">'+(dayRows||'<span class="note">이날은 푼 문제가 없어요</span>')+'</div>'+
      (dWrong.length?'<div class="acts"><button type="button" class="pri rw">이날 틀린 '+dWrong.length+'문제 다시</button></div>':'')+
      (sjRows?'<div class="lab">과목별 정답률</div><div class="sjs">'+sjRows+'</div>':'')+
      (wkRows?'<div class="lab">약한 소목차 <small>3회 이상 푼 곳 중 정답률 낮은 순 · 누르면 그 소목차만 풀기</small></div><div class="wks">'+wkRows+'</div>':'')+
      '</div>';
    $('.x',sv).onclick=function(){sv.classList.remove('on')};
    $$('.bc',sv).forEach(function(b){b.onclick=function(){selDay=b.dataset.d;openStats()}});
    $$('.dq',sv).forEach(function(b){b.onclick=function(){var x=byN[b.dataset.n];if(x){sv.classList.remove('on');run([x])}}});
    var rw=$('.rw',sv);if(rw)rw.onclick=function(){sv.classList.remove('on');run(dWrong)};
    $$('.wk',sv).forEach(function(b){b.onclick=function(){var k=b.dataset.k.split('|');var P=Q.filter(function(x){return x.tab===k[0]&&x.sub&&x.sub.key===k[1]});sv.classList.remove('on');run(P)}});
    sv.classList.add('on');
  }
  window.SQSTATS={open:openStats};


  // ---------- 피클 문제뱅크 (qbank.json) ----------
  var PKQ=[],pkLoaded=false;
  function gko(t){return esc(t).replace(/⟦(.+?)⟧/g,'<sup class="eg">$1</sup>').replace(/  /g,'&nbsp; ')}
  function mkEl(tag,html,cls){var e=document.createElement(tag);if(cls)e.className=cls;e.innerHTML=html;return e}
  function pkLoad(){if(pkLoaded)return;pkLoaded=true;Promise.all(['qbank.json','qbank2.json','qbank3.json'].map(function(u){return fetch(u).then(function(r){return r.ok?r.json():[]}).catch(function(){return []})})).then(function(two){var seen={};two[1].forEach(function(o){if(o&&o.card)seen[o.card]=1});var arr=two[0].concat(two[1],(two[2]||[]).filter(function(o){return o&&!seen[o.card]}));
    arr.forEach(function(o){if(!o||!o.id||!o.opts||!o.opts[o.ans])return;
      var KO=!!o.stem_ko,ok=o.opts_ko||{};function bi(en,ko){return KO&&ko?'<span class="pk-en">'+en+'</span><span class="pk-ko">'+gko(ko)+'</span>':en}
      var els=[mkEl('p',bi(esc(o.stem),o.stem_ko)),mkEl('p','<em>'+bi(esc(o.q),o.q_ko)+'</em>')];
      var opts=Object.keys(o.opts).sort().map(function(L){var li=mkEl('li','<strong>'+L+'.</strong> '+bi(esc(o.opts[L]),ok[L]));li.dataset.l=L;return li});
      var det=document.createElement('details');det.append(mkEl('summary','정답 보기'));
      det.append(mkEl('p','<strong>정답 '+o.ans+'</strong> — '+bi(esc(o.opts[o.ans]),ok[o.ans])));det.append(mkEl('p',gko(o.why_ko||'')));
      var wo=o.why_opts_ko||{};Object.keys(wo).sort().forEach(function(L){if(L!==o.ans&&wo[L])det.append(mkEl('p','<strong>'+L+'</strong> '+gko(wo[L])))});
      if(o.law)det.append(mkEl('p','근거: '+esc(o.law),'law'));
      var mm=/^([IVX]+)(?:\.([A-Z]))?/.exec(o.outline||''),sub=null;if(mm){sub=subHead(o.tab,mm[1],mm[2]);if(sub)sub.tab=o.tab}
      var refP=mkEl('p','아웃라인: '+esc(tabName(o.tab))+' 탭 › '+esc(o.outline||''));det.append(refP);if(o.card_t)det.append(mkEl('p','쟁점 카드: '+gko(o.card_t),'law'));
      var q={n:o.id,ans:o.ans,els:els,opts:opts,det:det,h:document.createElement('h3'),pk:o};
      PKQ.push({q:q,n:o.id,tab:o.tab,id:o.id,sub:sub,refP:refP,pk:1,cl:/^C[LQ]-/.test(o.id)?1:0,lvl:o.level||2})});
    Array.prototype.push.apply(Q,PKQ);window.SQE_PKQ=PKQ;try{IA.progress();IA.score()}catch(e){}if(cf.classList.contains('on'))openCfg();
  }).catch(function(){})}

  // ---------- 진입점 ----------
  function launcher(){
    var pane=$('.pane[data-tab="tab15"]');if(!pane||$('.qlaunch',pane))return;
    var d=document.createElement('div');d.className='qlaunch';d.innerHTML='<b>문제 카드로 풀기</b><span>과목ㆍ소목차를 고르고 순서대로나 랜덤으로 한 장씩</span><button type="button">고르기</button><button type="button" class="qst-open">학습 통계</button>';
    $('button',d).onclick=openCfg;$('.qst-open',d).onclick=openStats;var first=pane.querySelector(':scope>p');pane.insertBefore(d,first?first.nextSibling:pane.firstChild);
  }
  var tries=0,t=setInterval(function(){if(build()){launcher();pkLoad();clearInterval(t)}if(++tries>40)clearInterval(t)},500);
  var so=setInterval(function(){var ss=$('.tocsheet.study');if(!ss)return;clearInterval(so);
    new MutationObserver(function(){if(!ss.classList.contains('on'))return;var L=$('.list',ss);if(!L||$('.srqc',L))return;
      var b=document.createElement('button');b.type='button';b.className='srow srqc';b.innerHTML='<span>문제 카드</span><small>과목ㆍ소목차 골라 한 장씩</small>';b.onclick=function(){ss.classList.remove('on');setTimeout(openCfg,0)};
      var rows=$$('.srow',L),ex=rows.find(function(r){return /실전 모의고사/.test(r.textContent)});L.insertBefore(b,ex||null);
    }).observe(ss,{attributes:true,attributeFilter:['class']});
  },500);
  // ---------- 문제 풀이 편의 기능: 시간ㆍ표시ㆍ메모ㆍ목록ㆍ그만두기ㆍ형광펜ㆍ확신도ㆍ시험 모드 ----------
  var exam=false,examDone=false,tStart=0,qStart=0,QT={},tick=null,PACE=102;
  function QX(){var s=st();s.qx=s.qx||{};return s.qx}
  function qx(n){var o=QX();return o[n]=o[n]||{}}
  var saveT;function lsave(){clearTimeout(saveT);saveT=setTimeout(function(){try{IA.save()}catch(e){}},600)}
  function mmss(t){t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
  var tb=document.createElement('div');tb.className='qtools';
  tb.innerHTML='<span class="qt-time" title="전체 시간 · 이 문제 시간 (SQE1 평균 1분 42초)"></span><button type="button" class="qt-flag" title="표시해 두기 (F)">⚑</button><button type="button" class="qt-note" title="메모 (N)">✎</button><button type="button" class="qt-grid" title="문제 목록 (G)">▦</button><button type="button" class="qt-quit" title="그만두고 결과 보기 (Q)">그만두기</button>';
  $('.top',cv).append(tb);
  function curX(){return S[i]}
  function paintTime(){var el=$('.qt-time',tb);if(!cv.classList.contains('on')||i>=S.length){el.textContent='';return}var a=(Date.now()-tStart)/1000,b=(Date.now()-qStart)/1000+((QT[curX().n])||0);el.innerHTML=mmss(a)+' · <b class="'+(b>PACE?'over':'')+'">'+mmss(b)+'</b>'}
  function qAfter(x,stg){
    qStart=Date.now();clearInterval(tick);tick=setInterval(paintTime,1000);paintTime();
    var o=qx(x.q.n);$('.qt-flag',tb).classList.toggle('on',!!o.f);
    if(x.pk){var hd=$('.hd',stg);var tg=document.createElement('span');tg.className='pktag';tg.textContent='난이도 '+(x.lvl||2);hd.append(tg);var bb=document.createElement('button');bb.type='button';bb.className='pkbad'+(o.bad?' on':'');bb.textContent=o.bad?'오류 신고됨':'문제 오류?';bb.title='정답이나 해설이 이상하면 눌러 두세요. 노트 점검에서 모아 Claude에게 보낼 수 있어요.';bb.onclick=function(){var z=qx(x.q.n);z.bad=!z.bad;bb.classList.toggle('on',z.bad);bb.textContent=z.bad?'오류 신고됨':'문제 오류?';lsave()};hd.append(bb)}
    // 메모
    var nt=document.createElement('div');nt.className='qnote';nt.hidden=!o.note;nt.innerHTML='<textarea placeholder="이 문제 메모 — 함정, 헷갈린 이유, 외울 것"></textarea>';var ta=$('textarea',nt);ta.value=o.note||'';ta.oninput=function(){qx(x.q.n).note=ta.value;lsave()};
    var card=$('.card',stg);card.append(nt);$('.qt-note',tb).classList.toggle('on',!!o.note);
    // 형광펜ㆍ취소선 저장분
    var stem=$('.stem',stg);if(o.ann)stem.innerHTML=o.ann;
    if(o.x){$$('ul.o li',stg).forEach(function(li){if(o.x.indexOf(li.dataset.l)>=0&&!$('ul.o',stg).classList.contains('done'))li.classList.add('x')})}
    $$('ul.o li .ox',stg).forEach(function(b){b.addEventListener('click',function(){var L=$$('ul.o li.x',stg).map(function(li){return li.dataset.l});qx(x.q.n).x=L;lsave()})});
  }
  function confRow(x,stg){
    var r=document.createElement('div');r.className='qconf';r.innerHTML='<span>얼마나 확신했나요?</span>';
    [['sure','확실'],['maybe','애매'],['guess','찍음']].forEach(function(c){var b=document.createElement('button');b.type='button';b.textContent=c[1];if(qx(x.q.n).c===c[0])b.classList.add('on');b.onclick=function(){qx(x.q.n).c=c[0];var L=st().qlog||[];for(var k=L.length-1;k>=0;k--){if(L[k][0]==x.q.n){L[k][4]=c[0];break}}lsave();$$('button',r).forEach(function(z){z.classList.toggle('on',z===b)})};r.append(b)});
    var ul=$('ul.o',stg);ul.after(r);
  }
  $('.qt-flag',tb).onclick=function(){var x=curX();if(!x)return;var o=qx(x.q.n);o.f=!o.f;this.classList.toggle('on',o.f);lsave()};
  $('.qt-note',tb).onclick=function(){var nt=$('.stage .qnote',cv);if(!nt)return;nt.hidden=!nt.hidden;this.classList.toggle('on',!nt.hidden);if(!nt.hidden)$('textarea',nt).focus()};
  $('.qt-quit',tb).onclick=function(){if(i>=S.length)return;var done=S.filter(function(x){return res[x.n]}).length;i=S.length;end();var m=$('.stage .end',cv);if(m){var p=document.createElement('p');p.className='qquit';p.textContent='중간에 그만뒀어요 · '+done+' / '+S.length+'문제 풀었어요';m.prepend(p)}};
  // 문제 목록
  var gv=document.createElement('div');gv.className='qgrid';gv.hidden=true;cv.append(gv);
  gv.onclick=function(e){if(e.target===gv)gv.hidden=true};
  function openGrid(){var h='<div class="gb"><div class="gh"><b>문제 목록</b><small>색: 맞음 · 틀림 · 답 저장 · ⚑ 표시</small><button type="button" class="gx">닫기</button></div><div class="gg">';
    S.forEach(function(x,k){var l=res[x.n],o=qx(x.q.n),cls=!l?'':(exam&&!examDone?'sav':(l===x.q.ans?'ok':'ng'));h+='<button type="button" data-k="'+k+'" class="'+cls+(k===i?' cur':'')+'">'+(k+1)+(o.f?'<i>⚑</i>':'')+'</button>'});
    gv.innerHTML=h+'</div></div>';$('.gx',gv).onclick=function(){gv.hidden=true};$$('.gg button',gv).forEach(function(b){b.onclick=function(){i=+b.dataset.k;dir=1;gv.hidden=true;draw()}});gv.hidden=false}
  $('.qt-grid',tb).onclick=openGrid;
  // 문제 지문에 형광펜ㆍ취소선
  var ap=document.createElement('div');ap.className='qann';ap.hidden=true;ap.innerHTML='<button type="button" data-a="hl">형광펜</button><button type="button" data-a="st">취소선</button><button type="button" data-a="clr">이 문제 표시 지우기</button>';document.body.append(ap);
  ap.addEventListener('mousedown',function(e){e.preventDefault()});
  function stemSel(){var s=getSelection();if(!s.rangeCount||s.isCollapsed)return null;var r=s.getRangeAt(0),n=r.commonAncestorContainer;n=n.nodeType===3?n.parentElement:n;var st0=n.closest&&n.closest('.qcv .stem, .qcv .ex');return st0?{r:r,stem:st0}:null}
  document.addEventListener('selectionchange',function(){if(!cv.classList.contains('on'))return;var q=stemSel();if(!q){ap.hidden=true;return}var rc=q.r.getBoundingClientRect();ap.hidden=false;ap.style.top=Math.max(8,rc.top-44)+'px';ap.style.left=Math.max(8,Math.min(innerWidth-ap.offsetWidth-8,rc.left))+'px'});
  ap.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var x=curX();var stem=$('.stage .stem',cv);if(!x||!stem)return;
    if(b.dataset.a==='clr'){delete qx(x.q.n).ann;delete qx(x.q.n).annx;lsave();ap.hidden=true;draw();return}
    var q=stemSel();if(!q)return;var w=document.createElement(b.dataset.a==='hl'?'mark':'s');w.className=b.dataset.a==='hl'?'qhl':'qst2';try{w.append(q.r.extractContents());q.r.insertNode(w)}catch(err){}
    getSelection().removeAllRanges();ap.hidden=true;if(q.stem.classList.contains('ex'))qx(x.q.n).annx=q.stem.innerHTML;else qx(x.q.n).ann=stem.innerHTML;lsave()});
  // 키보드: F 표시, N 메모, G 목록, Q 그만두기
  addEventListener('keydown',function(e){if(!cv.classList.contains('on')||e.target.closest&&e.target.closest('textarea,input'))return;var k=e.key.toLowerCase();if(k==='f')$('.qt-flag',tb).click();else if(k==='n'){e.preventDefault();$('.qt-note',tb).click()}else if(k==='g')openGrid();else if(k==='q')$('.qt-quit',tb).click()});
  // 결과 화면 보강: 시간ㆍ표시ㆍ확신했는데 틀린 문제
  var _end=end;end=function(){_end();var stg=$('.stage',cv),m=$('.end',stg);if(!m)return;var tot=Object.keys(QT).reduce(function(a,k){return a+QT[k]},0),n=Object.keys(QT).length;
    var fl=S.filter(function(x){return qx(x.q.n).f}),sw=S.filter(function(x){return res[x.n]&&res[x.n]!==x.q.ans&&qx(x.q.n).c==='sure'}),gs=S.filter(function(x){return res[x.n]===x.q.ans&&qx(x.q.n).c==='guess'});
    var d=document.createElement('div');d.className='qend2';d.innerHTML='<p>전체 '+mmss((Date.now()-tStart)/1000)+' · 문제당 평균 '+(n?mmss(tot/n):'—')+' <small>(SQE1 평균 1분 42초)</small></p>';
    function row(t,L){if(!L.length)return;var r=document.createElement('div');r.innerHTML='<p class="h">'+t+'</p>';var w=document.createElement('div');w.className='miss';L.forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x.id;b.onclick=function(){i=S.indexOf(x);dir=-1;draw()};w.append(b)});r.append(w);var g=document.createElement('button');g.type='button';g.className='again';g.textContent='이것만 다시 풀기';g.onclick=function(){run(L)};r.append(g);d.append(r)}
    row('⚑ 표시한 문제',fl);row('확실하다고 했는데 틀린 문제',sw);row('찍어서 맞힌 문제',gs);m.insertBefore(d,m.children[2]||null)};

  window.QCARD={open:openCfg};
})();

/* 문제은행: 카드 풀기 중심, 420문항 목록은 접어 둠 (2026-12-09) */
(function init(n){
  var pane=document.querySelector('.pane[data-tab="tab15"]'),ql=pane&&pane.querySelector('.qlaunch');
  if(!ql){ if(n<60) setTimeout(function(){init(n+1)},300); return; }
  if(ql.querySelector('.qlist-tg')) return;
  var K='sqe-qlist', on=false; try{ on=localStorage.getItem(K)==='1'; }catch(e){}
  var b=document.createElement('button'); b.type='button'; b.className='qlist-tg';
  ql.append(b);
  function paint(){ pane.classList.toggle('qlist-off',!on); b.textContent=on?'문제 목록 접기':'문제 목록으로 보기'; b.setAttribute('aria-pressed',on); }
  function set(v){ on=v; try{ localStorage.setItem(K,v?'1':'0'); }catch(e){} paint(); }
  b.onclick=function(){ set(!on); };
  window.SQ_QLIST={open:function(){ if(!on) set(true); }};
  // 목차ㆍ검색 등으로 목록 안 문제로 가면 목록을 연다
  document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[data-go]'); if(!a||on) return; var t=document.getElementById(a.dataset.go); if(t&&pane.contains(t)) set(true); },true);
  if(window.IA&&IA.goEl&&!IA.goEl._ql){ var g=IA.goEl; IA.goEl=function(el){ if(el&&pane.contains(el)&&!on) set(true); return g.apply(this,arguments); }; IA.goEl._ql=1; }
  paint();
})(0);

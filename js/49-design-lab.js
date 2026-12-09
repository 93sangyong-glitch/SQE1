/* 디자인 실험실: 슬라이더로 색ㆍ둥글기ㆍ유리ㆍ간격ㆍ손글씨를 바꿔 보고, 마음에 들면 이름 붙여 저장 */
(function(){
  var K='sqe-designlab', D={on:false,hue:215,sat:72,rad:20,glass:68,blur:18,lh:1.76,hws:1,hwh:215,mg:245,bgi:100,binder2:false};
  var st; try{ st=JSON.parse(localStorage.getItem(K)||'{}'); }catch(e){ st={}; }
  var cur=Object.assign({},D,st.cur||{}), presets=st.presets||{};
  var el=document.createElement('style'); el.id='lab-vars'; document.head.append(el);
  function css(v){ if(!v.on) return ''; var a='hsl('+v.hue+' '+v.sat+'% 45%)', ad='hsl('+v.hue+' '+Math.min(100,v.sat+10)+'% 70%)';
    return ':root:root:root{--acc:light-dark('+a+','+ad+');--acc-soft:light-dark(hsl('+v.hue+' '+v.sat+'% 96%),hsl('+v.hue+' 30% 20%));--lnk:light-dark(hsl('+v.hue+' '+v.sat+'% 40%),'+ad+');--hwc:light-dark(hsl('+v.hwh+' 60% 38%),hsl('+v.hwh+' 70% 75%));--hws:'+v.hws+';--glass:light-dark(rgba(255,255,255,'+(v.glass/100)+'),rgba(30,30,36,'+(v.glass/100)+'))}'+
      ':root:root .pane > :is(ul,ol,blockquote,.tbl,table,details),:root:root .pane > p:not(:has(> em:only-child)){border-radius:'+v.rad+'px!important;-webkit-backdrop-filter:blur('+v.blur+'px) saturate(140%)!important;backdrop-filter:blur('+v.blur+'px) saturate(140%)!important}'+
      ':root:root .pane{line-height:'+v.lh+'!important}@media (min-width:1180px){:root:root:root .pane:has(.mn){--mg:'+v.mg+'px!important;padding-right:'+v.mg+'px!important;max-width:'+(915+v.mg)+'px!important}}'; }
  function apply(){ el.textContent=css(cur); document.documentElement.classList.toggle('binder-off',cur.binder2!==true); try{ localStorage.setItem(K,JSON.stringify({cur:cur,presets:presets})); }catch(e){} if(window.mnLayout) clearTimeout(apply.t), apply.t=setTimeout(mnLayout,300); }
  apply();
  var pn=document.createElement('div'); pn.className='dlab'; pn.hidden=true; document.body.append(pn);
  var R=[['hue','강조색',0,360,1,'°'],['sat','강조색 진하기',20,100,1,'%'],['rad','카드 둥글기',0,32,1,'px'],['glass','카드 불투명도',30,100,1,'%'],['blur','유리 흐림',0,40,1,'px'],['lh','줄 간격',1.4,2.2,0.02,''],['hws','손글씨 크기',0.6,1.4,0.05,'×'],['hwh','손글씨 색',0,360,1,'°'],['mg','여백 폭',180,340,5,'px']];
  function draw(){
    var h='<div class="box"><div class="hd"><b>디자인 실험실</b><label class="sw"><input type="checkbox" class="on"'+(cur.on?' checked':'')+'> 켜기</label><label class="sw"><input type="checkbox" class="bd"'+(cur.binder2===true?' checked':'')+'> 과목 색</label><button type="button" class="x">닫기</button></div><p class="note">움직이면 바로 바뀌어요.  이 기기에만 저장돼요.  마음에 들면 이름을 붙여 두고, 「Claude에게 보낼 값 복사」로 정식 테마를 부탁하세요.</p>';
    R.forEach(function(r){ h+='<label class="rw"><span>'+r[1]+'</span><input type="range" data-k="'+r[0]+'" min="'+r[2]+'" max="'+r[3]+'" step="'+r[4]+'" value="'+cur[r[0]]+'"><em>'+cur[r[0]]+r[5]+'</em></label>'; });
    h+='<div class="pr"><input type="text" class="nm" placeholder="이름 (예: 새벽 파랑)"><button type="button" class="save">저장</button><button type="button" class="rs">처음 값</button></div><div class="ps">';
    Object.keys(presets).forEach(function(n){ h+='<span class="chip"><button type="button" class="ld" data-n="'+n.replace(/"/g,'')+'">'+n.replace(/</g,'&lt;')+'</button><button type="button" class="del" data-n="'+n.replace(/"/g,'')+'" aria-label="지우기">✕</button></span>'; });
    h+='</div><button type="button" class="cp">Claude에게 보낼 값 복사</button></div>';
    pn.innerHTML=h;
    pn.querySelector('.x').onclick=function(){ pn.hidden=true; };
    pn.querySelector('.on').onchange=function(){ cur.on=this.checked; apply(); };
    pn.querySelector('.bd').onchange=function(){ cur.binder2=this.checked; apply(); };
    [].forEach.call(pn.querySelectorAll('input[type=range]'),function(i){ i.oninput=function(){ var r=R.find(function(x){return x[0]===i.dataset.k}); cur[i.dataset.k]=+i.value; cur.on=true; pn.querySelector('.on').checked=true; i.nextElementSibling.textContent=i.value+r[5]; apply(); }; });
    pn.querySelector('.save').onclick=function(){ var n=pn.querySelector('.nm').value.trim()||('내 디자인 '+(Object.keys(presets).length+1)); presets[n]=Object.assign({},cur); apply(); draw(); };
    pn.querySelector('.rs').onclick=function(){ cur=Object.assign({},D); apply(); draw(); };
    [].forEach.call(pn.querySelectorAll('.ld'),function(b){ b.onclick=function(){ cur=Object.assign({},D,presets[b.dataset.n],{on:true}); apply(); draw(); }; });
    [].forEach.call(pn.querySelectorAll('.del'),function(b){ b.onclick=function(){ delete presets[b.dataset.n]; apply(); draw(); }; });
    pn.querySelector('.cp').onclick=function(){ var b=this; navigator.clipboard.writeText('디자인 실험실 값: '+JSON.stringify(cur)).then(function(){ b.textContent='복사했어요 — 채팅에 붙여 넣어 주세요'; }).catch(function(){ b.textContent='복사 실패'; }); };
  }
  function open(){ draw(); pn.hidden=false; var sp=document.querySelector('.set-ov.on,.set-pn'); }
  window.SQLAB={open:open};
  new MutationObserver(function(){ var sp=document.querySelector('.set-pn'); if(sp&&sp.offsetParent&&!sp.querySelector('.dlab-go')){ var b=document.createElement('button'); b.type='button'; b.className='selfchk-go dlab-go'; b.textContent='디자인 실험실'; b.onclick=function(e){ e.stopPropagation(); open(); }; sp.append(b); } }).observe(document.body,{childList:true,subtree:true});
})();

/* fix3-end */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var CLZ='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="7" width="14" height="6" rx="2"/><path d="M6 16h8M6 4h8"/></svg>';
  function kr(){return document.body.classList.contains('kr')}
  function paint(){
    var c=$('.bb .bbclz'),l=$('.bb .bblang');if(!c||!l)return;
    var on=document.body.classList.contains('clz');c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);
    l.querySelector('.gl').textContent=kr()?'A':'가';l.querySelector('span').textContent=kr()?'English':'한국어';
  }
  function build(){
    var bb=$('.bb');if(!bb||$('.bb .bbclz'))return !!bb;
    var btns=$$('button',bb),study=btns.find(function(b){return /공부/.test(b.textContent)});
    var c=document.createElement('button');c.type='button';c.className='bbclz';c.innerHTML=CLZ+'<span>빈칸</span>';
    c.onclick=function(){var t=$$('.tools .kobtn').find(function(b){return /^빈칸/.test(b.textContent.trim())});t&&t.click()};
    var l=document.createElement('button');l.type='button';l.className='bblang';l.innerHTML='<b class="gl">가</b><span>한국어</span>';
    l.onclick=function(){var w=kr()?'EN':'KR';var b=$$('.langsw button').find(function(x){return x.textContent.trim()===w});b&&b.click()};
    bb.insertBefore(c,study||null);bb.insertBefore(l,study||null);
    paint();return true;
  }
  function markAsk(){$$('.bb button').forEach(function(b){if(/질문/.test(b.textContent))b.classList.add('bbq')})}
  new MutationObserver(paint).observe(document.body,{attributes:true,attributeFilter:['class']});
  var n=0,t=setInterval(function(){build();markAsk();if(++n>20)clearInterval(t)},500);
  // 공부 시트 맨 위에 '질문하기' 줄(질문이 허락된 경우)
  var so=setInterval(function(){
    var ss=$('.tocsheet.study');if(!ss)return;clearInterval(so);
    new MutationObserver(function(){
      if(!ss.classList.contains('on'))return;var L=$('.list',ss);if(!L||$('.srq',L))return;
      var askOk=window.ASK&&$('.fab [data-f="ask"]')&&!$('.fab [data-f="ask"]').hidden;if(!askOk)return;
      var b=document.createElement('button');b.type='button';b.className='srow srq';b.innerHTML='<span>질문하기</span><small>지금 보는 부분을 Claude에게</small>';
      b.onclick=function(){setTimeout(function(){window.ASK.openAsk()},0)};
      var head=$('.sshead',L);L.insertBefore(b,head?head.nextSibling:L.firstChild);
    }).observe(ss,{attributes:true,attributeFilter:['class']});
  },500);
})();

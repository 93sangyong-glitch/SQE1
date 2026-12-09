
(function(){ var vv=window.visualViewport; if(!vv) return; var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function fit(){ var kb=Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)); var on=kb>80&&document.body.classList.contains('editing');
    var eb=document.querySelector('.ed-bar'), vb=document.querySelector('.vi-bar'); var ae=document.activeElement; var inVi=!!(on&&vb&&ae&&vb.contains(ae));
    document.body.classList.toggle('kbd',on); document.body.classList.toggle('kbd-vi',inVi);
    if(on){ var base=kb+(IOS?22:4); /* iOS 26 키보드는 둥근 판이 보고된 높이보다 위로 올라와 바를 덮음 */ if(eb){ eb.style.setProperty('bottom',base+'px','important'); } var eh=(eb&&!inVi)?eb.offsetHeight+6:0; if(vb) vb.style.setProperty('bottom',(base+eh)+'px','important'); }
    else { if(eb) eb.style.removeProperty('bottom'); if(vb){ if(eb&&eb.getClientRects().length&&document.body.classList.contains('editing')){ var r=eb.getBoundingClientRect(); vb.style.setProperty('bottom',(innerHeight-r.top+8)+'px','important'); } else vb.style.removeProperty('bottom'); } } }
  vv.addEventListener('resize',fit); if(window.ResizeObserver){ var ro=new ResizeObserver(function(){ fit(); }); var t0=setInterval(function(){ var eb=document.querySelector('.ed-bar'); if(eb){ ro.observe(eb); clearInterval(t0); } },300); } new MutationObserver(function(){ setTimeout(fit,30); }).observe(document.body,{attributes:true,attributeFilter:['class']}); vv.addEventListener('scroll',fit); document.addEventListener('focusin',function(){ setTimeout(fit,60); setTimeout(fit,400); }); document.addEventListener('focusout',function(){ setTimeout(fit,120); });
})();

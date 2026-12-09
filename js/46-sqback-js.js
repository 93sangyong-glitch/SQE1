
(function(){ var d=document.createElement('div'); d.className='sqback'; d.innerHTML='<button type="button" class="go"></button><button type="button" class="x" aria-label="닫기">✕</button>'; document.body.append(d);
  var fn=null; d.querySelector('.go').onclick=function(){ var f=fn; hide(); if(f) f(); }; d.querySelector('.x').onclick=hide;
  function hide(){ d.classList.remove('on'); fn=null; }
  window.SQBACK={show:function(label,f){ fn=f; d.querySelector('.go').textContent='← '+label; d.classList.add('on'); }, hide:hide};
  document.addEventListener('click',function(e){ var q=e.target.closest&&e.target.closest('.qlaunch button,.qcfg .go'); if(q) hide(); },true);
})();

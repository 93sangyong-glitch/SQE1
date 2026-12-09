(function f(n){ var t=document.querySelector('header .tools'); if(!t){ if(n<30) setTimeout(function(){f(n+1)},300); return; }
  [].slice.call(t.querySelectorAll('.stud')).forEach(function(b){ var x=b.firstChild&&b.firstChild.nodeValue||b.textContent; x=(x||'').trim();
    if(/^(듣기|편집)$/.test(x)) b.classList.add('tb-hide');
    if(/^설정/.test(x) && !b.classList.contains('tb-set')){ b.classList.add('tb-set'); b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="2.6"/><path d="M10 1.8v2.1M10 16.1v2.1M18.2 10h-2.1M3.9 10H1.8M15.8 4.2l-1.5 1.5M5.7 14.3l-1.5 1.5M15.8 15.8l-1.5-1.5M5.7 5.7L4.2 4.2"/><circle cx="10" cy="10" r="5.6"/></svg>'); }
  });
  if(t.querySelectorAll('.stud').length<3 && n<30) setTimeout(function(){f(n+1)},400);
})(0);
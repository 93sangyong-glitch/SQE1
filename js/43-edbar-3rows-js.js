
(function(){ var n=0; var t=setInterval(function(){ var f=document.querySelector('.ed-bar .fmt'); n++; if(!f){ if(n>40) clearInterval(t); return; }
  var b=[].slice.call(f.querySelectorAll('button')).find(function(x){ return /상위 불릿|위로/.test(x.textContent); });
  if(!b){ if(n>40) clearInterval(t); return; }
  if(!f.querySelector('.fbr')){ var br=document.createElement('span'); br.className='fbr'; f.insertBefore(br,b); }
  var mv=[].slice.call(f.querySelectorAll('button')).filter(function(x){ return /위로|아래로|상위 불릿|하위 불릿|하위로/.test(x.textContent); });
  var order=['← 상위 불릿','→ 하위 불릿','↳','↑','↓']; mv.sort(function(a,c){ function k(x){ for(var i=0;i<order.length;i++) if(x.textContent.indexOf(order[i])===0) return i; return 9; } return k(a)-k(c); }).forEach(function(x){ f.append(x); });
  clearInterval(t); },250); })();

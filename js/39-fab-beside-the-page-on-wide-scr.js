/* fab beside the page on wide screens */
(function(){ function pos(){ var f=document.querySelector('.fab'); if(!f) return; if(innerWidth<1100){ f.style.left=''; f.style.right=''; return; }
  var p=[].slice.call(document.querySelectorAll('.pane')).find(function(x){return x.offsetParent}); if(!p) return; var r=p.getBoundingClientRect();
  var x=Math.min(innerWidth-f.offsetWidth-8, r.right+14); f.style.left=x+'px'; f.style.right='auto'; }
  addEventListener('resize',pos); addEventListener('load',pos); setTimeout(pos,800); setTimeout(pos,2500); document.addEventListener('click',function(){setTimeout(pos,200)},true); })();

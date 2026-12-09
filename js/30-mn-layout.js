/* mn-layout */
(function(){
  function rectsOf(el,out){
    if(!el)return;
    var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),n,r=document.createRange();
    while((n=w.nextNode())){
      if(!n.nodeValue.trim())continue;
      var pe=n.parentElement; if(!pe||pe.closest('.mn'))continue;
      r.selectNodeContents(n);
      var rs=r.getClientRects(); for(var i=0;i<rs.length;i++){var q=rs[i]; if(q.width>0&&q.height>0)out.push(q);}
    }
  }
  function hit(a,list,pad){for(var i=0;i<list.length;i++){var b=list[i];if(a.l<b.right+pad&&a.r>b.left-pad&&a.t<b.bottom+pad&&a.b>b.top-pad)return true}return false}
  function lay(){
    var wide=innerWidth>=1180, mid=!wide&&innerWidth>=740;
    document.querySelectorAll('.pane').forEach(function(p){
      if(!p.offsetParent)return;
      var ps=getComputedStyle(p),pr=p.getBoundingClientRect();
      var contentR=pr.right-parseFloat(ps.paddingRight);
      var areaR=(wide||mid)?pr.right-14:contentR+Math.min(16,parseFloat(ps.paddingRight));
      var fb=document.querySelector('.fab'); if((wide||mid)&&fb&&getComputedStyle(fb).opacity>0.5){var fr=fb.getBoundingClientRect(); if(fr.width&&fr.left>contentR&&fr.left<areaR) areaR=Math.max(contentR+120,fr.left-14);}
      var placed=[], L=[];
      var w=Math.max(100,Math.min(Math.max(130,parseFloat(ps.paddingRight)-30-26),areaR-contentR-24));
      var ms=[].filter.call(p.querySelectorAll('.mn'),function(m){ return m.offsetParent&&!m.closest('td,th'); });
      ms.forEach(function(m){ /* 1단계: 쓰기만 */
        var host=m.offsetParent; if(!host||!p.contains(host))return;
        m.classList.remove('mn-tip','mn-open','mn-up','mn-inl'); m.style.left=''; m.style.top=''; m.style.right='';
        if(!(wide||mid)){ m.classList.add('mn-inl'); m.style.width=''; return; }
        m.style.width=w+'px';
        if(!m.dataset.c){m.dataset.c=1; var lab=m.firstChild; if(lab&&lab.nodeType===3&&/^(외우기|예|e\.g\.)/.test(lab.nodeValue)){var mm=lab.nodeValue.match(/^(외우기:|예:|e\.g\.)/); if(mm){var sp=document.createElement('span');sp.className='mk';sp.textContent=mm[1];lab.nodeValue=lab.nodeValue.slice(mm[1].length);m.insertBefore(sp,lab);}}
        }
        {
          if(!/^외우기/.test(m.textContent)){var own=m.parentElement, st=null; for(var c=own.firstElementChild;c;c=c.nextElementSibling){if(c.tagName==='STRONG'){st=c;break} if(c.matches('ul,ol,.mn'))break; var z=c.querySelector&&c.querySelector('strong'); if(z&&!c.matches('ul,ol')){st=z;break}} if(st&&!st.classList.contains('mn-c'))st.classList.add('mn-c');}}
        L.push({m:m,host:host});
      });
      L.forEach(function(o){ o.hr=o.host.getBoundingClientRect(); var own=o.m.parentElement&&o.m.parentElement.closest('li,p'); o.ar=own?own.getBoundingClientRect():o.hr; o.h=o.m.offsetHeight+4; var top=o.m; while(top.parentElement&&top.parentElement!==p)top=top.parentElement; o.edge=Math.max(contentR,top!==o.m?top.getBoundingClientRect().right:contentR); }); /* 2단계: 읽기만 */
      var x=areaR-w;
      L.forEach(function(o){ /* 3단계: 자리 쓰기 */
        var hr=o.hr, y=o.ar.top-4, lastB=placed.length?placed[placed.length-1].bottom:-1e9; if(y<lastB+8) y=lastB+8;
        /* 본문 상자와 겹치지 않게: 화살표 자리(34px)만큼 상자 오른쪽 밖에서 시작 */
        var xm=Math.max(x,o.edge+34), wm=Math.min(w,areaR-xm);
        if(wm<90){ o.m.classList.add('mn-inl'); o.m.style.width=''; o.m.style.left=''; o.m.style.top=''; return; }
        if(wm!==w){ o.m.style.width=wm+'px'; o.h=o.m.offsetHeight+4; }
        o.m.style.right='auto'; o.m.style.left=(xm-hr.left)+'px'; o.m.style.top=(y-hr.top)+'px'; o.m.classList.toggle('mn-up',y>o.ar.top+6);
        placed.push({left:xm,right:areaR,top:y,bottom:y+o.h});
      });
    });
  }
  window.mnLayout=lay;
  var t;function q(){clearTimeout(t);t=setTimeout(lay,140);}
  addEventListener('resize',q);addEventListener('load',q);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(q);
  new MutationObserver(function(){ if(!document.body.classList.contains('editing')) q(); }).observe(document.body,{attributes:true,attributeFilter:['class','style']});
  new MutationObserver(function(ms){ if(document.body.classList.contains('editing')) return; for(var i=0;i<ms.length;i++){ var t=ms[i].target; if(t.nodeType===1&&t.closest&&!t.closest('.mn')&&t.closest('.pane')){ q(); return; } } }).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',function(e){var m=e.target.closest&&e.target.closest('.mn.mn-tip');if(m){m.classList.toggle('mn-open');e.stopPropagation();return} if(document.body.classList.contains('editing')) return; if(e.target.closest&&e.target.closest('.tabs,nav,header,.fab,.set-pn,.toc,aside')) q();},true);
  setTimeout(lay,1200);setTimeout(lay,3500);
  /* 상자 크기가 나중에 바뀌어도(글꼴ㆍ편집본 로딩) 다시 배치 */
  if(window.ResizeObserver){ var ro=new ResizeObserver(function(){ if(!document.body.classList.contains('editing')) q(); }); document.querySelectorAll('.pane').forEach(function(p){ ro.observe(p); }); }
})();

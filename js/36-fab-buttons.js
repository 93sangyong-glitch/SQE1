/* 오른쪽 아래 버튼에 편집ㆍ설정 */
(function add(n){ var fab=document.querySelector('.fab'); if(!fab){ if(n<30) setTimeout(function(){add(n+1)},300); return; }
  if(fab.querySelector('[data-f="edit"]')) return;
  var menu=fab.querySelector('[data-f="menu"]');
  var e=document.createElement('button'); e.type='button'; e.dataset.f='edit'; e.textContent='편집'; e.onclick=function(ev){ ev.stopPropagation(); if(window.SQEDIT) SQEDIT.toggle(); };
  var st=document.createElement('button'); st.type='button'; st.dataset.f='set'; st.textContent='설정'; st.onclick=function(ev){ ev.stopPropagation(); if(window.SQSET) SQSET.open(); };
  fab.insertBefore(e,menu); fab.insertBefore(st,menu);
  // 성격별로 묶기: 편집 | 공부 도구(질문ㆍ듣기ㆍ빈칸) | 언어 | 설정ㆍ메뉴ㆍ맨 위로
  var ORDER=[['edit'],['lang'],['ask','listen','clz'],['set','menu','top']];
  ORDER.forEach(function(g){ g.forEach(function(f){ var b=fab.querySelector(':scope > [data-f="'+f+'"]'); if(b) fab.append(b); }); });
  function mark(){ var seen=false; ORDER.forEach(function(g){ var first=true; g.forEach(function(f){ var b=fab.querySelector(':scope > [data-f="'+f+'"]'); if(!b) return; var vis=!b.hidden&&getComputedStyle(b).display!=='none'; b.classList.toggle('fg-start',vis&&first&&seen); if(vis){ first=false; } }); if(!first) seen=true; }); }
  mark(); addEventListener('resize',mark); new MutationObserver(function(){ setTimeout(mark,30); }).observe(fab,{attributes:true,subtree:true,attributeFilter:['hidden','style']}); new MutationObserver(function(){ setTimeout(mark,30); }).observe(document.body,{attributes:true,attributeFilter:['class']});
})(0);
if(document.fonts){ document.fonts.addEventListener('loadingdone',function(){ if(window.mnLayout) setTimeout(mnLayout,100); }); }

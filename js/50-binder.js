/* 바인더: 과목마다 고유색 + 화면 왼쪽 가장자리 인덱스 탭 */
(function(){
  var COL={tab0:'#6b7280',tab1:'#3f6fd1',tab2:'#7a5bd6',tab3:'#2f9e8f',tab4:'#b0549a',tab5:'#d1793a',tab6:'#c2453d',tab7:'#4b8a3e',tab8:'#8a6d3b',tab9:'#3a8fb8',tab10:'#6b8e23',tab11:'#9a7b2f',tab12:'#b86a4b',tab13:'#a33a5a',tab14:'#5a5fb0',tab15:'#4b5563'};
  var LAB={tab0:'개관',tab1:'BLP',tab2:'DR',tab3:'LS',tab4:'윤리',tab5:'계약',tab6:'불법',tab7:'공법',tab8:'유언',tab9:'신탁',tab10:'토지',tab11:'회계',tab12:'부동산',tab13:'형법',tab14:'형소',tab15:'문제'};
  window.SQCOL=COL;
  var css=Object.keys(COL).map(function(t){ return '.pane[data-tab="'+t+'"],button[data-tab="'+t+'"],.bix [data-t="'+t+'"],.qcv .card[data-tab="'+t+'"]{--sj:'+COL[t]+'}'; }).join('\n');
  var st=document.createElement('style'); st.id='binder-vars'; st.textContent=css; document.head.append(st);
  function tabs(){ return [].slice.call(document.querySelectorAll('button[data-tab]')).filter(function(b){ return !b.closest('.pane,.bix'); }); }
  var bx=document.createElement('nav'); bx.className='bix'; bx.setAttribute('aria-label','과목 인덱스 탭'); document.body.append(bx);
  function build(){ var T=tabs(); if(!T.length) return false; var seen={}; bx.innerHTML='';
    T.forEach(function(b){ var t=b.dataset.tab; if(seen[t]||!LAB[t]) return; seen[t]=1; if(b.offsetParent===null&&!b.closest('header')) return;
      var a=document.createElement('button'); a.type='button'; a.dataset.t=t; a.textContent=LAB[t]; a.title=(b.textContent||'').replace(/\s+/g,' ').trim();
      a.onclick=function(){ var src=tabs().find(function(x){ return x.dataset.tab===t && x.offsetParent!==null; })||b; src.click(); setTimeout(paint,50); }; bx.append(a); });
    paint(); return true; }
  function paint(){ var on=tabs().find(function(b){ return b.getAttribute('aria-selected')==='true'; }); var t=on&&on.dataset.tab; document.documentElement.dataset.sj=t||''; if(t) document.documentElement.style.setProperty('--sjc',COL[t]||'');
    [].forEach.call(bx.children,function(a){ a.classList.toggle('on',a.dataset.t===t); }); }
  var n=0, iv=setInterval(function(){ if(build()||++n>40) clearInterval(iv); },400);
  new MutationObserver(function(){ paint(); }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
  // 문제 카드 머리에도 과목색
  new MutationObserver(function(){ var c=document.querySelector('.qcv.on .card:not([data-tab])'); if(!c) return; var id=c.querySelector('.hd .id'); var code=id&&id.textContent.split('-')[0]; var M={BLP:'tab1',DR:'tab2',LS:'tab3',ETH:'tab4',CON:'tab5',TORT:'tab6',LSYS:'tab7',WILL:'tab8',TRST:'tab9',LAND:'tab10',ACC:'tab11',PROP:'tab12',CRIM:'tab13',CRPR:'tab14'}; if(M[code]) c.dataset.tab=M[code]; }).observe(document.body,{childList:true,subtree:true});
})();

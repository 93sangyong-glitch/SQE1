/* 성능 손질
   1) 바뀌지 않는 class 변경은 건너뛴다(감시 코드가 헛되이 깨지 않게).
   2) 문서 전체를 지켜보는 감시 코드는 한 화면에 한 번만 깨운다.
   3) 안 보이는 과목 안에서 생긴 변경은 그 과목을 열 때 전달한다.
   4) 과목별 손질(__eachPane)은 보이는 과목만 바로, 나머지는 그 과목을 열 때. */
(function(){
  var P=DOMTokenList.prototype, add=P.add, rm=P.remove;
  P.add=function(){ for(var i=0;i<arguments.length;i++) if(!this.contains(arguments[i])) return add.apply(this,arguments); };
  P.remove=function(){ for(var i=0;i<arguments.length;i++) if(this.contains(arguments[i])) return rm.apply(this,arguments); };

  function vis(p){ return p.getClientRects().length>0; }
  var HELD=new Map();   // 과목 → [[감시자, 기록들]]
  var jobs=[];          // __eachPane 대기열
  var iv=0;
  function pending(){ if(HELD.size) return true; for(var i=0;i<jobs.length;i++) if(jobs[i].rest.length) return true; return false; }
  function flushVisible(){
    jobs.forEach(function(j){ j.rest=j.rest.filter(function(p){ if(vis(p)){ try{ j.fn(p); }catch(e){} return false; } return true; }); });
    HELD.forEach(function(list,pane){ if(!pane.isConnected){ HELD.delete(pane); return; } if(!vis(pane)) return; HELD.delete(pane);
      list.forEach(function(x){ if(x[0]._on){ try{ x[0]._cb.call(x[0],x[1],x[0]); }catch(e){ setTimeout(function(){ throw e; }); } } }); });
  }
  function pump(){ if(iv) return; iv=setInterval(function(){ flushVisible(); if(!pending()){ clearInterval(iv); iv=0; } },700); }
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('[data-tab],[data-t],.bix,.toc,.mob,.langsw')) setTimeout(flushVisible,0); },true);
  window.__flushPanes=flushVisible;
  window.__eachPane=function(sel,fn){
    var rest=[];
    [].forEach.call(document.querySelectorAll(sel),function(p){ if(vis(p)) fn(p); else rest.push(p); });
    if(rest.length){ jobs.push({fn:fn,rest:rest}); pump(); }
  };

  var MO=window.MutationObserver; if(!MO) return;
  var PC=new Map(), pcT=0; function paneOf(n){ var r=PC.get(n); if(r!==undefined) return r; var e=n.nodeType===1?n:n.parentElement; r=e&&e.closest?e.closest('.pane'):null; PC.set(n,r); if(!pcT) pcT=setTimeout(function(){ PC.clear(); pcT=0; },0); return r; }
  function PMO(cb){
    var self=this, pend=null;
    if(window.__PERFDBG){ var src=(new Error().stack||'').split('\n')[2]||'?', st=__PERFDBG[src]||(__PERFDBG[src]={ms:0,n:0,recs:0}), cb0=cb; cb=function(r,o){ var t=performance.now(); try{ return cb0.call(this,r,o); } finally{ st.ms+=performance.now()-t; st.n++; st.recs+=r.length; } }; }
    this._cb=cb; this._on=false; this._lazy=false;
    this._o=new MO(function(recs){
      /* 편집 중인 줄 안에서 생긴 변경은 다른 손질 코드에 알리지 않는다(입력 중에 글자ㆍ커서가 튀지 않게) */
      var ae=document.activeElement; if(ae&&ae.isContentEditable&&document.body.classList.contains('editing')){ recs=[].filter.call(recs,function(r){ var e=r.target.nodeType===1?r.target:r.target.parentElement; return !(e&&ae.contains(e)); }); if(!recs.length) return; }
      if(!self._lazy) return cb.call(self,recs,self);
      if(!pend){ pend=[]; (document.hidden?setTimeout:requestAnimationFrame)(function(){
        var r=pend; pend=null; if(!self._on) return;
        var t0=window.__PERFDBG&&performance.now();
        var now=[], hold=new Map(), vc=new Map(), lastT=null, lastA=null;
        for(var i=0;i<r.length;i++){ var t=r[i].target;
          if(t!==lastT){ lastT=t; lastA=null; var p=paneOf(t);
            if(p&&p!==t){ var v=vc.get(p); if(v===undefined){ v=vis(p); vc.set(p,v); } if(!v){ lastA=hold.get(p); if(!lastA) hold.set(p,lastA=[]); } } }
          if(lastA) lastA.push(r[i]); else now.push(r[i]); }
        if(t0){ var D=__PERFDBG.__split||(__PERFDBG.__split={ms:0,n:0,recs:0}); D.ms+=performance.now()-t0; D.n++; D.recs+=r.length; }
        hold.forEach(function(a,p){ var l=HELD.get(p); if(!l) HELD.set(p,l=[]); var x=null; for(var k=0;k<l.length;k++) if(l[k][0]===self){ x=l[k]; break; } if(x) x[1]=x[1].concat(a); else l.push([self,a]); });
        if(hold.size) pump();
        if(now.length) cb.call(self,now,self);
      }); }
      for(var i=0;i<recs.length;i++) pend.push(recs[i]);
    });
  }
  PMO.prototype.observe=function(t,opt){ this._on=true; if(opt&&opt.subtree&&(opt.childList||opt.characterData)&&(t===document.body||t===document.documentElement||t===document)) this._lazy=true; return this._o.observe(t,opt); };
  PMO.prototype.disconnect=function(){ this._on=false; return this._o.disconnect(); };
  PMO.prototype.takeRecords=function(){ return this._o.takeRecords(); };
  window.MutationObserver=PMO;
})();

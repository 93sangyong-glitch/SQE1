/* 기기 사이 동기화 보강: 화면 설정ㆍ문제 보기 설정 등 sqe1-ia 밖에 저장되는 것 (내 계정, 나만 보임) */
(function(){
  var KEYS=['sqe-set','sqe-fz','sqe-oneq','sqe-designlab','sqe-qa-seen','sqe-edbar-min','sqe-pkc','sqe-pkc-opt'], TS='sqe-prefs-ts';
  var ref=null, last='';
  function snap(){ var o={}; KEYS.forEach(function(k){ try{ var v=localStorage.getItem(k); if(v!=null) o[k]=v; }catch(e){} }); return o; }
  async function pull(){
    if(!ref) return;
    try{ var s=await ref.get(); if(!s.exists) return; var R=s.data()||{}; var lt=+(localStorage.getItem(TS)||0);
      if((R.ts||0)>lt && R.v){ var changed=false; KEYS.forEach(function(k){ if(R.v[k]!=null && localStorage.getItem(k)!==R.v[k]){ localStorage.setItem(k,R.v[k]); changed=true; } }); localStorage.setItem(TS,String(R.ts)); last=JSON.stringify(snap());
        if(changed) toast(); }
    }catch(e){}
  }
  async function push(){
    if(!ref) return; var cur=JSON.stringify(snap()); if(cur===last) return;
    var ts=Date.now(); try{ await ref.set({v:JSON.parse(cur),ts:ts}); localStorage.setItem(TS,String(ts)); last=cur; }catch(e){ if(e&&e.code==='invalid_argument') ref=null; }
  }
  function toast(){ var d=document.createElement('div'); d.className='set-toast'; d.textContent='다른 기기의 화면 설정을 받았어요 — 다시 열면 적용돼요'; document.body.append(d); setTimeout(function(){d.remove()},4200); }
  (async function(){
    try{ if(!window.claude||!claude.use) return; var db=await claude.use('db'), u=await claude.use('user'); if(!db||!u) return; var id=await u.id(); if(!id) return;
      ref=db.doc('data/users/'+id+'/prefs'); last=JSON.stringify(snap()); await pull();
      setInterval(push,8000);
      document.addEventListener('visibilitychange',function(){ if(document.hidden) push(); else pull(); });
    }catch(e){}
  })();
})();

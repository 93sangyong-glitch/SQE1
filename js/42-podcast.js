/* 팟캐스트: 두 명 대화 + 플레이어 바 */
(function(){
  var P=null, T=null, WS=('speechSynthesis' in window);
  var NAME={ko:{M:'두더지',O:'수달'},en:{M:'Mole',O:'Otter'}}, VOICE={M:'rounded',O:'glassy'};
  var S={key:null,lang:'ko',lines:[],i:0,playing:false,rate:1,engine:null,run:0};
  var bar=document.createElement('div'); bar.className='pod-bar';
  bar.innerHTML='<div class="hd"><span>🎧</span><span class="tt"></span><button class="x" type="button" data-p="close" aria-label="닫기">×</button></div><div class="ln"></div><div class="pg"><i></i></div><div class="tm"><span class="a"></span><span class="b"></span></div><div class="ct"><button type="button" data-p="prev" aria-label="이전 문장">⏮</button><button type="button" class="pp" data-p="pp" aria-label="재생/일시정지">▶</button><button type="button" data-p="next" aria-label="다음 문장">⏭</button><button type="button" class="sp" data-p="rate">1.0×</button></div><div class="note"></div>';
  document.body.append(bar);
  var $=function(q){return bar.querySelector(q)};
  async function load(){ if(P) return P; try{ var r=await fetch('podcast.json'); P=await r.json(); }catch(e){ P={}; } return P; }
  async function tts(){ if(T) return T; try{ if(window.claude&&claude.use) T=await claude.use('tts'); }catch(e){ T=null; } if(!T) T=false; return T; }
  function kr(){ return document.body.classList.contains('kr'); }
  function paint(){ var L=S.lines[S.i]; var ln=$('.ln'); ln.innerHTML=''; if(L){ var b=document.createElement('b'); b.textContent=NAME[S.lang][L[0]]; ln.append(b,document.createTextNode(L[1])); }
    $('.pg i').style.width=(S.lines.length? (S.i+(S.playing?0.5:0))/S.lines.length*100:0)+'%';
    $('.tm .a').textContent=(S.i+1)+' / '+S.lines.length+(S.lang==='ko'?' 문장':' lines');
    var left=S.lines.slice(S.i).reduce(function(n,L){return n+L[1].length},0); var sec=Math.round(left/(S.lang==='ko'?6.5:15)/S.rate);
    $('.tm .b').textContent=(S.lang==='ko'?'남은 시간 약 ':'about ')+Math.max(1,Math.round(sec/60))+(S.lang==='ko'?'분':' min left');
    $('.pp').textContent=S.playing?'❚❚':'▶'; $('.sp').textContent=S.rate.toFixed(1)+'×'; }
  function stopAll(){ S.run++; if(WS){ try{ speechSynthesis.cancel(); }catch(e){} } if(T){ try{ T.stop(); }catch(e){} } }
  // 휴대폰 내장 음성: 한 문장씩
  function voices(){ var vs=WS?speechSynthesis.getVoices().filter(function(v){return v.lang&&v.lang.toLowerCase().indexOf(S.lang==='ko'?'ko':'en')===0}):[];
    var sc=function(v){var n=(v.name||'')+' '+(v.voiceURI||'');return (/premium|enhanced|향상|고품질|natural|neural/i.test(n)?10:0)+(/siri/i.test(n)?5:0)+(v.localService?1:0)};
    vs.sort(function(a,b){return sc(b)-sc(a)}); var m=vs[0]||null, o=vs.find(function(v){return v!==m&&sc(v)>=sc(m)-5})||m; return {M:m,O:o}; }
  function wsFrom(){ var run=++S.run, V=voices();
    (function step(){ if(run!==S.run||!S.playing) return; if(S.i>=S.lines.length){ S.playing=false; S.i=S.lines.length-1; paint(); return; }
      var L=S.lines[S.i], u=new SpeechSynthesisUtterance(L[1]); u.lang=S.lang==='ko'?'ko-KR':'en-GB'; if(V[L[0]]) u.voice=V[L[0]]; u.rate=S.rate; if(V.M===V.O) u.pitch=L[0]==='M'?1.06:0.96;
      u.onend=function(){ if(run!==S.run) return; S.i++; paint(); step(); };
      u.onerror=function(ev){ var er=ev&&ev.error; if(er==='interrupted'||er==='canceled') return; $('.note').textContent='음성 오류: '+er+' — 무음 모드를 확인해 주세요.'; S.playing=false; paint(); };
      paint(); speechSynthesis.speak(u); })(); }
  // Claude 음성
  async function claudeFrom(){ var run=++S.run, t=T; var start=S.i;
    try{ t.onLine&&t.onLine(function(o){ if(run!==S.run) return; S.i=start+(+(o.id||0)); paint(); });
      await t.speak(S.lines.slice(start).map(function(L,k){ return {text:L[1],voice:VOICE[L[0]],language:S.lang,id:String(k),rate:S.rate}; }));
      if(run===S.run){ S.playing=false; paint(); } }
    catch(e){ if(run===S.run && e && e.code && e.code!=='cancelled' && e.code!=='viewer_stopped'){ S.engine='ws'; if(WS) wsFrom(); else { S.playing=false; paint(); } } } }
  var AU=null; function fmt(t){t=Math.max(0,t|0);return (t/60|0)+':'+('0'+t%60).slice(-2)}
  function auPaint(){ if(!AU) return; var d=AU.duration||0; $('.pg i').style.width=(d?AU.currentTime/d*100:0)+'%'; $('.tm .a').textContent=fmt(AU.currentTime); $('.tm .b').textContent=d?fmt(d):''; $('.pp').textContent=AU.paused?'▶':'❚❚'; $('.sp').textContent=S.rate.toFixed(1)+'×'; }
  function auOpen(p){ if(!AU){ AU=new Audio(); AU.preload='metadata'; ['timeupdate','play','pause','loadedmetadata','ended'].forEach(function(ev){AU.addEventListener(ev,auPaint)}); }
    AU.src=p.audio; AU.playbackRate=S.rate; $('.ln').textContent=''; AU.play().catch(function(){}); 
    if('mediaSession' in navigator){ try{ navigator.mediaSession.metadata=new MediaMetadata({title:S.lang==='ko'?p.title_ko:p.title_en,artist:'두더지의 SQE1 공부 노트'});
      navigator.mediaSession.setActionHandler('seekbackward',function(){AU.currentTime-=15}); navigator.mediaSession.setActionHandler('seekforward',function(){AU.currentTime+=15}); }catch(e){} } }
  function go(){ stopAll(); S.playing=true; paint(); if(S.engine==='claude') claudeFrom(); else if(WS) wsFrom(); else { $('.note').textContent='이 기기에서는 음성을 쓸 수 없어요.'; S.playing=false; paint(); } }
  function open(key){ var p=P&&P[key]; if(!p) return; stopAll(); S.key=key; S.lang=kr()?'ko':'en'; S.lines=p[S.lang]; S.i=0;
    if(AU) AU.pause(); var au=p.audio&&(p.audio[S.lang]||(typeof p.audio==='string'?p.audio:null)); if(au){ S.engine='audio'; $('.tt').textContent=S.lang==='ko'?p.title_ko:p.title_en; $('.note').textContent=''; bar.classList.add('on'); auOpen({audio:au,title_ko:p.title_ko,title_en:p.title_en}); return; }
    S.engine=(T&&T!==false)?'claude':'ws'; $('.tt').textContent=S.lang==='ko'?p.title_ko:p.title_en;
    $('.note').textContent=S.engine==='ws'?(S.lang==='ko'?'휴대폰 내장 음성 · 화면이 꺼지거나 다른 앱으로 가면 멈춰요':'Device voice · stops when the screen locks'):'';
    bar.classList.add('on'); go(); }
  bar.addEventListener('click',function(e){ var a=e.target.closest('[data-p]'); if(!a) return; a=a.dataset.p;
    if(S.engine==='audio'&&AU){ if(a==='close'){AU.pause();bar.classList.remove('on');} else if(a==='pp'){AU.paused?AU.play():AU.pause();} else if(a==='prev'){AU.currentTime-=15;} else if(a==='next'){AU.currentTime+=15;} else if(a==='rate'){var R=[0.9,1,1.2,1.4];S.rate=R[(R.indexOf(S.rate)+1)%R.length];AU.playbackRate=S.rate;auPaint();} return; }
    if(a==='close'){ stopAll(); S.playing=false; bar.classList.remove('on'); return; }
    if(a==='pp'){ if(S.playing){ S.playing=false; stopAll(); paint(); } else go(); return; }
    if(a==='prev'){ S.i=Math.max(0,S.i-1); if(S.playing) go(); else paint(); return; }
    if(a==='next'){ S.i=Math.min(S.lines.length-1,S.i+1); if(S.playing) go(); else paint(); return; }
    if(a==='rate'){ var R=[0.9,1,1.2,1.4]; S.rate=R[(R.indexOf(S.rate)+1)%R.length]; if(S.playing) go(); else paint(); } });
  $('.pg').addEventListener('click',function(e){ var r=this.getBoundingClientRect(); if(S.engine==='audio'&&AU&&AU.duration){ AU.currentTime=(e.clientX-r.left)/r.width*AU.duration; return; } S.i=Math.min(S.lines.length-1,Math.floor((e.clientX-r.left)/r.width*S.lines.length)); if(S.playing) go(); else paint(); });
  async function buttons(){ var p=await load(); Object.keys(p).forEach(function(key){ var m=key.match(/^(tab\d+)-(.+)$/); if(!m) return; var h=document.querySelector('.pane[data-tab="'+m[1]+'"] h2#'+m[2]); if(!h||(h.nextElementSibling&&h.nextElementSibling.classList.contains('pod-wrap'))) return;
      var w=document.createElement('div'); w.className='pod-wrap'; var b=document.createElement('button'); b.type='button'; b.className='pod-btn'; b.textContent='🎧 팟캐스트로 듣기'; b.onclick=function(){ open(key); }; w.append(b); h.after(w); }); }
  setTimeout(buttons,1500); load(); tts(); if(WS){ try{ speechSynthesis.getVoices(); }catch(e){} }
  window.SQPOD={open:open};
})();

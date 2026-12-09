
(function(){ function run(){ var L; try{ L=JSON.parse(localStorage.getItem('sqe-sent')||'[]'); }catch(e){ return; } if(!L.length||!window.SQE) return;
  var kr=document.body.classList.contains('kr'), keep=[], hit=0, now=Date.now();
  L.forEach(function(r){ if(now-r.at>14*864e5) return; var m=/^(ko|en)_(.+)_(\d+)$/.exec(r.id); if(!m){ return; }
    if((m[1]==='ko')!==kr){ keep.push(r); return; }
    var s=SQE.secs.find(function(z){ return z.key===m[2]; }), it=s&&s.items&&s.items[+m[3]]; if(!it){ keep.push(r); return; }
    var t=kr?it.el.querySelector(':scope > .ko'):(it.el.querySelector(':scope > .en')||it.el); if(!t){ keep.push(r); return; }
    var c=t.cloneNode(true); c.querySelectorAll('ul,ol').forEach(function(z){z.remove()});
    if(c.textContent.replace(/\s+/g,'')===r.cur){ keep.push(r); return; }
    hit++; t.classList.add('ed-done'); t.title='보낸 요청이 반영됐어요: '+r.q;
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ io.disconnect(); setTimeout(function(){ t.classList.remove('ed-done'); t.removeAttribute('title'); },9000); } }); }); io.observe(t); });
  try{ localStorage.setItem('sqe-sent',JSON.stringify(keep)); }catch(e){}
  if(hit){ var d=document.createElement('div'); d.className='set-toast'; d.textContent='보낸 요청 '+hit+'개가 노트에 반영됐어요 · 초록 표시를 찾아보세요'; document.body.append(d); setTimeout(function(){ d.remove(); },4200); } }
  setTimeout(run,3500); })();

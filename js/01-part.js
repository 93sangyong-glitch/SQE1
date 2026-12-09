
{
  const tabs=[...document.querySelectorAll('.tabs button')];
  const show=k=>{
    if(!tabs.some(b=>b.dataset.tab===k))k=tabs[0].dataset.tab;
    tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===k));
    document.querySelectorAll('.pane,.toc').forEach(e=>e.classList.toggle('on',e.dataset.tab===k));
    const nav=document.querySelector(`.toc[data-tab="${k}"]`);
    document.getElementById('mob').innerHTML=nav.innerHTML;
  };
  tabs.forEach(b=>b.addEventListener('click',()=>{location.hash=b.dataset.tab;show(b.dataset.tab);scrollTo(0,0)}));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-go]');if(!a)return;e.preventDefault();
    const t=document.querySelector('.pane.on #'+CSS.escape(a.dataset.go));if(t)t.scrollIntoView({behavior:'smooth'});
  });
  // 표: 가로 스크롤 감싸기, 좁은 화면용 셀 라벨
  document.querySelectorAll('.pane table').forEach(t=>{
    const w=document.createElement('div');w.className='tbl';t.before(w);w.append(t);
    const h=[...t.rows[0].cells].map(c=>c.textContent);
    if(['바로 옮기기','번역','Translation'].includes(h[1])){const b=document.createElement('button');b.className='hide';b.textContent='한국어 가리기';b.onclick=()=>{const m=t.classList.toggle('masked');b.textContent=m?'한국어 보이기 (칸에 마우스를 올리면 하나씩 보임)':'한국어 가리기'};w.before(b)}
    if(h.length>=3){t.classList.add('stack');[...t.rows].slice(1).forEach(r=>[...r.cells].forEach((c,i)=>c.dataset.l=h[i]||''))}
  });
  // 현재 읽는 섹션 표시
  const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;
    document.querySelectorAll('.toc a').forEach(a=>a.classList.toggle('cur',a.dataset.go===en.target.id))}),{rootMargin:'-90px 0px -70% 0px'});
  document.querySelectorAll('.pane h2[id]').forEach(h=>io.observe(h));
  addEventListener('hashchange',()=>show(location.hash.slice(1)));
  show(location.hash.slice(1));
}


{
  const tools = document.querySelector('.top .tools'); if (tools) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'kobtn frbtn'; b.textContent = '한 줄씩'; b.setAttribute('aria-pressed', 'false'); b.title = '읽은 줄은 흐려지고 지금 줄은 칠해져요';
    tools.insertBefore(b, tools.querySelector('.fzsw') || null);
    let list = [], idx = -1, raf = 0;
    const build = () => { list = [...document.querySelectorAll('.pane.on :is(p,li)')].filter(e => e.offsetParent && !e.closest('.kobar,.qpanel,summary,.flkoff,table,.tl,.cmp')); idx = -1; };
    const paint = () => {
      raf = 0; if (!document.body.classList.contains('focusread')) return;
      const y = innerHeight * 0.38; let j = list.findIndex(e => e.getBoundingClientRect().bottom > y); if (j < 0) j = list.length - 1;
      if (j === idx) return; idx = j;
      list.forEach((e, i) => { e.classList.toggle('fr-done', i < j); e.classList.toggle('fr-cur', i === j); });
    };
    const on = v => { document.body.classList.toggle('focusread', v); b.setAttribute('aria-pressed', v); if (v) { build(); paint(); } else document.querySelectorAll('.fr-done,.fr-cur').forEach(e => e.classList.remove('fr-done', 'fr-cur')); try { localStorage.setItem('sqe-fr', v ? '1' : ''); } catch (e) {} };
    b.onclick = () => on(!document.body.classList.contains('focusread'));
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    document.addEventListener('click', e => { if (e.target.closest('.tabs button')) setTimeout(() => { if (document.body.classList.contains('focusread')) { document.querySelectorAll('.fr-done,.fr-cur').forEach(x => x.classList.remove('fr-done', 'fr-cur')); build(); paint(); } }, 120); });
    try { if (localStorage.getItem('sqe-fr')) setTimeout(() => on(true), 600); } catch (e) {}
  }
}

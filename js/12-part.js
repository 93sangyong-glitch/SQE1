
{
  const enText = h => { const e = h.querySelector(':scope > .en'); if (e) return e.textContent.trim(); const c = h.cloneNode(true); c.querySelectorAll('.ko,.kobar,button').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const koText = h => { const k = h.querySelector(':scope > .ko'); if (!k) return ''; const c = k.cloneNode(true); c.querySelectorAll('sup.eg').forEach(x => x.remove()); return c.textContent.split(' — ')[0].trim(); };
  const subs = [];
  document.querySelectorAll('.pane[data-tab]').forEach(pane => {
    const toc = document.querySelector('.toc[data-tab="' + pane.dataset.tab + '"]'); if (!toc) return;
    let h2 = null, n = 0;
    [...pane.children].forEach(el => {
      if (el.tagName === 'H2' && el.id) { h2 = el; n = 0; return; }
      if (el.tagName !== 'H3' || !h2 || el.classList.contains('sh3')) return;
      if (!el.id) el.id = h2.id + '-s' + (++n);
      const top = toc.querySelector('a[data-go="' + CSS.escape(h2.id) + '"]'); if (!top) return;
      const a = document.createElement('a'); a.href = '#'; a.className = 'sub'; a.dataset.go = el.id; a.dataset.p = h2.id;
      a.dataset.en = enText(el); a.textContent = a.dataset.en;
      let last = top; while (last.nextElementSibling && last.nextElementSibling.classList.contains('sub')) last = last.nextElementSibling;
      last.after(a); subs.push([a, el]);
    });
  });
  const kr = () => document.body.classList.contains('kr');
  const label = () => subs.forEach(([a, h]) => { a.textContent = (kr() && koText(h)) || a.dataset.en; });
  // 펼치기: 지금 읽는 큰 목차의 소목차만 보인다
  const open = (toc, pid) => { if (!toc) return; toc.querySelectorAll('a.sub').forEach(a => a.classList.toggle('show', a.dataset.p === pid)); };
  const tocOf = el => { const pane = el.closest('.pane'); return pane && document.querySelector('.toc[data-tab="' + pane.dataset.tab + '"]'); };
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; const h = en.target, toc = tocOf(h); if (!toc) return;
    if (h.tagName === 'H2') { open(toc, h.id); toc.querySelectorAll('a.sub').forEach(a => a.classList.remove('cur')); }
    else { const a = toc.querySelector('a.sub[data-go="' + CSS.escape(h.id) + '"]'); if (!a) return; open(toc, a.dataset.p); toc.querySelectorAll('a.sub').forEach(x => x.classList.toggle('cur', x === a)); }
  }), { rootMargin: '-90px 0px -70% 0px' });
  document.querySelectorAll('.pane h2[id]').forEach(h => io.observe(h)); subs.forEach(([, h]) => io.observe(h));
  document.addEventListener('click', e => { const a = e.target.closest('.toc a[data-go]:not(.sub)'); if (a) open(a.closest('.toc'), a.dataset.go); });
  // 언어 전환ㆍ번역 채움 뒤 이름 맞추기
  label(); new MutationObserver(() => label()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('click', e => { if (e.target.closest('.langsw button')) [300, 1200, 2500].forEach(t => setTimeout(label, t)); });
  setTimeout(label, 1500); setTimeout(label, 4000);
}

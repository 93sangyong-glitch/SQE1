
{
  const IA = window.IA, GM = window.GM, SQE = window.SQE; if (!IA || !GM) throw 0;
  const { st, save, $$ } = IA;
  st.ln = st.ln || {};
  // 섹션별 줄 목록
  const MAP = new Map(), SECS = [];
  IA.outlineSecs.forEach(s => {
    const L = []; s.els.forEach(el => { if (el.matches('li,p')) L.push(el); el.querySelectorAll && el.querySelectorAll('li,p').forEach(x => L.push(x)); });
    const lines = [...new Set(L)].filter(x => !x.closest('.kobar,.readmark,.flip,summary,.ko') && !x.classList.contains('flip') && x.textContent.trim().length > 2);
    lines.forEach((el, i) => MAP.set(el, [s, i]));
    SECS.push([s, lines]);
  });
  const paint = (s, lines) => { const have = new Set(st.ln[s.key] || []); lines.forEach((el, i) => el.classList.toggle('lc', have.has(i))); };
  window.LINES = { MAP, SECS, id: el => { const m = MAP.get(el); return m ? m[0].key + ':' + m[1] : null; }, el: id => { const k = id.lastIndexOf(':'); const sec = SECS.find(x => x[0].key === id.slice(0, k)); return sec ? sec[1][+id.slice(k + 1)] : null; } };
  SECS.forEach(([s, l]) => paint(s, l));
  // '읽음'은 스크롤이 아니라 줄 체크로: 섹션의 줄을 모두 눌러야 읽음
  const need = el => el.isConnected && !el.classList.contains('bqlab');
  const secDone = (s, lines) => { const have = new Set(st.ln[s.key] || []); const req = lines.map((el, j) => [el, j]).filter(([el]) => need(el)); return req.length > 0 && req.every(([, j]) => have.has(j)); };
  const recompute = () => { let ch = 0; SECS.forEach(([s, l]) => { const d = secDone(s, l); if (!!st.done[s.key] !== d) { ch = 1; if (d) st.done[s.key] = 1; else delete st.done[s.key]; } }); Object.keys(st.done).forEach(k => { if (!SECS.some(([s]) => s.key === k)) { delete st.done[k]; ch = 1; } }); if (ch) { save(); IA.progress && IA.progress(); } };
  recompute();
  document.addEventListener('sqe-save', () => {}); // keep
  document.addEventListener('click', e => {
    if (document.body.classList.contains('clz') || document.querySelector('.player.on') || Date.now() - (window.__lp || 0) < 900) return;
    if (e.target.closest('a,button,input,label,summary,strong.cz,li.opt,.flip,.kobar,.qagain,mark.star,mark.uhl,.selpop')) return;
    const sel = getSelection && getSelection(); if (sel && String(sel).trim()) return;
    const el = e.target.closest('.pane:not([data-tab="tab15"]) :is(li,p)'); if (!el) return;
    const m = MAP.get(el); if (!m) return;
    const [s, i] = m; const arr = st.ln[s.key] = st.ln[s.key] || [];
    const k = arr.indexOf(i);
    if (k >= 0) { arr.splice(k, 1); el.classList.remove('lc'); if (st.done[s.key]) { delete st.done[s.key]; IA.progress && IA.progress(); } save(); return; }
    { const lines = SECS.find(x => x[0] === s)[1]; if (!st.done[s.key] && lines.every((el, j) => !need(el) || j === i || arr.includes(j))) { st.done[s.key] = 1; setTimeout(() => { IA.progress && IA.progress(); document.dispatchEvent(new CustomEvent('sqe-read', { detail: { key: s.key } })); }, 0); } }
    arr.push(i); el.classList.add('lc', 'lc-flash'); setTimeout(() => el.classList.remove('lc-flash'), 520);
    st.lnEver = st.lnEver || {}; const id = s.key + ':' + i;
    if (!st.lnEver[id]) {
      st.lnEver[id] = 1; GM.act('l');
      const lines = SECS.find(x => x[0] === s)[1], full = lines.every((el, j) => !need(el) || arr.includes(j));
      st.secBonus = st.secBonus || {};
      if (full && !st.secBonus[s.key]) { st.secBonus[s.key] = 1; GM.gain(6); } else GM.gain(1);
    } else save();
  });
  // 다른 기기 기록을 합치면 다시 칠하기
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { SECS.forEach(([s, l]) => paint(s, l)); recompute(); }, 1500); });
  setTimeout(() => { SECS.forEach(([s, l]) => paint(s, l)); recompute(); }, 4000);

  // 한글 사이 가운뎃점은 한 칸으로
  const RE = /([가-힣])·(?=[가-힣])/;
  function kdot(root) {
    if (root.nodeType === 1 && root.textContent.indexOf('·') < 0) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits = []; let t0;
    while ((t0 = tw.nextNode())) { const d = t0.data; if (d.indexOf('·') < 0 || !RE.test(d)) continue; const pe = t0.parentElement; if (!pe || pe.closest('script,style,textarea,.kd,option,title')) continue; hits.push(t0); }
    hits.forEach(t => {
      const parts = t.data.split('·'); const f = document.createDocumentFragment();
      parts.forEach((p, i) => { f.append(p); if (i < parts.length - 1) { const a = p.slice(-1), b = (parts[i + 1] || '').charAt(0); if (/[가-힣]/.test(a) && /[가-힣]/.test(b)) { const sp = document.createElement('span'); sp.className = 'kd'; sp.textContent = '·'; f.append(sp); } else f.append('·'); } });
      t.replaceWith(f);
    });
  }
  if (window.__eachPane) { [].forEach.call(document.body.children, el => { if (el.tagName === 'MAIN') [].forEach.call(el.children, c => { if (!c.classList.contains('pane')) kdot(c); }); else if (el.tagName !== 'SCRIPT') kdot(el); }); __eachPane('.pane', kdot); } else kdot(document.body);
  const q = new Set(), q2 = new Set(); let raf = 0;
  new MutationObserver(ms => {
    ms.forEach(m => { const t = m.type === 'characterData' ? m.target.parentElement : m.target; if (t && t.nodeType === 1 && !t.closest('.kd')) q.add(t); });
    if (q.size && !raf) raf = requestAnimationFrame(() => { raf = 0; const a = [...q]; a.forEach(n => q2.add(n)); q.clear(); a.forEach(n => { if (!n.isConnected) return; for (let u = n.parentElement; u; u = u.parentElement) if (q2.has(u)) return; if (n.textContent.indexOf('·') < 0) return; kdot(n); }); q2.clear(); });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}


{
  // 따옴표로 감싼 핵심어 → 형광펜
  const SKIP = 'code,pre,button,summary,.kobar,mark,.player';
  const inScope = el => el && el.closest && el.closest('.pane:not([data-tab="tab15"])');
  function hlify(root) {
    if (!root || !inScope(root)) return;
    // 따옴표가 굵은 글씨 여러 개나 글자+굵은 글씨를 함께 감싼 경우(“**a** **b**”, “이해 **충돌**”): 따옴표를 빼고 굵은 글씨를 형광펜으로
    const parents = new Set(); root.querySelectorAll('strong, sup.eg').forEach(s => s.parentNode && parents.add(s.parentNode));
    parents.forEach(par => {
      if (par.closest && par.closest(SKIP)) return;
      let kids = [...par.childNodes];
      for (let i = 0; i < kids.length; i++) {
        const a = kids[i]; if (a.nodeType !== 3) continue;
        const oi = a.data.lastIndexOf('“'); if (oi < 0 || a.data.indexOf('”', oi) >= 0) continue;
        const mid = []; let close = null, ci = -1;
        for (let j = i + 1; j < kids.length && j < i + 12; j++) {
          const b = kids[j];
          if (b.nodeType === 3) { const k = b.data.indexOf('”'), o = b.data.indexOf('“'); if (k >= 0 && (o < 0 || k < o)) { close = b; ci = k; break; } if (o >= 0) break; mid.push(b); continue; }
          if (b.nodeType !== 1 || b.matches('ul,ol,br,.mn,.ko,.kobar')) break;
          mid.push(b);
        }
        if (!close) continue;
        if (!mid.some(x => x.nodeType === 1 && x.tagName === 'STRONG')) { // “현저히 적은⟦…⟧ 가치”처럼 굵은 글씨 없이 병기만 낀 경우: 통째로 형광펜
          if (!mid.some(x => x.nodeType === 1)) continue;
          const mk = document.createElement('mark'); mk.className = 'hlq';
          const head = a.data.slice(oi + 1); a.data = a.data.slice(0, oi); if (head) mk.append(head);
          mid.forEach(x => mk.append(x)); const tail = close.data.slice(0, ci); close.data = close.data.slice(ci + 1); if (tail) mk.append(tail);
          close.before(mk); kids = [...par.childNodes]; continue;
        }
        if (a.data.slice(oi + 1).trim() === '' && mid.filter(x => x.nodeType === 1).length === 1 && close.data.slice(0, ci).trim() === '') continue; // 한 개짜리는 아래에서 처리
        a.data = a.data.slice(0, oi) + a.data.slice(oi + 1); close.data = close.data.slice(0, ci) + close.data.slice(ci + 1);
        mid.forEach(x => { if (x.nodeType === 1 && x.tagName === 'STRONG') x.classList.add('hl'); });
      }
    });
    root.querySelectorAll('strong:not(.hl)').forEach(s => {
      const p = s.previousSibling, n = s.nextSibling;
      if (p && n && p.nodeType === 3 && n.nodeType === 3 && /[“"]$/.test(p.data) && /^[”"]/.test(n.data)) {
        p.data = p.data.slice(0, -1); n.data = n.data.slice(1); s.classList.add('hl');
      }
    });
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => /“[^“”]{1,140}”/.test(t.data) && !t.parentElement.closest(SKIP) ? 1 : 2 });
    const hits = []; while (tw.nextNode()) hits.push(tw.currentNode);
    hits.forEach(t => {
      const f = document.createDocumentFragment(); let last = 0; const re = /“([^“”]{1,140})”/g; let m;
      while ((m = re.exec(t.data))) { f.append(t.data.slice(last, m.index)); const mk = document.createElement('mark'); mk.className = 'hlq'; mk.textContent = m[1]; f.append(mk); last = re.lastIndex; }
      f.append(t.data.slice(last)); t.replaceWith(f);
    });
  }
  document.querySelectorAll('.pane:not([data-tab="tab15"])').forEach(hlify);
  const pend = new Set(); let raf = 0;
  new MutationObserver(ms => {
    ms.forEach(m => { const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; const k = t && t.closest && (t.closest('.ko') || (t.classList.contains('ko') ? t : null)); m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('ko')) pend.add(n); }); if (k) pend.add(k); });
    if (pend.size && !raf) raf = requestAnimationFrame(() => { raf = 0; const a = [...pend]; pend.clear(); a.forEach(hlify); });
  }).observe(document.body, { childList: true, subtree: true });
}


{
  const lab = box => { if (!box || box.querySelector(':scope > .hl3')) return; let t = box.firstChild; while (t && t.nodeType === 3 && !t.data.trim()) t = t.nextSibling; if (!t || t.nodeType !== 3) return; const m = /^\s*([A-Z])\.\s*/.exec(t.data); if (!m) return; t.data = t.data.slice(m[0].length); const s = document.createElement('span'); s.className = 'hl3'; s.textContent = m[1]; const d = document.createElement('span'); d.className = 'hl3d'; d.textContent = '. '; box.insertBefore(s, t); box.insertBefore(d, t); };
  const run = () => document.querySelectorAll('.pane h3:not(.sh3)').forEach(h => { const en = h.querySelector(':scope > .en'); lab(en || h); lab(h.querySelector(':scope > .ko')); });
  run(); let t = 0; new MutationObserver(ms => { if (!ms.some(m => m.target.closest && m.target.closest('h3'))) return; clearTimeout(t); t = setTimeout(run, 150); }).observe(document.body, { childList: true, subtree: true });
}


{
  const RX = /[①-⑳]/;
  const wrap = root => {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => { const p = t.parentElement; if (!p || p.closest('.cl,script,style,button,.toc,.tabs,[contenteditable="true"]') || document.body.classList.contains('editing')) return 2; return RX.test(t.data) ? 1 : 2; } });
    const L = []; while (tw.nextNode()) L.push(tw.currentNode);
    L.forEach(t => { const f = document.createDocumentFragment(); let last = 0; t.data.replace(/[①-⑳]/g, (m, i) => { f.append(t.data.slice(last, i)); const s = document.createElement('span'); s.className = 'cl'; s.textContent = m; f.append(s); last = i + 1; return m; }); f.append(t.data.slice(last)); t.replaceWith(f); });
  };
  document.querySelectorAll('.pane').forEach(wrap);
  let tm = 0; new MutationObserver(ms => { if (!ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && !n.classList.contains('cl')))) return; clearTimeout(tm); tm = setTimeout(() => document.querySelectorAll('.pane.on').forEach(wrap), 250); }).observe(document.body, { childList: true, subtree: true });
}


{
  const run = () => document.querySelectorAll('.pane li > .ko, .pane p > .ko').forEach(k => { const f = k.firstChild; let n = f; if (n && n.nodeType === 3 && /^[①-⑳]?\s*$/.test(n.data)) n = n.nextSibling; if (n && n.nodeType === 1 && n.tagName === 'STRONG' && !n.classList.contains('subj')) { const nx = n.nextSibling, nx2 = nx && nx.nodeType === 1 && nx.matches('sup.eg') ? nx.nextSibling : nx; if (nx2 && nx2.nodeType === 3 && /^(은|는|이|가|에는|에서는)\s/.test(nx2.data)) n.classList.add('subj'); } });
  run(); let t = 0; new MutationObserver(ms => { if (!ms.some(m => [...m.addedNodes].some(x => x.nodeType === 1 && (x.classList.contains('ko') || x.querySelector?.('.ko'))))) return; clearTimeout(t); t = setTimeout(run, 250); }).observe(document.body, { childList: true, subtree: true });
}

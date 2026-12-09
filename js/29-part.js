
{
  const KO_ITEM = /출제(된다|되지)|외우는 법/;
  const EN_ITEM = /\b(examined|examinable|Memory aid)\b/;
  const INLINE = /((?:기준은 )?시험에서 (?:금액|세율)?\s?(?:제시된다|제시|제공)|자세히 출제되는 일은 드물다|(?:thresholds|figure|rates) given in (?:the )?exam)/g;
  const own = li => [...li.childNodes].filter(n => !(n.nodeType === 1 && n.matches('ul,ol'))).map(n => n.textContent).join('');
  const DONE = new WeakSet();
  function run() {
    document.querySelectorAll('.pane:not([data-tab="tab15"]):not([data-tab="tab0"])').forEach(pane => {
      if (!pane.getClientRects().length) return;
      let tipSec = false;
      for (const ch of pane.children) {
        if (ch.tagName === 'H2') { tipSec = false; continue; }
        if (ch.tagName === 'H3') { tipSec = /Exam Tips|시험 요령/.test(ch.textContent); continue; }
        if (DONE.has(ch)) continue; DONE.add(ch);
        ch.querySelectorAll('li').forEach(li => {
          if (li.classList.contains('tip') || li.closest('.opts')) return;
          const t = own(li);
          if ((tipSec && ch.tagName === 'UL' && li.parentElement === ch) || KO_ITEM.test(t) || EN_ITEM.test(t)) li.classList.add('tip');
        });
        if (!/시험|exam/i.test(ch.textContent)) continue;
        const tw = document.createTreeWalker(ch, NodeFilter.SHOW_TEXT, { acceptNode: n => { INLINE.lastIndex = 0; if (!INLINE.test(n.data)) return 2; const p = n.parentElement; return !p || p.closest('.tipin,li.tip,script,style') ? 2 : 1; } });
        const list = []; while (tw.nextNode()) list.push(tw.currentNode);
        list.forEach(n => { INLINE.lastIndex = 0; const f = document.createDocumentFragment(); let last = 0, m; while ((m = INLINE.exec(n.data))) { f.append(n.data.slice(last, m.index)); const sp = document.createElement('span'); sp.className = 'tipin'; sp.textContent = m[0]; f.append(sp); last = m.index + m[0].length; } f.append(n.data.slice(last)); n.replaceWith(f); });
      }
    });
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
  let tm = 0; const later = d => { clearTimeout(tm); tm = setTimeout(() => idle(run), d); };
  idle(run);
  new MutationObserver(ms => {
    let hit = false;
    for (const m of ms) {
      if (![...m.addedNodes].some(n => n.nodeType === 1 && !n.classList.contains('tipin') && !n.classList.contains('gx'))) continue;
      let n = m.target; while (n && n.parentElement && !n.parentElement.classList.contains('pane')) n = n.parentElement;
      if (n && n.parentElement) { DONE.delete(n); hit = true; }
    }
    if (hit) later(300);
  }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-tab]:not(.pane)')) later(150); });
}

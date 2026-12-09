
{
  const isLong = s => { const c = s.cloneNode(true); c.querySelectorAll('sup').forEach(x => x.remove()); const t = c.textContent.trim(); const ko = (t.match(/[가-힣]/g) || []).length; if (ko) return ko > 10; return t.split(/\s+/).filter(Boolean).length > 4; };
  const run = () => document.querySelectorAll('.pane strong.hl:not([data-lc]), .pane[data-tab="tab0"] strong:not([data-lc])').forEach(s => { s.dataset.lc = '1'; if (isLong(s)) s.classList.add('lng'); });
  run(); let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(run, 300); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}

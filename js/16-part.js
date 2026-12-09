
{
  const fix = () => document.querySelectorAll('.pane h4 .hn').forEach(n => { if (/\.$/.test(n.textContent)) n.textContent = n.textContent.replace(/\.$/, ''); });
  fix(); let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(fix, 200); }).observe(document.body, { childList: true, subtree: true });
}

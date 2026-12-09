
{
  const KEY = 'sqe-fz', STEPS = [0.85, 0.92, 1, 1.08, 1.16, 1.25, 1.35, 1.5];
  let i = STEPS.indexOf(1);
  try { const v = parseFloat(localStorage.getItem(KEY)); const j = STEPS.indexOf(v); if (j >= 0) i = j; } catch (e) {}
  const mkb = (t, lab) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', lab); return b; };
  const sw = document.createElement('span'); sw.className = 'seg fzsw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', '글씨 크기');
  const dn = mkb('가−', '글씨 작게'), val = mkb('', '글씨 크기 기본으로'), up = mkb('가+', '글씨 크게'); val.className = 'fzv';
  sw.append(dn, val, up);
  const apply = () => {
    const f = STEPS[i]; document.documentElement.style.setProperty('--fz', f);
    val.textContent = Math.round(f * 100) + '%'; dn.disabled = i === 0; up.disabled = i === STEPS.length - 1;
    try { localStorage.setItem(KEY, String(f)); } catch (e) {}
  };
  dn.onclick = () => { if (i > 0) { i--; apply(); } };
  up.onclick = () => { if (i < STEPS.length - 1) { i++; apply(); } };
  val.onclick = () => { i = STEPS.indexOf(1); apply(); };
  apply();
  const place = () => { const t = document.querySelector('.top .tools'); if (t) { if (!sw.isConnected) t.append(sw); return true; } return false; };
  if (!place()) { const mo = new MutationObserver(() => { if (place()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
}

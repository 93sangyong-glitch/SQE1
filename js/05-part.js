
{
  const IA = window.IA; if (!IA) throw 0;
  const { st, save, $, $$, mk, tabBtns, activeTab } = IA;
  const root = document.documentElement, top = $('.top'), mobile = () => matchMedia('(max-width:700px)').matches;
  const hh = () => top.offsetHeight;
  st.pos = st.pos || {};

  // 글자 크기
  const FZ = [0.9, 1, 1.1, 1.2, 1.3];
  const paintFz = () => root.style.setProperty('--fz', st.fz || 1);
  paintFz();

  // 읽은 위치 줄 + 머리 숨기기 + 위치 저장
  const line = mk('div', 'readline'); document.body.append(line);
  const anchors = () => $$('.pane.on :is(h2,h3,h4,p,li)').filter(e => e.offsetParent);
  const ONS = document.getElementsByClassName('on'); const overlayOpen = () => { for (let i = 0; i < ONS.length; i++) { const c = ONS[i].classList; if (c.contains('tocsheet') || c.contains('sv') || c.contains('srch') || c.contains('ov')) return true; } return false; };
  let lastY = scrollY, acc = 0, saveT = 0, restoring = false;
  const PC = { el: null, top: 0, h: 0, hh: 0 };
  function meas() { const p = $('.pane.on'); PC.el = p; if (p) { PC.top = p.getBoundingClientRect().top + scrollY; PC.h = p.offsetHeight; } PC.hh = top.offsetHeight; }
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { PC.el = null; }); ro.observe(document.body); ro.observe(top); }
  function onScroll() {
    const y = scrollY, pane = $('.pane.on');
    if (pane) { if (PC.el !== pane) meas(); const H = PC.h - innerHeight + PC.hh; const f = Math.min(1, Math.max(0, (y - PC.top + PC.hh) / Math.max(1, H))); line.style.transform = 'scaleX(' + f.toFixed(4) + ')'; }
    if (!overlayOpen()) {
      const d = y - lastY; acc = (d > 0) === (acc > 0) ? acc + d : d;
      if (y < 80) document.body.classList.remove('hidehead');
      else if (acc > 24) document.body.classList.add('hidehead');

    }
    lastY = y;
    if (!restoring) { clearTimeout(saveT); saveT = setTimeout(savePos, 400); }
  }
  let scRaf = 0; addEventListener('scroll', () => { if (!scRaf) scRaf = requestAnimationFrame(() => { scRaf = 0; onScroll(); }); }, { passive: true });
  function savePos() {
    const t = activeTab(); const L = anchors(); const lim = hh() + 8;
    const i = L.findIndex(e => e.getBoundingClientRect().bottom > lim);
    if (scrollY < 60) delete st.pos[t]; else if (i >= 0) st.pos[t] = i;
    st.lastTab = t; save();
  }
  function restore(t, quiet) {
    const i = st.pos[t]; if (i == null) return false;
    const el = anchors()[i]; if (!el) return false;
    restoring = true; const y = el.getBoundingClientRect().top + scrollY - hh() - 12;
    scrollTo(0, Math.max(0, y)); setTimeout(() => { restoring = false; }, 300);
    if (!quiet) toast(el);
    return true;
  }
  // 탭을 바꾸면 그 탭에서 읽던 곳으로
  tabBtns.forEach(b => b.addEventListener('click', () => { document.body.classList.remove('hidehead'); setTimeout(() => { restore(b.dataset.tab, true); onScroll(); }, 30); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }));

  // 이어 읽기 알림
  const rs = mk('div', 'resume'); rs.innerHTML = '<span></span><button type="button" data-a="top">처음부터</button><button type="button" data-a="x" aria-label="닫기">✕</button>';
  document.body.append(rs); let rsT = 0;
  rs.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'top') { scrollTo(0, 0); delete st.pos[activeTab()]; save(); } if (a) rs.classList.remove('on'); };
  function secTitle(el) {
    let h = el; const pane = el.closest('.pane');
    const hs = $$('h2,h3', pane); let best = null;
    for (const x of hs) { if (x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING || x === el) best = x; else break; }
    const k = best && best.querySelector(':scope > .ko'), en = best && best.querySelector(':scope > .en');
    return ((document.body.classList.contains('kr') && k ? k.textContent : en ? en.textContent : best ? best.textContent : '') || '').replace(/\s+/g, ' ').trim().split(' — ')[0];
  }
  function toast(el) { const t = secTitle(el); $('span', rs).textContent = '읽던 곳' + (t ? ' · ' + t : ''); rs.classList.add('on'); clearTimeout(rsT); rsT = setTimeout(() => rs.classList.remove('on'), 5000); }

  // 처음 열 때: 마지막 탭과 위치로
  Promise.resolve(window.SQE && window.SQE.ready).then(() => new Promise(r => setTimeout(r, document.body.classList.contains('kr') ? 700 : 300))).then(() => {
    if (!location.hash && st.lastTab && st.lastTab !== activeTab()) { const b = tabBtns.find(x => x.dataset.tab === st.lastTab && !x.classList.contains('hid')); if (b) { b.click(); setTimeout(() => restore(st.lastTab), 80); onScroll(); return; } }
    restore(activeTab()); onScroll();
  });

  document.addEventListener('click', e => { const b = e.target.closest('[data-fzc]'); if (!b) return; e.stopPropagation(); const i = FZ.indexOf(st.fz || 1); const el = anchors().find(x => x.getBoundingClientRect().bottom > hh()); st.fz = FZ[Math.max(0, Math.min(FZ.length - 1, i + +b.dataset.fzc))]; save(); paintFz(); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - hh() - 12); }, true);
  // 탭 줄 끝 표시
  const tabsEl = $('.tabs'); const tEnd = () => tabsEl.classList.toggle('end', tabsEl.scrollLeft + tabsEl.clientWidth >= tabsEl.scrollWidth - 4);
  tabsEl.addEventListener('scroll', tEnd, { passive: true }); addEventListener('resize', tEnd); setTimeout(tEnd, 500);

  // 목차 시트: 머리줄(과목ㆍ읽은 수ㆍ글자 크기), 지금 위치 표시, 끌어내려 닫기
  const nav = $('.tocsheet.nav');
  if (nav) {
    const sh = $('.sh', nav), head = mk('div', 'shead');
    head.innerHTML = '<b></b><div class="fz"><button type="button" data-f="-1" aria-label="글자 작게">가</button><button type="button" data-f="1" aria-label="글자 크게">가</button></div>';
    $('.grip', sh).after(head);
    head.onclick = e => { const f = +e.target.closest('button')?.dataset.f; if (!f) return; e.stopPropagation(); const i = FZ.indexOf(st.fz || 1); const el = anchors().find(x => x.getBoundingClientRect().bottom > hh()); st.fz = FZ[Math.max(0, Math.min(FZ.length - 1, i + f))]; save(); paintFz(); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - hh() - 12); };
    new MutationObserver(() => {
      if (!nav.classList.contains('on')) { sh.style.transform = ''; return; }
      document.body.classList.remove('hidehead');
      const t = activeTab(), b = tabBtns.find(x => x.dataset.tab === t), name = $('.lb', b)?.textContent || '';
      const secs = IA.outlineSecs.filter(s => s.tab === t), read = secs.filter(s => st.done[s.key]).length;
      $('b', head).innerHTML = ''; $('b', head).append(name); if (secs.length) { const sm = mk('small', '', `${read} / ${secs.length} 읽음`); $('b', head).append(sm); }
      const lim = hh() + 30; let curId = null; $$('.pane.on h2[id]').forEach(h => { if (h.getBoundingClientRect().top < lim) curId = h.id; });
      $$('.list a', sh).forEach(a => a.classList.toggle('cur', a.dataset.go === curId));
      const cur = $('.list a.cur', sh) || $('.list a', sh); if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center' }), 0);
    }).observe(nav, { attributes: true, attributeFilter: ['class'] });
    let y0 = null, dy = 0;
    sh.addEventListener('touchstart', e => { if (sh.scrollTop > 0 && !e.target.closest('.grip,.shead')) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
    sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
    sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.style.transition = ''; if (dy > 90) { sh.style.transform = 'translateY(100%)'; setTimeout(() => nav.classList.remove('on'), 180); } else sh.style.transform = ''; });
  }
  // 공부 시트도 끌어내려 닫기
  const ssEl = $('.tocsheet.study');
  if (ssEl) { const sh = $('.sh', ssEl); let y0 = null, dy = 0;
    new MutationObserver(() => { if (!ssEl.classList.contains('on')) sh.style.transform = ''; else document.body.classList.remove('hidehead'); }).observe(ssEl, { attributes: true, attributeFilter: ['class'] });
    sh.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
    sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
    sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.style.transition = ''; if (dy > 90) { sh.style.transform = 'translateY(100%)'; setTimeout(() => ssEl.classList.remove('on'), 180); } else sh.style.transform = ''; });
  }
  // 목차ㆍ검색에서 이동하면 머리 다시 보이기 X, 숨긴 채로 내용이 머리 밑에 가리지 않게
  addEventListener('hashchange', () => document.body.classList.remove('hidehead'));
}

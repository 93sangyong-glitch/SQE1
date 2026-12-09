
{
  const SQE = window.SQE; if (!SQE) throw 0;
  const LS = 'sqe1-ia';
  let st = {}; try { st = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) {}
  st.done = st.done || {}; st.quiz = st.quiz || {}; st.flk = st.flk || 1;
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} document.dispatchEvent(new Event('sqe-save')); };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const top = $('.top');
  const setHH = () => document.documentElement.style.setProperty('--hh', top.offsetHeight + 'px');

  // ---------- FLK 구분 ----------
  const GROUP = { tab0: [1, 2], tab1: [1], tab2: [1], tab3: [1], tab4: [1, 2], tab5: [1], tab6: [1], tab7: [1],
    tab8: [2], tab9: [2], tab10: [2], tab11: [2], tab12: [2], tab13: [2], tab14: [2], tab15: [1, 2] };
  const QSEC = { q1: [1], q2: [1], q3: [1], q4: [1, 2], q5: [1], q6: [1], q7: [1],
    q8: [2], q9: [2], q10: [2], q11: [2], q12: [2], q13: [2], q14: [2] };
  Object.keys(QSEC).forEach(k => { QSEC[k + 'b'] = QSEC[k]; QSEC[k + 'c'] = QSEC[k]; });
  const tabBtns = $$('.tabs button');
  { const t4 = tabBtns.find(b => b.dataset.tab === 'tab4'), t15 = tabBtns.find(b => b.dataset.tab === 'tab15');
    if (t4 && t15) { t15.before(t4); tabBtns.splice(tabBtns.indexOf(t4), 1); tabBtns.splice(tabBtns.indexOf(t15), 0, t4); } }
  tabBtns.forEach(b => {
    const lb = mk('span', 'lb', b.textContent); b.textContent = ''; b.append(mk('span', 'no'), lb);
    if (b.dataset.tab === 'tab4') b.append(mk('span', 'cm', '공통'));
    const pg = mk('span', 'pg'); pg.append(mk('i')); b.append(pg);
  });
  const outlineSecs = SQE.secs.filter(s => s.tab !== 'tab15');
  const secEls = s => { const b = s.h.nextElementSibling; return b && b.classList.contains('kobar') ? [...s.els, b] : s.els; };
  const mcqSecs = SQE.secs.filter(s => s.tab === 'tab15');
  const activeTab = () => (tabBtns.find(b => b.getAttribute('aria-selected') === 'true') || tabBtns[0]).dataset.tab;
  // 추가 문제 섹션은 목차에서 감추고 원래 과목 항목 하나로 (바로 이어서 나온다)
  $$('.toc[data-tab="tab15"] a').forEach(a => { if (/[bc]$/.test(a.dataset.go || '')) a.style.display = 'none'; });
  const syncMob = () => { const n = $('.toc[data-tab="' + activeTab() + '"]'); if (n) $('#mob').innerHTML = n.innerHTML; };

  // ---------- 문제 풀기 ----------
  const pane15 = $('.pane[data-tab="tab15"]');
  const Q = [];
  { let sec = null, q = null;
    for (const el of [...pane15.children]) {
      if (el.tagName === 'H2') { sec = mcqSecs.find(s => s.h === el); q = null; continue; }
      const m = el.tagName === 'H3' && /^Question (\d+)/.exec(el.textContent);
      if (m) { q = { n: m[1], h: el, els: [el], sec }; Q.push(q); continue; }
      if (q) q.els.push(el);
    }
  }
  Q.forEach(q => {
    const ul = q.els.find(e => e.tagName === 'UL'), det = q.els.find(e => e.tagName === 'DETAILS');
    q.det = det; q.ans = det && (/정답\s*([A-E])/.exec(det.textContent) || [])[1];
    q.opts = ul ? [...ul.children].filter(li => li.tagName === 'LI') : [];
    if (!q.ans || !q.opts.length) return;
    ul.classList.add('opts');
    q.opts.forEach(li => { li.classList.add('opt'); li.dataset.l = ($('strong', li)?.textContent || '').trim().charAt(0);
      li.onclick = () => { if (st.quiz[q.n] || li.classList.contains('x')) return; q.opts.forEach(o => o.classList.toggle('sel', o === li)); q.cf.disabled = false; };
      const xb = mk('button', 'ox'); xb.type = 'button'; xb.title = '오답 지우기'; xb.setAttribute('aria-label', '오답 지우기');
      xb.onclick = e => { e.stopPropagation(); if (st.quiz[q.n]) return; li.classList.toggle('x'); if (li.classList.contains('x')) li.classList.remove('sel'); q.cf.disabled = !q.opts.some(o => o.classList.contains('sel')); };
      li.append(xb); });
    q.cf = mk('button', 'qconfirm', '확정'); q.cf.type = 'button'; q.cf.disabled = true; ul.after(q.cf);
    q.cf.onclick = () => { const s0 = q.opts.find(o => o.classList.contains('sel')); if (s0) pick(q, s0.dataset.l, true); };
    q.again = mk('button', 'qagain', '다시 풀기'); q.again.type = 'button'; q.again.hidden = true;
    q.again.onclick = () => { delete st.quiz[q.n]; save(); paintQ(q); if (q.det) q.det.open = false; score(); };
    q.h.append(q.again);
  });
  const QQ = Q.filter(q => q.ans && q.opts.length);
  const paintQ = q => {
    const p = st.quiz[q.n];
    q.els.forEach(e => e.classList.toggle('answered', !!p));
    q.opts.forEach(li => {
      li.classList.toggle('right', !!p && li.dataset.l === q.ans);
      li.classList.toggle('wrong', !!p && li.dataset.l === p && p !== q.ans);
    });
    q.again.hidden = !p;
    if (q.cf) { q.cf.hidden = !!p; if (!p) { q.opts.forEach(o => o.classList.remove('sel', 'x')); q.cf.disabled = true; } }
  };
  function pick(q, l, live) {
    if (st.quiz[q.n]) return;
    st.quiz[q.n] = l; save(); paintQ(q);
    document.dispatchEvent(new CustomEvent('sqe-pick', { detail: { n: q.n, ok: l === q.ans } }));
    if (live && q.det) q.det.open = true;
    score();
  }
  const inFlk = q => (QSEC[q.sec?.id] || [1, 2]).includes(st.flk);
  // 점수판
  const panel = mk('div', 'qpanel');
  const qn = mk('span', 'qn'); const qbar = mk('span', 'qbar'); const br = mk('i', 'r'), bw = mk('i', 'w'); qbar.append(br, bw);
  const fseg = mk('span', 'seg');
  let filt = 'todo';
  [['all', '전체'], ['wrong', '틀린 문제'], ['todo', '안 푼 문제']].forEach(([k, t]) => {
    const b = mk('button', '', t); b.type = 'button'; b.dataset.f = k; b.onclick = () => { filt = k; applyQ(); }; fseg.append(b);
  });
  const reset = mk('button', 'qreset', '처음부터'); reset.type = 'button';
  let armT;
  reset.onclick = () => {
    if (!reset.classList.contains('armed')) { reset.classList.add('armed'); reset.textContent = '이 FLK 기록 지우기?'; clearTimeout(armT); armT = setTimeout(() => { reset.classList.remove('armed'); reset.textContent = '처음부터'; }, 3500); return; }
    QQ.filter(inFlk).forEach(q => { delete st.quiz[q.n]; paintQ(q); if (q.det) q.det.open = false; });
    (window.SQE_PKQ || []).filter(x => (+String(x.tab).slice(3) <= 7 ? 1 : 2) === st.flk).forEach(x => { delete st.quiz[x.q.n]; });
    save(); reset.classList.remove('armed'); reset.textContent = '처음부터'; filt = 'todo'; applyQ(); score();
  };
  panel.append(qn, fseg, reset, qbar);
  pane15.querySelector(':scope > p')?.after(panel);
  const intro = pane15.querySelector(':scope > p em');
  function score() {
    const vis0 = QQ.filter(inFlk);
    const pk = (window.SQE_PKQ || []).filter(x => (+String(x.tab).slice(3) <= 7 ? 1 : 2) === st.flk).map(x => x.q);
    const vis = vis0.concat(pk);
    const r = vis.filter(q => st.quiz[q.n] === q.ans).length, w = vis.filter(q => st.quiz[q.n] && st.quiz[q.n] !== q.ans).length;
    qn.innerHTML = `맞음 <b class="r">${r}</b> · 틀림 <b class="w">${w}</b> · 남음 <b>${(vis.length - r - w).toLocaleString()}</b> <small class="qn-of">/ 전체 ${vis.length.toLocaleString()}</small>`;
    br.style.width = (vis.length ? r / vis.length * 100 : 0) + '%'; bw.style.width = (vis.length ? w / vis.length * 100 : 0) + '%';
    mcqSecs.forEach(s => {
      const qs = QQ.filter(q => q.sec === s); if (!qs.length) return;
      if (!s.qs) { s.qs = mk('span', 'qs'); const bar = s.h.nextElementSibling?.classList.contains('kobar') ? s.h.nextElementSibling : null; (bar || s.h).append(s.qs); }
      const a = qs.filter(q => st.quiz[q.n]).length, ok = qs.filter(q => st.quiz[q.n] === q.ans).length;
      s.qs.textContent = a ? `${ok}/${a} 맞음 · ${qs.length - a}문제 남음` : `${qs.length}문제`;
    });
    progress();
  }
  document.addEventListener('sqe-pick', () => setTimeout(score, 0));
  function applyQ() {
    $$('button', fseg).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === filt));
    mcqSecs.forEach(s => {
      const qs = QQ.filter(q => q.sec === s);
      let any = false;
      qs.forEach(q => {
        const p = st.quiz[q.n];
        const show = filt === 'all' || (filt === 'wrong' ? p && p !== q.ans : !p);
        q.els.forEach(e => e.classList.toggle('qoff', !show)); any = any || show;
      });
      secEls(s).forEach(e => { if (!qs.some(q => q.els.includes(e))) e.classList.toggle('qoff', !any); });
    });
    $$('.toc[data-tab="tab15"] a').forEach(a => { const s = mcqSecs.find(x => x.id === a.dataset.go); a.classList.toggle('qoff', !!s && s.els[0].classList.contains('qoff')); });
    if (activeTab() === 'tab15') syncMob();
  }

  // ---------- 읽음 표시(섹션 끝까지 스크롤하면 저절로) ----------
  let scrolled = false; addEventListener('scroll', () => { scrolled = true; }, { passive: true, once: true });
  const readIO = new IntersectionObserver(es => es.forEach(e => {
    return; // 스크롤만으로는 읽음 처리하지 않음 (줄 체크로 계산)
    const s = e.target._sec; if (!s || st.done[s.key]) return;
    if (!s.els[0].closest('.pane.on')) return;
    st.done[s.key] = 1; save(); progress(); readIO.unobserve(e.target); document.dispatchEvent(new CustomEvent('sqe-read', { detail: { key: s.key } }));
  }), { rootMargin: '0px 0px -15% 0px' });
  outlineSecs.forEach(s => {
    const last = s.els[s.els.length - 1]; const anchor = last.closest('.tbl') || last;
    const m = mk('div', 'readmark'); m._sec = s; anchor.after(m); if (!st.done[s.key]) readIO.observe(m);
  });
  const segBtns = [];
  function progress() {
    tabBtns.forEach(b => {
      const t = b.dataset.tab; let a = 0, n = 0;
      if (t === 'tab15') { const v = QQ.filter(inFlk); n = v.length; a = v.filter(q => st.quiz[q.n]).length; }
      else { const ss = outlineSecs.filter(s => s.tab === t); n = ss.length; a = ss.filter(s => st.done[s.key]).length; }
      $('.pg i', b).style.width = (n ? a / n * 100 : 0) + '%';
      if (t === 'tab15') { const PK = window.SQE_PKQ || [], pv = PK.filter(x => (+String(x.tab).slice(3) <= 7 ? 1 : 2) === st.flk);
        n += pv.length; a += pv.filter(x => st.quiz[x.n]).length; $('.pg i', b).style.width = (n ? a / n * 100 : 0) + '%';
        $('.lb', b).textContent = '문제은행'; }
    });
    $$('.toc a').forEach(a => { const t = a.closest('.toc').dataset.tab; if (t === 'tab15') return; a.classList.toggle('done', !!st.done[t + '-' + a.dataset.go]); });
    segBtns.forEach(b => {
      const g = +b.dataset.g; const ss = outlineSecs.filter(s => GROUP[s.tab].includes(g));
      $('small', b).textContent = Math.round(ss.filter(s => st.done[s.key]).length / ss.length * 100) + '%';
    });
    if (intro) intro.textContent = `FLK${st.flk} 본문 ${QQ.filter(inFlk).length}문항 · 전체 ${QQ.length}문항 · 해설 끝에 아웃라인 위치(탭 › 부분)`;
    syncMob();
  }

  // ---------- 자주 하는 실수: 답 가리기 ----------
  const flipSecs = outlineSecs.filter(s => /Common Mistakes/i.test(s.h.firstChild?.textContent || s.h.textContent));
  const splitAns = (box, stop) => {
    if (box.querySelector(':scope > .ans')) return;
    const kids = [...box.childNodes];
    const i = kids.findIndex(n => n.nodeType === 3 && n.textContent.includes('→'));
    if (i < 0) return;
    const tn = kids[i], at = tn.textContent.indexOf('→') + 1;
    const rest = tn.splitText(at);
    const ans = mk('span', 'ans'); rest.before(ans);
    let n = ans.nextSibling;
    while (n && !(n.nodeType === 1 && n.matches(stop))) { const nx = n.nextSibling; ans.append(n); n = nx; }
  };
  flipSecs.forEach(s => {
    const lis = s.els.flatMap(e => e.tagName === 'UL' ? [...e.children] : []).filter(li => li.textContent.includes('→'));
    lis.forEach(li => { li.classList.add('flip'); splitAns(li, '.ko,ul,ol'); const k = li.querySelector(':scope > .ko'); if (k) splitAns(k, '.never'); li.onclick = e => { if (!e.target.closest('a,button')) li.classList.toggle('open'); }; });
    if (!lis.length) return;
    let bar = s.h.nextElementSibling?.classList.contains('kobar') ? s.h.nextElementSibling : null;
    if (!bar) { bar = mk('div', 'kobar'); s.h.after(bar); }
    const b = mk('button', 'kobtn sub', '답 모두 보기'); b.type = 'button';
    b.onclick = () => { const open = !lis.every(li => li.classList.contains('open')); lis.forEach(li => li.classList.toggle('open', open)); b.textContent = open ? '답 다시 가리기' : '답 모두 보기'; };
    bar.append(b);
  });

  // ---------- 빈칸 ----------
  const KW = /^(NO|NOT|ONLY|BUT|EXCEPT|UNLESS|OR|AND|ALL|NEVER|BOTH|ANY|NONE|YES|CAN|CANNOT|MUST|INVALID|AND\/OR|EITHER)$/;
  const KO_KW = /^(아니다|아니라|아님|아닌|없다|없음|없고|않는다|않음|않고|만|다만|예외|불가|절대|절대로|반드시|모두|둘 다|그리고|또는|해당 없음|필요 없다|할 수 없다|수 없다|안 된다|무효)$/;
  const markKw = root => $$('strong', root).forEach(s => {
    const t = s.textContent.trim();
    if (KW.test(t) || KO_KW.test(t)) s.classList.add('kw');
  });
  markKw(document.querySelector('main') || document.body);
  document.addEventListener('click', e => {
    if (!document.body.classList.contains('clz')) return;
    const s = e.target.closest('.pane:not([data-tab="tab15"]) strong');
    if (!s || s.classList.contains('kw') || s.closest('.flip,h2,h3,h4')) return;
    e.stopPropagation(); s.classList.toggle('rev');
  }, true);

  // 한국어가 새로 붙을 때: 빈칸ㆍ답 가리기 다시 적용
  new MutationObserver(ms => {
    const kos = new Set();
    ms.forEach(m => {
      const t = m.target.nodeType === 1 ? m.target.closest('.ko') : null; if (t) kos.add(t);
      m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('ko')) kos.add(n); });
    });
    kos.forEach(k => { markKw(k); if (k.parentElement?.classList.contains('flip')) splitAns(k, '.never'); });
  }).observe(document.body, { childList: true, subtree: true });

  // ---------- 도구 줄 ----------
  const tools = mk('div', 'tools');
  const seg = mk('span', 'seg');
  [1, 2].forEach(g => { const b = mk('button', '', 'FLK' + g); b.type = 'button'; b.dataset.g = g; b.append(mk('small')); b.onclick = () => setFlk(g, true); seg.append(b); segBtns.push(b); });
  const clz = mk('button', 'kobtn', '빈칸'); clz.type = 'button'; clz.setAttribute('aria-pressed', 'false');
  clz.onclick = () => { const on = document.body.classList.toggle('clz'); clz.setAttribute('aria-pressed', on); clz.textContent = on ? '빈칸 끄기' : '빈칸'; if (!on) $$('strong.rev').forEach(s => s.classList.remove('rev')); };
  const sb = mk('button', 'kobtn srchbtn'); sb.type = 'button'; sb.setAttribute('aria-label', '검색');
  sb.innerHTML = '<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.6 10.6 15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>검색</span>'; sb.onclick = () => openSearch();
  const koG = $('.top h1 .kobtn');
  tools.append(seg, clz, sb);
  $('.top h1').after(tools);

  function setFlk(g, user) {
    st.flk = g; save();
    segBtns.forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === g));
    tabBtns.forEach(b => b.classList.toggle('hid', !GROUP[b.dataset.tab].includes(g)));
    mcqSecs.forEach(s => { const on = (QSEC[s.id] || [1, 2]).includes(g); secEls(s).forEach(e => e.classList.toggle('flkoff', !on)); QQ.filter(q => q.sec === s).forEach(q => q.els.forEach(e => e.classList.toggle('flkoff', !on))); });
    $$('.toc[data-tab="tab15"] a').forEach(a => a.classList.toggle('flkoff', !(QSEC[a.dataset.go] || [1, 2]).includes(g)));
    if (user && !GROUP[activeTab()].includes(g)) tabBtns.find(b => GROUP[b.dataset.tab].includes(g))?.click();
    score(); applyQ(); numberTabs(); setHH();
  }
  function numberTabs() { let n = 0; tabBtns.forEach(b => { const no = $('.no', b); if (!no) return; no.textContent = (b.dataset.tab === 'tab15' || b.dataset.tab === 'tab0' || b.classList.contains('hid')) ? '' : String(++n); }); }

  // ---------- 검색 ----------
  const ov = mk('div', 'srch'); const box = mk('div', 'box'); const inb = mk('div', 'in');
  const inp = mk('input'); inp.type = 'search'; inp.placeholder = '예: overreaching, 6 months, 유보부 증여'; inp.setAttribute('aria-label', '검색어');
  const xb = mk('button', 'x', '닫기'); xb.type = 'button'; const res = mk('div', 'res');
  inb.append(inp, xb); box.append(inb, res); ov.append(box); document.body.append(ov);
  xb.onclick = () => closeSearch(); ov.onclick = e => { if (e.target === ov) closeSearch(); };
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && ov.classList.contains('on')) closeSearch();
    if ((e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) || ((e.ctrlKey || e.metaKey) && e.key === 'k')) { e.preventDefault(); openSearch(); }
  });
  let IDX = null;
  const tabName = t => $('.lb', tabBtns.find(b => b.dataset.tab === t))?.textContent || t;
  const plain = el => { const c = el.cloneNode(true); c.querySelectorAll('ul,ol,.ko,.kobar,.donebar,button,summary,.qagain').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  function buildIdx() {
    IDX = []; const SEL = 'p,li,th,td,h2,h3,h4';
    SQE.secs.forEach(s => {
      const ko = SQE.embOf(s) || [], km = new Map(s.items.map((it, i) => [it.el, ko[i] || '']));
      const title = plain(s.h).split(' — ')[0];
      s.els.forEach(e => [...(e.matches(SEL) ? [e] : []), ...e.querySelectorAll(SEL)].forEach(el => {
        if (el.closest('summary,.kobar,.donebar,.qpanel')) return;
        const en = plain(el); const k = (km.get(el) || '').replace(/\*\*/g, '');
        if (en.length < 2 && !k) return;
        IDX.push({ el, s, tab: s.tab, title, en, k, hay: (en + ' ' + k).toLowerCase() });
      }));
    });
  }
  const escH = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const snip = (txt, terms) => {
    const low = txt.toLowerCase(); let i = Math.min(...terms.map(t => { const j = low.indexOf(t); return j < 0 ? 1e9 : j; }));
    if (i === 1e9) i = 0;
    const a = Math.max(0, i - 50), b = Math.min(txt.length, i + 130);
    let out = escH((a ? '…' : '') + txt.slice(a, b) + (b < txt.length ? '…' : ''));
    terms.forEach(t => { const re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); out = out.replace(re, m => '<mark>' + m + '</mark>'); });
    return out;
  };
  let tmr;
  inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(run, 120); };
  async function run() {
    const q = inp.value.trim().toLowerCase(); res.innerHTML = '';
    if (q.length < 2) return;
    if (!IDX) { await SQE.ready; if (!IDX) buildIdx(); }
    if (inp.value.trim().toLowerCase() !== q) return;
    const terms = q.split(/\s+/).filter(Boolean);
    const hits = IDX.filter(r => terms.every(t => r.hay.includes(t)));
    if (!hits.length) { res.append(mk('div', 'none', '찾는 말이 없다.')); return; }
    hits.slice(0, 60).forEach(r => {
      const b = mk('button', 'hit'); b.type = 'button';
      const g = GROUP[r.tab]; const flk = r.tab === 'tab15' ? '' : (g.length > 1 ? 'FLK1·2' : 'FLK' + g[0]);
      const lowEn = r.en.toLowerCase(); const useKo = r.k && !terms.every(t => lowEn.includes(t));
      b.innerHTML = `<span class="where"><b>${flk}</b>${escH(tabName(r.tab))} › ${escH(r.title)}</span>${snip(useKo ? r.k : r.en, terms)}`;
      b.onclick = () => go(r); res.append(b);
    });
    if (hits.length > 60) res.append(mk('div', 'none', `${hits.length}곳 중 60곳만 보인다. 검색어를 더 넣어 좁혀 달라.`));
  }
  function openSearch() { ov.classList.add('on'); document.body.style.overflow = 'hidden'; setTimeout(() => { inp.focus(); inp.select(); }, 30); }
  function closeSearch() { ov.classList.remove('on'); document.body.style.overflow = ''; }
  function go(r) {
    closeSearch();
    if (!GROUP[r.tab].includes(st.flk)) setFlk(GROUP[r.tab][0]);
    if (r.tab === 'tab15') {
      const s = r.s;
      const ok = s && (QSEC[s.id] || [1, 2]).includes(st.flk); if (s && !ok) setFlk(QSEC[s.id][0]);
      if (r.el.closest('.qoff')) { filt = 'all'; applyQ(); }
    }
    if (activeTab() !== r.tab) tabBtns.find(b => b.dataset.tab === r.tab).click();
    const d = r.el.closest('details'); if (d) d.open = true;
    setTimeout(() => { r.el.scrollIntoView({ block: 'center' }); r.el.classList.remove('flash'); void r.el.offsetWidth; r.el.classList.add('flash'); }, 60);
  }

  // ---------- 정의 카드 라벨 ----------
  $$('.pane blockquote').forEach(bq => {
    const p = bq.querySelector(':scope > p'); if (!p) return;
    const st0 = p.querySelector(':scope > strong'); if (!st0) return;
    const own = [...p.childNodes].filter(n => !(n.nodeType === 1 && n.classList.contains('ko'))).map(n => n.textContent).join('').trim();
    if (own === st0.textContent.trim() && own.length < 30) p.classList.add('bqlab');
  });

  // ---------- EN / KR 전환 ----------
  const KO_TAB = { tab1: '기업법ㆍ실무', tab2: '분쟁해결', tab3: '법률서비스', tab4: '법조윤리', tab5: '계약법', tab6: '불법행위', tab7: '법체계ㆍ공법',
    tab8: '유언ㆍ상속', tab9: '신탁법', tab10: '토지법', tab11: '회계', tab12: '부동산 실무', tab13: '형사책임', tab14: '형사절차' };
  SQE.secs.forEach(s => [s.btn, s.again, s.st].forEach(e => e && e.classList.add('kosec')));
  if (koG) koG.remove();
  const wrapEn = el => {
    if (el.querySelector(':scope > .en')) return;
    const nodes = [...el.childNodes].filter(n => !(n.nodeType === 1 && n.matches('.ko,ul,ol,.kobar,.qagain,details,table,.tbl')));
    if (!nodes.length) return;
    const sp = mk('span', 'en'); nodes[0].before(sp); nodes.forEach(n => sp.append(n));
  };
  SQE.secs.forEach(s => s.items.forEach(it => wrapEn(it.el)));
  const koTxt = el => { const k = el && el.querySelector(':scope > .ko'); if (!k) return ''; const c = k.cloneNode(true); c.querySelectorAll('sup.eg').forEach(x => x.remove()); return c.textContent.trim(); };
  const lsw = mk('span', 'seg langsw');
  ['EN', 'KR'].forEach(l => { const b = mk('button', '', l); b.type = 'button'; b.dataset.l = l; b.onclick = () => setLang(l, true); lsw.append(b); });
  top.append(lsw);
  async function setLang(l, user) {
    st.lang = l; save();
    $$('button', lsw).forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
    if (l === 'KR') await SQE.fillAll(true);
    document.body.classList.toggle('kr', l === 'KR');
    tabBtns.forEach(b => { const lb = $('.lb', b); if (!lb.dataset.en) lb.dataset.en = lb.textContent; if (b.dataset.tab !== 'tab15') lb.textContent = l === 'KR' ? (KO_TAB[b.dataset.tab] || lb.dataset.en) : lb.dataset.en; });
    $$('.toc a').forEach(a => {
      if (!a.dataset.en) a.dataset.en = a.textContent;
      const h = $('.pane[data-tab="' + a.closest('.toc').dataset.tab + '"] #' + CSS.escape(a.dataset.go));
      const k = l === 'KR' ? koTxt(h).split(' — ')[0] : '';
      a.textContent = k || a.dataset.en;
    });
    $$('.pane table.stack').forEach(t => {
      const hs = [...t.rows[0].cells].map(c => l === 'KR' ? (koTxt(c) || c.textContent) : ($('.en', c) || c).textContent);
      [...t.rows].slice(1).forEach(r => [...r.cells].forEach((c, i) => c.dataset.l = (hs[i] || '').trim()));
    });
    const KO_FULL = { tab1: '기업법과 실무', tab2: '분쟁해결', tab3: '법률서비스', tab4: '법조윤리', tab5: '계약법', tab6: '불법행위법', tab7: '법체계ㆍ헌법ㆍ행정법·EU법',
      tab8: '유언과 상속재산 관리', tab9: '신탁법', tab10: '토지법', tab11: '솔리시터 회계', tab12: '부동산법과 실무', tab13: '형사책임', tab14: '형사법과 실무' };
    $$('.pane').forEach(p => { const em = p.querySelector(':scope > p > em'); if (!em || !KO_FULL[p.dataset.tab]) return; if (!em.dataset.en) em.dataset.en = em.textContent;
      const rest = em.dataset.en.split(' · ').slice(1).join(' · '); em.textContent = l === 'KR' ? KO_FULL[p.dataset.tab] + (rest ? ' · ' + rest : '') : em.dataset.en; });
    Q.forEach(q => { const t = q.h.firstChild; if (t && t.nodeType === 3) { if (!q.hEn) q.hEn = t.textContent; t.textContent = l === 'KR' ? q.hEn.replace('Question', '문제') : q.hEn; } });
    IDX = null; syncMob(); setHH();
  }

  window.IA = { st, save, Q: QQ, inFlk, GROUP, QSEC, tabBtns, activeTab, setFlk, progress, score, paintQ, tools, mk, $, $$, outlineSecs, mcqSecs,
    goEl(el) { const tab = el.closest('.pane')?.dataset.tab; if (!tab) return; if (!GROUP[tab].includes(st.flk)) setFlk(GROUP[tab][0]);
      if (tab === 'tab15' && el.closest('.qoff')) { filt = 'all'; applyQ(); }
      if (el.closest('.flkoff')) { const q = QQ.find(x => x.els.some(e => e === el || e.contains(el))); if (q) setFlk((QSEC[q.sec?.id] || [1])[0]); }
      if (activeTab() !== tab) tabBtns.find(b => b.dataset.tab === tab).click();
      const d = el.closest('details'); if (d) d.open = true;
      setTimeout(() => { el.scrollIntoView({ block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }, 60); },
    openSearch: () => openSearch() };
  // ---------- 시작 ----------
  QQ.forEach(paintQ);
  const startTab = activeTab();
  if (!GROUP[startTab].includes(st.flk)) st.flk = GROUP[startTab][0];
  setFlk(st.flk, false);
  setLang(st.lang === 'KR' ? 'KR' : 'EN', false);
  addEventListener('resize', setHH); setTimeout(setHH, 300);
  // 탭 바꿀 때 모바일 목차에도 ✓ 반영
  tabBtns.forEach(b => b.addEventListener('click', () => setTimeout(syncMob, 0)));
  addEventListener('hashchange', () => setTimeout(syncMob, 0));
}

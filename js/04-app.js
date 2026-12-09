
{
  const IA = window.IA, SQE = window.SQE; if (!IA) throw 0;
  const { st, save, mk, $, $$ } = IA;
  st.srs = st.srs || {}; st.exams = st.exams || [];
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const KR = () => document.body.classList.contains('kr');
  const esc0 = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const esc = s => esc0(String(s).replace(/⟦[^⟧]*⟧|⟪[^⟫]*⟫/g, '').replace(/⟬[^|⟭]+\|([^⟭]*)⟭/g, (m, b) => ' (' + b.split('|').join(', ') + ')'));
  const KW = /^(NO|NOT|ONLY|BUT|EXCEPT|UNLESS|OR|AND|ALL|NEVER|BOTH|ANY|NONE|YES|CAN|CANNOT|MUST|INVALID|AND\/OR|EITHER|아니다|아니라|아님|아닌|없다|없음|없고|않는다|않음|않고|만|다만|예외|불가|절대|절대로|반드시|모두|둘 다|그리고|또는|해당 없음|필요 없다|할 수 없다|수 없다|안 된다|무효)$/;

  const NW = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60 };
  const ONE_N = 'years?|months?|weeks?|days?|hours?|directors?|trustees?|experts?|votes?|class|party|session|claim|solicitors?|account|occupier|members?|shareholders?|witness|executors?|persons?|shares?|documents?|body|jurisdiction|partners?|creditors?|copy|child|application|resolution';
  const RE_NW = new RegExp('\\b(twenty|thirty|forty|fifty|sixty)-(one|two|three|four|five|six|seven|eight|nine)\\b|\\b(' + Object.keys(NW).join('|') + ')\\b(?!-(?:thirds?|halves|quarters?|fifths?|sixths?|sevenths?|eighths?|ninths?|tenths?))|\\bone(?=\\s+(?:' + ONE_N + ')\\b)', 'gi');
  const ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
  const RE_KO = /(^|[^가-힣])(두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s?(명|개|가지|번|차례|단계|해|달)(?!골)(?![가-힣]*\s?(?:금|율))/g;
  const KO_N = { 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
  const DEN = { half: 2, halves: 2, third: 3, thirds: 3, quarter: 4, quarters: 4, fifth: 5, fifths: 5, sixth: 6, sixths: 6, seventh: 7, sevenths: 7, eighth: 8, eighths: 8, ninth: 9, ninths: 9, tenth: 10, tenths: 10 };
  const NUMS1 = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const RE_FR = /\b(one|two|three|four|five|six|seven|eight|nine|ten)[- ](half|halves|thirds?|quarters?|fifths?|sixths?|sevenths?|eighths?|ninths?|tenths?)\b/gi;
  const numW = t => t.replace(RE_FR, (m, a, b) => NUMS1[a.toLowerCase()] + '/' + DEN[b.toLowerCase()]).replace(RE_NW, (m, a, b, c) => a ? String(NW[a.toLowerCase()] + ONES[b.toLowerCase()]) : c ? String(NW[c.toLowerCase()]) : '1');
  const numK = t => t.replace(RE_KO, (m, p, w, u) => p + KO_N[w] + u);
  window.NUMFIX = { numW, numK };
  const md = (t, blank) => esc0(/[가-힣]/.test(t) ? numK(t) : numW(t))
    .replace(/[“"]\*\*(.+?)\*\*[”"]/g, '\u0001$1\u0002')
    .replace(/“([^“”\u0001\u0002]{1,140})”/g, '<mark class="hlq">$1</mark>')
    .replace(/\u0001(.+?)\u0002/g, (m, x) => blank && !KW.test(x.trim()) ? `<span class="bl">${x}</span>` : `<strong class="hl">${x}</strong>`)
    .replace(/\*\*(.+?)\*\*/g, (m, x) => blank && !KW.test(x.trim()) ? `<span class="bl">${x}</span>` : `<strong>${x}</strong>`)
    .replace(/⟦(.+?)⟧/g, '<sup class="eg">$1</sup>');
  const inGroup = tab => IA.GROUP[tab].includes(st.flk);
  const tabLabel = tab => $('.lb', IA.tabBtns.find(b => b.dataset.tab === tab))?.textContent || tab;
  const headTxt = h => { const k = KR() && h.querySelector(':scope > .ko'); return ((k || h.querySelector(':scope > .en') || h).textContent || '').split(' — ')[0].trim(); };

  // ---------- 공부 화면 틀 ----------
  const sv = mk('div', 'sv'); sv.innerHTML = '<div class="hd"><h2></h2><span class="meta"></span><button class="x" type="button">닫기</button></div><div class="bar"><i></i></div><div class="bd"><div class="in"></div></div><div class="ft"></div>';
  document.body.append(sv);
  const svH = $('h2', sv), svMeta = $('.meta', sv), svBar = $('.bar i', sv), svIn = $('.in', sv), svFt = $('.ft', sv), svBd = $('.bd', sv);
  let onClose = null;
  const openSV = (title) => { if (window.__rdStop) window.__rdStop(); svH.textContent = title; svMeta.textContent = ''; svBar.style.width = '0'; sv.classList.add('on'); document.body.style.overflow = 'hidden'; };
  const closeSV = () => { sv.classList.remove('on'); document.body.style.overflow = ''; if (onClose) { const f = onClose; onClose = null; f(); } refreshBadges(); };
  $('.x', sv).onclick = closeSV;
  const btn = (txt, cls, fn) => { const b = mk('button', cls || '', txt); b.type = 'button'; b.onclick = fn; return b; };
  const foot = (...bs) => { svFt.innerHTML = ''; svFt.append(...bs); };
  const jump = el => { closeSV(); IA.goEl(el); };

  // ---------- 복습 카드 ----------
  let CARDS = null;
  async function buildCards() {
    await SQE.ready;
    CARDS = [];
    IA.outlineSecs.forEach(s => {
      const ko = SQE.embOf(s) || [];
      s.items.forEach((it, i) => {
        const el = it.el;
        if (!/^(LI|P)$/.test(el.tagName) || el.classList.contains('bqlab') || el.closest('table')) return;
        const bolds = (it.t.match(/\*\*(.+?)\*\*/g) || []).filter(b => !KW.test(b.slice(2, -2).trim()));
        const qa = it.t.includes('→');
        if (!bolds.length && !qa) return;
        CARDS.push({ id: s.key + ':' + i, s, el, en: it.t, ko: ko[i] || it.t, qa });
      });
    });
  }
  const isFlkCard = id => {
    if (id.startsWith('q')) { const q = IA.Q.find(x => 'q' + x.n === id); return q && IA.inFlk(q); }
    if (id.startsWith('s|')) return inGroup(id.slice(2).split('-')[0]);
    return inGroup(id.split('-')[0]);
  };
  const NEW_PER_DAY = 20;
  function queue() {
    const t = today();
    const due = Object.entries(st.srs).filter(([id, v]) => v.d <= t && isFlkCard(id)).map(([id]) => id);
    if (!st.newDay || st.newDay.d !== t) st.newDay = { d: t, n: 0 };
    const room = Math.max(0, NEW_PER_DAY - st.newDay.n);
    let fresh = [];
    if (room && CARDS) {
      const pool = CARDS.filter(c => !st.srs[c.id] && inGroup(c.s.tab));
      const read = pool.filter(c => st.done[c.s.key]), rest = pool.filter(c => !st.done[c.s.key]);
      fresh = [...read, ...(read.length ? [] : rest)].slice(0, room).map(c => c.id);
    }
    return { due, fresh };
  }
  const INT = [0, 1, 3, 7, 21, 60];
  const grade = (id, ok) => {
    act('c');
    const v = st.srs[id] || { l: 0 };
    if (ok) { v.l = Math.min((v.l || 0) + 1, 5); v.d = addDays(INT[v.l]); }
    else { v.l = 1; v.d = addDays(1); }
    st.srs[id] = v; save();
  };
  document.addEventListener('sqe-pick', e => { const id = 'q' + e.detail.n; if (!e.detail.ok && !st.srs[id]) { st.srs[id] = { l: 1, d: addDays(1) }; save(); refreshBadges(); } });

  const cardBody = (c, blank) => { const txt = KR() ? c.ko : c.en; if (c.qa) { const [x, ...y] = txt.split('→'); return md(x) + '→ <span class="qa-a">' + md(y.join('→')) + '</span>'; } return md(txt, blank); };
  async function startReview() {
    openSV('오늘 복습');
    svIn.innerHTML = '<p class="muted">카드를 준비하는 중…</p>'; foot();
    if (!CARDS) await buildCards();
    const { due, fresh } = queue();
    let list = [...due, ...fresh].sort(() => Math.random() - .5);
    if (!list.length) {
      svIn.innerHTML = `<div class="empty"><p><b>오늘 볼 카드를 다 봤다.</b></p><p class="muted">아웃라인을 읽으면 읽은 부분의 핵심어가 하루 ${NEW_PER_DAY}장씩 새 카드로 들어온다. 문제에서 틀린 것도 다음 날 여기로 온다.</p></div>`;
      foot(btn('닫기', 'pri', closeSV)); return;
    }
    const total = list.length, isNew = new Set(fresh); let done = 0, okN = 0;
    const next = () => {
      if (!list.length) {
        svBar.style.width = '100%'; svMeta.textContent = `${total} / ${total}`;
        svIn.innerHTML = `<div class="empty"><p class="big">${okN} / ${total}</p><p class="muted">한 번에 맞힌 카드 수. 틀린 카드는 내일 다시 나온다.</p></div>`;
        foot(btn('닫기', 'pri', closeSV)); return;
      }
      let id = list.shift(); const again = id.endsWith('#'); if (again) id = id.slice(0, -1);
      svMeta.textContent = again ? '한 번 더' : `${done + 1} / ${total}`;
      svBar.style.width = (done / total * 100) + '%'; svBd.scrollTop = 0;
      const rate = ok => {
        if (!again) { if (isNew.has(id) && !st.srs[id]) st.newDay.n++; grade(id, ok); GM.gain(ok ? 6 : 2, ok); done++; if (ok) okN++; if (!ok) list.splice(Math.min(list.length, 3), 0, id + '#'); }
        next();
      };
      if (id.startsWith('q')) {
        const q = IA.Q.find(x => 'q' + x.n === id); if (!q) { delete st.srs[id]; save(); done++; return next(); }
        renderQ(q, svIn, ok => foot(btn('다음', 'pri', () => rate(ok))), true); foot(); return;
      }
      const c = CARDS.find(x => x.id === id) || (window.EXTRA_CARD && window.EXTRA_CARD(id)); if (!c) { delete st.srs[id]; save(); done++; return next(); }
      svIn.innerHTML = `${isNew.has(id) && !st.srs[id] && !again ? '<span class="tag">새 카드</span>' : ''}<div class="where">${esc(tabLabel(c.s.tab))} › <a>${esc(headTxt(c.s.h))}</a></div><div class="fc">${cardBody(c, true)}</div>`;
      $('.where a', svIn).onclick = () => jump(c.el);
      const card = $('.fc', svIn);
      foot(btn('답 보기', 'pri', () => { card.classList.add('rev'); foot(...(again ? [btn('다음', 'pri', () => rate(true))] : [btn('몰랐다', 'no', () => rate(false)), btn('알았다', 'yes', () => rate(true))])); }));
    };
    next();
  }

  // 문제 한 개 그리기(복습ㆍ실전 공용)
  function renderQ(q, box, onAnswer, explainNow, preset) {
    box.innerHTML = '';
    const where = mk('div', 'where'); where.textContent = (KR() ? '문제 ' : 'Question ') + q.n; box.append(where);
    const stem = mk('div', 'stem');
    q.els.filter(e => e.tagName === 'P').forEach(p => stem.append(p.cloneNode(true)));
    box.append(stem);
    const ul = mk('ul', 'opts');
    q.opts.forEach(li => { const c = li.cloneNode(true); c.className = ''; c.dataset.l = li.dataset.l; ul.append(c); });
    box.append(ul);
    const expl = mk('div', 'expl'); expl.hidden = true;
    if (q.det) { [...q.det.children].filter(x => x.tagName !== 'SUMMARY').forEach(x => expl.append(x.cloneNode(true))); }
    box.append(expl);
    $$('.olink', expl).forEach(p => p.onclick = () => { const t = olTarget(p); if (t) jump(t); });
    const show = (l) => {
      ul.classList.add('done');
      [...ul.children].forEach(li => { li.classList.toggle('right', li.dataset.l === q.ans); li.classList.toggle('wrong', li.dataset.l === l && l !== q.ans); });
      if (explainNow) expl.hidden = false;
    };
    if (preset) { show(preset); return { show }; }
    [...ul.children].forEach(li => li.onclick = () => {
      if (ul.classList.contains('done') || ul.dataset.pick) return;
      if (explainNow) { show(li.dataset.l); onAnswer(li.dataset.l === q.ans, li.dataset.l); }
      else { [...ul.children].forEach(x => x.classList.toggle('sel', x === li)); onAnswer(null, li.dataset.l); }
    });
    return { show, expl };
  }

  // ---------- 숫자ㆍ기한 드릴 ----------
  let ROWS = null;
  async function buildRows() {
    await SQE.ready; ROWS = [];
    IA.outlineSecs.filter(s => s.id === 'nums').forEach(s => {
      const ko = SQE.embOf(s) || []; const k = new Map(s.items.map((it, i) => [it.el, { en: it.t, ko: ko[i] || it.t }]));
      s.els.forEach(e => { const t = e.tagName === 'TABLE' ? e : e.querySelector('table'); if (!t) return;
        [...t.rows].slice(1).forEach(r => {
          const [a, b, c] = r.cells; if (!c) return;
          const nEn = (b.querySelector('.en') || b).textContent.trim();
          const nk = k.get(b); const nKo = nk ? nk.ko.replace(/\*\*/g, '').trim() : nEn;
          const sp = x => x.split(' · ').map(y => y.trim()).filter(Boolean);
          ROWS.push({ s, tab: s.tab, el: r, numEn: nEn, numKo: nKo, partsEn: sp(nEn), partsKo: sp(nKo), part: k.get(a) || { en: a.textContent, ko: a.textContent }, rule: k.get(c) || { en: c.textContent, ko: c.textContent } });
        });
      });
    });
  }
  const blankNums = (txt, parts) => {
    let n = 0, out = esc(txt.replace(/\*\*/g, ''));
    [...parts].sort((x, y) => y.length - x.length).forEach(p => { const e = esc(p); if (!e) return; const re = new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'); out = out.replace(re, () => { n++; return '<span class="bl">' + e + '</span>'; }); });
    return n ? out : null;
  };
  async function startDrill() {
    openSV('숫자ㆍ기한 드릴'); svIn.innerHTML = '<p class="muted">준비하는 중…</p>'; foot();
    if (!ROWS) await buildRows();
    const kr = KR(); ROWS.forEach(r => { r.num = kr ? r.numKo : r.numEn; r.parts = kr ? r.partsKo : r.partsEn; });
    const pool = ROWS.filter(r => inGroup(r.tab)).map(r => ({ r, html: blankNums(kr ? r.rule.ko : r.rule.en, r.parts) })).filter(x => x.html);
    const set = pool.sort(() => Math.random() - .5).slice(0, 10);
    let i = 0, ok = 0; const miss = [];
    const step = () => {
      if (i >= set.length) {
        svBar.style.width = '100%';
        svIn.innerHTML = `<div class="empty"><p class="big">${ok} / ${set.length}</p><p class="muted">${miss.length ? '틀린 숫자 — 누르면 그 줄로 간다.' : '다 맞혔다.'}</p></div>`;
        miss.forEach(x => { const d = mk('div', 'row'); d.innerHTML = `<b class="ng">✗</b><span>${esc(tabLabel(x.r.tab))} · ${esc(x.r.num)}</span>`; d.onclick = () => jump(x.r.el); svIn.append(d); });
        foot(btn('한 번 더', '', startDrill), btn('닫기', 'pri', closeSV)); return;
      }
      const { r, html } = set[i]; svMeta.textContent = `${i + 1} / ${set.length}`; svBar.style.width = (i / set.length * 100) + '%'; svBd.scrollTop = 0;
      const others = [...new Set(ROWS.filter(x => x.tab === r.tab && x.num !== r.num).map(x => x.num))].sort(() => Math.random() - .5);
      const more = [...new Set(ROWS.filter(x => inGroup(x.tab) && x.num !== r.num).map(x => x.num))].sort(() => Math.random() - .5);
      const opts = [r.num, ...[...others, ...more].filter((v, j, a) => a.indexOf(v) === j).slice(0, 3)].sort(() => Math.random() - .5);
      svIn.innerHTML = `<div class="where">${esc(tabLabel(r.tab))} · ${esc((KR() ? r.part.ko : r.part.en).replace(/\*\*/g, ''))}</div><div class="fc">${html}</div>`;
      const ul = mk('ul', 'opts'); opts.forEach(o => { const li = mk('li', '', o); li.onclick = () => {
        if (ul.classList.contains('done')) return; ul.classList.add('done');
        [...ul.children].forEach(x => { x.classList.toggle('right', x.textContent === r.num); x.classList.toggle('wrong', x === li && o !== r.num); });
        $('.fc', svIn).classList.add('rev');
        if (o === r.num) ok++; else miss.push(set[i]);
        act('d'); const dr = st.drill[r.tab] = st.drill[r.tab] || { a: 0, ok: 0 }; dr.a++; if (o === r.num) dr.ok++; if (i + 1 === set.length && ok === set.length && set.length >= 10) st.ach._dr10 = 1; save(); GM.gain(o === r.num ? 5 : 1, o === r.num);
        foot(btn(i + 1 < set.length ? '다음' : '결과 보기', 'pri', () => { i++; step(); }));
      }; ul.append(li); });
      svIn.append(ul); foot();
    };
    step();
  }

  // ---------- 실전 모드 ----------
  const PER_Q = 108; // 초 — 2027년 1월부터 FLK 하나 170문제(세션 85문제 2시간 33분) 기준
  function startExam(N) {
    N = typeof N === 'number' ? N : 10;
    openSV('실전 ' + N + '문제');
    const pool = IA.Q.filter(IA.inFlk);
    const mix = a => a.sort(() => Math.random() - .5);
    const rank = q => !st.quiz[q.n] ? 0 : st.quiz[q.n] !== q.ans ? 1 : 2;
    // 과목별로 골고루: 과목마다 안 푼 문제 → 틀린 문제 → 맞힌 문제 순으로 줄 세운 뒤 돌아가며 뽑는다
    const subj = q => (q.sec && q.sec.id || '').replace(/[bc]$/, '');
    const groups = {}; mix(pool.slice()).forEach(q => (groups[subj(q)] = groups[subj(q)] || []).push(q));
    const lists = mix(Object.values(groups)).map(g => g.sort((a, b) => rank(a) - rank(b)));
    const set = []; while (set.length < Math.min(N, pool.length)) lists.forEach(g => { if (g.length && set.length < N) set.push(g.shift()); });
    mix(set);
    const last = st.exams.filter(x => x.flk === st.flk).slice(-3).reverse();
    svIn.innerHTML = `<div class="empty"><p><b>FLK${st.flk} 문제 ${set.length}개 · 제한 시간 ${Math.round(set.length * PER_Q / 60)}분</b></p><p class="muted">실제 시험 속도(문제당 1분 48초)다. 답을 고른 뒤 바꿀 수 있고, 해설은 끝에 한꺼번에 본다. 안 푼 문제를 먼저, 다음으로 틀렸던 문제를 고른다.</p>${last.length ? '<p class="muted">지난 기록: ' + last.map(x => `${x.ok}/${x.n} (${x.d.slice(5)})`).join(' · ') + '</p>' : ''}</div>`;
    { const ch = mk('p', 'muted'); ch.append('길이: '); [10, 30, 90].forEach(k => { const b = btn(k === 90 ? '90문제 (실제 시험 절반)' : k + '문제', k === N ? 'pri' : '', () => startExam(k)); ch.append(b, ' '); }); svIn.append(ch); }
    foot(btn('시작', 'pri', () => run()));
    function run() {
      const ans = {}; let i = 0; const t0 = Date.now(), limit = set.length * PER_Q;
      let tick;
      const fmt = s => (s < 0 ? '-' : '') + Math.floor(Math.abs(s) / 60) + ':' + String(Math.abs(s) % 60).padStart(2, '0');
      const timerEl = mk('span', 'timer');
      const upd = () => { const left = limit - Math.floor((Date.now() - t0) / 1000); timerEl.textContent = fmt(left); timerEl.classList.toggle('low', left < 120); svMeta.innerHTML = ''; svMeta.append(`${i + 1} / ${set.length} · `, timerEl); if (left <= 0) finish(); };
      tick = setInterval(upd, 1000);
      onClose = () => clearInterval(tick);
      const show = () => {
        svBar.style.width = (i / set.length * 100) + '%'; svBd.scrollTop = 0;
        const q = set[i];
        renderQ(q, svIn, (_, l) => { ans[q.n] = l; }, false);
        if (ans[q.n]) $$('.opts li', svIn).forEach(li => li.classList.toggle('sel', li.dataset.l === ans[q.n]));
        upd();
        foot(...(i ? [btn('이전', '', () => { i--; show(); })] : []), btn(i + 1 < set.length ? '다음' : '제출', 'pri', () => { if (i + 1 < set.length) { i++; show(); } else finish(); }));
      };
      let ended = false;
      function finish() {
        if (ended) return; ended = true; clearInterval(tick); onClose = null;
        const used = Math.floor((Date.now() - t0) / 1000);
        const ok = set.filter(q => ans[q.n] === q.ans).length;
        st.exams.push({ d: today(), flk: st.flk, n: set.length, ok, sec: used }); st.exams = st.exams.slice(-30); act('x'); GM.gain(15 + ok * 5);
        set.forEach(q => { const a = ans[q.n]; if (a && !st.quiz[q.n]) { st.quiz[q.n] = a; IA.paintQ(q); } if (a !== q.ans && !st.srs['q' + q.n]) st.srs['q' + q.n] = { l: 1, d: addDays(1) }; });
        save(); IA.score();
        svBar.style.width = '100%'; svMeta.textContent = fmt(used) + ' 걸림';
        svIn.innerHTML = `<div class="empty"><p class="big">${ok} / ${set.length}</p><p class="muted">${Math.round(ok / set.length * 100)}% · ${fmt(used)} (제한 ${fmt(limit)}). 문제를 누르면 해설이 열린다. 틀린 문제는 내일 복습에 나온다.</p></div>`;
        set.forEach(q => {
          const d = mk('div', 'row'); const a = ans[q.n];
          d.innerHTML = `<b class="${a === q.ans ? 'ok' : 'ng'}">${a === q.ans ? '✓' : '✗'}</b><span>${KR() ? '문제' : 'Question'} ${q.n} — ${a ? '고른 답 ' + a + ' · ' : '안 고름 · '}정답 ${q.ans}</span>`;
          const box = mk('div'); box.hidden = true;
          d.onclick = () => { if (box.hidden && !box.childElementCount) { renderQ(q, box, null, true, a || '—'); $('.expl', box).hidden = false; } box.hidden = !box.hidden; };
          svIn.append(d, box);
        });
        foot(btn('다시 ' + N + '문제', '', () => startExam(N)), btn('닫기', 'pri', closeSV));
      }
      show();
    }
  }

  // ---------- 해설의 "아웃라인:" 줄 → 해당 위치로 ----------
  const TABMAP = {}; IA.tabBtns.forEach(b => { const lb = $('.lb', b); TABMAP[(lb.dataset.en || lb.textContent).trim()] = b.dataset.tab; });
  function olTarget(p) {
    const txt = ((p.querySelector('.en') || p).textContent || '').trim();
    const m = /아웃라인:\s*(.+?)\s*탭\s*›\s*([IVX]+)(?:\.([A-Z]))?(?:\.(\d+))?/.exec(txt); if (!m) return null;
    const tab = TABMAP[m[1]]; if (!tab) return null;
    const pane = $('.pane[data-tab="' + tab + '"]'); if (!pane) return null;
    const own = h => ((h.querySelector(':scope > .en') || h).textContent || '').trim();
    const h2 = [...pane.querySelectorAll(':scope > h2')].find(h => own(h).startsWith(m[2] + '.')); if (!h2) return null;
    let tgt = h2, n = h2.nextElementSibling, inH3 = !m[3];
    for (; n && n.tagName !== 'H2'; n = n.nextElementSibling) {
      if (m[3] && n.tagName === 'H3') { inH3 = own(n).startsWith(m[3] + '.'); if (inH3) { tgt = n; if (!m[4]) break; } }
      else if (m[4] && inH3 && n.tagName === 'H4' && own(n).startsWith(m[4] + '.')) { tgt = n; break; }
    }
    return tgt;
  }
  IA.Q.forEach(q => q.det && $$('p', q.det).forEach(p => { if (/^\s*아웃라인:/.test(p.textContent)) { p.classList.add('olink'); p.onclick = () => { const t = olTarget(p); if (t) IA.goEl(t); }; } }));

  // ---------- 공부 기록(연속 일수ㆍ과목별 정답률) ----------
  st.log = st.log || {}; st.drill = st.drill || {};
  const act = (k = 'n') => { const t = today(); const d = st.log[t] = st.log[t] || {}; d[k] = (d[k] || 0) + 1; save(); };
  document.addEventListener('sqe-pick', () => act('q'));
  const streak = () => { let n = 0; for (let i = 0; ; i++) { const d = addDays(-i); if (st.log[d]) n++; else if (i) break; if (i > 400) break; } return n; };

  // ---------- 플래시카드 ----------
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const firstBold = t => { const m = /\*\*(.+?)\*\*/.exec(t); return m ? m[1] : ''; };
  async function deck(kind, tabs) {
    if (!CARDS) await buildCards(); if (!ROWS) await buildRows();
    const kr = KR(); const out = [];
    if (kind === 'def' || kind === 'all') CARDS.filter(c => tabs.includes(c.s.tab) && c.el.closest('blockquote')).forEach(c => {
      const t = kr ? c.ko : c.en; const term = firstBold(t); if (!term) return;
      out.push({ id: c.id, tab: c.s.tab, el: c.el, front: `<div class="ft-k">${kr ? '정의' : 'Define'}</div><div class="ft-t">${esc(term)}</div>`, back: md(t), say: [term, t] });
    });
    if (kind === 'cm' || kind === 'all') CARDS.filter(c => tabs.includes(c.s.tab) && c.qa).forEach(c => {
      const t = kr ? c.ko : c.en; const [x, ...y] = t.split('→');
      out.push({ id: c.id, tab: c.s.tab, el: c.el, front: `<div class="ft-q">${md(x.trim())}</div>`, back: `<div class="ft-q">${md(x.trim())}</div><div class="ft-a">→ ${md(y.join('→').trim())}</div>`, say: [x, y.join(' ')] });
    });
    if (kind === 'num' || kind === 'all') ROWS.filter(r => tabs.includes(r.tab)).forEach(r => {
      const num = kr ? r.numKo : r.numEn, parts = kr ? r.partsKo : r.partsEn, rule = kr ? r.rule.ko : r.rule.en; const h = blankNums(rule, parts); if (!h) return;
      out.push({ tab: r.tab, el: r.el, front: `<div class="ft-k">${esc((kr ? r.part.ko : r.part.en).replace(/\*\*/g, ''))}</div><div class="ft-q">${h}</div>`, back: `<div class="ft-t">${esc(num)}</div><div class="ft-q rev">${h}</div>`, say: [rule.replace(/\*\*/g, '').split(num).join(' … '), num + '. ' + rule] });
    });
    if (kind === 'key' || kind === 'all') CARDS.filter(c => tabs.includes(c.s.tab) && !c.qa && !c.el.closest('blockquote')).forEach(c => {
      out.push({ id: c.id, tab: c.s.tab, el: c.el, front: `<div class="ft-q">${md(kr ? c.ko : c.en, true)}</div>`, back: `<div class="ft-q rev">${md(kr ? c.ko : c.en, true)}</div>`, say: [(kr ? c.ko : c.en).replace(/\*\*(.+?)\*\*/g, '…'), (kr ? c.ko : c.en)] });
    });
    return out;
  }
  const KINDS = [['def', '정의'], ['cm', '자주 틀리는 것'], ['num', '숫자ㆍ기한'], ['key', '핵심 문장'], ['all', '모두 섞기']];
  st.fc = st.fc || { kind: 'def', tab: 'all' };
  async function startFlash() {
    openSV('플래시카드');
    const tabsIn = IA.tabBtns.filter(b => b.dataset.tab !== 'tab15' && IA.GROUP[b.dataset.tab].includes(st.flk)).map(b => b.dataset.tab);
    const pick = async () => {
      if (st.fc.tab !== 'all' && !tabsIn.includes(st.fc.tab)) st.fc.tab = 'all';
      const tabs = st.fc.tab === 'all' ? tabsIn : [st.fc.tab];
      const n = (await deck(st.fc.kind, tabs)).length;
      svIn.innerHTML = `<p class="fl-h">종류</p><div class="chips" data-k="kind">${KINDS.map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${st.fc.kind === k}">${t}</button>`).join('')}</div>
        <p class="fl-h">과목 (FLK${st.flk})</p><div class="chips" data-k="tab"><button type="button" data-v="all" aria-pressed="${st.fc.tab === 'all'}">전체</button>${tabsIn.map(t => `<button type="button" data-v="${t}" aria-pressed="${st.fc.tab === t}">${esc(tabLabel(t))}</button>`).join('')}</div>
        <p class="muted" style="margin-top:18px">카드 ${n}장 중 20장을 섞어서 낸다. 카드를 누르면 뒤집히고, 오른쪽으로 밀면 "알았다", 왼쪽으로 밀면 "몰랐다".</p>`;
      $$('.chips button', svIn).forEach(b => b.onclick = () => { st.fc[b.parentElement.dataset.k] = b.dataset.v; save(); pick(); });
      foot(btn('시작', 'pri', go));
    };
    const go = async () => {
      const tabs = st.fc.tab === 'all' ? tabsIn : [st.fc.tab];
      let all = shuffle(await deck(st.fc.kind, tabs));
      if (!all.length) { svIn.innerHTML = '<p class="empty">이 조합에는 카드가 없다.</p>'; return; }
      run(all.slice(0, 20));
    };
    const run = set => {
      let i = 0; const miss = [];
      const show = () => {
        if (i >= set.length) {
          svBar.style.width = '100%'; svMeta.textContent = '';
          svIn.innerHTML = `<div class="empty"><p class="big">${set.length - miss.length} / ${set.length}</p><p class="muted">${miss.length ? '몰랐던 카드는 복습 일정에도 넣었다.' : '다 알았다.'}</p></div>`;
          foot(...(miss.length ? [btn('몰랐던 것만 다시', '', () => run(shuffle([...miss])))] : []), btn('새로 20장', '', go), btn('닫기', 'pri', closeSV)); return;
        }
        const c = set[i]; svMeta.textContent = `${i + 1} / ${set.length}`; svBar.style.width = (i / set.length * 100) + '%'; svBd.scrollTop = 0;
        svIn.innerHTML = `<div class="where">${esc(tabLabel(c.tab))} · <a>아웃라인에서 보기</a><button type="button" class="say" aria-label="읽어 주기">${SPK}</button></div>
          <div class="fwrap"><div class="fcard"><div class="face fr">${c.front}</div><div class="face bk">${c.back}</div></div><div class="hint l">몰랐다</div><div class="hint r">알았다</div></div>`;
        $('.where a', svIn).onclick = () => jump(c.el);
        const wrap = $('.fwrap', svIn), card = $('.fcard', svIn);
        const flip = () => { card.classList.toggle('flipped'); };
        fcKeys = { flip, answer: ok => answer(ok), flipped: () => card.classList.contains('flipped') };
        $('.say', svIn).onclick = () => speakOnce(card.classList.contains('flipped') ? c.say[1] : c.say[0]);
        const answer = ok => { if (wrap.dataset.gone) return; wrap.dataset.gone = 1; act('f'); GM.gain(ok ? 3 : 1, ok); if (c.id) { const v = st.srs[c.id]; if (!ok || v) grade(c.id, ok); } if (!ok) miss.push(c); wrap.style.transition = 'transform .25s, opacity .25s'; wrap.style.transform = `translateX(${ok ? 120 : -120}%) rotate(${ok ? 12 : -12}deg)`; wrap.style.opacity = '0'; setTimeout(() => { i++; show(); }, 220); };
        let x0 = null, dx = 0, moved = false;
        wrap.onpointerdown = e => { x0 = e.clientX; dx = 0; moved = false; wrap.setPointerCapture(e.pointerId); wrap.style.transition = 'none'; };
        wrap.onpointermove = e => { if (x0 == null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true; wrap.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`; wrap.classList.toggle('to-r', dx > 50); wrap.classList.toggle('to-l', dx < -50); };
        wrap.onpointerup = () => { if (x0 == null) return; x0 = null; wrap.classList.remove('to-r', 'to-l');
          if (Math.abs(dx) > 90 && card.classList.contains('flipped')) return answer(dx > 0);
          wrap.style.transition = 'transform .2s'; wrap.style.transform = ''; if (!moved) flip(); };
        foot(btn('몰랐다', 'no', () => { if (!card.classList.contains('flipped')) flip(); setTimeout(() => answer(false), 150); }), btn('뒤집기', '', flip), btn('알았다', 'yes', () => answer(true)));
      };
      show();
    };
    pick();
  }

  let fcKeys = null;
  // ---------- 읽어 주기 ----------
  const SPK = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3V5L6 8z"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5a7 7 0 0 1 0 10"/></svg>';
  const TTS = 'speechSynthesis' in window;
  const CIRC = '①②③④⑤⑥⑦⑧⑨⑩'; 
  const clean = t => t.replace(/⟦[^⟧]*⟧|⟪[^⟫]*⟫/g, '').replace(/⟬[^|⟭]+\|([^⟭]*)⟭/g, (m, b) => ' ' + b.split('|').join(', ')).replace(/\*\*/g, '').replace(/[“”"]/g, '').replace(/[①-⑩]/g, ch => ' ' + (CIRC.indexOf(ch) + 1) + ') ').replace(/→/g, KR() ? ' — ' : ' — ').replace(/\s+/g, ' ').trim();
  const pickVoice = lang => { const vs = speechSynthesis.getVoices(); return vs.find(v => v.lang === lang) || vs.find(v => v.lang.startsWith(lang.slice(0, 2))); };
  st.rate = st.rate || 1;
  const chunks = t => { const out = []; t.split(/(?<=[.;?!다])\s+/).forEach(p => { while (p.length > 220) { const k = p.lastIndexOf(' ', 220); out.push(p.slice(0, k > 60 ? k : 220)); p = p.slice(k > 60 ? k : 220); } if (p.trim()) out.push(p); }); return out; };
  let gen = 0, live = null;
  const HINT = '소리가 안 나면: 무음 스위치를 끄고 볼륨을 올리거나, Safari에서 열어 보세요';
  function hush() { gen++; try { CT && CT.stop(); } catch (e) {} if (TTS && (speechSynthesis.speaking || speechSynthesis.pending)) { speechSynthesis.cancel(); return true; } return false; }
  let CT = null; (async () => { try { if (window.claude && claude.use) CT = await claude.use('tts'); } catch (e) { CT = null; } })();
  function utter(text, onend, delay) {
    if (CT) {
      const my = ++gen; const t = clean(text).slice(0, 2000);
      CT.speak(t, { rate: Math.min(1.5, Math.max(0.7, st.rate || 1)), language: KR() ? 'ko' : 'en' })
        .then(() => { if (my === gen) onend && onend(); })
        .catch(e => { if (my !== gen) return; const c = e && e.code; if (c === 'not_granted' || c === 'unavailable' || c === 'busy' || c === 'rate_limited') { CT = c === 'not_granted' ? null : CT; gen++; utterDev(text, onend, 0); } else if (c && /stop/.test(c)) { } else onend && onend(c || 'err'); });
      return;
    }
    utterDev(text, onend, delay);
  }
  function utterDev(text, onend, delay) {
    if (!TTS) return onend && onend('unsupported');
    const my = ++gen; const lang = KR() ? 'ko-KR' : 'en-GB';
    const parts = chunks(clean(text)); let k = 0, started = false;
    const nx = () => { if (my !== gen) return; if (k >= parts.length) return onend && onend();
      const u = new SpeechSynthesisUtterance(parts[k++]); live = u; u.lang = lang; const v = pickVoice(lang); if (v) u.voice = v; u.rate = st.rate;
      u.onstart = () => { started = true; };
      u.onend = () => { if (my === gen) nx(); };
      u.onerror = e => { if (my === gen) onend && onend(e.error || 'err'); };
      speechSynthesis.speak(u); if (speechSynthesis.paused) speechSynthesis.resume(); };
    if (delay) setTimeout(nx, 120); else nx();
    setTimeout(() => { if (my === gen && !started && !speechSynthesis.speaking && pl.classList.contains('on')) { $('.pt', pl).textContent = HINT; pl.classList.add('err'); } }, 3000);
  }
  function speakOnce(t) { if (!TTS && !CT) return; const was = TTS && (speechSynthesis.speaking || speechSynthesis.pending); reader.stop(); hush(); utter(t, null, was); }
  const pl = mk('div', 'player'); pl.innerHTML = `<button type="button" data-a="prev" aria-label="앞 문장">⏮</button><button type="button" data-a="play" class="pp" aria-label="재생">▶</button><button type="button" data-a="next" aria-label="다음 문장">⏭</button><button type="button" data-a="rate" class="rt"></button><span class="pt"></span><button type="button" data-a="x" class="px" aria-label="닫기">닫기</button>`;
  document.body.append(pl);
  const reader = {
    list: [], i: 0, on: false,
    build() {
      const pane = $('.pane[data-tab="' + IA.activeTab() + '"]'); const kr = KR();
      this.list = $$('h2,h3,h4,p,li,td:last-child', pane).filter(e => e.offsetParent && !e.closest('summary,.kobar,.qpanel,.flkoff,.qoff,.tl,.cmp') && !(e.tagName === 'TD' && e.closest('table')?.rows[0]?.cells.length < 3))
        .map(e => { const k = e.querySelector(':scope > .ko'); const en = e.querySelector(':scope > .en'); let t;
          if (kr && k) { const kc = k.cloneNode(true); kc.querySelectorAll('sup.eg').forEach(x => x.remove()); t = kc.textContent; } else if (en) t = en.textContent; else { const c = e.cloneNode(true); c.querySelectorAll('ul,ol,.ko,button,.qagain').forEach(x => x.remove()); t = c.textContent; }
          return { e, t: t.trim() }; }).filter(x => x.t.length > 1);
    },
    startHere() { this.build(); const y = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 120) + 10; const j = this.list.findIndex(x => x.e.getBoundingClientRect().bottom > y); this.i = Math.max(0, j); },
    play() { if (!TTS && !CT) { $('.pt', pl).textContent = '이 브라우저는 읽기를 지원하지 않는다'; return; } if (!this.list.length) this.startHere(); this.on = true; $('.pp', pl).textContent = '⏸'; this.say(); },
    say() {
      const c = hush(); pl.classList.remove('err'); $$('.reading').forEach(x => x.classList.remove('reading'));
      if (this.i >= this.list.length) { this.stop(); $('.pt', pl).textContent = '이 탭 끝'; return; }
      const it = this.list[this.i]; it.e.classList.add('reading'); it.e.scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('.pt', pl).textContent = `${this.i + 1} / ${this.list.length}`; act('r');
      const me = this.i; utter(it.t, err => { if (!this.on || this.i !== me) return; if (err && !/interrupted|canceled/.test(err)) { this.pause(); $('.player .pt').textContent = err === 'not-allowed' ? '▶를 한 번 눌러 주세요' : (err === 'language-unavailable' || err === 'voice-unavailable' ? '이 기기에 ' + (KR() ? '한국어' : '영어') + ' 음성이 없어요' : HINT); pl.classList.add('err'); return; } this.i++; this.say(); }, c);
    },
    pause() { this.on = false; hush(); $('.pp', pl).textContent = '▶'; },
    stop() { this.on = false; if (TTS) hush(); $('.pp', pl).textContent = '▶'; $$('.reading').forEach(x => x.classList.remove('reading')); },
  };
  const rates = [0.8, 1, 1.2, 1.5]; const paintRate = () => $('.rt', pl).textContent = st.rate + '×'; paintRate();
  pl.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'play') reader.on ? reader.pause() : reader.play();
    if (a === 'next') { reader.i = Math.min(reader.list.length, reader.i + 1); if (reader.on) reader.say(); }
    if (a === 'prev') { reader.i = Math.max(0, reader.i - 1); if (reader.on) reader.say(); }
    if (a === 'rate') { st.rate = rates[(rates.indexOf(st.rate) + 1) % rates.length]; save(); paintRate(); if (reader.on) reader.say(); }
    if (a === 'x') { reader.stop(); pl.classList.remove('on'); document.body.classList.remove('playing'); } };
  window.__rdStop = () => reader.pause();
  function openReader() { pl.classList.add('on'); document.body.classList.add('playing'); reader.startHere(); reader.play(); }
  document.addEventListener('click', e => { if (!pl.classList.contains('on') || e.target.closest('.player,.bb,.tocsheet,.sv')) return; const el = e.target.closest('.pane.on :is(h2,h3,h4,p,li)'); if (!el || e.target.closest('a,button,strong.cz,li.opt,li.flip')) return;
    const j = reader.list.findIndex(x => x.e === el); if (j >= 0) { reader.i = j; reader.on = true; $('.pp', pl).textContent = '⏸'; reader.say(); } });
  IA.tabBtns.forEach(b => b.addEventListener('click', () => { if (pl.classList.contains('on')) { reader.stop(); reader.list = []; } }));
  $$('.langsw button').forEach(b => b.addEventListener('click', () => { if (pl.classList.contains('on')) { reader.stop(); reader.list = []; } }));

  // ---------- 내 기록 ----------
  function startStats() {
    openSV('내 기록');
    const t = today(), d = st.log[t] || {};
    const rows = IA.tabBtns.filter(b => b.dataset.tab !== 'tab15' && IA.GROUP[b.dataset.tab].includes(st.flk)).map(b => {
      const tab = b.dataset.tab; const secs = IA.outlineSecs.filter(s => s.tab === tab); const read = secs.filter(s => st.done[s.key]).length;
      const qs = IA.Q.filter(q => q.sec && q.sec.id.replace(/[bc]$/, '') === 'q' + tab.slice(3)); const a = qs.filter(q => st.quiz[q.n]); const ok = a.filter(q => st.quiz[q.n] === q.ans).length;
      const dr = st.drill[tab] || { a: 0, ok: 0 };
      return { tab, read: secs.length ? read / secs.length : 0, qa: a.length, qok: ok, qn: qs.length, da: dr.a, dok: dr.ok };
    });
    const pct = (x, y) => y ? Math.round(x / y * 100) + '%' : '—';
    const weak = rows.filter(r => r.qa >= 3).sort((x, y) => x.qok / x.qa - y.qok / y.qa)[0];
    const due = queue(); const dueN = due.due.length + due.fresh.length;
    const L = GM.levelOf(st.xpTotal), lo = GM.need(L), hi = GM.need(L + 1), tx = GM.todayXP();
    const days = []; for (let i = 13; i >= 0; i--) { const k = addDays(-i); days.push([k, st.xp[k] || 0]); }
    const mx = Math.max(st.goal, ...days.map(x => x[1]));
    const got = GM.ACH.filter(x => st.ach[x[0]]), todo = GM.ACH.filter(x => !st.ach[x[0]]);
    const NEWX = st.unseen || 0, NEWEV = st.unseenEv || [];
    st.unseen = 0; st.unseenEv = []; save(); GM.paint();
    svIn.innerHTML = (NEWX || NEWEV.length ? `<div class="newsum"><p class="big">+${NEWX}<small>점</small></p><p class="muted">지난번 확인한 뒤 새로 쌓인 점수</p>${NEWEV.length ? '<ul>' + NEWEV.map(([a, b]) => `<li><b>${esc(a)}</b>${b ? ' · ' + esc(b) : ''}</li>`).join('') + '</ul>' : ''}</div>` : '') + `
      <div class="lvl"><div class="lvh"><button type="button" class="avbtn" aria-label="캐릭터 바꾸기">${GM.charSVG(st.av, { lv: L, size: 92, mood: tx >= st.goal ? 'yay' : 'ok' })}<small>바꾸기</small></button><div><p class="muted">레벨 ${L} · ${esc(GM.chOf(st.av)[1])}</p><p class="ttl">${esc(GM.title(L))}</p></div></div>
        <div class="avpick" hidden>${GM.CH.map(c => `<button type="button" data-av="${c[0]}" class="${c[0] === st.av ? 'on' : ''}">${GM.charSVG(c[0], { lv: L, size: 52 })}<span>${esc(c[1])}</span></button>`).join('')}</div>
        <div class="lbar"><i style="width:${Math.round((st.xpTotal - lo) / (hi - lo) * 100)}%"></i></div>
        <p class="muted">누적 ${st.xpTotal}점 · 다음 레벨(${esc(GM.title(L + 1))})까지 ${hi - st.xpTotal}점</p>
        <p class="perks">${GM.PERKS.map(([l, n]) => `<span class="${L >= l ? 'got' : ''}">Lv ${l} ${n}</span>`).join('')}</p></div>
      <div class="stat-top"><div><p class="big">${streak()}</p><p class="muted">일 연속</p></div><div><p class="big">${tx}<small>/${st.goal}</small></p><p class="muted">오늘 점수</p></div><div><p class="big">${GM.weekXP()}</p><p class="muted">이번 주</p></div><div><p class="big">${dueN}</p><p class="muted">복습 대기</p></div></div>
      ${GM.questHTML()}
      <h3 class="sh3">시험까지</h3><div class="dds">${GM.ddayHTML()}</div>
      <h3 class="sh3">하루 점수</h3>
      <div class="goalset"><span class="muted">하루 목표</span>${[50, 100, 200, 300].map(g => `<button type="button" class="chip${g === st.goal ? ' on' : ''}" data-g="${g}">${g}점</button>`).join('')}</div>
      <div class="days">${days.map(([k, n]) => `<div class="dc${n >= st.goal ? ' hit' : ''}${k === t ? ' td' : ''}" title="${k} · ${n}점"><i style="height:${Math.round(n / mx * 100)}%"></i><span>${+k.slice(8)}</span></div>`).join('')}<div class="gl" style="bottom:calc(18px + ${Math.round(st.goal / mx * 100)}% * .82)"></div></div>
      <p class="muted pts">점수: 줄 체크 1(섹션 줄을 다 체크하면 +5) · 연습문제 정답 10(오답 3) · 복습 카드 6 · 숫자 드릴 5 · 플래시카드 3 · 실전 10문제 완료 15 + 정답당 5. 3연속부터 연속 보너스.</p>
      <h3 class="sh3">이번 주 랭킹</h3><div class="bwrap"></div>
      <h3 class="sh3">업적 <small>${got.length} / ${GM.ACH.length}</small></h3>
      <ul class="achs">${got.map(([id, n, h]) => `<li class="got"><b>${esc(n)}</b><span>${esc(h)}</span><time>${esc(st.ach[id].slice(5).replace('-', '.'))}</time></li>`).join('')}${todo.map(([, n, h]) => `<li><b>${esc(n)}</b><span>${esc(h)}</span></li>`).join('')}</ul>
      <h3 class="sh3">과목별</h3>
      ${weak ? `<p class="weak">문제 정답률이 가장 낮은 과목은 <b>${esc(tabLabel(weak.tab))}</b>(${pct(weak.qok, weak.qa)})다. 그 과목 숫자 드릴과 "자주 틀리는 것" 카드부터 보면 좋다.</p>` : '<p class="weak muted">연습문제를 과목마다 3개 이상 풀면 약한 과목을 짚어 준다.</p>'}
      <table class="stbl"><thead><tr><th>과목</th><th>읽음</th><th>문제</th><th>숫자</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(tabLabel(r.tab))}</td><td><span class="mb"><i style="width:${Math.round(r.read * 100)}%"></i></span>${Math.round(r.read * 100)}%</td><td>${pct(r.qok, r.qa)} <small class="muted">${r.qa}/${r.qn}</small></td><td>${pct(r.dok, r.da)}</td></tr>`).join('')}</tbody></table>
      <p class="muted" style="margin-top:14px">FLK${st.flk} 기준. 공부 기록은 이 브라우저에 저장된다.</p>`;
    $('.avbtn', svIn).onclick = () => { const pk = $('.avpick', svIn); pk.hidden = !pk.hidden; };
    $$('.avpick button', svIn).forEach(b => b.onclick = () => { GM.pickAv(b.dataset.av); startStats(); });
    $$('.goalset .chip', svIn).forEach(b => b.onclick = () => { st.goal = +b.dataset.g; save(); GM.paint(); startStats(); });
    GM.boardHTML($('.bwrap', svIn)); GM.bindDday(svIn);
    foot(btn('닫기', 'pri', closeSV));
  }

  // ---------- 점수ㆍ레벨ㆍ업적ㆍ랭킹 ----------
  const GM = window.GM = (() => {
    st.xp = st.xp || {}; st.ach = st.ach || {}; st.goal = st.goal || 100; st.goalHit = st.goalHit || {};
    st.av = st.av || 'lex';
    const CH = [
      ['ratio', '라티오', '#F0566A', [1, .92, 1.02, .9, 1.04, .94, 1, .9]],
      ['obiter', '오비터', '#FF8A3D', [.95, 1.05, .9, 1.02, .93, 1.06, .9, 1]],
      ['equity', '에퀴티', '#F5C431', [1.04, .9, 1, .96, 1.05, .88, 1.02, .95]],
      ['deed', '디드', '#7FCB4E', [.9, 1, 1.06, .92, .98, 1.04, .9, 1.02]],
      ['lex', '렉스', '#2FB8A6', [1, 1, .94, 1.04, 1, .95, 1.03, .96]],
      ['quorum', '쿼럼', '#4AA3F0', [1.06, .92, .98, 1.04, .9, 1.02, .96, 1]],
      ['bona', '보나', '#5568E8', [.96, 1.04, .96, 1.04, .96, 1.04, .96, 1.04]],
      ['fide', '피데', '#9A5CE6', [1.02, .9, 1.06, .94, 1, .9, 1.06, .96]],
      ['mens', '멘스', '#E36BC0', [.92, 1.02, 1, .9, 1.06, 1, .92, 1.04]],
      ['rea', '레아', '#F49AB0', [1.05, .97, .9, 1.03, 1, .9, 1.02, 1.04]],
      ['tort', '토트', '#C9A37A', [.94, 1.06, .98, .92, 1.04, .96, .9, 1.06]],
      ['habeas', '하베아스', '#8FA3B8', [1, .94, 1.04, 1, .92, 1.04, 1, .94]],
    ];
    function blobPath(rs, cx = 50, cy = 54, R = 34) {
      const n = rs.length, P = rs.map((r, i) => { const a = -Math.PI / 2 + Math.PI / n + i * 2 * Math.PI / n; const sq = Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), -.25); const k = (1 + (r - 1) * .85) * (1 + (sq - 1) * .55); return [cx + Math.cos(a) * R * k * 1.04, cy + Math.sin(a) * R * k * .92]; });
      let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
      for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
      return d + 'Z';
    }
    let _u = 0;
    function charSVG(id, o = {}) {
      const c = CH.find(x => x[0] === id) || CH[0]; const mood = o.mood || 'ok', lv = o.lv || 1, size = o.size || 48; const u = 'g' + (++_u);
      const top = 22;
      const eyes = mood === 'yay'
        ? `<path d="M36 52q5-7 10 0M54 52q5-7 10 0" fill="none" stroke="#2a1f1a" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="34" cy="60" rx="5" ry="3" fill="#ff6f91" opacity=".35"/><ellipse cx="66" cy="60" rx="5" ry="3" fill="#ff6f91" opacity=".35"/>`
        : mood === 'oops'
        ? `<ellipse cx="41" cy="54" rx="4" ry="5.4" fill="#2a1f1a"/><ellipse cx="59" cy="54" rx="4" ry="5.4" fill="#2a1f1a"/><path d="M35 46l9-3M65 46l-9-3" stroke="#2a1f1a" stroke-width="2.4" stroke-linecap="round"/><path d="M45 66q5-3 10 0" fill="none" stroke="#2a1f1a" stroke-width="2.2" stroke-linecap="round"/>`
        : `<ellipse cx="41" cy="51" rx="4.4" ry="6.2" fill="#2a1f1a"/><ellipse cx="59" cy="51" rx="4.4" ry="6.2" fill="#2a1f1a"/><circle cx="42.4" cy="48.6" r="1.5" fill="#fff"/><circle cx="60.4" cy="48.6" r="1.5" fill="#fff"/>`;
      const glasses = lv >= 3 ? `<g fill="rgba(255,255,255,.18)" stroke="#2a1f1a" stroke-width="1.8"><circle cx="41" cy="52" r="8.5"/><circle cx="59" cy="52" r="8.5"/></g><path d="M49.5 51h1M32.5 50l-5-2M67.5 50l5-2" stroke="#2a1f1a" stroke-width="1.8" stroke-linecap="round"/>` : '';
      const bow = lv >= 5 ? `<g transform="translate(50 80)"><path d="M0 0L-11-6.5V6.5ZM0 0L11-6.5V6.5Z" fill="#1f2a44"/><rect x="-3" y="-3.2" width="6" height="6.4" rx="1.6" fill="#33406a"/></g>` : '';
      const wig = lv >= 7 ? `<g fill="#f4f1ea" stroke="#b9b2a5" stroke-width="1.1">${[30, 38, 46, 54, 62, 70].map((x, i) => `<circle cx="${x}" cy="${top + 4 + (i % 2) * 2}" r="6"/>`).join('')}<rect x="20" y="${top + 8}" width="9" height="22" rx="4.5"/><rect x="71" y="${top + 8}" width="9" height="22" rx="4.5"/><path d="M22 ${top + 14}h5M22 ${top + 20}h5M73 ${top + 14}h5M73 ${top + 20}h5" fill="none"/></g>` : '';
      const star = lv >= 9 ? `<path transform="translate(80 ${top + 2}) scale(.9)" d="M0-9l2.6 5.6 6 .7-4.5 4.1 1.2 6L0 4.4-5.3 7.4l1.2-6-4.5-4.1 6-.7Z" fill="#f6c33b" stroke="#c9931a" stroke-width="1"/>` : '';
      return `<svg class="chr" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${u}a" cx="34%" cy="28%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="${u}b" cx="60%" cy="95%" r="70%"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".6" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="50" cy="92" rx="26" ry="3.6" fill="#000" opacity=".1"/><path d="${blobPath(c[3])}" fill="${c[2]}"/><path d="${blobPath(c[3])}" fill="url(#${u}b)"/><path d="${blobPath(c[3])}" fill="url(#${u}a)"/>${wig}${eyes}${glasses}${bow}${star}</svg>`;
    }

    const chOf = id => CH.find(x => x[0] === id) || null;
    const applyTheme = () => { const c = chOf(st.av) || CH[4]; document.documentElement.style.setProperty('--me', c[2]); };
    applyTheme();
    const PERKS = [[3, '안경'], [5, '나비넥타이'], [7, '법정 가발'], [9, '금별']];
    const TITLES = ['지원자', '패럴리걸', '수습 1년차', '수습 2년차', '신입 솔리시터', '어소시에이트', '시니어 어소시에이트', '카운슬', '파트너', '매니징 파트너'];
    const need = l => 75 * l * (l - 1);                 // 레벨 l이 되는 데 필요한 누적 점수: 0, 150, 450, 900, 1500 …
    const levelOf = x => { let l = 1; while (x >= need(l + 1)) l++; return l; };
    const title = l => TITLES[Math.min(l, TITLES.length) - 1] + (l > TITLES.length ? ' ' + (l - TITLES.length + 1) : '');
    const monday = () => { const d = new Date(); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const weekXP = () => { const m = monday(); return Object.entries(st.xp).reduce((a, [d, n]) => a + (d >= m ? n : 0), 0); };
    const todayXP = () => st.xp[today()] || 0;
    const correctN = () => IA.Q.filter(q => st.quiz[q.n] === q.ans).length;
    // 처음 켤 때: 지금까지 한 공부를 점수로 쳐 준다
    if (st.xpTotal == null) {
      const readN = Object.keys(st.done).length, ans = IA.Q.filter(q => st.quiz[q.n]).length, ok = correctN();
      st.xpTotal = readN * 10 + ok * 10 + (ans - ok) * 3; save();
    }
    const sumXP = () => Object.values(st.xp).reduce((a, n) => a + n, 0);
    if (st.xpBase == null) st.xpBase = st.xpTotal - sumXP();
    if (!st.v2) { st.v2 = 1; st.xpBase = Math.max(0, st.xpBase - Object.keys(st.done).length * 10); st.xpTotal = st.xpBase + sumXP(); }
    st.ln = {}; // 줄 체크(누르면 색이 바뀌는 것)는 이번에 들어온 동안만 기억
    st.exam = st.exam || { 1: '2027-07-12', 2: '2028-01-10', est2: 1 };
    st.questDone = st.questDone || {};
    let combo = 0;
    const pop = mk('div', 'gpop'); document.body.append(pop); let popT = 0;
    const toastEl = mk('div', 'gtoast'); document.body.append(toastEl); const tq = []; let tBusy = false;
    function toast(big, small) { tq.push([big, small]); if (!tBusy) nextToast(); }
    function later(big, small) { st.unseenEv = st.unseenEv || []; st.unseenEv.push([big, small || '']); st.unseenEv = st.unseenEv.slice(-20); }
    function nextToast() { const t = tq.shift(); if (!t) { tBusy = false; return; } tBusy = true; toastEl.innerHTML = charSVG(st.av, { lv: levelOf(st.xpTotal), size: 40, mood: 'yay' }); const tw = mk('div', 'tw'); tw.append(mk('b', '', t[0])); if (t[1]) tw.append(mk('span', '', t[1])); toastEl.append(tw); toastEl.classList.add('on'); setTimeout(() => { toastEl.classList.remove('on'); setTimeout(nextToast, 350); }, 2600); }

    const ACH = [
      ['first', '첫 점수', '아무 공부나 한 번', () => st.xpTotal > 0],
      ['goal1', '오늘 할 일 끝', '하루 목표를 처음 채움', () => Object.keys(st.goalHit).length >= 1],
      ['goal7', '목표 7번', '하루 목표를 7번 채움', () => Object.keys(st.goalHit).length >= 7],
      ['s3', '사흘 연속', '3일 연속 공부', () => streak() >= 3],
      ['s7', '일주일 연속', '7일 연속 공부', () => streak() >= 7],
      ['s30', '한 달 연속', '30일 연속 공부', () => streak() >= 30],
      ['sub1', '한 과목 완독', '한 과목의 모든 섹션을 읽음', () => IA.tabBtns.some(b => { const ss = IA.outlineSecs.filter(s => s.tab === b.dataset.tab); return ss.length && ss.every(s => st.done[s.key]); })],
      ['flk1', 'FLK1 완독', 'FLK1 과목을 모두 읽음', () => { const ss = IA.outlineSecs.filter(s => IA.GROUP[s.tab].includes(1)); return ss.length && ss.every(s => st.done[s.key]); }],
      ['flk2', 'FLK2 완독', 'FLK2 과목을 모두 읽음', () => { const ss = IA.outlineSecs.filter(s => IA.GROUP[s.tab].includes(2)); return ss.length && ss.every(s => st.done[s.key]); }],
      ['q50', '정답 50개', '연습문제 50개 맞힘', () => correctN() >= 50],
      ['q140', '전부 맞힘', '연습문제를 모두 맞힘', () => correctN() >= IA.Q.length],
      ['c10', '10연속', '문제ㆍ카드ㆍ드릴을 10번 연속 맞힘', () => st.ach._c10],
      ['ex9', '실전 9점', '실전 10문제에서 9개 이상', () => (st.exams || []).some(e => e.n >= 10 && e.ok >= 9)],
      ['dr10', '숫자 만점', '숫자 드릴 10문제를 모두 맞힘', () => st.ach._dr10],
      ['fc300', '카드 300장', '플래시카드 300장 넘김', () => Object.values(st.log).reduce((a, d) => a + (d.f || 0), 0) >= 300],
      ['owl', '올빼미', '자정부터 새벽 4시 사이에 공부', () => st.ach._owl],
      ['lark', '종달새', '아침 7시 전에 공부', () => st.ach._lark],
    ];
    function checkAch(quiet) {
      ACH.forEach(([id, name, how, ok]) => { if (!st.ach[id] && ok()) { st.ach[id] = today(); if (!quiet) later('업적 · ' + name, how); } });
    }
    function gain(n, ok) {
      if (ok === true) { combo++; if (combo >= 3) n += Math.min(5, combo - 2); if (combo >= 10) st.ach._c10 = 1; }
      else if (ok === false) combo = 0;
      const before = levelOf(st.xpTotal), t = today(), had = todayXP();
      st.xp[t] = had + n; st.xpTotal += n;
      const h = new Date().getHours(); if (h < 4) st.ach._owl = 1; if (h >= 4 && h < 7) st.ach._lark = 1;
      st.unseen = (st.unseen || 0) + n;
      const after = levelOf(st.xpTotal); if (after > before) { const pk = PERKS.find(x => x[0] > before && x[0] <= after); later('레벨 ' + after + ' · ' + title(after), pk ? chOf(st.av)[1] + '가 ' + pk[1] + '을(를) 얻었다' : '누적 ' + st.xpTotal + '점'); }
      if (had < st.goal && st.xp[t] >= st.goal && !st.goalHit[t]) { st.goalHit[t] = 1; later('오늘 목표 달성', streak() + '일 연속 · 오늘 ' + st.xp[t] + '점'); }
      checkAch(); save(); paint(); push(); checkQuest();
    }
    // 머리 줄 칩
    const chip = mk('button', 'kobtn xpchip'); chip.type = 'button'; chip.setAttribute('aria-label', '내 기록');
    chip.innerHTML = '<span class="cf"></span><b></b><span class="tx"></span><i><em></em></i>';
    function paint() {
      const l = levelOf(st.xpTotal), tx = todayXP();
      $('.cf', chip).innerHTML = charSVG(st.av, { lv: l, size: 24, mood: tx >= st.goal ? 'yay' : 'ok' }); $('b', chip).textContent = 'Lv ' + l; $('.tx', chip).textContent = '오늘 ' + tx + '/' + st.goal; chip.dataset.new = st.unseen ? '+' + st.unseen : '';
      $('em', chip).style.width = Math.min(100, tx / st.goal * 100) + '%'; chip.classList.toggle('full', tx >= st.goal);
    }
    const stud = IA.tools.querySelector('.stud'); stud ? IA.tools.insertBefore(chip, stud) : IA.tools.append(chip);
    paint(); checkAch(true); save();

    // 랭킹(공유 링크에서만)
    let db = null, U = null, me = null, rows = [], unsub = null, lastPush = '', pushT = 0, onRows = null, canWrite = true;
    const ready = (async () => {
      try {
        if (!window.claude || !claude.use) return;
        U = await claude.use('user'); db = await claude.use('db');
        if (!db || !U) { db = null; return; }
        me = await U.id(); if (!me) { db = null; return; }
        if (U.can) { const c = await U.can('data.write'); if (c === false) canWrite = false; }
        unsub = db.collection('board').onSnapshot(s => { rows = s.docs.filter(d => d.exists).map(d => ({ id: d.id, ...d.data() })); onRows && onRows(); }, () => {});
        if (st.lb) push(true);
      } catch (e) { db = null; }
    })();
    // 문제별 정답률(랭킹 참여자끼리)
    let QS = {}, ansT = 0, lastAns = '';
    function pushAns() {
      if (!db || !me || !st.lb || !canWrite) return; clearTimeout(ansT);
      ansT = setTimeout(async () => { const a = {}; Object.entries(st.quiz).forEach(([n, l]) => { if (l) a['q' + n] = l; }); const k = JSON.stringify(a); if (k === lastAns) return; lastAns = k; try { await db.doc('ans/' + me).set({ a }); } catch (e) {} }, 5000);
    }
    ready.then(() => { if (!db) return; db.collection('ans').onSnapshot(sn => { QS = {}; sn.docs.forEach(d => { if (!d.exists) return; const a = (d.data() || {}).a || {}; Object.entries(a).forEach(([k, l]) => { const n = k.slice(1); const o = QS[n] = QS[n] || { t: 0, p: {} }; o.t++; o.p[l] = (o.p[l] || 0) + 1; }); }); document.dispatchEvent(new Event('sqe-qstat')); }, () => {}); if (st.lb) pushAns(); });
    const qstat = n => QS[n] || null;
    function myRow() { return { w: monday(), wx: weekXP(), tx: st.xpTotal, s: streak(), lv: levelOf(st.xpTotal), d: today(), av: st.av }; }
    function push(now) {
      if (!db || !me || !st.lb || !canWrite) return;
      clearTimeout(pushT); pushT = setTimeout(async () => {
        const r = myRow(); const k = JSON.stringify(r); if (k === lastPush) return; lastPush = k;
        try { await db.doc('board/' + me).set(r); } catch (e) { if (e && e.code === 'invalid_argument') canWrite = false; }
      }, now ? 50 : 4000);
    }
    async function join(on) {
      st.lb = on; save();
      if (!db || !me) return;
      if (on) { lastPush = ''; push(true); lastAns = ''; pushAns(); } else { try { await db.doc('board/' + me).delete(); } catch (e) {} try { await db.doc('ans/' + me).delete(); } catch (e) {} lastPush = ''; lastAns = ''; }
    }
    async function boardHTML(box) {
      await ready;
      box.innerHTML = '';
      if (!db) { box.append(mk('p', 'muted', '랭킹은 공유 링크(아티팩트)에서 열었을 때만 보인다. 파일로 연 노트는 내 기록만 남는다.')); return; }
      const draw = async () => {
        box.innerHTML = ''; const m = monday();
        const list = rows.map(r => ({ ...r, wk: r.w === m ? (r.wx || 0) : 0 })).sort((a, b) => b.wk - a.wk || (b.tx || 0) - (a.tx || 0));
        let names = {}; try { names = await U.profiles(list.map(r => r.id)) || {}; } catch (e) {}
        if (list.length) { const sum = list.reduce((a, r) => a + r.wk, 0), goal = 700 * list.length; const g = mk('div', 'grp'); g.innerHTML = `<p><b>다 같이 이번 주</b> <span>${sum.toLocaleString()} / ${goal.toLocaleString()}점</span></p><div class="lbar"><i style="width:${Math.min(100, Math.round(sum / goal * 100))}%"></i></div><p class="muted">한 사람당 700점씩 모으면 달성</p>`; box.append(g); }
        if (!list.length) box.append(mk('p', 'muted', '아직 아무도 참여하지 않았다.'));
        else {
          const ol = mk('ol', 'board');
          list.forEach((r, i) => { const li = mk('li', r.id === me ? 'me' : ''); const av = mk('span', 'av'); av.innerHTML = charSVG(chOf(r.av) ? r.av : 'habeas', { lv: Math.min(20, Math.max(1, +r.lv || 1)), size: 30, mood: i === 0 && r.wk > 0 ? 'yay' : 'ok' }); li.append(mk('span', 'rk', String(i + 1)), av, mk('span', 'nm', r.id === me ? '나' : ((names[r.id] && names[r.id].name) || '스터디원')), mk('span', 'lv', 'Lv ' + (r.lv || 1)), mk('span', 'st', (r.s || 0) + '일'), mk('b', 'wx', r.wk + '점')); ol.append(li); });
          box.append(ol);
        }
        const p = mk('p', 'muted bnote'); p.textContent = st.lb ? '이번 주(월요일부터) 점수 순. 이름ㆍ레벨ㆍ연속 일수ㆍ점수와, 문제별 정답률 계산을 위한 내 답(누가 무엇을 골랐는지)이 참여자끼리 공유된다. ' : '참여하면 이름ㆍ레벨ㆍ연속 일수ㆍ이번 주 점수와 내가 고른 답이 이 노트를 함께 보는 사람들에게 보인다. 대신 문제마다 다 같이 몇 %가 맞혔는지 볼 수 있다. ';
        if (canWrite) { const b = mk('button', 'linkbtn', st.lb ? '랭킹에서 빠지기' : '랭킹에 참여하기'); b.type = 'button'; b.onclick = async () => { await join(!st.lb); draw(); }; p.append(b); }
        else p.append('이 링크는 보기 권한이라 점수를 올릴 수 없다. 노트 주인에게 "참여" 권한을 받으면 된다.');
        box.append(p);
      };
      onRows = () => { if (box.isConnected) draw(); else onRows = null; };
      draw();
    }
    chip.onclick = () => startStats();

    // 오늘의 퀘스트
    function quests() {
      const t = today(), d = st.log[t] || {}, wd = new Date().getDay();
      const q2 = wd === 6 ? ['실전 10문제 한 판', d.x || 0, 1] : wd % 2 ? ['연습문제 5개 풀기', d.q || 0, 5] : ['숫자 드릴 10문제', d.d || 0, 10];
      return [['줄 30개 눌러 체크', d.l || 0, 30], q2, ['복습ㆍ플래시카드 20장', (d.c || 0) + (d.f || 0), 20]];
    }
    function questHTML() {
      const Q = quests(), all = Q.every(q => q[1] >= q[2]);
      return `<div class="quest"><p class="qh"><b>오늘의 퀘스트</b><span>${all ? '완료 · 보너스 30점' : '셋 다 하면 보너스 30점'}</span></p>${Q.map(([n, a, b]) => `<p class="qi${a >= b ? ' ok' : ''}"><span>${esc(n)}</span><em>${Math.min(a, b)}/${b}</em></p>`).join('')}</div>`;
    }
    function checkQuest() {
      const t = today(); if (st.questDone[t]) return;
      if (quests().every(q => q[1] >= q[2])) { st.questDone[t] = 1; st.xp[t] = (st.xp[t] || 0) + 30; st.xpTotal += 30; st.unseen = (st.unseen || 0) + 30; later('오늘의 퀘스트 완료', '보너스 30점'); save(); paint(); }
    }
    // 시험까지
    const dday = k => { const a = new Date(st.exam[k] + 'T00:00:00'), b = new Date(today() + 'T00:00:00'); return Math.round((a - b) / 864e5); };
    function ddayHTML() {
      return [1, 2].map(k => {
        const n = dday(k), ss = IA.outlineSecs.filter(s => IA.GROUP[s.tab].includes(k)), left = ss.filter(s => !st.done[s.key]).length;
        const weeks = Math.max(1, (n - 30) / 7), pace = left ? Math.ceil(left / weeks) : 0;
        return `<div class="dd"><p><b>FLK${k}</b> <span class="big2">${n >= 0 ? 'D-' + n : '끝'}</span></p><label><input type="date" data-k="${k}" value="${esc(st.exam[k])}">${k === 2 && st.exam.est2 ? '<small>예상 날짜(아직 미발표)</small>' : ''}</label><p class="muted">${left ? `남은 섹션 ${left}개 · 시험 한 달 전까지 끝내려면 주 ${pace}개` : '모든 섹션을 한 번 읽었다'}</p></div>`;
      }).join('');
    }
    function bindDday(box) { $$('input[type=date]', box).forEach(i => i.onchange = () => { if (!i.value) return; st.exam[i.dataset.k] = i.value; if (i.dataset.k === '2') delete st.exam.est2; save(); }); }

    // 기기 사이 동기화(내 계정 기준, 나만 보임)
    const SCAL = ['flk', 'lang', 'goal', 'av', 'lb', 'fz', 'rate', 'lastTab', 'fc', 'exam'];
    function merge(R) {
      if (!R || typeof R !== 'object') return false;
      const before = JSON.stringify(st), newer = (R.ts || 0) > (st.ts || 0);
      st.done = Object.assign({}, R.done || {}, st.done || {});
      st.quiz = Object.assign({}, R.quiz || {}, st.quiz || {});
      st.srs = st.srs || {}; for (const [id, v] of Object.entries(R.srs || {})) { const l = st.srs[id]; if (!l || (v && (v.d || '') > (l.d || ''))) st.srs[id] = v; }
      for (const [d, n] of Object.entries(R.xp || {})) st.xp[d] = Math.max(st.xp[d] || 0, +n || 0);
      st.log = st.log || {}; for (const [d, o] of Object.entries(R.log || {})) { const l = st.log[d] = st.log[d] || {}; for (const [k, n] of Object.entries(o || {})) l[k] = Math.max(l[k] || 0, +n || 0); }
      for (const [k, v] of Object.entries(R.ach || {})) if (!st.ach[k] || (typeof v === 'string' && typeof st.ach[k] === 'string' && v < st.ach[k])) st.ach[k] = v;
      st.ln = st.ln || {}; for (const [k, v] of Object.entries({} /* 줄 체크는 저장본에서 불러오지 않음 */)) { const a = new Set([...(st.ln[k] || []), ...(v || [])]); st.ln[k] = [...a].sort((x, y) => x - y); }
      st.uhl = st.uhl || {}; for (const [k, v] of Object.entries(R.uhl || {})) if (!st.uhl[k] || (v && (v.t || 0) > (st.uhl[k].t || 0))) st.uhl[k] = v;
      ['star', 'conf', 'why', 'min', 'secBonus', 'lnEver'].forEach(k => { if (R[k] && typeof R[k] === 'object') st[k] = newer ? Object.assign({}, st[k] || {}, R[k]) : Object.assign({}, R[k], st[k] || {}); });
      st.goalHit = Object.assign({}, R.goalHit || {}, st.goalHit); st.questDone = Object.assign({}, R.questDone || {}, st.questDone);
      st.drill = st.drill || {}; for (const [t, v] of Object.entries(R.drill || {})) if (!st.drill[t] || (v.a || 0) > (st.drill[t].a || 0)) st.drill[t] = v;
      const ex = new Map([...(R.exams || []), ...(st.exams || [])].map(e => [JSON.stringify(e), e])); st.exams = [...ex.values()].sort((a, b) => (a.d > b.d ? 1 : -1)).slice(-30);
      st.pos = newer ? Object.assign({}, st.pos, R.pos || {}) : Object.assign({}, R.pos || {}, st.pos);
      if (R.newDay && st.newDay && R.newDay.d === st.newDay.d) st.newDay.n = Math.max(st.newDay.n || 0, R.newDay.n || 0); else if (R.newDay && (!st.newDay || R.newDay.d > st.newDay.d)) st.newDay = R.newDay;
      st.xpBase = Math.max(st.xpBase || 0, +R.xpBase || 0);
      if (newer) SCAL.forEach(k => { if (R[k] !== undefined) st[k] = R[k]; });
      st.xpTotal = st.xpBase + sumXP();
      return JSON.stringify(st) !== before;
    }
    let syncRef = null, lastSync = '', syncT = 0, syncing = false;
    async function pull(quiet) {
      if (!syncRef) return;
      try {
        const snap = await syncRef.get();
        if (snap.exists && merge(snap.data())) {
          try { localStorage.setItem('sqe1-ia', JSON.stringify(st)); } catch (e) {}
          IA.progress(); IA.score(); IA.Q.forEach(q => IA.paintQ(q)); applyTheme(); paint(); refreshBadges && refreshBadges();
          if (!quiet) toast('다른 기기 기록을 합쳤다', '읽은 곳ㆍ문제ㆍ복습ㆍ점수');
        }
      } catch (e) {}
    }
    async function pushState() {
      if (!syncRef || syncing) return; syncing = true;
      try { await pull(true); st.ts = Date.now(); const body = JSON.parse(JSON.stringify(st)); const k = JSON.stringify({ ...body, ts: 0 }); if (k !== lastSync) { await syncRef.set(body); lastSync = k; } }
      catch (e) { if (e && e.code === 'invalid_argument') syncRef = null; }
      syncing = false;
    }
    document.addEventListener('sqe-save', () => { if (!syncRef) return; clearTimeout(syncT); syncT = setTimeout(pushState, 6000); });
    document.addEventListener('visibilitychange', () => { if (!syncRef) return; if (document.hidden) { clearTimeout(syncT); pushState(); } else pull(); });
    ready.then(async () => { if (!db || !me) return; syncRef = db.doc('data/users/' + me + '/state'); await pull(); pushState(); });
    function pickAv(id) { if (!chOf(id)) return; st.av = id; save(); applyTheme(); paint(); lastPush = ''; push(true); }
    return { qstat, pushAns, act, CH, charSVG, chOf, PERKS, pickAv, questHTML, checkQuest, ddayHTML, bindDday, dday, gain, paint, levelOf, need, title, weekXP, todayXP, ACH, checkAch, boardHTML, chip, monday, get combo() { return combo; }, reset() { combo = 0; } };
  })();
  document.addEventListener('sqe-pick', e => GM.gain(e.detail && e.detail.ok ? 10 : 3, !!(e.detail && e.detail.ok)));
  document.addEventListener('sqe-read', () => act('s'));

  // ======================= 학생용 기능 묶음 =======================
  st.star = st.star || {}; st.conf = st.conf || {}; st.why = st.why || {}; st.min = st.min || {};
  const L2 = () => window.LINES;
  // 줄을 카드용 마크다운으로
  function lineMd(el, lang) {
    const box = lang === 'ko' ? el.querySelector(':scope > .ko') : el; if (!box) return '';
    const c = box.cloneNode(true);
    c.querySelectorAll('ul,ol,button,.kobar,sup.eg,.lqb' + (lang === 'ko' ? '' : ',.ko')).forEach(x => x.remove());
    c.querySelectorAll('strong').forEach(x => x.replaceWith('**' + x.textContent + '**'));
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function starCard(id) {
    const lid = id.slice(2); const el = L2() && L2().el(lid); if (!el) return null;
    const m = L2().MAP.get(el); const s = m ? m[0] : null; if (!s) return null;
    const en = lineMd(el, 'en'), ko = lineMd(el, 'ko') || en;
    return { id, s, el, en, ko, qa: false };
  }
  window.EXTRA_CARD = id => id.startsWith('s|') ? starCard(id) : null;
  function toggleStar(el) {
    const lid = L2() && L2().id(el); if (!lid) return false;
    const id = 's|' + lid;
    if (st.star[lid]) { delete st.star[lid]; delete st.srs[id]; el.classList.remove('starred'); save(); return false; }
    st.star[lid] = today(); st.srs[id] = { l: 0, d: today() }; el.classList.add('starred'); save(); act('*'); return true;
  }
  window.STAR = { toggle: toggleStar, paint() { if (!L2()) return; Object.keys(st.star).forEach(lid => { const el = L2().el(lid); if (el) el.classList.add('starred'); }); } };
  setTimeout(() => window.STAR.paint(), 1500);

  // 확신도ㆍ오답 이유 (아웃라인 연습문제)
  document.addEventListener('sqe-pick', e => {
    const n = e.detail && e.detail.n, ok = e.detail && e.detail.ok; const q = IA.Q.find(x => x.n === n); if (!q || !q.opts.length) return;
    const ul = q.opts[0].parentElement; let row = ul.nextElementSibling; if (row && row.classList.contains('confrow')) row.remove();
    row = mk('div', 'confrow');
    const opts = ok ? [['sure', '확신했다'], ['half', '반반'], ['guess', '찍었다']] : [['dk', '몰랐다'], ['mix', '헷갈렸다'], ['read', '잘못 읽었다'], ['time', '시간 부족']];
    row.append(mk('span', 'cl', ok ? '얼마나 확신했어?' : '왜 틀렸어?'));
    opts.forEach(([v, t]) => { const b = mk('button', '', t); b.type = 'button'; b.onclick = ev => { ev.stopPropagation();
      if (ok) { st.conf[n] = v; delete st.why[n]; if (v !== 'sure' && !st.srs['q' + n]) st.srs['q' + n] = { l: 1, d: addDays(1) }; }
      else { st.why[n] = v; }
      save(); [...row.querySelectorAll('button')].forEach(x => x.classList.toggle('on', x === b)); }; row.append(b); });
    ul.after(row); GM.pushAns(); paintQS(q);
  });
  function paintQS(q) {
    const o = GM.qstat(q.n); if (!q.opts.length) return; const ul = q.opts[0].parentElement; let box = ul.parentElement.querySelector(':scope > .qs2[data-n="' + q.n + '"]');
    if (!o || o.t < 2 || !st.quiz[q.n]) { if (box) box.remove(); return; }
    if (!box) { box = mk('p', 'qs2'); box.dataset.n = q.n; (ul.nextElementSibling && ul.nextElementSibling.classList.contains('confrow') ? ul.nextElementSibling : ul).after(box); }
    const ok = Math.round((o.p[q.ans] || 0) / o.t * 100); const wr = Object.entries(o.p).filter(([l]) => l !== q.ans).sort((a, b) => b[1] - a[1])[0];
    box.textContent = `같이 푸는 ${o.t}명 중 ${ok}% 정답` + (wr ? ` · 가장 많이 고른 오답 ${wr[0]}(${Math.round(wr[1] / o.t * 100)}%)` : '');
  }
  document.addEventListener('sqe-qstat', () => IA.Q.forEach(q => { if (st.quiz[q.n]) paintQS(q); }));

  // ---- 공통: 목록 화면 조각
  const sect = (t, sub) => `<h3 class="sh3">${esc(t)}${sub ? ` <small>${esc(sub)}</small>` : ''}</h3>`;
  const qText = q => { const p = q.els.find(e => e.tagName === 'P'); if (!p) return '문제 ' + q.n; const k = KR() && p.querySelector(':scope > .ko'); const c = (k || p).cloneNode(true); c.querySelectorAll('.ko,sup.eg').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const WHY = { dk: '몰랐다', mix: '헷갈렸다', read: '잘못 읽었다', time: '시간 부족' };

  // ---- 내 약점
  function startWeak() {
    openSV('내 약점');
    const stars = Object.keys(st.star).map(lid => ({ lid, el: L2() && L2().el(lid) })).filter(x => x.el);
    const wrong = IA.Q.filter(q => st.quiz[q.n] && st.quiz[q.n] !== q.ans && IA.inFlk(q));
    const lucky = IA.Q.filter(q => st.quiz[q.n] === q.ans && (st.conf[q.n] === 'guess' || st.conf[q.n] === 'half'));
    const why = Object.values(st.why).reduce((a, v) => (a[v] = (a[v] || 0) + 1, a), {});
    const whyTot = Object.values(why).reduce((a, b) => a + b, 0);
    const tip = whyTot >= 3 ? (() => { const top = Object.entries(why).sort((a, b) => b[1] - a[1])[0][0];
      return { dk: '모르는 내용이 가장 많아요. 해당 섹션을 다시 읽고 별표 카드로 넘기세요.', mix: '헷갈림이 가장 많아요. "구별 드릴"이 도움이 돼요.', read: '문제를 잘못 읽은 경우가 많아요. 문제 마지막 문장(무엇을 묻는지)부터 읽는 습관을 들여 보세요.', time: '시간이 부족했던 경우가 많아요. "실전 10문제"로 속도를 연습하세요.' }[top]; })() : '';
    svIn.innerHTML = `${whyTot ? `<p class="weak">틀린 이유: ${Object.entries(why).map(([k, v]) => `${WHY[k]} ${v}`).join(' · ')}${tip ? '<br>' + esc(tip) : ''}</p>` : ''}
      ${sect('별표한 줄', stars.length + '개')}<ul class="wl">${stars.map(x => `<li data-l="${esc(x.lid)}">${esc((KR() && x.el.querySelector(':scope > .ko') ? lineMd(x.el, 'ko') : lineMd(x.el, 'en')).replace(/\*\*/g, '').slice(0, 140))}</li>`).join('') || '<li class="muted">드래그 메뉴의 "헷갈림"으로 줄에 별표를 붙이세요.</li>'}</ul>
      ${sect('틀린 문제', wrong.length + '개')}<ul class="wl">${wrong.map(q => `<li data-q="${q.n}"><b>${q.n}</b> ${esc(qText(q).slice(0, 110))}${st.why[q.n] ? ` <small>· ${WHY[st.why[q.n]]}</small>` : ''}</li>`).join('') || '<li class="muted">아직 없어요.</li>'}</ul>
      ${sect('찍어서 맞힌 문제', lucky.length + '개')}<ul class="wl">${lucky.map(q => `<li data-q="${q.n}"><b>${q.n}</b> ${esc(qText(q).slice(0, 110))}</li>`).join('') || '<li class="muted">아직 없어요.</li>'}</ul>`;
    $$('.wl li[data-l]', svIn).forEach(li => li.onclick = () => { const el = L2().el(li.dataset.l); if (el) jump(el); });
    $$('.wl li[data-q]', svIn).forEach(li => li.onclick = () => { const q = IA.Q.find(x => x.n === li.dataset.q); if (q) jump(q.h); });
    const set = shuffle([...wrong, ...lucky]).slice(0, 15);
    foot(...(set.length ? [btn('틀린ㆍ찍은 문제 다시 풀기', 'pri', () => retry(set))] : []), btn('닫기', set.length ? '' : 'pri', closeSV));
  }
  function retry(set) {
    let i = 0, okN = 0; openSV('다시 풀기');
    const show = () => {
      if (i >= set.length) { svBar.style.width = '100%'; svIn.innerHTML = `<div class="empty"><p class="big">${okN} / ${set.length}</p><p class="muted">이번에 맞힌 문제 수</p></div>`; foot(btn('닫기', 'pri', closeSV)); return; }
      const q = set[i]; svMeta.textContent = `${i + 1} / ${set.length}`; svBar.style.width = (i / set.length * 100) + '%'; svBd.scrollTop = 0;
      renderQ(q, svIn, ok => { if (ok) okN++; act('q'); GM.gain(ok ? 6 : 2, ok); if (!ok) st.srs['q' + q.n] = { l: 1, d: addDays(1) }; save(); foot(btn('다음', 'pri', () => { i++; show(); })); }, true); foot();
    };
    show();
  }

  // ---- 영어 용어 드릴 (한국어 → 영어)
  async function termPairs() {
    if (!KR() && window.SQE && SQE.fillAll) await SQE.fillAll();
    const out = [], seen = new Set();
    $$('.pane:not([data-tab="tab15"]) .ko sup.eg').forEach(sp => {
      const en = sp.textContent.trim(); let prev = sp.previousSibling; while (prev && prev.nodeType === 3 && !prev.data.trim()) prev = prev.previousSibling;
      let ko = prev ? prev.textContent.trim() : ''; ko = ko.replace(/^.*[\s(“]/, m => m.length > 14 ? '' : m).trim();
      if (prev && prev.nodeType === 1) ko = prev.textContent.trim();
      if (!ko || ko.length > 24 || !/[가-힣]/.test(ko) || /\d/.test(en) || seen.has(en.toLowerCase())) return;
      seen.add(en.toLowerCase()); out.push({ ko, en, tab: sp.closest('.pane').dataset.tab, el: sp.closest('li,p,td') });
    });
    return out;
  }
  async function startTerms() {
    openSV('영어 용어 드릴'); svIn.innerHTML = '<p class="muted">용어를 모으는 중…</p>'; foot();
    const all = (await termPairs()).filter(p => inGroup(p.tab));
    if (all.length < 4) { svIn.innerHTML = '<div class="empty"><p class="muted">용어가 부족해요.</p></div>'; foot(btn('닫기', 'pri', closeSV)); return; }
    const set = shuffle([...all]).slice(0, 10); let i = 0, okN = 0; const miss = [];
    const step = () => {
      if (i >= set.length) { svBar.style.width = '100%'; svIn.innerHTML = `<div class="empty"><p class="big">${okN} / ${set.length}</p><p class="muted">시험은 영어로 보니까, 한국어로 공부한 핵심어를 영어로 바로 떠올리는 연습이에요.</p></div>${miss.length ? '<ul class="wl">' + miss.map(p => `<li><b>${esc(p.ko)}</b> → ${esc(p.en)}</li>`).join('') + '</ul>' : ''}`; foot(btn('새로 10문제', '', startTerms), btn('닫기', 'pri', closeSV)); return; }
      const p = set[i]; svMeta.textContent = `${i + 1} / ${set.length}`; svBar.style.width = (i / set.length * 100) + '%';
      const pool = all.filter(x => x !== p); const same = shuffle(pool.filter(x => x.tab === p.tab)), other = shuffle(pool.filter(x => x.tab !== p.tab));
      const opts = shuffle([p, ...[...same, ...other].slice(0, 3)]);
      svIn.innerHTML = `<div class="where">${esc(tabLabel(p.tab))} · 이 말을 영어로?</div><div class="fc"><div class="ft-t">${esc(p.ko)}</div></div>`;
      const ul = mk('ul', 'opts'); opts.forEach(o => { const li = mk('li', '', o.en); li.onclick = () => {
        if (ul.classList.contains('done')) return; ul.classList.add('done'); const ok = o === p;
        [...ul.children].forEach((x, k) => { x.classList.toggle('right', opts[k] === p); x.classList.toggle('wrong', x === li && !ok); });
        if (ok) okN++; else miss.push(p); act('t'); GM.gain(ok ? 3 : 1, ok);
        foot(btn('아웃라인에서 보기', '', () => jump(p.el)), btn(i + 1 < set.length ? '다음' : '결과', 'pri', () => { i++; step(); })); }; ul.append(li); });
      svIn.append(ul); foot();
    };
    step();
  }

  // ---- 구별 드릴 (헷갈리는 짝)
  const PAIRS = [
    { t: '보통결의 · 특별결의', o: ['보통결의(과반)', '특별결의(75%)'], q: [['이사 해임(s.168)', 0], ['정관 변경', 1], ['회사 이름 변경', 1], ['이사 보수 승인이 아닌, 장기 근무계약(2년 초과) 승인', 0], ['자발적 청산 개시(members’ voluntary winding up)', 1]] },
    { t: '절도 · 강도', o: ['절도(theft)', '강도(robbery)'], q: [['점원이 안 볼 때 물건을 들고 나갔다', 0], ['훔치는 순간에 피해자를 밀쳐 가방을 빼앗았다', 1], ['칼로 위협해 지갑을 넘겨받았다', 1], ['빌린 물건을 돌려주지 않고 팔아 버렸다', 0]] },
    { t: 'PET · LCT', o: ['PET(잠재적 면세 이전)', 'LCT(즉시 과세 이전)'], q: [['개인(자녀)에게 생전 현금 증여', 0], ['재량신탁에 생전 증여', 1], ['친구에게 생전 주택 증여', 0], ['회사에 대한 생전 이전(증여)', 1]] },
    { t: '주요 조건 · 부수 조건', o: ['condition', 'warranty'], q: [['위반하면 계약 해제 + 손해배상', 0], ['위반하면 손해배상만', 1], ['계약의 본질에 해당하는 조항', 0], ['부수적인 약속', 1]] },
    { t: '합유 · 공유', o: ['합유(joint tenancy)', '공유(tenancy in common)'], q: [['생존자가 지분을 자동 취득(survivorship)', 0], ['각자 지분을 유언으로 남길 수 있다', 1], ['법적 소유권(legal title)은 항상 이 형태', 0], ['출자 비율이 다르게 정해진 지분', 1]] },
    { t: '임대차 · 이용허가', o: ['임대차(lease)', '이용허가(licence)'], q: [['배타적 점유 + 정해진 기간 + 차임', 0], ['호텔 투숙객', 1], ['집주인이 수시로 들어와 청소ㆍ관리하는 하숙', 1], ['배타적 점유를 주는 사무실 5년 계약', 0]] },
    { t: '범죄 분류', o: ['약식 범죄', '선택적 범죄', '정식기소 전용'], q: [['살인(murder)', 2], ['절도(theft)', 1], ['단순 폭행(common assault)', 0], ['강도(robbery)', 2], ['s.47 신체 상해(ABH)', 1]] },
    { t: '소송 트랙', o: ['소액', '신속(fast)', '중간(intermediate)', '복합(multi)'], q: [['£8,000 청구', 0], ['£20,000 청구, 재판 1일', 1], ['£60,000 청구, 단순한 사건', 2], ['£300,000 청구', 3]] },
    { t: '부실표시 종류', o: ['사기적', '과실(s.2(1))', '무과실'], q: [['거짓인 줄 알면서 말했다', 0], ['믿을 만한 근거 없이 말했다 — 표시자가 근거를 증명해야 함', 1], ['합리적 근거로 믿고 말했으나 틀렸다', 2]] },
    { t: '살인 유형', o: ['모살(murder)', '고의 비모살', '비고의 비모살'], q: [['중상해의 고의(GBH)로 때려 사망', 0], ['살해 고의가 있었지만 자기통제 상실 항변이 성립', 1], ['위험한 불법행위로 의도치 않게 사망(unlawful act)', 2], ['살해 고의 + 한정책임능력 항변 성립', 1]] },
    { t: '상해죄 단계', o: ['s.47 (ABH)', 's.20', 's.18'], q: [['폭행으로 멍이 듦', 0], ['어떤 상해를 예견하고 무모하게 상처를 입힘', 1], ['중상해의 고의로 칼로 찌름', 2]] },
  ];
  function startPairs() {
    openSV('구별 드릴');
    const items = shuffle(PAIRS.flatMap(p => p.q.map(([t, a]) => ({ p, t, a })))).slice(0, 12);
    let i = 0, okN = 0;
    const step = () => {
      if (i >= items.length) { svBar.style.width = '100%'; svIn.innerHTML = `<div class="empty"><p class="big">${okN} / ${items.length}</p><p class="muted">헷갈리는 개념 짝을 구별하는 연습이에요.</p></div>`; foot(btn('새로 12문제', '', startPairs), btn('닫기', 'pri', closeSV)); return; }
      const it = items[i]; svMeta.textContent = `${i + 1} / ${items.length}`; svBar.style.width = (i / items.length * 100) + '%';
      svIn.innerHTML = `<div class="where">${esc(it.p.t)} · 어느 쪽?</div><div class="fc"><div class="ft-q">${esc(it.t)}</div></div>`;
      const ul = mk('ul', 'opts'); it.p.o.forEach((o, k) => { const li = mk('li', '', o); li.onclick = () => {
        if (ul.classList.contains('done')) return; ul.classList.add('done'); const ok = k === it.a;
        [...ul.children].forEach((x, j) => { x.classList.toggle('right', j === it.a); x.classList.toggle('wrong', x === li && !ok); });
        if (ok) okN++; act('p'); GM.gain(ok ? 3 : 1, ok); foot(btn(i + 1 < items.length ? '다음' : '결과', 'pri', () => { i++; step(); })); }; ul.append(li); });
      svIn.append(ul); foot();
    };
    step();
  }

  // ---- 시험 직전 한 장 요약(인쇄·PDF)
  async function startSheet() {
    openSV('시험 직전 요약'); svIn.innerHTML = '<p class="muted">모으는 중…</p>'; foot();
    if (!ROWS) await buildRows();
    const kr = KR();
    const stars = Object.keys(st.star).map(lid => L2() && L2().el(lid)).filter(Boolean);
    const wrong = IA.Q.filter(q => st.quiz[q.n] && st.quiz[q.n] !== q.ans);
    const rows = ROWS.filter(r => inGroup(r.tab));
    const byTab = {}; rows.forEach(r => (byTab[r.tab] = byTab[r.tab] || []).push(r));
    svIn.innerHTML = `<div class="sheet">
      <p class="muted">FLK${st.flk} · ${today()} · 별표 ${stars.length} · 틀린 문제 ${wrong.length} · 숫자ㆍ기한 ${rows.length}</p>
      ${stars.length ? sect('별표한 줄') + '<ul>' + stars.map(el => `<li>${md(lineMd(el, kr && el.querySelector(':scope > .ko') ? 'ko' : 'en'))}</li>`).join('') + '</ul>' : ''}
      ${wrong.length ? sect('틀린 문제 — 정답') + '<ul>' + wrong.map(q => `<li><b>${q.n}</b> ${esc(qText(q).slice(0, 160))} → <b>${q.ans}</b></li>`).join('') + '</ul>' : ''}
      ${sect('숫자ㆍ기한')}${Object.entries(byTab).map(([t, rs]) => `<h4>${esc(tabLabel(t))}</h4><ul>${rs.map(r => `<li><b>${esc(kr ? r.numKo : r.numEn)}</b> — ${md(kr ? r.rule.ko : r.rule.en)}</li>`).join('')}</ul>`).join('')}
    </div>`;
    foot(btn('인쇄 · PDF로 저장', 'pri', () => { document.body.classList.add('printing'); setTimeout(() => { try { window.print(); } catch (e) {} setTimeout(() => document.body.classList.remove('printing'), 500); }, 50); }), btn('닫기', '', closeSV));
  }

  // ---- 집중 타이머 (25분 + 5분)
  const tmr = mk('div', 'tmr'); tmr.innerHTML = '<span class="tl"></span><button type="button" data-t="p">일시정지</button><button type="button" data-t="x">끝</button>'; document.body.append(tmr);
  let T = null;
  function tick() {
    if (!T) return; if (!T.paused && !document.hidden) { T.left--; if (T.mode === 'focus' && T.left % 60 === 0) { const d = today(); st.min[d] = (st.min[d] || 0) + 1; save(); } }
    if (T.left <= 0) { if (T.mode === 'focus') { T = { mode: 'rest', left: 300, paused: false }; } else { stopTimer(); return; } }
    const m = Math.floor(T.left / 60), s2 = T.left % 60; $('.tl', tmr).textContent = (T.mode === 'focus' ? '집중 ' : '휴식 ') + m + ':' + String(s2).padStart(2, '0');
    $('[data-t="p"]', tmr).textContent = T.paused ? '계속' : '일시정지';
  }
  let TI = 0;
  function startTimer() { closeSV(); T = { mode: 'focus', left: 1500, paused: false }; tmr.classList.add('on'); clearInterval(TI); TI = setInterval(tick, 1000); tick(); }
  function stopTimer() { T = null; clearInterval(TI); tmr.classList.remove('on'); }
  tmr.onclick = e => { const a = e.target.closest('button')?.dataset.t; if (a === 'p' && T) { T.paused = !T.paused; tick(); } if (a === 'x') stopTimer(); };

  // ---- 듣기 퀴즈 (문제 읽기 → 생각할 시간 → 정답과 해설)
  function startListenQuiz() {
    openSV('듣기 퀴즈');
    const pool = IA.Q.filter(q => IA.inFlk ? IA.inFlk(q) : true);
    const wrongFirst = pool.filter(q => st.quiz[q.n] && st.quiz[q.n] !== q.ans), fresh = pool.filter(q => !st.quiz[q.n]);
    const set = shuffle([...shuffle(wrongFirst).slice(0, 4), ...shuffle(fresh)]).slice(0, 8);
    let i = 0, on = true, wait = 12, tmrId = 0;
    const kr = KR(); const tx = el => { const k = kr && el.querySelector(':scope > .ko'); const c = (k || el).cloneNode(true); c.querySelectorAll('.ko,sup.eg,button').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
    const expl = q => { if (!q.det) return ''; const ps = [...q.det.querySelectorAll('p,li')].map(tx).filter(t => t && !/^아웃라인|^Outline/.test(t)); return ps.join(' ').slice(0, 420); };
    const stop = () => { on = false; clearTimeout(tmrId); hush(); };
    const say = (t, then) => { if (!on) return; utter(t, () => { if (on) then && then(); }); };
    const play = () => {
      if (!on) return;
      if (i >= set.length) { svIn.innerHTML = '<div class="empty"><p class="big">끝</p><p class="muted">들으면서 푼 문제는 따로 채점하지 않아요. 틀렸다 싶은 건 화면으로 다시 풀어 보세요.</p></div>'; foot(btn('닫기', 'pri', () => { stop(); closeSV(); })); return; }
      const q = set[i]; svMeta.textContent = `${i + 1} / ${set.length}`; svBar.style.width = (i / set.length * 100) + '%';
      renderQ(q, svIn, () => {}, false); const ul = $('.opts', svIn); if (ul) ul.dataset.pick = '1';
      const stem = q.els.filter(e => e.tagName === 'P').map(tx).join(' ');
      const opts = q.opts.map(li => li.dataset.l + '. ' + tx(li)).join(' ');
      foot(btn('멈춤', '', () => { stop(); foot(btn('이어서', 'pri', () => { on = true; play(); }), btn('닫기', '', closeSV)); }), btn('다음 문제', '', () => { hush(); clearTimeout(tmrId); i++; play(); }));
      say((kr ? '문제 ' : 'Question ') + (i + 1) + '. ' + stem + ' ' + opts, () => {
        let left = wait; const cd = mk('p', 'muted cd'); svIn.append(cd);
        const t1 = () => { if (!on) return; cd.textContent = '생각할 시간 ' + left + '초'; if (left-- <= 0) { cd.remove(); reveal(); } else tmrId = setTimeout(t1, 1000); }; t1();
      });
      const reveal = () => { const ul2 = $('.opts', svIn); if (ul2) [...ul2.children].forEach(li => li.classList.toggle('right', li.dataset.l === q.ans)); const ex = $('.expl', svIn); if (ex) ex.hidden = false;
        say((kr ? '정답은 ' : 'The answer is ') + q.ans + '. ' + expl(q), () => { act('h'); tmrId = setTimeout(() => { i++; play(); }, 1500); }); };
    };
    svIn.innerHTML = `<div class="empty"><p><b>문제 ${set.length}개를 읽어 줘요.</b></p><p class="muted">문제와 보기를 읽고 12초 생각할 시간을 준 뒤, 정답과 해설을 읽어요. 화면을 보지 않고 걸으면서 들을 수 있어요.</p></div>`;
    foot(btn('시작', 'pri', () => { on = true; play(); }), btn('닫기', '', closeSV));
    const prevClose = window.__rdStop; window.__lqStop = stop;
  }
  window.LEARN = { startWeak, startTerms, startPairs, startSheet, startTimer, startListenQuiz };

  // ---------- 버튼 ----------
  const tb = (label, fn) => { const b = mk('button', 'kobtn stud'); b.type = 'button'; b.append(label); const n = mk('span', 'n'); b.append(n); b.onclick = fn; IA.tools.append(b); return n; };
  const nR1 = tb('공부', () => openStudy()); tb('듣기', openReader);
  window.SQS = { bbtn: (...a) => bbtn(...a), tb, KR, esc, act, tabLabel };
  const ICON = {
    ask: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8.3 7.6a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.5-.7 1"/><path d="M10 12h0"/></svg>',
    toc: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 5h12M4 10h12M4 15h8"/></svg>',
    study: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="11" height="12" rx="2"/><path d="M6 3h9a2 2 0 0 1 2 2v10"/></svg>',
    listen: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3V5L6 8z"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5a7 7 0 0 1 0 10"/></svg>',
    srch: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>'
  };
  const bb = mk('nav', 'bb'); bb.setAttribute('aria-label', '공부 메뉴');
  const bbtn = (ic, label, fn) => { const b = mk('button'); b.type = 'button'; b.innerHTML = ICON[ic] + `<span>${label}</span>`; const n = mk('span', 'n'); b.append(n); b.onclick = fn; bb.append(b); return n; };
  bbtn('toc', '목차', openToc); bbtn('listen', '듣기', () => pl.classList.contains('on') ? (reader.on ? reader.pause() : reader.play()) : openReader()); const nR2 = bbtn('study', '공부', openStudy); bbtn('srch', '검색', () => IA.openSearch());
  document.body.append(bb);
  // 아래에서 올라오는 시트(목차ㆍ공부)
  const sheet = (cls) => { const t = mk('div', 'tocsheet ' + cls); t.innerHTML = '<div class="sh"><div class="grip"></div><div class="list"></div></div>'; document.body.append(t); t.onclick = e => { if (e.target === t || e.target.closest('a,button')) setTimeout(() => t.classList.remove('on'), 0); }; return t; };
  const ts = sheet('nav'), ss = sheet('study');
  function openToc() { const n = $('.toc[data-tab="' + IA.activeTab() + '"]'); $('.list', ts).innerHTML = n ? n.innerHTML : ''; ts.classList.add('on'); }
  function openStudy() {
    const q = queue(); const n = q.due.length + q.fresh.length;
    const L = $('.list', ss); L.innerHTML = `<div class="sshead"><span>FLK1 D-${GM.dday(1)} · FLK2 D-${GM.dday(2)}</span></div>` + GM.questHTML();
    [['오늘 복습', n ? n + '장' : '다 봤다', startReview], ['내 약점', Object.keys(st.star).length + '줄 · 틀린 문제', startWeak], ['플래시카드', '정의ㆍ자주 틀리는 것ㆍ숫자', startFlash], ['영어 용어 드릴', '한국어 → 영어', startTerms], ['구별 드릴', '헷갈리는 짝', startPairs], ['숫자ㆍ기한 드릴', '10문제', startDrill], ['실전 모의고사', '10ㆍ30ㆍ90문제, 시험 속도', startExam], ['듣기 퀴즈', '문제를 읽어 줘요', startListenQuiz], ['집중 타이머', '25분 + 휴식 5분', startTimer], ['시험 직전 요약', '인쇄 · PDF', startSheet], ['내 기록', 'Lv ' + GM.levelOf(st.xpTotal) + ' · 오늘 ' + GM.todayXP() + '/' + st.goal, startStats]]
      .forEach(([t, sub, fn]) => { const b = mk('button', 'srow'); b.type = 'button'; b.innerHTML = `<span>${t}</span><small>${esc(String(sub))}</small>`; b.onclick = () => setTimeout(fn, 0); L.append(b); });
    const fr = mk('div', 'fzrow'); fr.innerHTML = '<span>글자 크기</span><span class="fz"><button type="button" data-fzc="-1" aria-label="글자 작게">가</button><button type="button" data-fzc="1" aria-label="글자 크게">가</button></span>'; L.append(fr);
    ss.classList.add('on');
  }

  async function refreshBadges() {
    if (!CARDS) await buildCards();
    const { due, fresh } = queue(); const n = due.length + fresh.length;
    [nR1, nR2].forEach(e => e.textContent = n ? (n > 99 ? '99+' : n) : '');
  }
  IA.tabBtns.forEach(b => b.addEventListener('click', () => setTimeout(refreshBadges, 50)));
  $$('.seg button[data-g]').forEach(b => b.addEventListener('click', () => setTimeout(refreshBadges, 50)));
  setTimeout(refreshBadges, 600);
  addEventListener('keydown', e => {
    if (!sv.classList.contains('on')) return;
    if (e.key === 'Escape') closeSV();
    if (fcKeys && $('.fcard', sv) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      if ((e.key === ' ' || e.key === 'Enter') && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); fcKeys.flip(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); fcKeys.flipped() ? fcKeys.answer(true) : fcKeys.flip(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); if (!fcKeys.flipped()) fcKeys.flip(); setTimeout(() => fcKeys.answer(false), 150); return; }
    }
    if (e.key === ' ' || e.key === 'Enter') { const p = $('.ft button.pri', sv) || $('.ft .yes', sv); if (p && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); p.click(); } }
  });
}

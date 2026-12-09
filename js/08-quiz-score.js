
{
  const IA = window.IA, SQS = window.SQS; if (!IA || !SQS) throw 0;
  const { st, save, $, $$, mk } = IA;
  // ---------- 강조 정리: 줄마다 핵심만 형광펜, 빠진 숫자ㆍ기한은 굵게 ----------
  const GROUP = '.ko,li,p,td,th';
  const score = t => { let v = 0; if (/[\d£%€]/.test(t)) v += 5; const w = t.trim().split(/\s+/).length; if (w >= 2) v += 1.5; if (w >= 4) v += .5; if (t.trim().length <= 3) v -= 2; return v; };
  const NUM_EN = /(£\s?[\d,.]+(?:\s?(?:m|bn|k|million|billion))?|\b\d+(?:\.\d+)?%|\b\d+(?:[–-]\d+)?\s(?:business |working |clear |calendar )?(?:days?|months?|years?|weeks?|hours?)\b)/g;
  const NUM_KO = /((?<!월\s?)(?<!\d)\d{1,3}(?:[–-]\d{1,3})?\s?(?:영업일|작업일|개월|년|주|시간|일)(?![가-힣]))/g;
  function emph(root) {
    if (!root || !root.closest || !root.closest('.pane:not([data-tab="tab15"])') && !root.querySelector) return;
    const scope = root.closest && root.closest('.pane:not([data-tab="tab15"])') ? root : null; if (!scope) return;
    const groups = new Map();
    scope.querySelectorAll('strong.hl').forEach(sg => { if (sg.closest('.flip,h2,h3,h4,.sv')) return; const g = sg.closest(GROUP); if (!g) return; (groups.get(g) || groups.set(g, []).get(g)).push(sg); });
    groups.forEach((list, g) => {
      const len = (g.classList.contains('ko') ? g.textContent : [...g.childNodes].filter(n => !(n.nodeType === 1 && n.matches('ul,ol,.ko'))).map(n => n.textContent).join('')).length;
      const lim = len > 260 ? 3 : 2; if (list.length <= lim) return;
      const keep = new Set(list.map((e, i) => [e, score(e.textContent) - i * 0.01]).sort((a, b) => b[1] - a[1]).slice(0, lim).map(x => x[0]));
      list.forEach(e => { if (keep.has(e)) return; const d = document.createElement('span'); d.className = 'dm'; while (e.firstChild) d.append(e.firstChild); e.replaceWith(d); });
    });
    const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: t => { const p = t.parentElement; if (!p || p.closest('strong,b,mark,h2,h3,h4,button,.kobar,.num,summary,.flip .ans')) return 2; return /\d/.test(t.data) ? 1 : 2; } });
    const hits = []; while (tw.nextNode()) hits.push(tw.currentNode);
    hits.forEach(t => {
      const ko = !!t.parentElement.closest('.ko'); const re = ko ? NUM_KO : NUM_EN; re.lastIndex = 0;
      if (!re.test(t.data)) return; re.lastIndex = 0;
      const f = document.createDocumentFragment(); let last = 0, m;
      while ((m = re.exec(t.data))) { f.append(t.data.slice(last, m.index)); const b = document.createElement('b'); b.className = 'num'; b.textContent = m[0]; f.append(b); last = re.lastIndex; }
      f.append(t.data.slice(last)); t.replaceWith(f);
    });
  }
  function fixNums(root) {
    if (!window.NUMFIX) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => /[A-Za-z가-힣]/.test(t.data) && !t.parentElement.closest('script,style,button,.kobar') ? 1 : 2 });
    const a = []; while (tw.nextNode()) a.push(tw.currentNode);
    a.forEach(t => { const ko = !!t.parentElement.closest('.ko'); const v = ko ? NUMFIX.numK(t.data) : NUMFIX.numW(t.data); if (v !== t.data) t.data = v; });
  }
  if (window.__eachPane) { document.querySelectorAll('.pane > :is(h2,h3,h4)').forEach(fixNums); __eachPane('.pane', fixNums); __eachPane('.pane:not([data-tab="tab15"])', emph); } else { $$('.pane').forEach(fixNums); $$('.pane:not([data-tab="tab15"])').forEach(emph); }
  const pend = new Set(); let tm = 0;
  new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && (n.classList.contains('ko') || n.querySelector && n.querySelector('.ko'))) pend.add(n.classList.contains('ko') ? n : n); const t = m.target; if (t.nodeType === 1 && t.classList && t.classList.contains('ko')) pend.add(t); }));
    if (pend.size && !tm) tm = setTimeout(() => { tm = 0; const a = [...pend]; pend.clear(); a.forEach(n => { if (!n.isConnected) return; fixNums(n); emph(n); }); }, 80);
  }).observe(document.body, { childList: true, subtree: true });

  // ---------- 질문 창(각자 자기 Claude, Sonnet) ----------
  st.qa = st.qa || [];
  const ov = mk('div', 'ask');
  ov.innerHTML = `<div class="pn" role="dialog" aria-label="질문"><div class="hd"><b>질문</b><button type="button" data-x>닫기</button></div><div class="cx"></div><div class="log"></div><p class="note">답은 내 Claude 계정(Sonnet)으로 받는다. 틀릴 수 있으니 중요한 건 아웃라인과 원문으로 확인하자.</p><form><textarea rows="1" placeholder="예: HMRC가 뭐야?"></textarea><button type="submit">묻기</button></form></div>`;
  document.body.append(ov);
  const log = $('.log', ov), cx = $('.cx', ov), ta = $('textarea', ov), form = $('form', ov);
  let S = null, ctl = null, thread = [], ctxLine = '', ctxSec = null;
  const curSec = () => { const lim = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 120) + 30; let c = null; IA.outlineSecs.forEach(s => { if (s.h.closest('.pane.on') && s.h.getBoundingClientRect().top < lim) c = s; }); return c || IA.outlineSecs.find(s => s.h.closest('.pane.on')); };
  const txtOf = (el, ko) => { const k = el.querySelector && el.querySelector(':scope > .ko'); if (ko && k) return k.textContent; const c = el.cloneNode(true); c.querySelectorAll('.ko,ul,ol,button,.kobar').forEach(x => x.remove()); return c.textContent; };
  const secText = (s, ko) => s ? s.els.map(el => el.matches('h2,h3,h4,p,li') ? txtOf(el, ko) : [...el.querySelectorAll('h3,h4,p,li,td')].map(x => txtOf(x, ko)).join('\n')).join('\n').replace(/\n{2,}/g, '\n').slice(0, 2600) : '';
  const headOf = s => s ? txtOf(s.h, SQS.KR()).split(' — ')[0].trim() : '';
  function openAsk(line, selText) {
    ctxSec = curSec(); ctxLine = selText ? selText.trim() : line ? txtOf(line, SQS.KR()).trim() : '';
    cx.innerHTML = ''; cx.append('지금 보는 곳: ' + SQS.tabLabel(IA.activeTab()) + ' › ' + headOf(ctxSec));
    if (ctxLine) { const q = mk('q'); q.textContent = ctxLine; cx.append(q); }
    if (!thread.length) drawIdle();
    if (selText && selText.trim().length < 60) { ta.value = '“' + selText.trim() + '”이 무슨 뜻이야?'; }
    ov.classList.add('on'); setTimeout(() => ta.focus(), 50);
  }
  function drawIdle() {
    log.innerHTML = '';
    const sug = mk('div', 'sug'); ['이 부분 쉽게 설명해줘', '시험에 어떻게 나와?', '헷갈리는 개념이랑 비교해줘'].forEach(t => { const b = mk('button', '', t); b.type = 'button'; b.onclick = () => ask(t); sug.append(b); }); log.append(sug);
    if (st.qa.length) { const h = mk('div', 'hist'); h.append(mk('p', '', '최근 질문')); st.qa.slice(-8).reverse().forEach(x => { const b = mk('button', '', x.q); b.type = 'button'; b.onclick = () => { log.innerHTML = ''; log.append(mk('p', 'qq', x.q), mk('p', 'aa', x.a)); }; h.append(b); }); log.append(h); }
  }
  const close = () => { ov.classList.remove('on'); if (ctl) ctl.abort(); };
  $('[data-x]', ov).onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  form.onsubmit = e => { e.preventDefault(); const q = ta.value.trim(); if (q) { ta.value = ''; ta.style.height = 'auto'; ask(q); } };
  async function ask(q) {
    if (!S) return;
    if (!thread.length) log.innerHTML = '';
    const qp = mk('p', 'qq', q), ap = mk('p', 'aa wait', '생각하는 중…'); log.append(qp, ap); ap.scrollIntoView({ block: 'end' });
    const ko = SQS.KR();
    const brief = `너는 잉글랜드ㆍ웨일스 SQE1 시험을 준비하는 한국 변호사의 튜터다. 아래 [노트]는 학생이 보고 있는 아웃라인이다. 질문에 한국어로 답하라.
- 4~7문장, 짧은 문단으로. 표ㆍ제목ㆍ글머리표ㆍ마크다운 기호는 쓰지 마라.
- 법률 용어는 한국어 뒤 괄호에 영어를 붙여라(예: 영국 국세관세청(HMRC)).
- 노트 내용과 네가 아는 내용이 다르면 그 점을 분명히 말하라. 확실하지 않으면 모른다고 하라.
- 마지막 줄은 "시험 포인트: "로 시작하는 한 문장.
[과목] ${SQS.tabLabel(IA.activeTab())}
[섹션] ${headOf(ctxSec)}
${ctxLine ? '[학생이 짚은 줄] ' + ctxLine + '\n' : ''}[노트]
${secText(ctxSec, ko)}${ko ? '\n[영어 원문]\n' + secText(ctxSec, false).slice(0, 1600) : ''}`;
    const msgs = thread.length ? [...thread, { role: 'user', content: q }] : [{ role: 'user', content: brief + '\n\n[질문] ' + q }];
    ctl = new AbortController();
    try {
      const r = await S(msgs, { model: 'claude-sonnet-5-5', modelTier: 'default', cache: false, signal: ctl.signal, onText: ({ text }) => { ap.classList.remove('wait'); ap.textContent = text.replace(/\*\*/g, ''); } });
      const a = (r.text || '').replace(/\*\*/g, ''); ap.classList.remove('wait'); ap.textContent = a;
      thread = [...msgs, { role: 'assistant', content: r.text || '' }].slice(-9); if (thread[0].role !== 'user') thread = thread.slice(1);
      st.qa.push({ q, a, k: ctxSec ? ctxSec.key : '', d: new Date().toISOString().slice(0, 10) }); st.qa = st.qa.slice(-40); save(); SQS.act('a');
    } catch (err) {
      ap.classList.remove('wait');
      ap.textContent = err && err.code === 'rate_limited' ? '잠깐 뒤에 다시 물어봐 주세요(사용량 제한).' : err && err.code === 'not_granted' ? '이 노트에서 Claude 사용이 허락되지 않았어요.' : (err && err.name === 'AbortError') ? '멈췄어요.' : '답을 받지 못했어요. 다시 시도해 주세요.';
      if (err && err.code === 'not_granted') { S = null; hideEntries(); }
    }
  }
  const entries = [];
  function hideEntries() { entries.forEach(e => e.style.display = 'none'); }
  (async () => {
    try { if (window.claude && claude.use) S = await claude.use('sample'); } catch (e) { S = null; }
    if (!S) return;
    // 넓은 화면: 위쪽 버튼 / 휴대폰: 아래 메뉴
    const t = SQS.tb('질문', () => openAsk()); entries.push(t.parentElement);
    const n = SQS.bbtn('ask', '질문', () => openAsk()); entries.push(n.parentElement);
  })();
  window.ASK = { openAsk };
  // 위쪽 메뉴가 숨었을 때 오른쪽 위 작은 버튼: 메뉴 열기 · 맨 위로
  const fab = mk('div', 'fab');
  fab.innerHTML = '<button type="button" data-f="ask" hidden>질문</button><button type="button" data-f="listen">듣기</button><button type="button" data-f="clz">빈칸</button><button type="button" data-f="lang"></button><button type="button" data-f="menu" aria-label="메뉴 열기">메뉴</button><button type="button" data-f="top" aria-label="맨 위로">↑</button>';
  document.body.append(fab);
  const clzBtn = () => $$('.tools .kobtn').find(b => /^빈칸/.test(b.textContent.trim()));
  const kr = () => document.body.classList.contains('kr');
  const paintFab = () => {
    $('[data-f="lang"]', fab).innerHTML = kr() ? '<span>EN</span> <b>KR</b>' : '<b>EN</b> <span>KR</span>';
    $('[data-f="lang"]', fab).setAttribute('aria-label', kr() ? '영어로 보기' : '한국어로 보기');
    const pl = document.querySelector('.player.on .pp'); $('[data-f="listen"]', fab).textContent = pl && pl.textContent.trim() === '⏸' ? '멈춤' : '듣기';
    const on = document.body.classList.contains('clz'); const c = $('[data-f="clz"]', fab); c.textContent = on ? '빈칸 끄기' : '빈칸'; c.classList.toggle('on', on);
  };
  paintFab();
  new MutationObserver(paintFab).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  fab.onclick = e => {
    const f = e.target.closest('button')?.dataset.f; if (!f) return;
    if (f === 'menu') document.body.classList.remove('hidehead');
    if (f === 'top') scrollTo({ top: 0, behavior: 'smooth' });
    if (f === 'ask') openAsk();
    if (f === 'sug') { const lim = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 0) + 40; const el = [...document.querySelectorAll('.pane.on :is(h2,h3,p,li)')].find(x => x.offsetParent && x.getBoundingClientRect().bottom > lim); window.SUGGEST && window.SUGGEST(el, null, ''); }
    if (f === 'listen') { const pl = document.querySelector('.player.on'); if (pl) pl.querySelector('[data-a="play"]').click(); else $$('.tools .kobtn').find(b => b.textContent.trim().startsWith('듣기'))?.click(); }
    if (f === 'clz') clzBtn()?.click();
    if (f === 'lang') { const want = kr() ? 'EN' : 'KR'; $$('.langsw button').find(b => b.textContent.trim() === want)?.click(); }
  };
  const showAskFab = () => { if (S) $('[data-f="ask"]', fab).hidden = false; };
  setTimeout(showAskFab, 1500); setTimeout(showAskFab, 6000);
}

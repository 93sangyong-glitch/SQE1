/* SQE1 스튜디오 — 읽기 · 문제 · 쟁점 카드, 한/영, 손편집·여백 메모 */
(function () {
'use strict';

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function num(n) { return (n || 0).toLocaleString('ko-KR'); }
function strip(s) { return String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(); }
function plainTitle(html) {
  var t = document.createElement('div');
  t.innerHTML = html || '';
  Array.prototype.slice.call(t.querySelectorAll('sup')).forEach(function (s) { s.remove(); });
  return (t.textContent || '').replace(/\s+/g, ' ').trim();
}
function titleParts(html) {
  var pt = plainTitle(html);
  var m = pt.match(/^([IVX]+\.)\s*(.*)$/);
  return m ? { n: m[1].replace('.', ''), t: m[2] } : { n: '', t: pt };
}

var TABS = [], TABMAP = {};
var S = {
  lang: 'ko', mode: 'read', tab: 'tab1', sec: null,
  meta: null, data: null, cards: null, gloss: null, stat: null,
  mine: { ed: {}, mn: {}, ind: {}, add: {}, del: {}, mv: {}, prog: {}, flags: {}, hl: {}, srs: {} },
  pend: {}, xo: {}, hl: {}, flagOnly: false, hardOnly: false,
  kv: null, kvRaw: null,
  ready: false, synced: false, pending: 0, booted: false,
  pool: null, list: [], qi: 0, picked: null, filter: 'all', order: 'todo', cardFilter: '', secFilter: null,
  qp: {}, qpP: {}, qpStarted: false,
  secq: null, resumeTab: null, posLock: false,
  editing: false, sel: null, hist: [], redoStack: []
};
var QORD = ['tab1', 'tab2', 'tab3', 'tab5', 'tab6', 'tab7', 'tab4', 'tab8', 'tab9', 'tab10',
  'tab11', 'tab12', 'tab13', 'tab14'];
var CARD_TAB = { BLP: 'tab1', DR: 'tab2', LS: 'tab3', ETH: 'tab4', CON: 'tab5', TORT: 'tab6',
  LSYS: 'tab7', WILL: 'tab8', TRST: 'tab9', LAND: 'tab10', ACC: 'tab11', PROP: 'tab12', CRIM: 'tab13', CRPR: 'tab14' };

/* ------------------------------------------------------------------ store */
var queue = {}, qtimer = null, fails = 0;

var DATA = window.SQEDATA || {};
function loadData(name) {
  if (DATA[name]) return Promise.resolve(DATA[name]);
  return new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = name + '.js';
    s.onload = function () {
      DATA = window.SQEDATA || {};
      if (DATA[name]) res(DATA[name]); else rej(new Error('empty ' + name));
    };
    s.onerror = function () {
      // second try: fetch the file and run it (works where script tags are held up)
      fetch(name + '.js').then(function (r) { return r.text(); }).then(function (t) {
        (new Function(t))();
        DATA = window.SQEDATA || {};
        if (DATA[name]) res(DATA[name]); else rej(new Error('empty ' + name));
      }).catch(function () { rej(new Error('data ' + name)); });
    };
    document.head.appendChild(s);
  });
}

function api(path, opts) {
  return fetch(path, opts).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });
}
function save(key, val, delay) {
  syncTouch(key);                                   // ☁️ 바뀐 키 표시 → 1.5초 뒤 Gist로 합쳐 올린다
  if (S.kv) { if (val == null) delete S.kv[key]; else S.kv[key] = val; writeCache(); }
  // 서버가 없는 정적 호스팅에서는 기기 사본만 남긴다
  if (STATIC_HOST) { syncBadge(); return Promise.resolve(); }
  queue[key] = { k: key, v: val };
  if (delay === 0) return flush();
  clearTimeout(qtimer);
  qtimer = setTimeout(flush, delay || 700);
}
function flush() {
  var keys = Object.keys(queue);
  if (!keys.length) return Promise.resolve();
  var batch = keys.slice(0, 10);
  return Promise.all(batch.map(function (k) {
    var r = queue[k];
    delete queue[k];
    S.pending++;
    return api('api/set', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ k: r.k, v: r.v }), keepalive: true
    }).then(function () { S.synced = true; fails = 0; })
      .catch(function () { queue[k] = r; fails++; })
      .then(function () { S.pending--; syncBadge(); });
  })).then(function () {
    if (Object.keys(queue).length) setTimeout(flush, 2500); else flush2();
  });
}
function flush2() {
  var keys = Object.keys(queue);
  if (!keys.length) return;
  setTimeout(flush, 300);
}
function syncBadge() {
  var b = $('#progMini');
  if (!b) return;
  var n = S.pending + Object.keys(queue).length;
  b.innerHTML = n ? '<span style="color:var(--pink)">저장 중… ' + n + '</span>'
    : (STATIC_HOST ? '이 기기에 저장됨'
      : (fails ? '<span style="color:var(--red)">저장 실패 — 다시 시도</span>' : '기기에 관계없이 저장됨'));
}

function bucket(kv) {
  var out = { ed: {}, mn: {}, ind: {}, add: {}, del: {}, mv: {}, prog: {}, flags: {}, hl: {}, srs: {} };
  Object.keys(kv || {}).forEach(function (k) {
    var p = k.slice(0, k.indexOf(':')), key = k.slice(k.indexOf(':') + 1);
    if (p === 'add') { try { out.add[key] = JSON.parse(kv[k]); } catch (e) {} }
    else if (p === 'hl') { try { out.hl[key] = JSON.parse(kv[k]) || []; } catch (e) { out.hl[key] = []; } }
    else if (p === 'srs') { try { out.srs[key] = JSON.parse(kv[k]); } catch (e) {} }
    else if (p === 'flag') out.flags[key] = kv[k];   // 저장 키는 flag:<문제id>, 앱 안에서는 flags
    else if (out[p]) out[p][key] = kv[k];
  });
  return out;
}

/* ------------------------------------------------------------------ boot */
/* 서버 응답을 기다리지 않고 화면을 세운다: ①기기 사본 → ②읽기 모드 → ③meta·첫 과목 → ④뒤에서 동기화 */
var CACHE_KEY = 'sqe1.mine_cache';
var cacheTimer = null;
function readCache() {
  try {
    var raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    var kv = JSON.parse(raw);
    return (kv && typeof kv === 'object') ? kv : null;
  } catch (e) { return null; }
}
function writeCache() {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(function () {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(S.kv || {})); }
    catch (e) { try { localStorage.removeItem(CACHE_KEY); } catch (e2) {} }
  }, 400);
}
function boot() {
  if (S.booted) return;
  S.booted = true;
  setLang(localStorage.getItem('sqe1.lang') || 'ko', true);
  applyCfg();

  // ① 기기에 남은 편집·메모·진도 사본으로 즉시 복원
  var cached = readCache();
  if (cached) {
    S.kv = cached;
    try { S.mine = bucket(cached); } catch (e) { S.mine = { ed: {}, mn: {}, ind: {}, add: {}, del: {}, mv: {}, prog: {}, flags: {}, hl: {}, srs: {} }; }
  } else {
    S.kv = {};
  }
  if (!S.mine.del) S.mine.del = {};
  if (!S.mine.mv) S.mine.mv = {};
  gameInit();

  // ② 앱을 열면 언제나 '읽기'로 시작 (이전 모드 복원 안 함)
  S.mode = 'read';

  buildModes();
  paintModes();
  placeModes();
  initEg();

  // ③ 목차 메타와 첫 과목은 기다림 없이 바로 (d-meta.js·d-tab1.js는 head에서 이미 읽혔다)
  loadMeta().then(function () {
    var t = TABMAP[S.tab];
    if (t) $('#subjName').textContent = t.n;
    paintRail(true);
  }).catch(function () {});
  var last = localStorage.getItem('sqe1.tab');
  if (!/^tab(1[0-4]|[0-9])$/.test(last || '')) last = 'tab1';   // 문제은행(tab15)은 첫 화면으로 쓰지 않는다
  openTab(last);
  loadGloss();
  updateMini();
  S.secq = DATA['d-secq'] || null;
  // 문제 데이터는 첫 화면을 그린 뒤 조용히 미리 받는다 — 문제 탭이 즉시 열린다
  setTimeout(prefetchQuestions, 380);

  // ④ 동기화는 뒤에서 — 늦거나 실패해도 화면은 그대로 쓸 수 있다
  if (!STATIC_HOST) api('api/load').catch(function () { return {}; });
  syncMine(false).then(syncBoot, syncBoot);
}
function syncMine(retried) {
  if (STATIC_HOST) { S.ready = true; syncBadge(); return Promise.resolve(); }
  return api('api/mine').then(function (d) {
    // 아직 서버로 못 보낸 변경이 있으면 서버 사본으로 덮지 않는다
    if (S.pending || Object.keys(queue).length) {
      if (!retried) setTimeout(function () { syncMine(true); }, 2500);
      return;
    }
    var kv = (d && d.kv) || {};
    var fresh = JSON.stringify(kv);
    S.ready = true;
    if (fresh === S.kvRaw) { syncBadge(); return; }
    var next = bucket(kv);
    var changed = JSON.stringify(next) !== JSON.stringify(S.mine);
    S.kvRaw = fresh;
    S.kv = kv;
    S.mine = next;
    writeCache();
    gameRebase();
    gameSaveQuiet();
    paintGame();
    syncBadge();
    updateMini();
    if (!changed || S.editing) return;
    if (S.mode === 'read' && S.tab !== 'tab15' && S.data) rerender();
    else if (S.mode === 'drill' && S.pool) renderDrill();
    else if (S.mode === 'cards' && S.cards) renderCards();
  }).catch(function () {
    S.ready = true;
    syncBadge();
    if (!retried) setTimeout(function () { syncMine(true); }, 4000);
  });
}
function loadMeta() {
  return loadData('d-meta').then(function (m) {
    S.meta = m; TABS = m.tabs;
    TABS.forEach(function (t) { TABMAP[t.id] = t; });
    renderRail();
  });
}
/* 문제은행(tab15)은 하단 `문제` 모드의 1,881문항 안에 이미 들어 있다 —
   상단 과목 줄·과목 선택 시트에서는 감춘다(중복 탭 방지). */
function subjList() {
  return TABS.filter(function (t) { return t.id !== 'tab15'; });
}
function loadGloss() {
  setTimeout(function () {
    var noop = function () {};
    Promise.all([
      loadData('d-gloss').then(function (g) { S.gloss = g; buildGlossIndex(); }).catch(noop),
      loadData('d-statutes').then(function (s) { S.stat = s; }).catch(noop)
    ]).then(function () {
      if (S.editing) return;
      if (S.mode === 'read' && S.tab === 'tab15') openQuestionBank();
      else if (S.mode === 'read' && S.data) rerender();
    });
  }, 120);
}
var GIDX = null;
function buildGlossIndex() {
  GIDX = new Map();
  (S.gloss.g || []).forEach(function (row, i) {
    (row[0] || []).forEach(function (k) {
      var n = String(k).toLowerCase().replace(/\s+/g, ' ').trim();
      if (n && !GIDX.has(n)) GIDX.set(n, i);
    });
  });
}

/* ------------------------------------------------------------------ chrome */
function buildModes() {
  var m = $('#modes');
  m.innerHTML = '';
  [['read', '읽기'], ['drill', '문제'], ['cards', '쟁점']].forEach(function (x) {
    var b = el('button', '', '<span>' + x[1] + '</span>');
    b.dataset.mode = x[0];
    b.setAttribute('aria-label', x[1] + ' 모드');
    b.onclick = function () { setMode(x[0]); };
    m.appendChild(b);
  });
  paintModes();
}
function paintModes() {
  $$('#modes button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.mode === S.mode); });
  document.body.classList.toggle('editing', S.mode === 'read' && S.editing);
  document.body.classList.toggle('mode-read', S.mode === 'read');
  paintReadProg();
  paintRail();
}
function placeModes() {
  var modes = $('#modes'), rail = $('#rail'), thumb = $('#thumb');
  if (!modes) return;
  if (window.innerWidth >= 1000) {
    if (modes.parentNode !== rail) {
      var toc = $('#toc');
      rail.insertBefore(modes, toc || rail.querySelector('.rail-foot'));
    }
  } else if (modes.parentNode !== thumb) {
    var sub = $('#subjOpen');
    thumb.insertBefore(modes, sub && sub.previousElementSibling);
  }
}

/* 영문 병기 토글 — 기본 ON, 기기에 저장 */
function applyEg(on) {
  document.documentElement.classList.toggle('eg-off', !on);
  var b = document.getElementById('egBtn');
  if (b) {
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? '영문 병기 표시 중 — 눌러서 숨기기' : '영문 병기 숨김 — 눌러서 표시';
  }
}
function initEg() {
  var v = null;
  try { v = localStorage.getItem('sqe1.eg'); } catch (e) {}
  applyEg(v !== '0');
}
var egBtn = document.getElementById('egBtn');
if (egBtn) egBtn.onclick = function () {
  var turnOn = document.documentElement.classList.contains('eg-off');
  applyEg(turnOn);
  try { localStorage.setItem('sqe1.eg', turnOn ? '1' : '0'); } catch (e) {}
};

/* 상단 2px 읽기 진행 바 */
var pRaf = 0;
function paintReadProg() {
  var bar = document.getElementById('readProg');
  if (!bar || !bar.firstElementChild) return;
  if (S.mode !== 'read') { bar.firstElementChild.style.width = '0%'; return; }
  var max = document.documentElement.scrollHeight - window.innerHeight;
  var p = max > 8 ? (window.scrollY || 0) / max : 0;
  p = Math.min(1, Math.max(0, p));
  bar.firstElementChild.style.width = (p * 100).toFixed(2) + '%';
}
function queueReadProg() {
  if (pRaf) return;
  pRaf = requestAnimationFrame(function () { pRaf = 0; paintReadProg(); });
}
window.addEventListener('scroll', queueReadProg, { passive: true });
window.addEventListener('resize', queueReadProg);
/* 스크롤 위치를 과목별로 기억 (debounce 260ms) */
var posTimer = 0;
window.addEventListener('scroll', function () {
  clearTimeout(posTimer);
  posTimer = setTimeout(posSave, 260);
}, { passive: true });

/* 과목 pill 레일 */
function renderRail() {
  var r = $('#subjRail');
  if (!r || !TABS.length) return;
  r.innerHTML = '';
  subjList().forEach(function (t) {
    var b = el('button', 'pill');
    b.dataset.tab = t.id;
    b.title = t.e || '';
    b.innerHTML = '<span>' + esc(t.n) + '</span>';
    b.onclick = function () { pickTab(t.id); };
    r.appendChild(b);
  });
  paintRail(true);
}
function paintRail(center) {
  var r = $('#subjRail');
  if (!r || !r.children.length) return;
  var act = railActive();
  var cur = null;
  $$('.pill', r).forEach(function (b) {
    var on = b.dataset.tab === act;
    b.setAttribute('aria-pressed', on);
    if (on) cur = b;
  });
  if (center && window.innerWidth < 1000 && cur && r.scrollWidth > r.clientWidth + 4) {
    var left = cur.offsetLeft - (r.clientWidth - cur.offsetWidth) / 2;
    r.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }
}
/* 상단 과목 pill의 활성 표시 — 실제로 보고 있는 범위와 일치시킨다 */
function railActive() {
  if (S.mode === 'drill') {
    if (S.cardFilter || S.secFilter || S.reviewOnly) return null;
    if (S.filter === 'all' || S.filter === 'flk1' || S.filter === 'flk2') return null;
    return S.filter;
  }
  if (S.mode === 'cards' && S.cards) return S.cards.tab;
  return S.tab;
}
/* 지금 보고 있는 문제 범위의 이름 (전체 · FLK1 · 과목 · 카드 · 구역) */
function scopeName() {
  var b = baseScopeName();
  if (!S.hardOnly) return b;
  return b === '전체' ? '🔥 고난도' : '🔥 고난도 · ' + b;
}
function baseScopeName() {
  if (S.reviewOnly) return '오늘의 복습';
  if (S.cardFilter) return '카드 ' + S.cardFilter;
  if (S.secFilter) return S.secFilter.roman + '. ' + S.secFilter.name;
  if (S.filter === 'all') return '전체';
  if (S.filter === 'flk1') return 'FLK1';
  if (S.filter === 'flk2') return 'FLK2';
  if (S.filter === 'wrong') return '약점 공략';
  return TABMAP[S.filter] ? TABMAP[S.filter].n : S.filter;
}
function pickTab(id) {
  if (!TABMAP[id]) return;
  $('#subjName').textContent = TABMAP[id].n;
  window.scrollTo(0, 0);
  if (id === 'tab15') { S.tab = id; setMode('read'); paintRail(true); return; }
  if (S.mode === 'read') openTab(id);
  else if (S.mode === 'drill') { S.tab = id; S.filter = id; S.cardFilter = ''; S.secFilter = null; S.reviewOnly = false; S.flagOnly = false; buildList(); renderDrill(); }
  else { S.tab = id; openCards(); }
  paintRail(true);
}
function setLang(l, quiet) {
  S.lang = l;
  localStorage.setItem('sqe1.lang', l);
  $('#langBtn').dataset.l = l;
  if (!quiet) rerender();
}
function setMode(m) {
  if (S.editing) exitEdit();
  if (S.mode === 'drill' && m !== 'drill') saveDrillPos();   /* 읽기·쟁점으로 옮겨가도 풀던 문제를 기억 */
  S.mode = m;
  document.body.dataset.mode = m;
  localStorage.setItem('sqe1.mode', m);
  if (m !== 'read') { S._backFromNote = null; if (typeof closeFindBar === 'function') closeFindBar(); }
  updateBackToQBtn();
  paintModes();
  if (m === 'read') { S.resumeTab = S.tab; if (S.data && S.tab !== 'tab15') renderRead(); else openTab(S.tab); }
  else if (m === 'drill') openDrill();
  else openCards();
}
function openTab(tab) {
  S.tab = tab;
  S.posLock = true;
  localStorage.setItem('sqe1.tab', tab);
  var t = TABMAP[tab];
  if (t) $('#subjName').textContent = t.n;
  paintRail(true);
  if (tab === 'tab15') { return openQuestionBank(); }
  if (S.mode !== 'read') return Promise.resolve();
  S.resumeTab = tab;
  $('#view').innerHTML = '<div class="loading">불러오는 중…</div>';
  return loadData('d-' + tab).then(function (d) {
    S.data = d;
    renderRead();
  }).catch(function () {
    S.posLock = false;
    $('#view').innerHTML = '<div class="empty">과목을 불러오지 못했어요.</div>';
  });
}
function rerender() {
  var y = window.scrollY;
  rerender2();
  requestAnimationFrame(function () { window.scrollTo(0, y); });
}
function rerender2() {
  if (S.mode === 'read' && S.tab === 'tab15') openQuestionBank();
  else if (S.mode === 'read' && S.data) renderRead();
  else if (S.mode === 'drill' && S.pool) renderDrill();
  else if (S.mode === 'cards' && S.cards) renderCards();
}

/* ------------------------------------------------------------------ decorations */
function actList() {
  if (S.actNames) return S.actNames;
  var out = [], a = (S.stat && S.stat.a) || {};
  Object.keys(a).forEach(function (k) {
    (a[k].n || []).forEach(function (n) { if (n.length >= 3) out.push({ k: k, n: n }); });
  });
  out.sort(function (x, y) { return y.n.length - x.n.length; });
  S.actNames = out;
  return out;
}
function findAct(text) {
  var best = null, bi = -1;
  actList().forEach(function (x) {
    var i = text.lastIndexOf(x.n);
    if (i > bi) { bi = i; best = x.k; }
  });
  return best;
}
function statEntry(key) {
  if (!S.stat) return null;
  var d = S.stat.d && S.stat.d[key];
  if (d) return { act: d.act, s: d.s, t: d.t, ko: d.ko, x: d.x };
  var m = key.match(/^([A-Za-z0-9]+)-(.+)$/);
  if (!m) return null;
  var s = (S.stat.s || {})[key];
  if (!s) return null;
  var A = (S.stat.a || {})[m[1]] || {};
  return { act: (A.ko || m[1]), s: m[2], ko: s, x: '' };
}
var PREFDEF = { tab1: ['CA2006'], tab0: ['CA2006'] };
function prefActs(tab) {
  var p = (S.stat && S.stat.p) || {};
  return (p[tab] || PREFDEF[tab] || []).slice();
}
function prefAct(tab) { return prefActs(tab)[0] || null; }
function resolveKey(num, ctx, tab) {
  var cands = [];
  if (ctx) cands.push(ctx);
  if (tab) cands = cands.concat(prefActs(tab));
  if (S.lastAct) cands.push(S.lastAct);
  var seen = {};
  for (var i = 0; i < cands.length; i++) {
    var c = cands[i];
    if (!c || seen[c]) continue;
    seen[c] = 1;
    if (statEntry(c + '-' + num)) return c + '-' + num;
  }
  return null;
}

function decorate(html, ctx) {
  if (!html) return '';
  if (!S.gloss && !S.stat) return html;
  var tpl = document.createElement('div');
  tpl.innerHTML = html;
  if (GIDX) {
    $$('strong, em', tpl).forEach(function (s) {
      if (s.closest('.mn')) return;
      var cands = [s.textContent];
      var nx = s.nextSibling;
      while (nx && nx.nodeType === 3 && !nx.textContent.trim()) nx = nx.nextSibling;
      if (nx && nx.nodeType === 1 && nx.tagName === 'SUP') cands.push(nx.textContent);
      for (var i = 0; i < cands.length; i++) {
        var key = String(cands[i]).toLowerCase().replace(/\s+/g, ' ').trim();
        var g = GIDX.get(key);
        if (g != null) { s.classList.add('gt'); s.dataset.g = g; break; }
      }
    });
  }
  $$('.mn', tpl).forEach(function (m) {
    var len = (m.textContent || '').trim().length;
    if (len > 56) m.classList.add('mnlong');
    else if (len > 0 && len <= 18 && !m.dataset.mn) m.classList.add('mn-inline');
  });
  if (S.stat) {
    var act = ctx && ctx.act;
    var walker = document.createTreeWalker(tpl, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.parentElement.closest('.mn, .sref, sup, .gt, .cl')) continue;
      nodes.push(n);
    }
    nodes.forEach(function (t) {
      var re = /\bss?\.\s?\d+[A-Z]?(?:\([0-9a-z]+\))?/g;
      var m, last = 0, frag = null, hit = false;
      while ((m = re.exec(t.data))) {
        var numOnly = m[0].replace(/^ss?\.?\s?/, '').replace(/\s+/g, '');
        var near = findAct(t.data.slice(0, m.index)) || findAct(t.data);
        if (near) S.lastAct = near;
        var key = resolveKey(numOnly, act || near, ctx && ctx.tab);
        if (!key) continue;
        hit = true;
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(t.data.slice(last, m.index)));
        var sp = el('span', 'sref', esc(m[0]));
        srefKey(sp, key);
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (hit) {
        frag.appendChild(document.createTextNode(t.data.slice(last)));
        t.parentNode.replaceChild(frag, t);
      }
    });
  }
  return tpl.innerHTML;
}
function srefKey(sp, key) { sp.dataset.k = key; sp.setAttribute('role', 'button'); }

/* ------------------------------------------------------------------ read view */
function Roman(s) {
  var m = String(strip(s) || '').match(/^([IVX]+)\./);
  return m ? m[1] : '';
}
function renderRead() {
  var d = S.data, v = $('#view');
  var hadChip = !!$('.resume');
  S.posLock = true;
  v.innerHTML = '';
  var wrap = el('div', 'wrap');
  v.appendChild(wrap);
  var toc = $('#toc');
  toc.innerHTML = '';
  $('#crumb').textContent = d.s.length + '장';

  if (d.tab === 'tab0') {
    var ihero = el('div', 'sqe-intro-hero');
    ihero.innerHTML = '<img class="sih-pal" src="c-d-orig.png" alt="ㄷ 피클 캐릭터">' +
      '<div class="sih-eye"><span class="dot"></span>00 · 개관</div>' +
      '<h2>SQE1 스튜디오</h2>' +
      '<p>Solicitors Qualifying Examination 1 · FLK1 &amp; FLK2</p>';
    wrap.appendChild(ihero);
  }
  if (d.s.length > 1) {
    var hero = el('div', 'toc-hero');
    var HT = TABMAP[d.tab] || { n: d.tab, e: '', f: 0 };
    var nm = [d.s.length + '장'];
    if (HT.lines) nm.push(num(HT.lines) + '줄');
    var ncards = (S.meta && S.meta.cards && S.meta.cards[d.tab]) || 0;
    var bar = el('button', 'toc-bar');
    bar.setAttribute('aria-expanded', 'false');
    bar.innerHTML = '<span class="toc-pal" aria-hidden="true">' + mascot(palFor(+(d.tab.replace('tab', '') || 0)), {}) + '</span>' +
      '<span class="lb">목차</span>' +
      '<span class="pchip">' + d.s.length + '장</span>' +
      (HT.lines ? '<span class="ms">' + num(HT.lines) + '줄</span>' : '') +
      '<span class="cv" aria-hidden="true">▾</span>';
    hero.appendChild(bar);

    var body = el('div', 'toc-body'), inner = el('div', 'toc-in');
    var hm = [d.s.length + '장'];
    if (ncards) hm.push(num(ncards) + ' 쟁점 카드');
    inner.innerHTML = '<div class="toc-cover"><div class="toc-mascot">' +
      mascot(palFor(+(d.tab.replace('tab', '') || 0)), { happy: 1 }) + '</div>' +
      '<div class="toc-cover-tx"><div class="toc-hero-t">' + esc(HT.n) + '</div>' +
      '<div class="toc-hero-s">' + esc(HT.e || '') + '</div>' +
      '<div class="toc-hero-meta">' + hm.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') +
      '</div></div></div>';
    var hlist = el('div', 'toc-hero-list');
    d.s.forEach(function (sec) {
      var th = (S.lang === 'ko' ? (sec.t || sec.te) : (sec.te || sec.t)) || '';
      var tp = titleParts(th);
      var b = el('button', 'toc-pill');
      b.innerHTML = (tp.n ? '<span class="n">' + esc(tp.n) + '</span>' : '') + '<span>' + esc(tp.t) + '</span>';
      b.onclick = function () {
        hero.classList.remove('open');
        bar.setAttribute('aria-expanded', 'false');
        var target = $('#sec-' + sec.id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        hideResume();
      };
      hlist.appendChild(b);
    });
    inner.appendChild(hlist);
    var acts = el('div', 'toc-acts');
    acts.innerHTML = '<button class="toc-act" data-a="pod">🎧 이 과목 팟캐스트</button>' +
      '<button class="toc-act" data-a="cheat">▦ 숫자·기한 치트시트</button>';
    acts.querySelector('[data-a="pod"]').onclick = function (e) { e.stopPropagation(); openPods(d.tab); };
    acts.querySelector('[data-a="cheat"]').onclick = function (e) { e.stopPropagation(); openCheat(); };
    inner.appendChild(acts);
    body.appendChild(inner);
    hero.appendChild(body);
    bar.onclick = function () {
      var on = hero.classList.toggle('open');
      bar.setAttribute('aria-expanded', on ? 'true' : 'false');
    };
    wrap.appendChild(hero);
  }

  var rt = S.resumeTab; S.resumeTab = null;
  if (rt === d.tab || (hadChip && S._chipTab === d.tab)) appendResume(wrap, d);

  d.s.forEach(function (sec, si) {
    var secEl = el('section', 'sec');
    secEl.id = 'sec-' + sec.id;
    secEl.dataset.sec = sec.id;
    var tHtml = (S.lang === 'ko' ? (sec.t || sec.te) : (sec.te || sec.t)) || '';
    var tpar = titleParts(tHtml);
    secEl.dataset.title = tpar.t;
    var ids = collectIds(sec.b);
    var act = secAct(d, ids);
    var h = el('h2', 'st');
    h.innerHTML = (tpar.n ? '<span class="n">' + esc(tpar.n) + '.</span>' : '') + '<span class="tx">' +
      decorate(tHtml, { act: act, tab: d.tab }) + '</span>';
    if (tpar.n) h.querySelector('.tx').innerHTML = h.querySelector('.tx').innerHTML.replace(new RegExp('^' + tpar.n + '\\.\\s*'), '');
    if (sec.id === 'nums') {
      /* 숫자·기한 모음은 기본 접힘 — 본문 진도감을 살린다 */
      var nb = numsBlocks(secEl, sec.b, act, ids.length);
      secEl.appendChild(nb[0]);
      secEl.appendChild(nb[1]);
    } else {
      secEl.appendChild(h);
      renderBlocks(secEl, sec.b, act);
    }
    var nq = secQCount(d.tab, tpar.n);
    if (nq) {
      var sq = el('button', 'secquiz');
      sq.innerHTML = '⚡ 이 구역 문제 <b>' + num(nq) + '</b>개 풀기<span class="arw" aria-hidden="true">→</span>';
      sq.onclick = function () { startSecQuiz(d.tab, tpar.n, tpar.t); };
      secEl.appendChild(sq);
    }
    wrap.appendChild(secEl);

    var a = el('a', 'toc-row');
    a.href = '#sec-' + sec.id;
    a.title = tpar.t;
    a.dataset.go = sec.id;
    /* 장별 메타 — 글자 수로 읽기 시간, 표·절 개수 */
    var mch = 0;
    ids.forEach(function (id) { var L = d.ln[id]; if (L) mch += strip(L.k || L.e || '').length; });
    var mtbl = 0, mhs = 0;
    (function walk(bs) {
      (bs || []).forEach(function (b) {
        if (b.t === 'tbl') mtbl++;
        else if (b.t === 'h') { if (b.v === 3) mhs++; }
        else if (b.t === 'box' || b.t === 'det') walk(b.b);
      });
    })(sec.b);
    var mmins = Math.max(1, Math.round(mch / 650));
    var mpart = [];
    if (mtbl) mpart.push('표 ' + mtbl);
    if (mhs) mpart.push('절 ' + mhs);
    mpart.push(mmins + '분');
    a.dataset.mins = String(mmins);
    a.innerHTML = '<span class="tr"><span class="tn">' + esc(tpar.n || '') + '</span>' +
      '<span class="tt">' + esc(tpar.t) + '</span><span class="ts"></span></span>' +
      '<span class="tm">' + esc(mpart.join(' · ')) + '</span>';
    a.onclick = function (e) { e.preventDefault(); secEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); closeDrawer(); };
    toc.appendChild(a);
    $$('h3.sh', secEl).forEach(function (hh) {
      var HL = S.data.ln[hh.dataset.bid];
      var hsrc = HL ? (HL[S.lang === 'ko' ? 'k' : 'e'] || HL.e || HL.k) : hh.innerHTML;
      var t2 = el('a', 'tocsub', esc(plainTitle(hsrc)).slice(0, 64));
      t2.href = '#';
      t2.onclick = function (e) { e.preventDefault(); hh.scrollIntoView({ behavior: 'smooth', block: 'start' }); closeDrawer(); };
      toc.appendChild(t2);
    });
  });
  observeSections();
  paintTocState();
  paintModes();
  updateMini();
  paintGame();
  paintReadHl();
  applyMoves();
  pruneEmptyLists(v);
  trackLines();
  setTimeout(function () { S.posLock = false; }, 420);
}
/* ── 과목별 이어 읽기 위치 기억 ─────────────────────────── */
var PKEY = 'sqe1.pos';
function posAll() {
  try {
    var o = JSON.parse(localStorage.getItem(PKEY) || '{}');
    return (o && typeof o === 'object') ? o : {};
  } catch (e) { return {}; }
}
function posSave() {
  if (S.posLock || S.mode !== 'read' || !S.data || S.tab === 'tab15' || S.editing) return;
  var y = Math.round(window.scrollY || 0);
  // 이어 읽기 칩이 떠 있는 동안은 위치를 덮어쓰지 않는다
  if ($('.resume')) {
    // 새로고침 직후 브라우저가 스크롤을 되돌리는 동안은 칩을 유지한다
    if (Date.now() - (S._chipAt || 0) < 700) { S._chipY = y; return; }
    if (Math.abs(y - (S._chipY || 0)) < 160) return;
    hideResume();
  }
  var id = '';
  try {
    var els = document.elementsFromPoint ? document.elementsFromPoint(Math.round(window.innerWidth / 2), 104) : [];
    for (var i = 0; i < els.length; i++) {
      var b = els[i].closest ? els[i].closest('[data-bid]') : null;
      if (b && b.dataset.bid) { id = b.dataset.bid; break; }
    }
  } catch (e) {}
  var all = posAll();
  all[S.tab] = { y: y, id: id, sec: S.sec || '', t: Date.now() };
  try { localStorage.setItem(PKEY, JSON.stringify(all)); } catch (e) {}
  syncTouch('@pos', 6000);                        // ☁️ 읽은 위치도 다른 기기와 맞춘다
  if (y > 200) hideResume();
}
function hideResume() {
  $$('.resume').forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
  S._chipTab = null;
}
function smoothTo(y) {
  var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight - 6);
  var top = Math.min(Math.max(0, y), max);
  try { window.scrollTo({ top: top, behavior: 'smooth' }); }
  catch (e) { window.scrollTo(0, top); }
}
function appendResume(host, d) {
  var p = posAll()[d.tab];
  if (!p || !(p.y > 200)) return;
  var secTitle = '';
  if (p.sec) {
    var sec = (d.s || []).filter(function (x) { return x.id === p.sec; })[0];
    if (sec) {
      var tp = titleParts((S.lang === 'ko' ? (sec.t || sec.te) : (sec.te || sec.t)) || '');
      secTitle = tp.n ? tp.n + '. ' + tp.t : tp.t;
    }
  }
  var box = el('div', 'resume');
  S._chipY = Math.round(window.scrollY || 0);
  S._chipAt = Date.now();
  S._chipTab = d.tab;
  var go = el('button', 'rj', '<span class="pn" aria-hidden="true">📍</span>이어 읽기' +
    (secTitle ? ' <i>' + esc(secTitle) + '</i>' : ''));
  go.onclick = function () { hideResume(); smoothTo(p.y); toast('저장된 위치로 이동했어요'); };
  var x = el('button', 'rx', '✕');
  x.setAttribute('aria-label', '이어 읽기 닫기');
  x.onclick = hideResume;
  box.appendChild(go); box.appendChild(x);
  host.appendChild(box);
}

/* ── 장(구역)별 문제 연결 ──────────────────────────────── */
function qRoman(q) {
  var m = String((q && q.ol) || '').match(/(?:^|›\s*)([IVX]+)(?=[.\s]|$)/);
  return m ? m[1] : '';
}
function secQCount(tab, roman) {
  var m = S.secq && S.secq[tab];
  if (!m || !roman) return 0;
  return m[roman] || 0;
}
function startSecQuiz(tab, roman, title) {
  S.secFilter = { tab: tab, roman: roman, name: title || '' };
  S.filter = tab; S.cardFilter = ''; S.order = 'todo'; S.hardOnly = false; S.flagOnly = false; S.reviewOnly = false;
  S.tab = tab;
  localStorage.setItem('sqe1.tab', tab);
  if (TABMAP[tab]) $('#subjName').textContent = TABMAP[tab].n;
  hideResume();
  setMode('drill');
  window.scrollTo(0, 0);
}

function collectIds(blocks) {
  var out = [];
  (function walk(bs) {
    (bs || []).forEach(function (b) {
      if (b.l) out.push(b.l);
      if (b.t === 'ul') (b.n || []).forEach(function (it) {
        out.push(it.l);
        (it.k || []).forEach(function (grp) { walk([{ t: 'ul', n: grp }]); });
      });
      if (b.t === 'tbl') (b.h || []).concat(b.r || []).forEach(function (row) {
        row.forEach(function (c) { walk(c.b); });
      });
      if (b.b) walk(b.b);
    });
  })(blocks);
  return out;
}
function secAct(d, ids) {
  if (!S.stat) return null;
  var txt = ids.map(function (id) { var L = d.ln[id]; return L ? strip(L.e) + ' ' + strip(L.k) : ''; }).join(' ');
  var hits = {}, best = null, bn = 0;
  actList().forEach(function (x) {
    var c = txt.split(x.n).length - 1;
    if (c > 1) hits[x.k] = (hits[x.k] || 0) + c;
  });
  Object.keys(hits).forEach(function (k) {
    if (!(S.stat.s && hasSummary(k))) return;
    if (hits[k] > bn) { bn = hits[k]; best = k; }
  });
  return best || prefAct(d.tab);
}
function hasSummary(act) {
  var s = (S.stat && S.stat.s) || {};
  var hit = false;
  for (var k in s) { if (k.indexOf(act + '-') === 0) { hit = true; break; } }
  return hit;
}

function renderBlocks(host, blocks, act) {
  (blocks || []).forEach(function (b) {
    var n;
    if (b.t === 'h') {
      if (b.l && S.mine.del && S.mine.del[b.l]) return;
      n = el('h' + (b.v === 4 ? '4' : '3'), 'sh');
      line(n, b.l, act);
      headNum(n);
      host.appendChild(n);
      insertAdds(n);
    } else if (b.t === 'p') {
      if (b.l && S.mine.del && S.mine.del[b.l]) return;
      n = el('p', 'ln');
      line(n, b.l, act);
      host.appendChild(n);
      insertAdds(n);
    } else if (b.t === 'hr') {
      host.appendChild(el('hr', 'rule'));
    } else if (b.t === 'box') {
      var box = el('div', 'box');
      renderBlocks(box, b.b, act);
      host.appendChild(box);
    } else if (b.t === 'det') {
      var det = el('details', 'det');
      det.appendChild(el('summary', '', esc(b.s || '펼치기')));
      var inner = el('div', '');
      renderBlocks(inner, b.b, act);
      det.appendChild(inner);
      host.appendChild(det);
    } else if (b.t === 'tbl') {
      var w = el('div', 'tblwrap'), tb = el('table', 'tbl');
      var heads = [];
      if (b.h && b.h.length) {
        tb.classList.add('has-h');
        var thead = el('thead'), tr = el('tr');
        b.h[0].forEach(function (c) {
          var th = el('th'); renderBlocks(th, c.b, act); tr.appendChild(th);
          heads.push(strip(th.textContent).slice(0, 18));
        });
        thead.appendChild(tr); tb.appendChild(thead);
      }
      var tbody = el('tbody');
      (b.r || []).forEach(function (row) {
        var tr = el('tr');
        row.forEach(function (c, ci) {
          var td = el('td');
          if (heads[ci]) td.dataset.label = heads[ci];
          renderBlocks(td, c.b, act); tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      tb.appendChild(tbody); w.appendChild(tb); host.appendChild(w);
    } else if (b.t === 'ul' || b.t === 'ol') {
      var list = el(b.t === 'ol' ? 'ol' : 'ul', 'lst');
      renderItems(list, b.n, b.o, act);
      host.appendChild(list);
    }
  });
}
function renderItems(list, items, os, act) {
  (items || []).forEach(function (it, i) {
    if (it.l && S.mine.del && S.mine.del[it.l]) return;   /* 사용자가 지운 줄 */
    var li = el('li', '');
    line(li, it.l, act);
    if (it.k) {
      it.k.forEach(function (grp, gi) {
        if (!grp || !grp.length) return;
        var o = it.o && it.o[gi];
        var sub = el(o ? 'ol' : 'ul', 'lst');
        renderItems(sub, grp, it.o, act);
        li.appendChild(sub);
      });
    }
    list.appendChild(li);
    insertAdds(li);
  });
}

/* a line lives inside a block element; the editable core is the inner span */
function line(node, id, act) {
  var L = S.data && S.data.ln[id];
  node.dataset.bid = id;
  if (!L) { node.appendChild(el('span', 'lt')); return; }
  var sp = el('span', 'lt');
  sp.dataset.id = id;
  var html = L[S.lang === 'ko' ? 'k' : 'e'];
  if (!html) html = L[S.lang === 'ko' ? 'e' : 'k'];
  var ed = S.mine.ed[id];
  if (ed) html = ed;
  sp.innerHTML = decorate(html, { act: act, tab: S.tab });
  node.appendChild(sp);
  var ind = S.mine.ind[id] || 0;
  if (ind) { node.style.marginLeft = (ind * 22) + 'px'; node.dataset.ind = String(ind); }
  var mn = S.mine.mn[id];
  if (mn) node.appendChild(el('span', 'mn', esc(mn))).dataset.mn = id;
  if (ed) {
    var em = el('span', 'edmark', '수정됨');
    em.setAttribute('aria-hidden', 'true');
    node.appendChild(em);
  }
}
/* 제목 앞 "A." · "1." 을 작은 핑크 배지로 (화면 표시용 — 저장 데이터는 그대로) */
function headNum(node) {
  var lt = node.querySelector('.lt');
  if (!lt) return;
  var tw = document.createTreeWalker(lt, NodeFilter.SHOW_TEXT, null);
  var t = tw.nextNode();
  if (!t) return;
  var m = t.data.match(/^\s*([A-Z]|\d{1,2})\.\s+/);
  if (!m) return;
  var sp = document.createElement('span');
  sp.className = 'hn';
  sp.textContent = m[1] + '.';
  t.data = t.data.slice(m[0].length);
  lt.insertBefore(sp, t);
}
function insertAdds(node) {
  var id = node.dataset.bid, adds = S.mine.add && S.mine.add[id];
  if (!adds || !adds.length) return;
  var last = node;
  adds.forEach(function (a) {
    if (!a || !a.i) return;
    var sib = buildAddSibling(node, a, id);
    last.parentNode.insertBefore(sib, last.nextSibling);
    last = sib;
  });
}

/* ------------------------------------------------------------------ sheet */
function openSheet(title, html) {
  $('#sheetTitle').innerHTML = title;
  $('#sheetBody').innerHTML = html;
  $('#sheet').hidden = false;
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet').classList.remove('memo-sheet'); if (typeof paintTopTools === 'function') paintTopTools(); }
$('#sheetClose').onclick = closeSheet;
$('#sheet .sheet-bg').onclick = closeSheet;

function showGloss(idx) {
  var row = S.gloss && S.gloss.g[idx];
  if (!row) return;
  var lines = String(row[1] || '').split('\n');
  var first = lines[0] || '';
  var m = first.match(/^([^:：]{1,80})[:：]\s*(.+)$/);
  var html = '';
  if (m) {
    html += '<div class="term g-head">' + esc(m[1].trim()) + '</div>';
    html += '<p class="def g-lead">' + esc(m[2].trim()) + '</p>';
  } else {
    html += '<p class="def g-lead">' + esc(first) + '</p>';
  }
  var rest = lines.slice(1).filter(function (x) { return x.trim(); });
  if (rest.length) html += '<ol class="g-list">' + rest.map(function (x) { return '<li>' + esc(x.replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '')) + '</li>'; }).join('') + '</ol>';
  openSheet('<span class="g-badge">📖 용어 풀이</span>', html);
}
function showStatute(key, shown) {
  var e = statEntry(key);
  if (!e) return;
  var html = '<div class="act">' + esc(e.act) + (e.s ? ' s.' + esc(e.s) : '') + '</div>';
  if (e.t) html += '<div class="term">' + esc(e.t) + '</div>';
  if (e.x) html += '<p class="def" style="font-size:12px;color:var(--faint)">' + esc(e.x) + '</p>';
  html += '<h5>한국어 풀이</h5><p class="def">' + esc(e.ko || '요지가 아직 없어요.') + '</p>';
  openSheet(esc(shown || key), html);
}

/* ------------------------------------------------------------------ taps */
document.addEventListener('click', function (ev) {
  var sr = ev.target.closest && ev.target.closest('.sref');
  if (sr && sr.dataset.k) { ev.preventDefault(); ev.stopPropagation(); showStatute(sr.dataset.k, sr.textContent); return; }
  var g = ev.target.closest && ev.target.closest('.gt');
  if (g && g.dataset.g != null) { ev.preventDefault(); showGloss(+g.dataset.g); return; }
  var mn = ev.target.closest && ev.target.closest('.mn');
  if (mn && S.mode === 'read' && (S.editing || !mn.classList.contains('mn-inline'))) {
    ev.preventDefault();
    var blk = mn.closest('[data-bid]');
    var id = mn.dataset.mn || (blk ? blk.dataset.bid : '');
    if (S.editing) editMemo(id, mn.dataset.mn ? null : mn);
    else showMemoPopup(mn, id);
    return;
  }
  if (S.mode !== 'read' || !S.editing) return;
  var lt = ev.target.closest && ev.target.closest('.lt');
  if (!lt || ev.target.closest('.sref')) return;
  startEdit(lt);
});

/* ------------------------------------------------------------------ edit mode */
/* 2026-12-11 · 노션식 줄 편집 업그레이드
   Enter → 커서 자리에서 줄 나누기(줄 끝이면 새 불릿) · 줄 머리 Backspace → 윗줄과 병합/빈 줄 삭제
   편집 바 → ↑ ↓ 순서 이동 · 줄 삭제 · 원본 복원 · 드래그 위 플로팅 서식 바 · PC 단축키
   바뀐 내용은 S.mine(ed/add/ind/del/mv)에 남아 새로고침·다른 기기에서도 이어진다. */
var MINE_BUCKETS = { ed: 0, mn: 0, ind: 0, add: 1, del: 0, mv: 0 };
var LID_SEQ = 0;

function newLineId() {
  LID_SEQ++;
  return 'x' + Date.now().toString(36) + LID_SEQ.toString(36);
}
function lineBlockOf(node) { return (node && node.closest) ? node.closest('[data-bid]') : null; }
function lineBlockById(id) {
  if (!id) return null;
  var sp = $('.lt[data-id="' + id + '"]');
  return sp ? sp.closest('[data-bid]') : null;
}
function isAddBlock(b) { return !!(b && b.dataset && b.dataset.added === '1'); }
function addParentIdOf(block) {
  if (!isAddBlock(block)) return '';
  if (block.dataset.padd) return block.dataset.padd;
  var p = block.previousElementSibling;
  while (p && p.dataset && p.dataset.added === '1') p = p.previousElementSibling;
  return (p && p.dataset && p.dataset.bid) ? p.dataset.bid : '';
}
function addEntryOf(block) {
  var pid = addParentIdOf(block), id = block.dataset.bid;
  var list = (S.mine.add && S.mine.add[pid]) || [];
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].i === id) return { pid: pid, list: list, idx: i, e: list[i] };
  return null;
}
function saveAdds(pid, list) {
  if (!pid) return;
  if (list && list.length) { S.mine.add[pid] = list; save('add:' + pid, JSON.stringify(list)); }
  else { delete S.mine.add[pid]; save('add:' + pid, null); }
}
function sibBlock(block, dir) {
  var n = dir < 0 ? block.previousElementSibling : block.nextElementSibling;
  while (n && !(n.dataset && n.dataset.bid)) n = dir < 0 ? n.previousElementSibling : n.nextElementSibling;
  return n || null;
}
/* 화면 장식(절 번호·메모·각주·형광펜)을 걷어내고 저장할 html만 남긴다 */
function cleanDeep(c) {
  $$('.hn', c).forEach(function (m) { m.remove(); });
  $$('mark.hmk', c).forEach(function (m) {
    var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m);
  });
  $$('.mn[data-mn]', c).forEach(function (m) { m.remove(); });
  $$('.edmark', c).forEach(function (m) { m.remove(); });
  $$('svg', c).forEach(function (m) { m.remove(); });
  $$('.sref', c).forEach(function (s) {
    var t = document.createTextNode(s.textContent);
    s.parentNode.replaceChild(t, s);
  });
  $$('.gt', c).forEach(function (s) { s.classList.remove('gt'); if (!s.getAttribute('class')) s.removeAttribute('class'); delete s.dataset.g; });
  c.normalize();
  return c.innerHTML.trim();
}
function stripDecor(node) {
  $$('.hn, .mn[data-mn], .edmark', node).forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); });
}
/* 사용자가 만든 줄 하나를 화면에 세운다 — insertAdds와 새 줄 만들기가 같은 모양을 쓴다 */
function buildAddSibling(block, entry, pid) {
  var tag = block.tagName === 'LI' ? 'li' : (block.tagName === 'P' ? 'p' : null);
  var sib = el(tag || 'p', tag === 'li' ? 'ln-extra' : 'ln ln-extra');
  var sp = el('span', 'lt');
  sp.dataset.id = entry.i;
  sp.innerHTML = decorate(S.mine.ed[entry.i] || entry.h || '', {});
  sib.appendChild(sp);
  sib.dataset.bid = entry.i;
  sib.dataset.added = '1';
  sib.dataset.padd = pid || '';
  var ind = S.mine.ind[entry.i] || 0;
  if (ind) { sib.style.marginLeft = (ind * 22) + 'px'; sib.dataset.ind = String(ind); }
  return sib;
}
/* ── 되돌리기용 스냅숏: 편집에 관계된 버킷만 담는다 ─────────────────── */
function mineSnap() {
  var o = {};
  Object.keys(MINE_BUCKETS).forEach(function (k) { o[k] = S.mine[k] || {}; });
  return JSON.stringify(o);
}
function mineValStr(p, v) {
  if (v == null) return null;
  return MINE_BUCKETS[p] ? JSON.stringify(v) : String(v);
}
function mineRestore(snapStr) {
  var b; try { b = JSON.parse(snapStr); } catch (e) { return false; }
  Object.keys(MINE_BUCKETS).forEach(function (p) {
    var cur = S.mine[p] || {}, nxt = b[p] || {}, all = {};
    Object.keys(cur).forEach(function (k) { all[k] = 1; });
    Object.keys(nxt).forEach(function (k) { all[k] = 1; });
    Object.keys(all).forEach(function (k) {
      var cv = mineValStr(p, cur[k]), nv = mineValStr(p, nxt[k]);
      if (cv === nv) return;
      if (nxt[k] == null) delete S.mine[p][k]; else S.mine[p][k] = nxt[k];
      save(p + ':' + k, nv);
    });
  });
  return true;
}
function snapMine(id, off) {
  S.hist.push({
    t: 'snap', s: mineSnap(),
    id: id || (S.sel ? S.sel.dataset.id : ''),
    off: (off == null ? caretOffsetIn(S.sel) : off)
  });
  if (S.hist.length > 80) S.hist.shift();
  S.redoStack.length = 0;
}

/* ── 편집 중 스크롤 지킴이 ─────────────────────────────────
   편집모드를 여닫거나 줄에 포커스를 줄 때 브라우저(iOS)가 보던 자리를
   위로 튀게 하는 일이 있어, 누르기 전 위치를 기억해 되돌린다.       */
var ZOOMZ = function () { return parseFloat(document.documentElement.style.zoom) || 1; };
function keepScroll(fn, y0) {
  var y = (typeof y0 === 'number') ? y0 : (window.scrollY || 0);
  var moved = false;
  var cancel = function () { moved = true; };
  try {
    ['touchstart', 'wheel', 'mousedown'].forEach(function (k) {
      window.addEventListener(k, cancel, { once: true, passive: true });
    });
  } catch (e) {}
  if (fn) { try { fn(); } catch (e) {} }
  var vh0 = window.innerHeight || 0;
  var go = function () {
    if (moved) return;
    // 소프트 키보드가 올라와 화면이 줄어드는 중이면 손대지 않는다
    if (vh0 && Math.abs((window.innerHeight || 0) - vh0) > 60) return;
    if (Math.abs((window.scrollY || 0) - y) > 2) {
      try { window.scrollTo(0, y); } catch (e) {}
    }
  };
  requestAnimationFrame(go);
  setTimeout(go, 70);
  setTimeout(go, 260);
  return y;
}
function focusNoScroll(node) {
  if (!node) return;
  try { node.focus({ preventScroll: true }); }
  catch (e) {
    var y = window.scrollY || 0;
    try { node.focus(); } catch (e2) {}
    if (Math.abs((window.scrollY || 0) - y) > 2) { try { window.scrollTo(0, y); } catch (e3) {} }
  }
}
/* 화면 밖으로 밀린 줄만 부드럽게 보이게 한다 (이미 보이면 손대지 않는다) */
function revealLine(el) {
  if (!el) return;
  var z = ZOOMZ() || 1;
  var b = el.getBoundingClientRect();
  var top = b.top / z, bot = b.bottom / z;
  var vh = window.innerHeight || 800;
  if (top < 74 || bot > vh - 96) {
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
  }
}

function enterEdit(opts) {
  var y = window.scrollY || 0;
  S.editing = true;
  document.body.classList.add('editing');
  hideSelFabs();
  showBar('select');
  if (!(opts && opts.quiet)) toast('고칠 줄을 누르세요');
  keepScroll(null, y);
}
function exitEdit() {
  var y = window.scrollY || 0;
  if (S.sel) saveLine(S.sel);
  pruneEmptyAdds();
  S.editing = false;
  S._selRange = null;
  hideFmtFab();
  document.body.classList.remove('editing');
  $$('[contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); });
  $$('.pick').forEach(function (n) { n.classList.remove('pick'); });
  S.sel = null;
  hideBar();
  flush();
  keepScroll(function () { renderRead(); }, y);
  updateMini();
}
/* 비어 있는 채로 남은 '추가한 줄'은 나갈 때 걷어낸다 */
function pruneEmptyAdds() {
  var dirty = false;
  Object.keys(S.mine.add || {}).forEach(function (pid) {
    var list = S.mine.add[pid] || [], keep = [];
    list.forEach(function (e) {
      if (!e || !e.i) return;
      var t = String(e.h || '').replace(/<br\s*\/?>/gi, '').replace(/&nbsp;/g, ' ')
        .replace(/<[^>]+>/g, '').trim();
      if (t) keep.push(e);
      else { delete S.mine.ed[e.i]; save('ed:' + e.i, null); dirty = true; }
    });
    if (keep.length !== list.length) { saveAdds(pid, keep); dirty = true; }
  });
  return dirty;
}
function startEdit(span) {
  if (!span) return;
  var y0 = window.scrollY || 0;
  if (S.sel === span) {
    if (span.getAttribute('contenteditable') !== 'true') span.setAttribute('contenteditable', 'true');
    focusNoScroll(span);
    hideFmtFab();
    keepScroll(null, y0);
    return;
  }
  if (S.sel && S.sel !== span) saveLine(S.sel);
  S.sel = span;
  S._selRange = null;
  $$('.pick').forEach(function (x) { x.classList.remove('pick'); });
  span.classList.add('pick');
  span.setAttribute('contenteditable', 'true');
  focusNoScroll(span);
  var selNow = getSelection();
  if (!selNow || selNow.isCollapsed) {
    try {
      var r = document.createRange();
      r.selectNodeContents(span);
      r.collapse(true);
      selNow.removeAllRanges();
      selNow.addRange(r);
    } catch (e) {}
  }
  hideFmtFab();
  showBar('edit');
  keepScroll(null, y0);
}
function hideFmtFab() {
  var bar = $('#fmtFab');
  if (bar && !bar.hidden) bar.hidden = true;
}
function showBar(kind) {
  var bar = $('#bar'), tools = $('#barTools'), hint = $('#barHint');
  if (!bar || !tools) return;
  bar.hidden = false;
  document.body.classList.add('baron');
  tools.innerHTML = '';
  if (kind === 'select') {
    hint.innerHTML = '<span class="bh-id"><b>편집</b> — 고칠 줄을 누르세요</span>' +
      '<span class="bh-tip">Enter 새 줄 · Backspace 합치기</span>';
    hint.appendChild(barDone('편집완료'));
    var done = btn('편집 끝', function () { exitEdit(); });
    done.className = 'grow';
    tools.appendChild(done);
    return;
  }
  var id = S.sel ? S.sel.dataset.id : '';
  var edited = !!(S.sel && S.mine.ed[id]);
  hint.innerHTML = '<span class="bh-id"><b>' + esc(id) + '</b>' + (edited ? ' · 수정됨' : '') + '</span>' +
    '<span class="bh-tip">Ctrl+B 굵게 · Ctrl+H 강조 · Tab 들여쓰기</span>';
  hint.appendChild(barDone('편집완료'));
  tools.appendChild(btn('B', function () { fmt('b'); }, '굵게 (Ctrl+B)'));
  tools.appendChild(btn('강조', function () { fmt('hl'); }, '핵심어 강조 (Ctrl+H)'));
  tools.appendChild(btn('함정', function () { fmt('kw'); }, '함정·부정 표시'));
  tools.appendChild(btn('x²', function () { fmt('eg'); }, '영문 병기'));
  tools.appendChild(sep());
  tools.appendChild(btn('△', function () { insertSym('△ '); }, '세모 표시 넣기'));
  tools.appendChild(btn('①', function () { insertCircled(); }, '원문자(①②③…) 넣기'));
  tools.appendChild(sep());
  tools.appendChild(btn('→', function () { indent(1); }, '하위 불릿 (Tab)'));
  tools.appendChild(btn('←', function () { indent(-1); }, '상위 불릿 (Shift+Tab)'));
  tools.appendChild(sep());
  tools.appendChild(btn('메모', function () { editMemo(id); }, '여백 메모'));
  tools.appendChild(btn('선택 삭제', function () { deleteSelection(); }, '드래그한 부분 지우기'));
  tools.appendChild(btn('줄 나누기', function () { enterLine(); }, '커서 자리에서 줄 나누기 (Enter)'));
  tools.appendChild(sep());
  tools.appendChild(btn('↑', function () { moveLine(-1); }, '이 줄을 위로'));
  tools.appendChild(btn('↓', function () { moveLine(1); }, '이 줄을 아래로'));
  tools.appendChild(btn('줄 삭제', function () { deleteLine(); }, '이 줄 지우기'));
  var rb = btn('원본 복원', function () { restoreLine(); }, '이 줄을 원래 문장으로 되돌리기');
  rb.className = 'restore' + (edited ? ' on' : '');
  rb.disabled = !edited;
  tools.appendChild(rb);
  tools.appendChild(sep());
  tools.appendChild(btn('↶', function () { undo(); }, '되돌리기 (Ctrl+Z)'));
  tools.appendChild(btn('↷', function () { redo(); }, '재실행 (Ctrl+Shift+Z)'));
}
/* 편집완료 — 툴바를 옆으로 밀지 않아도 항상 보이는 자리에 둔다 */
function barDone(label) {
  var b = el('button', 'bh-done', label);
  b.type = 'button';
  b.title = '편집을 끝내고 저장합니다 (Esc)';
  b.setAttribute('aria-label', '편집완료');
  b.addEventListener('mousedown', function (e) { e.preventDefault(); });
  b.onclick = function (e) {
    e.preventDefault(); e.stopPropagation();
    if (S.sel) saveLine(S.sel);
    exitEdit();
  };
  return b;
}
function btn(label, fn, title) {
  var b = el('button', '', label);
  if (title) b.title = title;
  b.addEventListener('mousedown', function (e) { e.preventDefault(); });
  b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); fn(); };
  return b;
}
function sep() { return el('span', 'sepv'); }
function hideBar() { $('#bar').hidden = true; document.body.classList.remove('baron'); }
function paintRestoreBtn() {
  var b = $('#barTools .restore');
  if (!b) return;
  var on = !!(S.sel && S.mine.ed[S.sel.dataset.id]);
  b.disabled = !on;
  b.className = 'restore' + (on ? ' on' : '');
}

function snap() {
  if (!S.sel) return;
  S.hist.push({ t: 'html', id: S.sel.dataset.id, html: S.sel.innerHTML, off: caretOffsetIn(S.sel) });
  if (S.hist.length > 80) S.hist.shift();
  S.redoStack.length = 0;
}
/* ── 커서 위치(글자수) 읽기·놓기 — 되돌린 뒤에도 같은 자리에 ───────── */
function caretOffsetIn(root) {
  if (!root) return -1;
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) return -1;
  var r = sel.getRangeAt(0);
  if (!root.contains(r.startContainer)) return -1;
  try {
    var rr = document.createRange();
    rr.selectNodeContents(root);
    rr.setEnd(r.startContainer, r.startOffset);
    return rr.toString().length;
  } catch (e) { return -1; }
}
function setCaretOffset(root, off) {
  if (!root || off == null || off < 0) return false;
  try {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, left = off, target = null, toff = 0;
    while ((n = tw.nextNode())) {
      if (left <= n.data.length) { target = n; toff = left; break; }
      left -= n.data.length;
    }
    var r = document.createRange();
    if (target) r.setStart(target, toff);
    else { r.selectNodeContents(root); r.collapse(false); }
    r.collapse(true);
    var s = getSelection();
    s.removeAllRanges(); s.addRange(r);
    S._selRange = null;
    return true;
  } catch (e) { return false; }
}
function undo() {
  var h = S.hist.pop();
  if (!h) return toast('되돌릴 것이 없어요');
  if (h.t === 'snap') {
    S.redoStack.push({ t: 'snap', s: mineSnap(), id: h.id, off: caretOffsetIn(S.sel) });
    mineRestore(h.s);
    rerenderTo(h.id, h.off);
    toast('되돌렸어요');
    return;
  }
  var node0 = (S.sel && S.sel.dataset.id === h.id) ? S.sel : $('.lt[data-id="' + h.id + '"]');
  if (!node0) return toast('되돌릴 줄이 화면에 없어요');
  S.redoStack.push({ t: 'html', id: h.id, html: node0.innerHTML, off: caretOffsetIn(node0) });
  node0.innerHTML = h.html;
  saveLine(node0);
  if (S.sel !== node0) { try { startEdit(node0); } catch (e) {} }
  setCaretOffset(node0, h.off);
  paintRestoreBtn();
  toast('되돌렸어요');
}
function redo() {
  var h = S.redoStack.pop();
  if (!h) return toast('다시 실행할 것이 없어요');
  if (h.t === 'snap') {
    S.hist.push({ t: 'snap', s: mineSnap(), id: h.id, off: caretOffsetIn(S.sel) });
    mineRestore(h.s);
    rerenderTo(h.id, h.off);
    return;
  }
  var node = (S.sel && S.sel.dataset.id === h.id) ? S.sel : $('.lt[data-id="' + h.id + '"]');
  if (!node) return;
  S.hist.push({ t: 'html', id: h.id, html: node.innerHTML, off: caretOffsetIn(node) });
  node.innerHTML = h.html;
  saveLine(node);
  setCaretOffset(node, h.off);
  paintRestoreBtn();
}
function rerenderTo(id, off) {
  rerender();
  if (!S.editing) return;
  if (id && focusLine(id, off)) return;
  S.sel = null;
  showBar('select');
  hideFmtFab();
}
function focusLine(id, off) {
  var block = lineBlockById(id);
  if (!block) return false;
  var sp = block.querySelector('.lt');
  if (!sp) return false;
  startEdit(sp);
  var sel = window.getSelection ? window.getSelection() : null;
  if (sel) {
    if (off != null && off >= 0) setCaretOffset(sp, off);
    else if (off === true || off == null || off < 0) {
      try {
        var r = document.createRange();
        r.selectNodeContents(sp);
        r.collapse(false);
        sel.removeAllRanges();
        sel.addRange(r);
      } catch (e) {}
    }
  }
  revealLine(sp);
  return true;
}

/* ── 선택 영역 (플로팅 바가 떠 있는 동안에도 살아 있게) ─────────────── */
function selRange() {
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) return null;
  var r = sel.getRangeAt(0);
  if (r.collapsed && S._selRange && S._selRange.startContainer && (!S.sel || S.sel.contains(S._selRange.startContainer))) {
    return S._selRange;
  }
  return r;
}
/* 선택이 다른 줄에 있어도 그 줄을 편집 대상으로 데려온다 (드래그 범위는 그대로) */
function adoptLine(span) {
  if (!span) return false;
  if (S.sel === span) { span.setAttribute('contenteditable', 'true'); return true; }
  if (S.sel) saveLine(S.sel);
  /* 지금 드래그해 둔 선택이 이 줄 안에 있으면 그것을 살린다 (낡은 기억보다 우선) */
  var live = null;
  try {
    var s0 = window.getSelection ? window.getSelection() : null;
    if (s0 && s0.rangeCount && !s0.isCollapsed) {
      var lr = s0.getRangeAt(0);
      if (span.contains(lr.startContainer)) live = lr.cloneRange();
    }
  } catch (e) {}
  var keep = live || S._selRange;
  S.sel = span;
  $$('.pick').forEach(function (x) { x.classList.remove('pick'); });
  span.classList.add('pick');
  span.setAttribute('contenteditable', 'true');
  focusNoScroll(span);
  if (keep) {
    try {
      var s = getSelection();
      s.removeAllRanges();
      s.addRange(keep);
      S._selRange = keep.cloneRange();
    } catch (e) {}
  }
  showBar('edit');
  return true;
}
/* ══ 서식 — "선택한 부분만" 정확히 바뀌게 ═════════════════════
   이 앱의 서식은 굵게 = <strong>, 파란 강조 = <strong class="hl">,
   강조인데 굵지 않을 때는 <span class="hl">로 표현한다.
   선택 구간을 extractContents로 뽑으면 걸친 strong은 경계에서 자동으로
   쪼개지므로, 그 조각만 바꿔 넣으면 앞뒤 글자는 그대로 남는다.      */
function classOf(el) {
  return el ? String(el.getAttribute('class') || '').replace(/\bgt\b/g, '').replace(/\s+/g, ' ').trim() : '';
}
function hasCls(el, c) { return !!(el && el.classList && el.classList.contains(c)); }
function fmtFmtEl(node, stop, wantSup) {
  var e = node && (node.nodeType === 3 ? node.parentElement : node);
  while (e && e !== stop && e !== document.body) {
    if (e.nodeType === 1) {
      if (e.tagName === 'STRONG') return e;
      if (e.tagName === 'SUP' && wantSup) return e;
      if (e.tagName === 'SPAN' && /(^|\s)(hl|kw|neg|lng)(\s|$)/.test(e.getAttribute('class') || '')) return e;
    }
    e = e.parentElement;
  }
  return null;
}
function coversRange(el, r) {
  /* el이 선택 구간을 품는가 — 위치 계산은 글자 오프셋으로 한다
     (Range.compareBoundaryPoints는 다른 깊이의 경계를 헷갈린다) */
  if (!el || !r || !S.sel) return false;
  var a = offIn(S.sel, r.startContainer, r.startOffset);
  var b = offIn(S.sel, r.endContainer, r.endOffset);
  if (a < 0 || b < 0) return false;
  var p = elSpan(S.sel, el);
  if (!p) return false;
  return a >= p.s && b <= p.e;
}
/* 선택이 엘리먼트의 내용 *전체*를 덮는가 (부분 선택과 구분) */
function selCoversEl(el, r) {
  if (!el || !r || !S.sel) return false;
  var a = offIn(S.sel, r.startContainer, r.startOffset);
  var b = offIn(S.sel, r.endContainer, r.endOffset);
  if (a < 0 || b < 0) return false;
  var p = elSpan(S.sel, el);
  if (!p) return false;
  return a <= p.s && b >= p.e;
}
function offIn(root, container, offset) {
  try {
    var rr = document.createRange();
    rr.selectNodeContents(root);
    rr.setEnd(container, offset);
    return rr.toString().length;
  } catch (e) { return -1; }
}
function elSpan(root, el) {
  if (!root || !el || !el.parentNode) return null;
  var idx = Array.prototype.indexOf.call(el.parentNode.childNodes, el);
  if (idx < 0) return null;
  var s = offIn(root, el.parentNode, idx);
  if (s < 0) return null;
  return { s: s, e: s + String(el.textContent || '').length };
}
function selFmtEl(r) {
  if (!r) return null;
  var c = fmtFmtEl(r.commonAncestorContainer, S.sel);
  if (c && c.tagName !== 'SUP' && coversRange(c, r)) return c;
  var a = fmtFmtEl(r.startContainer, S.sel);
  if (a && a.tagName !== 'SUP' && a.contains(r.endContainer) && coversRange(a, r)) return a;
  var b = fmtFmtEl(r.endContainer, S.sel);
  if (b && b.tagName !== 'SUP' && b.contains(r.startContainer) && coversRange(b, r)) return b;
  return null;
}
/* el을 (node, offset) 경계에서 앞/뒤 둘로 쪼갠다 — 굵은 글씨 일부만 서식을 바꿀 때 */
function splitElAtBoundary(el, node, offset) {
  if (!el || !el.parentNode) return null;
  var head = el.cloneNode(false), tail = el.cloneNode(false);
  try {
    var r1 = document.createRange();
    r1.setStart(el, 0);
    r1.setEnd(node, offset);
    head.appendChild(r1.extractContents());
    var r2 = document.createRange();
    r2.selectNodeContents(el);
    tail.appendChild(r2.extractContents());
  } catch (e) { return null; }
  var p = el.parentNode;
  p.insertBefore(head, el);
  p.insertBefore(tail, el);
  p.removeChild(el);
  return { head: head, tail: tail };
}
/* 글자 오프셋으로 커서 자리(텍스트 노드, 오프셋)를 찾는다 */
function caretAt(root, off) {
  if (!root || off < 0) return null;
  var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, left = off;
  while ((n = tw.nextNode())) {
    if (left <= n.data.length) return { node: n, offset: left };
    left -= n.data.length;
  }
  return null;
}
function isFmtEl(e) {
  if (!e || e.nodeType !== 1) return false;
  if (e.tagName === 'STRONG') return true;
  return e.tagName === 'SPAN' && /(^|\s)(hl|kw|neg|lng)(\s|$)/.test(e.getAttribute('class') || '');
}
/* 오프셋 자리에서 텍스트 노드와, 그를 감싼 서식 엘리먼트를 경계에서 자른다 */
function cutAtOffset(root, off) {
  var pos = caretAt(root, off);
  if (!pos) return null;
  var node = pos.node, o = pos.offset;
  if (node.nodeType === 3 && o > 0 && o < node.data.length) { node = node.splitText(o); o = 0; }
  for (var guard = 0; guard < 6; guard++) {
    var el = null;
    for (var e = (node.nodeType === 1 ? node : node.parentNode); e && e !== root; e = e.parentNode) {
      if (isFmtEl(e)) { el = e; break; }
    }
    if (!el) break;
    var p = elSpan(root, el);
    if (!p || !(off > p.s && off < p.e)) break;
    var parts = splitElAtBoundary(el, node, o);
    if (!parts) break;
    node = parts.tail; o = 0;
  }
  return { node: node, offset: o };
}
/* 선택 구간을 경계에서 잘라낸 새 Range — 선택한 부분만 따로 다룰 수 있게 */
/* 다 쓰고 빈 껍데기만 남은 서식 엘리먼트를 걷어낸다 */
function pruneEmptyFmt(root) {
  if (!root || !root.querySelectorAll) return;
  [].slice.call(root.querySelectorAll('strong, span.hl, span.kw, span.neg, span.lng')).forEach(function (e) {
    if (!e.parentNode) return;
    if (String(e.textContent || '').trim()) return;
    if (e.querySelector('sup, br, img')) return;
    e.remove();
  });
  try { root.normalize(); } catch (e) {}
}
function strongToSpan(node) {
  if (!node || !node.parentNode) return null;
  var cls = classOf(node);
  if (!cls) { unwrapNode(node); return null; }
  var sp = document.createElement('span');
  sp.className = cls;
  if (node.dataset && node.dataset.g != null) sp.setAttribute('data-g', node.dataset.g);
  while (node.firstChild) sp.appendChild(node.firstChild);
  node.parentNode.replaceChild(sp, node);
  return sp;
}
function spanToStrong(node) {
  if (!node || !node.parentNode) return null;
  var st = document.createElement('strong');
  var cls = classOf(node);
  if (cls) st.className = cls;
  if (node.dataset && node.dataset.g != null) st.setAttribute('data-g', node.dataset.g);
  while (node.firstChild) st.appendChild(node.firstChild);
  node.parentNode.replaceChild(st, node);
  return st;
}
function selectEl(el) {
  if (!el) return;
  try {
    var s = getSelection(), rr = document.createRange();
    rr.selectNodeContents(el);
    s.removeAllRanges(); s.addRange(rr);
    S._selRange = rr.cloneRange();
  } catch (e) {}
}
function selectNodes(a, b) {
  if (!a || !b) return;
  try {
    var s = getSelection(), rr = document.createRange();
    rr.setStartBefore(a); rr.setEndAfter(b);
    s.removeAllRanges(); s.addRange(rr);
    S._selRange = rr.cloneRange();
  } catch (e) {}
}
/* 커서만 있을 때는 커서가 놓인 낱말을 대상으로 삼는다 */
function wordRangeAt(r) {
  if (!r || !r.collapsed) return r;
  var n = r.startContainer;
  if (!n || n.nodeType !== 3) return r;
  var t = n.data, o = r.startOffset, a = o, b = o;
  var isW = function (ch) { return !!ch && /[0-9A-Za-z가-힣\u3181-\u318e_ㆍ]/.test(ch); };
  if (!isW(t[o]) && o > 0 && isW(t[o - 1])) { a = o - 1; b = o; }
  while (a > 0 && isW(t[a - 1])) a--;
  while (b < t.length && isW(t[b])) b++;
  if (a === b) return r;
  var rr = document.createRange();
  try { rr.setStart(n, a); rr.setEnd(n, b); } catch (e) { return r; }
  return rr;
}
/* [a,b) 글자 구간에 완전히 들어오는 줄(root)의 자식 노드들 — 경계는 cutAtOffset으로 미리 자른다 */
function selNodes(root, a, b) {
  var out = [], pos = 0;
  [].slice.call(root.childNodes).forEach(function (c) {
    var len = String(c.textContent || '').length;
    var s0 = pos, e0 = pos + len;
    pos = e0;
    if (e0 <= a || s0 >= b) return;
    if (s0 < a || e0 > b) return;      // 경계에 걸친 노드는 자르고 나서만 쓴다
    out.push(c);
  });
  return out;
}
/* 선택 구간만 서식을 바꾼다 — 굵게/파란 강조 on·off를 한 곳에서 */
function fmtApply(r, kind, on) {
  var root = S.sel;
  if (!root || !r || r.collapsed) return false;
  var a = offIn(root, r.startContainer, r.startOffset);
  var b = offIn(root, r.endContainer, r.endOffset);
  if (a < 0 || b < 0 || a >= b) return false;
  cutAtOffset(root, a);
  cutAtOffset(root, b);
  var nodes = selNodes(root, a, b);
  if (!nodes.length) return false;
  if (on) {
    /* 안쪽 서식은 풀어 평문으로 만든 뒤 선택 구간 전체를 한 덩어리로 감싼다 */
    nodes.forEach(function (n) { if (n.nodeType === 1 && isFmtEl(n)) unwrapNode(n); });
    // 텍스트가 합쳐졌을 수 있으니 같은 글자 위치에서 다시 자른다
    cutAtOffset(root, a);
    cutAtOffset(root, b);
    nodes = selNodes(root, a, b);
    if (!nodes.length) return false;
    var w = document.createElement('strong');
    if (kind !== 'b') w.className = kind;
    root.insertBefore(w, nodes[0]);
    nodes.forEach(function (n) { w.appendChild(n); });
    selectEl(w);
  } else {
    nodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      if (kind === 'b') {
        if (n.tagName === 'STRONG') {
          if (classOf(n)) strongToSpan(n); else unwrapNode(n);
        }
      } else if (n.classList && n.classList.contains(kind)) {
        n.classList.remove(kind);
        if (!classOf(n)) {
          if (n.tagName === 'SPAN') unwrapNode(n);
          else n.removeAttribute('class');
        }
      }
    });
    var nn = selNodes(root, a, b);
    if (nn.length) selectNodes(nn[0], nn[nn.length - 1]);
  }
  pruneEmptyFmt(root);
  return true;
}
/* 영문 병기(sup) 토글 */
function applySup(r, on) {
  var root = S.sel;
  if (!root || !r || r.collapsed) return false;
  var a = offIn(root, r.startContainer, r.startOffset);
  var b = offIn(root, r.endContainer, r.endOffset);
  if (a < 0 || b < 0 || a >= b) return false;
  cutAtOffset(root, a);
  cutAtOffset(root, b);
  var nodes = selNodes(root, a, b);
  if (!nodes.length) return false;
  if (on) {
    nodes.forEach(function (n) { if (n.nodeType === 1 && n.tagName === 'SUP') unwrapNode(n); });
    cutAtOffset(root, a);
    cutAtOffset(root, b);
    nodes = selNodes(root, a, b);
    if (!nodes.length) return false;
    var w = document.createElement('sup');
    w.className = 'eg';
    root.insertBefore(w, nodes[0]);
    nodes.forEach(function (n) { w.appendChild(n); });
    selectEl(w);
  } else {
    nodes.forEach(function (n) { if (n.nodeType === 1 && n.tagName === 'SUP') unwrapNode(n); });
    var nn = selNodes(root, a, b);
    if (nn.length) selectNodes(nn[0], nn[nn.length - 1]);
  }
  pruneEmptyFmt(root);
  return true;
}
function fmt(kind) {
  var r0 = selRange();
  var hostNode = r0 ? r0.startContainer : null;
  var hostEl = hostNode && (hostNode.nodeType === 1 ? hostNode : hostNode.parentElement);
  var hostLt = hostEl && hostEl.closest ? hostEl.closest('.lt[data-id]') : null;
  if (hostLt && hostLt !== S.sel) adoptLine(hostLt);
  if (!S.sel) return;
  r0 = selRange();
  if (r0 && r0.collapsed) r0 = wordRangeAt(r0);
  if (!r0 || r0.collapsed) { return toast('서식을 바꿀 글자를 먼저 드래그하세요'); }
  // 선택을 실제 브라우저 선택으로 반영 (되돌리기·토글이 같은 범위를 쓰게)
  try {
    var s = getSelection();
    s.removeAllRanges();
    s.addRange(r0);
    S._selRange = r0.cloneRange();
  } catch (e) {}
  snap();
  r0 = selRange();
  if (!r0 || r0.collapsed) return;
  if (kind === 'eg') {
    var sup0 = fmtFmtEl(r0.startContainer, S.sel, true), sup1 = fmtFmtEl(r0.endContainer, S.sel, true);
    var isSup = !!(sup0 && sup0.tagName === 'SUP' && sup1 === sup0);
    applySup(r0, !isSup);
    saveLine(S.sel);
    paintRestoreBtn();
    return toast(isSup ? '영문 병기 해제' : '영문 병기');
  }
  if (kind === 'b') {
    var off = isBoldAt(r0.startContainer) && isBoldAt(r0.endContainer);
    fmtApply(r0, 'b', !off);
    toast(off ? '굵게 해제' : '굵게');
  } else {
    var offM = startMarked(r0, kind) || endMarked(r0, kind);
    fmtApply(r0, kind, !offM);
    toast(offM ? '표시 해제' : (kind === 'kw' ? '함정 표시' : '파란 강조'));
  }
  saveLine(S.sel);
  paintRestoreBtn();
}
function isBoldAt(node) {
  var e = fmtFmtEl(node, S.sel);
  return !!(e && e.tagName === 'STRONG');
}
function startMarked(r, kind) {
  var e = fmtFmtEl(r.startContainer, S.sel);
  return !!(e && e.tagName === 'STRONG' && e.classList.contains(kind));
}
function endMarked(r, kind) {
  var e = fmtFmtEl(r.endContainer, S.sel);
  return !!(e && e.tagName === 'STRONG' && e.classList.contains(kind));
}
function unwrapNode(n) {
  var p = n.parentNode;
  if (!p) return;
  while (n.firstChild) p.insertBefore(n.firstChild, n);
  p.removeChild(n);
  try { p.normalize(); } catch (e) {}
}
function indent(d) {
  if (!S.sel) return;
  var id = S.sel.dataset.id;
  var block = $('[data-bid="' + id + '"]');
  var cur = S.mine.ind[id] || 0;
  var nx = Math.max(-2, Math.min(6, cur + d));
  if (nx === cur) return;
  snapMine(id, caretOffsetIn(S.sel));
  S.mine.ind[id] = nx;
  if (block) {
    block.style.marginLeft = nx ? (nx * 22) + 'px' : '';
    if (nx) block.dataset.ind = String(nx); else delete block.dataset.ind;
  }
  save('ind:' + id, nx === 0 ? null : String(nx));
}
function saveLine(node) {
  if (!node || !node.dataset || !node.dataset.id) return;
  var id = node.dataset.id;
  var html = cleanEditable(node);
  var block = node.closest ? node.closest('[data-bid]') : null;
  if (block && isAddBlock(block)) {
    var ent = addEntryOf(block);
    if (ent) {
      if (ent.e.h !== html) { ent.e.h = html; saveAdds(ent.pid, ent.list); }
      return;
    }
  }
  var base = S.data && S.data.ln[id];
  var orig = base ? (base[S.lang === 'ko' ? 'k' : 'e'] || base.e) : '';
  if (html === orig || !html) { delete S.mine.ed[id]; save('ed:' + id, null); }
  else { S.mine.ed[id] = html; save('ed:' + id, html); }
  if (block) setEditedMark(block, !!S.mine.ed[id]);
  paintRestoreBtn();
}
function setEditedMark(block, on) {
  if (!block) return;
  var m = null;
  for (var i = 0; i < block.children.length; i++) {
    if (block.children[i].classList.contains('edmark')) { m = block.children[i]; break; }
  }
  if (on && !m) {
    m = el('span', 'edmark', '수정됨');
    m.setAttribute('aria-hidden', 'true');
    block.appendChild(m);
  } else if (!on && m) { m.remove(); }
}
function cleanEditable(node) {
  var c = node.cloneNode(true);
  c.removeAttribute('contenteditable');
  return cleanDeep(c);
}
function insertSym(txt) {
  if (!S.sel) return;
  S.sel.focus();
  var ok = false;
  try { ok = document.execCommand('insertText', false, txt); } catch (e) {}
  if (!ok) {
    var sel = getSelection();
    if (sel.rangeCount) {
      var r = sel.getRangeAt(0);
      r.deleteContents();
      var tn = document.createTextNode(txt);
      r.insertNode(tn);
      r.setStartAfter(tn);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  }
  saveLine(S.sel);
}
function insertCircled() {
  if (!S.sel) return;
  var syms = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
  var maxIdx = -1;
  var card = S.sel.closest('.card') || S.sel.parentElement;
  if (card) {
    var lis = $$('.li[data-id]', card);
    for (var i = 0; i < lis.length; i++) {
      var t = lis[i].textContent || '';
      for (var j = syms.length - 1; j >= 0; j--) {
        if (t.indexOf(syms[j]) >= 0 && j > maxIdx) { maxIdx = j; break; }
      }
      if (lis[i] === S.sel) break;
    }
  }
  var next = syms[(maxIdx + 1) % syms.length];
  insertSym(next + ' ');
}
/* Enter — 커서 자리에서 줄을 나누고, 줄 끝이면 새 불릿을 만든 뒤 새 줄로 커서를 옮긴다 */
function enterLine() {
  if (!S.sel) return;
  var block = lineBlockOf(S.sel);
  if (!block || !block.parentNode) return;
  var sel = getSelection();
  if (!sel || !sel.rangeCount) return;
  var r = sel.getRangeAt(0);
  if (!r.collapsed) r.deleteContents();
  var headId = S.sel.dataset.id;
  var headOff = caretOffsetIn(S.sel);
  saveLine(S.sel);                     // 머리줄을 먼저 확정 — 되됄리기의 기준점
  snapMine(headId, headOff);           // 줄나누기 한 번 = 되돌리기 한 번
  S._enterAt = Date.now();             // 같은 Enter가 두 번 처리되지 않게
  /* 여백 메모 칩은 머리줄에 남긴다 (새 줄로 딸려 가지 않게) */
  var memos = $$('.mn[data-mn], .mn', S.sel).filter(function (m) { return !m.parentElement.closest('.mn') || m.parentElement === S.sel; });
  memos.forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); });
  var frag;
  try {
    var tail = document.createRange();
    tail.setStart(r.endContainer, r.endOffset);
    tail.setEndAfter(S.sel.lastChild || S.sel);
    frag = tail.extractContents();
  } catch (e) { memos.forEach(function (m) { S.sel.appendChild(m); }); S.hist.pop(); return; }
  var tmp = el('div');
  tmp.appendChild(frag);
  var html = cleanDeep(tmp);
  /* 머리 쪽이 비었으면 <br>을 남겨 '빈 줄'로 저장한다 — 원문이 되살아나지 않게 */
  if (!String(S.sel.textContent || '').replace(/\u200b/g, '').trim() && !S.sel.querySelector('strong, em, sup')) {
    S.sel.innerHTML = '<br>';
  }
  memos.forEach(function (m) { S.sel.appendChild(m); });
  var pid = isAddBlock(block) ? addParentIdOf(block) : block.dataset.bid;
  var list = (S.mine.add && S.mine.add[pid]) || [];
  var entry = { i: newLineId(), h: html || '' };
  var idx = 0;
  if (isAddBlock(block)) {
    var ent = addEntryOf(block);
    idx = ent ? ent.idx + 1 : list.length;
  }
  list.splice(idx, 0, entry);
  saveAdds(pid, list);
  var sib = buildAddSibling(block, entry, pid);
  block.parentNode.insertBefore(sib, block.nextSibling);
  saveLine(S.sel);
  sanitizeSiblings(block);             // 브라우저기 같은 줄을 하나 더 만들었으면 걷어낸다
  var sp = sib.querySelector('.lt');
  startEdit(sp);
  try {
    var rr = document.createRange();
    rr.selectNodeContents(sp);
    rr.collapse(true);
    var z = getSelection();
    z.removeAllRanges();
    z.addRange(rr);
  } catch (e) {}
  revealLine(sib);
  showBar('edit');
}
/* 한 부모 안에 같은 data-bid 블록이 둘 이상이면 나중 것을 지우고,
   contenteditable이 끼워넣은 div/p를 브릴로 바꾼다 (중복 줄 버그 대미) */
function sanitizeSiblings(block) {
  if (!block || !block.parentNode) return;
  var seen = {};
  [].slice.call(block.parentNode.children).forEach(function (c) {
    var id = c.dataset && c.dataset.bid;
    if (!id) return;
    if (seen[id]) { c.remove(); return; }
    seen[id] = 1;
  });
  $$('.lt', block.parentNode).forEach(function (sp) {
    $$('div, p', sp).forEach(function (d) {
      if (!d.parentNode) return;
      try { d.parentNode.insertBefore(document.createElement('br'), d); } catch (e) {}
      unwrapNode(d);
    });
  });
}
/* 예전 이름 그대로 — 편집 바의 '줄 나누기'는 enterLine이 한다 */
function splitLine() { enterLine(); }
/* 줄 머리에서 Backspace — 빈 줄이면 지우고, 내용이 있으면 윗줄 끝에 붙인다 */
function caretAtLineStart() {
  if (!S.sel) return false;
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) return false;
  var r = sel.getRangeAt(0);
  if (!r.collapsed) return false;
  if (!S.sel.contains(r.startContainer)) return false;
  if (r.startContainer === S.sel) return r.startOffset === 0;
  if (r.startOffset !== 0) return false;
  var n = r.startContainer;
  while (n && n !== S.sel) {
    var p = n.parentNode;
    if (!p) return false;
    var c = p.firstChild;
    while (c && c !== n) {
      if (c.nodeType === 1 && !c.classList.contains('hn') && !c.classList.contains('edmark') && !c.classList.contains('mn')) return false;
      if (c.nodeType === 3 && c.textContent.trim()) return false;
      c = c.nextSibling;
    }
    n = p;
  }
  return n === S.sel;
}
function removeLineBlock(block) {
  if (!block) return;
  var id = block.dataset.bid;
  var parent = block.parentNode;
  if (isAddBlock(block)) {
    var ent = addEntryOf(block);
    if (ent) { ent.list.splice(ent.idx, 1); saveAdds(ent.pid, ent.list); }
    else { S.mine.del[id] = '1'; save('del:' + id, '1'); }
    delete S.mine.ed[id]; save('ed:' + id, null);
  } else {
    S.mine.del[id] = '1';
    save('del:' + id, '1');
    var mv = S.mine.mv || {};
    Object.keys(mv).forEach(function (k) {
      var v = String(mv[k] || ''), a = v.slice(v.indexOf(':') + 1);
      if (k === id || a === id) { delete S.mine.mv[k]; save('mv:' + k, null); }
    });
  }
  if (parent) parent.removeChild(block);
  if (parent) pruneEmptyLists(parent.parentNode || parent);
}
function pruneEmptyLists(root) {
  if (!root || !root.querySelectorAll) return;
  for (var pass = 0; pass < 3; pass++) {
    var left = 0;
    $$('ul.lst, ol.lst', root).forEach(function (l) {
      if (!l.children.length) { l.remove(); left++; }
    });
    if (!left) break;
  }
}
function deleteSelection() {
  var r0 = selRange();
  var hostNode = r0 ? r0.startContainer : null;
  var hostEl = hostNode && (hostNode.nodeType === 1 ? hostNode : hostNode.parentElement);
  var hostLt = hostEl && hostEl.closest ? hostEl.closest('.lt[data-id]') : null;
  if (hostLt && hostLt !== S.sel) adoptLine(hostLt);
  if (!S.sel) return;
  var r = selRange();
  if (!r || r.collapsed) return toast('지울 글자를 먼저 드래그하세요');
  snap();
  try { r.deleteContents(); } catch (e) { return; }
  saveLine(S.sel);
  S._selRange = null;
  hideFmtFab();
}
/* 편집 바 — 이 줄 지우기 */
function deleteLine() {
  if (!S.sel) return;
  var block = lineBlockOf(S.sel);
  if (!block) return;
  var next = sibBlock(block, 1), prev = sibBlock(block, -1);
  var focusId = next ? next.dataset.bid : (prev ? prev.dataset.bid : '');
  snapMine(focusId, 0);
  removeLineBlock(block);
  rerenderTo(focusId, 0);
  toast('줄을 지웠어요 · Ctrl+Z로 되돌리기');
}
/* 편집 바 — ↑ ↓ 순서 이동 */
function moveLine(dir) {
  if (!S.sel) return;
  var block = lineBlockOf(S.sel);
  if (!block || !block.parentNode) return;
  var other = sibBlock(block, dir);
  if (!other) return toast(dir < 0 ? '맨 위 줄이에요' : '맨 아래 줄이에요');
  var id = block.dataset.bid;
  snapMine(id, caretOffsetIn(S.sel));
  if (dir < 0) block.parentNode.insertBefore(block, other);
  else block.parentNode.insertBefore(other, block);
  if (!S.mine.mv) S.mine.mv = {};
  S.mine.mv[id] = (dir < 0 ? 'before:' : 'after:') + other.dataset.bid;
  save('mv:' + id, S.mine.mv[id]);
  syncAddOrder(isAddBlock(block) ? addParentIdOf(block) : '');
  var sp = block.querySelector('.lt');
  if (sp) { startEdit(sp); focusNoScroll(sp); }
  showBar('edit');
  toast(dir < 0 ? '한 줄 위로 옮겼어요' : '한 줄 아래로 옮겼어요');
}
/* 추가한 줄의 배열 순서를 화면 순서에 맞춘다 */
function syncAddOrder(pid) {
  if (!pid) return;
  var arr = (S.mine.add && S.mine.add[pid]) || [];
  if (arr.length < 2) return;
  var byId = {};
  arr.forEach(function (e) { if (e && e.i) byId[e.i] = e; });
  var order = [];
  var base = lineBlockById(pid);
  var n = base ? base.nextElementSibling : null;
  while (n && n.dataset && n.dataset.added === '1') {
    if (byId[n.dataset.bid] && order.indexOf(byId[n.dataset.bid]) < 0) order.push(byId[n.dataset.bid]);
    n = n.nextElementSibling;
  }
  arr.forEach(function (e) { if (order.indexOf(e) < 0) order.push(e); });
  var a = order.map(function (e) { return e.i; }).join(','), b = arr.map(function (e) { return e.i; }).join(',');
  if (a !== b) saveAdds(pid, order);
}
/* 편집 바 — 이 줄을 원래 문장으로 */
function restoreLine() {
  if (!S.sel) return;
  var id = S.sel.dataset.id;
  var block = lineBlockOf(S.sel);
  if (isAddBlock(block)) return toast('직접 추가한 줄이에요 — 줄 삭제로 지울 수 있어요');
  if (!S.mine.ed[id]) return toast('원래 문장 그대로예요');
  snapMine(id, caretOffsetIn(S.sel));
  delete S.mine.ed[id];
  save('ed:' + id, null, 0);
  rerenderTo(id, 0);
  toast('원본 문장으로 되돌렸어요');
}
/* 줄 머리 Backspace */
function backspaceLine() {
  if (!S.sel) return;
  var block = lineBlockOf(S.sel);
  if (!block || !block.parentNode) return;
  var prev = sibBlock(block, -1);
  var txt = String(S.sel.textContent || '').replace(/\u200b/g, '').trim();
  if (!txt && !S.sel.querySelector('strong, em, sup')) {
    var nxt = sibBlock(block, 1);
    var fid = prev ? prev.dataset.bid : (nxt ? nxt.dataset.bid : '');
    snapMine(fid, 0);
    removeLineBlock(block);
    rerenderTo(fid, 0);
    return;
  }
  if (!prev) return;
  var prevLt = prev.querySelector('.lt');
  if (!prevLt) return;
  var joinAt = caretOffsetIn(prevLt);
  snapMine(prev.dataset.bid, joinAt >= 0 ? joinAt : 0);
  stripDecor(S.sel);
  var firstMoved = S.sel.firstChild;
  while (S.sel.firstChild) prevLt.appendChild(S.sel.firstChild);
  var pid = isAddBlock(block) ? addParentIdOf(block) : '';
  removeLineBlock(block);
  saveLine(prevLt);
  var spBlock = lineBlockOf(prevLt);
  if (spBlock) setEditedMark(spBlock, !!S.mine.ed[spBlock.dataset.bid]);
  startEdit(prevLt);
  if (firstMoved) {
    try {
      var rr = document.createRange();
      rr.setStartBefore(firstMoved);
      rr.collapse(true);
      var z = getSelection();
      z.removeAllRanges();
      z.addRange(rr);
    } catch (e) {}
  }
  showBar('edit');
}
/* 드래그 선택 위에 뜨는 미니 서식 바 */
function updateFmtFab() {
  var bar = $('#fmtFab');
  if (!bar) return;
  if (!S.editing || !S.mode || S.mode !== 'read') { hideFmtFab(); return; }
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) { hideFmtFab(); return; }
  var r = sel.getRangeAt(0);
  if (r.collapsed) { hideFmtFab(); return; }
  var hostNode = r.startContainer;
  var hostEl = hostNode && (hostNode.nodeType === 1 ? hostNode : hostNode.parentElement);
  var lt = hostEl && hostEl.closest ? hostEl.closest('#view .lt[data-id]') : null;
  if (!lt) { hideFmtFab(); return; }
  if (!String(sel.toString() || '').trim()) { hideFmtFab(); return; }
  S._fabLine = lt;
  var rect = r.getBoundingClientRect ? r.getBoundingClientRect() : null;
  if ((!rect || (!rect.width && !rect.height)) && r.getClientRects) {
    var rs = r.getClientRects();
    if (rs && rs.length) rect = rs[rs.length - 1];
  }
  if (!rect || (!rect.width && !rect.height)) { hideFmtFab(); return; }
  S._selRange = r.cloneRange();
  var z = parseFloat(document.documentElement.style.zoom) || 1;
  var vw = Math.min(document.documentElement.clientWidth || 390, (window.innerWidth || 390) / z);
  var vh = Math.min(document.documentElement.clientHeight || 844, (window.innerHeight || 844) / z);
  var rTop = rect.top / z, rBot = rect.bottom / z;
  var rLeft = rect.left / z, rRight = rect.right / z;
  bar.hidden = false;
  var h = bar.offsetHeight || 40;
  var w = bar.offsetWidth || 190;
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  var top = rTop - h - 10;
  if (top < 62) top = Math.min(vh - h - 14, rBot + (isTouch ? 54 : 10));
  if (top < 62) top = 62;
  var left = Math.round((rLeft + rRight) / 2 - w / 2);
  if (left < 10) left = 10;
  if (left + w > vw - 10) left = Math.max(10, vw - 10 - w);
  bar.style.top = Math.round(top) + 'px';
  bar.style.left = left + 'px';
}
/* 줄 순서·삭제를 그린 뒤 화면에 반영한다 (renderRead 끝에서 호출) */
function applyMoves() {
  var mv = S.mine.mv || {};
  Object.keys(mv).forEach(function (id) {
    var v = String(mv[id] || ''), i = v.indexOf(':');
    if (i < 0) return;
    var where = v.slice(0, i), aid = v.slice(i + 1);
    var a = lineBlockById(id), b = lineBlockById(aid);
    if (!a || !b || a === b || a.parentNode !== b.parentNode) return;
    if (where === 'before') b.parentNode.insertBefore(a, b);
    else b.parentNode.insertBefore(a, b.nextSibling);
  });
}
function editMemo(id, chip) {
  if (!id) return toast('줄을 먼저 고르세요');
  var block = $('[data-bid="' + id + '"]');
  if (!block) return;
  var cur = S.mine.mn[id] || (chip ? chip.textContent : '');
  $$('.memo-edit').forEach(function (x) { x.remove(); });
  var box = el('div', 'memo-edit');
  var ta = el('textarea', '');
  ta.value = cur;
  ta.placeholder = '여백 메모 — 한국법과 다른 점, 함정, 예시…';
  var row = el('div', 'row');
  var del = el('button', '', '지우기');
  var ok = el('button', 'pri', '저장');
  del.onclick = function () {
    if (chip && chip.parentNode) {
      chip.parentNode.removeChild(chip);
      var lt0 = block.querySelector('.lt');
      if (lt0) saveLine(lt0);
    }
    delete S.mine.mn[id]; save('mn:' + id, null, 0);
    $$('.mn[data-mn]', block).forEach(function (m) { m.remove(); });
    box.remove();
  };
  ok.onclick = function () {
    var v = ta.value.trim();
    if (!v) { del.onclick(); return; }
    if (chip && chip.parentNode) {
      chip.textContent = v;
      var lt1 = block.querySelector('.lt');
      if (lt1) saveLine(lt1);
    } else {
      S.mine.mn[id] = v; save('mn:' + id, v, 200);
      $$('.mn[data-mn]', block).forEach(function (m) { m.remove(); });
      var sp = el('span', 'mn', esc(v)); sp.dataset.mn = id;
      block.appendChild(sp);
    }
    box.remove();
    toast('메모 저장됨');
  };
  row.appendChild(del); row.appendChild(ok);
  box.appendChild(ta); box.appendChild(row);
  block.parentNode.insertBefore(box, block.nextSibling);
  ta.focus();
}

document.addEventListener('keydown', function (e) {
  if (!S.editing) return;
  if (e.isComposing || e.keyCode === 229) return;   // 한글 조합 중에는 건드리지 않는다
  var mod = e.metaKey || e.ctrlKey;
  var k = (e.key || '').toLowerCase();
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (e.key === 'Escape') { e.preventDefault(); exitEdit(); return; }
  if (mod && k === 'b') { e.preventDefault(); fmt('b'); return; }
  if (mod && k === 'h') { e.preventDefault(); fmt('hl'); return; }
  if (e.altKey && (k === 'arrowup' || k === 'arrowdown')) {
    e.preventDefault(); moveLine(k === 'arrowup' ? -1 : 1); return;
  }
  /* ↑ ↓ — 줄 안에서는 브라우저에 맡기고, 첫·끝 줄일 때 이웃 줄로 넘어간다 */
  if (!mod && !e.shiftKey && !e.altKey && (k === 'arrowup' || k === 'arrowdown')) {
    if (caretLineMove(k === 'arrowup' ? -1 : 1)) e.preventDefault();
    return;
  }
  if (e.key === 'Enter' && !mod) { e.preventDefault(); enterLine(); return; }
  if (e.key === 'Backspace' && !mod && S.sel && caretAtLineStart()) { e.preventDefault(); backspaceLine(); return; }
  if (e.key === 'Tab' && !mod) { e.preventDefault(); indent(e.shiftKey ? -1 : 1); return; }
});

/* ── ↑ ↓ 로 이웃 줄 옮겨가기 ─────────────────────────────────
   커서가 지금 줄의 첫 줄(↑)·끝 줄(↓)에 있을 때만 가로챈다.
   좌표를 재서 위·아래 줄의 같은 x 자리에 커서를 놓는다.          */
function caretPoint() {
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) return null;
  var r = sel.getRangeAt(0);
  var rr = r.cloneRange();
  try { rr.collapse(true); } catch (e) { return null; }
  var b = rr.getBoundingClientRect ? rr.getBoundingClientRect() : null;
  if (b && (b.height || b.width)) return b;
  var rs = rr.getClientRects ? rr.getClientRects() : null;
  if (rs && rs.length && (rs[0].height || rs[0].width)) return rs[0];
  var host = S.sel || document.activeElement;
  if (!host || !host.getBoundingClientRect) return null;
  var hb = host.getBoundingClientRect();
  return { top: hb.top, bottom: hb.bottom, left: hb.left, right: hb.left + 2, width: 2, height: hb.height || 16 };
}
function editableLines() {
  return $$('#view .lt[data-id]').filter(function (sp) {
    if (!sp.getClientRects().length) return false;
    if (sp.closest('[hidden]')) return false;
    return true;
  });
}
function placeCaretIn(lt, x, dir) {
  if (!lt) return false;
  var rects = lt.getClientRects();
  var row = null;
  if (rects && rects.length) row = (dir < 0) ? rects[rects.length - 1] : rects[0];
  var y, xx = Math.round(x);
  if (row && row.height) {
    y = Math.round((row.top + row.bottom) / 2);
    if (xx < row.left + 1) xx = Math.round(row.left + 1);
    if (xx > row.right - 1) xx = Math.round(Math.max(row.left + 1, row.right - 1));
  } else {
    var b = lt.getBoundingClientRect();
    y = Math.round(b.top + (b.height || 16) / 2);
    xx = Math.round(b.left + 2);
  }
  var range = null;
  try {
    if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(xx, y);
    else if (document.caretPositionFromPoint) {
      var pos = document.caretPositionFromPoint(xx, y);
      if (pos && pos.offsetNode) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset || 0);
      }
    }
  } catch (e) { range = null; }
  if (!range || !lt.contains(range.startContainer)) {
    range = document.createRange();
    range.selectNodeContents(lt);
    range.collapse(dir > 0);
  } else {
    range = range.cloneRange();
    range.collapse(true);
  }
  if (lt !== S.sel && !adoptLine(lt)) return false;
  try {
    var s = getSelection();
    s.removeAllRanges(); s.addRange(range);
    S._selRange = range.cloneRange();
  } catch (e) { return false; }
  revealLine(lt);
  return true;
}
function caretLineMove(dir) {
  if (!S.sel) return false;
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) return false;
  var r = sel.getRangeAt(0);
  if (!r.collapsed) return false;
  var node = r.startContainer;
  var nodeEl = node && (node.nodeType === 1 ? node : node.parentElement);
  var lt = nodeEl && nodeEl.closest ? nodeEl.closest('.lt[data-id]') : null;
  if (!lt) return false;
  if (lt !== S.sel) { if (!adoptLine(lt)) return false; }
  var cp = caretPoint();
  if (!cp) return false;
  var rects = lt.getClientRects();
  if (!rects || !rects.length) return false;
  var top = Infinity, bot = -Infinity;
  for (var i = 0; i < rects.length; i++) {
    if (!rects[i].height) continue;
    if (rects[i].top < top) top = rects[i].top;
    if (rects[i].bottom > bot) bot = rects[i].bottom;
  }
  if (!isFinite(top)) return false;
  var ch = cp.height || 16;
  if (dir < 0 && (cp.top - top) > ch * 0.55) return false;
  if (dir > 0 && (bot - (cp.top + ch)) > ch * 0.55) return false;
  var arr = editableLines();
  var idx = arr.indexOf(lt);
  if (idx >= 0) {
    var tgt = arr[idx + dir];
    if (tgt) return placeCaretIn(tgt, cp.left, dir);
  }
  /* 문서 처음·끝이면 그 줄 안에서만 양끝으로 */
  var rr = document.createRange();
  rr.selectNodeContents(lt);
  rr.collapse(dir < 0);
  try {
    sel.removeAllRanges(); sel.addRange(rr);
    S._selRange = rr.cloneRange();
  } catch (e) { return false; }
  return true;
}

document.addEventListener('beforeinput', function (e) {
  if (!S.editing || !S.sel) return;
  var it = e.inputType || '';
  if (it === 'insertParagraph' || it === 'insertLineBreak') {
    /* keydown이 이미 나눈 바로 그 Enter면 여기서는 막기만 한다 (중복 줄 방지) */
    e.preventDefault();
    if (Date.now() - (S._enterAt || 0) < 400) return;
    enterLine();
    return;
  }
  if (it.indexOf('history') === 0) return;
  var id = S.sel.dataset.id;
  var last = S.hist[S.hist.length - 1];
  if (!last || last.t !== 'html' || last.id !== id || !S._typeAt || (Date.now() - S._typeAt) > 900) snap();
  S._typeAt = Date.now();
});
document.addEventListener('input', function (e) {
  if (!S.editing || !S.sel) return;
  clearTimeout(S.t);
  S.t = setTimeout(function () {
    saveLine(S.sel);
    var b = S.sel ? lineBlockOf(S.sel) : null;
    if (b) sanitizeSiblings(b);
  }, 900);
});

/* ------------------------------------------------------------------ drill */
/* 문제 1,881문항(4.7MB)은 부팅 직후 백그라운드에서 병렬로 받아 둔다.
   `문제`를 누를 때는 이미 메모리에 있어 즉시 뜨고, 아직이면 받은 조각부터 바로 띄운다. */
var QPARTS = [1, 2, 3, 4, 5, 6, 7, 8, 9], QSRC = { 1: 'd-q1', 2: 'd-q2', 3: 'd-q3', 4: 'd-q4', 5: 'd-q5', 6: 'd-q6', 7: 'd-q7', 8: 'd-q8', 9: 'd-q9' };
function qPartsLeft() {
  return QPARTS.filter(function (k) { return !S.qp[k]; }).length;
}
function mergePool() {
  var out = [];
  QPARTS.forEach(function (k) { if (S.qp[k]) out = out.concat(S.qp[k]); });
  S.pool = out;
}
function loadQPart(k) {
  if (S.qp[k]) return Promise.resolve(S.qp[k]);
  if (S.qpP[k]) return S.qpP[k];
  S.qpP[k] = loadData(QSRC[k]).then(function (d) {
    S.qp[k] = d;
    mergePool();
    if (S.mode === 'drill') drillRefresh();
    return d;
  }, function (e) { delete S.qpP[k]; throw e; });
  return S.qpP[k];
}
function prefetchQuestions() {
  if (S.qpStarted) return;
  S.qpStarted = true;
  QPARTS.forEach(function (k) { loadQPart(k).catch(function () {}); });
}
function drillRefresh() {
  if (S.mode !== 'drill' || !S.pool || !S.pool.length) return;
  var curId = S.list[S.qi] ? S.list[S.qi].i : null;
  var idx = S.qi;
  var y = window.scrollY || 0;
  buildList();
  if (curId) {
    var k = -1;
    for (var i = 0; i < S.list.length; i++) { if (S.list[i].i === curId) { k = i; break; } }
    /* 지금 보고 있는 문제가 새 목록에서 빠졌으면(늦게 도착한 문제 묶음·방금 채점) 같은 자리에 되살린다 */
    if (k < 0) {
      var qo = findQById(curId);
      if (qo) { k = Math.min(idx, S.list.length); S.list.splice(k, 0, qo); }
    }
    if (k >= 0) S.qi = k;
  }
  renderDrill();
  window.scrollTo(0, y);
}
function openDrill() {
  prefetchQuestions();
  if (S.pool && S.pool.length) { buildList(); enterDrill(); return; }
  $('#view').innerHTML = '<div class="loading">문제를 준비하고 있어요…</div>';
  $('#crumb').textContent = '문제';
  QPARTS.forEach(function (k) {
    loadQPart(k).then(function () {
      if (S.mode !== 'drill' || !S.pool || !S.pool.length) return;
      if (!S.list.length) { buildList(); enterDrill(); } else drillRefresh();
    }).catch(function () {
      if (S.mode === 'drill' && (!S.pool || !S.pool.length)) {
        $('#view').innerHTML = '<div class="empty">문제를 불러오지 못했어요.</div>';
      }
    });
  });
}
/* 문제 모드에 들어올 때 — 지난번에 보던 문제·선지가 그대로 있으면 거기로 */
function enterDrill() {
  if (!restoreDrillPos(loadDrillSess())) renderDrill();
}
/* '안 푼 문제만' — 이미 채점한 문제는 목록에서 아예 뺀다.
   오답 복습·약점 공략처럼 '푼 문제'가 대상인 필터에서는 빼지 않는다. */
function isSolved(q) { return !!(q && S.mine.prog && S.mine.prog[q.i]); }
function unsolvedOnly() {
  return S.order === 'todo' && !S.reviewOnly && !S.flagOnly && S.filter !== 'wrong';
}
function poolFiltered(keepSolved) {
  if (!S.pool) return [];
  var only = !keepSolved && unsolvedOnly();
  return S.pool.filter(function (q) {
    if (only && S.mine.prog[q.i]) return false;
    if (S.reviewOnly) return srsDue(q.i);
    if (S.cardFilter) return q.cd === S.cardFilter;
    if (S.flagOnly && !(S.mine.flags && S.mine.flags[q.i])) return false;
    if (S.hardOnly && q.diff !== 'hard') return false;
    if (S.filter === 'wrong') { var _m = S.mine.prog[q.i]; return !!(_m && _m[0] === 'w'); }
    if (S.secFilter) return q.t === S.secFilter.tab && qRoman(q) === S.secFilter.roman;
    if (S.filter === 'all') return true;
    if (S.filter === 'flk1') return q.f === 1;
    if (S.filter === 'flk2') return q.f === 2;
    return q.t === S.filter;
  });
}
function buildList() {
  var p = poolFiltered();
  if (S.order === 'rand') p = p.slice().sort(function () { return Math.random() - 0.5; });
  else if (S.order === 'mixed') {
    var a = [], b = [];
    p.forEach(function (q) { (S.mine.prog[q.i] ? b : a).push(q); });
    p = a.concat(b);
  }
  S.list = p;
  S.qi = 0;
}
/* 맞음·틀림은 지금 고른 범위 전체 기준으로 센다(안 푼 문제만 모드에서도 진도가 보이게) */
function counts() {
  var p = poolFiltered(true), r = 0, w = 0;
  p.forEach(function (q) { var m = S.mine.prog[q.i]; if (!m) return; if (m[0] === 'r') r++; else w++; });
  return { r: r, w: w, n: p.length - r - w, t: p.length };
}
/* '안 푼 문제만'에서 범위를 다 풀었을 때 — 안내 + 처음부터 다시 풀기 / 푼 문제 포함 */
function resetScopeProgress() {
  var p = poolFiltered(true), n = 0;
  p.forEach(function (q) {
    if (S.mine.prog && S.mine.prog[q.i]) { delete S.mine.prog[q.i]; n++; save('prog:' + q.i, null, 350); }
    delete S.pend[q.i]; delete S.xo[q.i];
  });
  return n;
}
function allDoneBlock(doneN, totalN) {
  var c = counts();
  var box = el('div', 'alldone');
  box.innerHTML = '<div class="ad-ico" aria-hidden="true">✓</div>' +
    '<div class="ad-t">이 범위 문제 <b>' + num(totalN) + '개</b>를 다 풀었어요</div>' +
    '<p class="ad-s">맞음 <b class="ok">' + num(c.r) + '</b> · 틀림 <b class="bd">' + num(c.w) + '</b><br>' +
    '새 문제로 이어서 풀거나, 푼 문제를 다시 볼 수 있어요.</p>';
  var again = el('button', 'ad-btn pri', '↻ 처음부터 다시 풀기');
  var inc = el('button', 'ad-btn', '푼 문제 포함해서 보기');
  again.onclick = function () {
    if (!again.dataset.armed) {
      again.dataset.armed = '1';
      again.classList.add('armed');
      again.textContent = '한 번 더 누르면 채점 기록 ' + num(doneN) + '개를 지워요';
      setTimeout(function () {
        if (!again.isConnected) return;
        delete again.dataset.armed;
        again.classList.remove('armed');
        again.textContent = '↻ 처음부터 다시 풀기';
      }, 4500);
      return;
    }
    var n = resetScopeProgress();
    toast(n + '문항의 채점 기록을 지우고 처음부터 시작할게요');
    buildList(); renderDrill(); window.scrollTo(0, 0); saveDrillPos();
  };
  inc.onclick = function () {
    S.order = 'mixed'; buildList(); renderDrill(); window.scrollTo(0, 0); saveDrillPos();
  };
  box.appendChild(again);
  box.appendChild(inc);
  return box;
}
/* 다음·이전 — 푸는 동안에는 목록 순서가 고정된다. 답안을 확정해도 S.list는 그대로 두고
   정확히 앞뒤 한 칸씩만 움직인다(방금 푼 문제도 세션 안에서는 그대로 남아 있다). */
function stepQ(d) {
  if (!S.list.length) { renderDrill(); return; }
  S.qi = (S.qi + d + S.list.length) % S.list.length;
  renderDrill();
  window.scrollTo(0, 0);
  saveDrillPos();
}
function renderDrill() {
  document.body.dataset.mode = 'drill';
  var v = $('#view'), c = counts();
  v.innerHTML = '';
  var wrap = el('div', 'wrap');
  v.appendChild(wrap);
  var _t = $('#toc');
  if (_t) {
    _t.innerHTML = '';
    var _h = el('div', 'tocgrp', '문제 풀이');
    _t.appendChild(_h);
    [['all', '전체'], ['flk1', 'FLK1'], ['flk2', 'FLK2'], ['todo', '안 푼 문제만']].forEach(function (x) {
      var a2 = el('a', '', '<b>' + x[1] + '</b>');
      a2.onclick = function (e) {
        e.preventDefault();
        if (x[0] === 'todo') {
          /* 안 푼 문제만 — 오답·복습처럼 '푼 문제'를 모으는 필터는 함께 끈다 */
          S.order = 'todo'; S.reviewOnly = false; S.flagOnly = false; S.hardOnly = false;
          if (S.filter === 'wrong') S.filter = 'all';
        } else { S.filter = x[0]; S.reviewOnly = false; }
        S.cardFilter = ''; buildList(); renderDrill(); saveDrillPos();
      };
      _t.appendChild(a2);
    });
    var a3 = el('a', '', '<b>🔥 고난도</b>');
    a3.onclick = function (e) {
      e.preventDefault();
      S.hardOnly = !S.hardOnly;
      S.flagOnly = false; S.reviewOnly = false;
      buildList(); renderDrill();
    };
    _t.appendChild(a3);
  }
  var scope = scopeName();
  $('#subjName').textContent = scope;
  $('#crumb').textContent = num(S.list.length || poolFiltered(true).length) + '문항';
  paintRail();
  var chips = el('div', 'chips');
  var mk = function (k, t) {
    var b = el('button', 'chip', t);
    b.setAttribute('aria-pressed', S.filter === k && !S.secFilter);
    b.onclick = function () { S.filter = k; S.cardFilter = ''; S.secFilter = null; S.reviewOnly = false; buildList(); renderDrill(); };
    return b;
  };
  chips.appendChild(mk('all', '전체 ' + num((S.pool || []).length)));
  chips.appendChild(mk('flk1', 'FLK1'));
  chips.appendChild(mk('flk2', 'FLK2'));
  /* 🔥 고난도 — 실제 SQE1 수준의 복합 쟁점 문항만 모아 풀기 (과목·FLK 필터와 함께 적용) */
  var hardN = 0;
  if (S.pool) S.pool.forEach(function (q) { if (q.diff === 'hard') hardN++; });
  var hc = el('button', 'chip hardchip', '🔥 고난도' + (hardN ? ' ' + num(hardN) : ''));
  hc.setAttribute('aria-pressed', S.hardOnly ? 'true' : 'false');
  hc.title = '실전형 고난도 문제만 모아 풀기 — 과목·FLK 필터와 함께 쓸 수 있어요';
  hc.onclick = function () {
    S.hardOnly = !S.hardOnly;
    S.flagOnly = false; S.reviewOnly = false; S.cardFilter = ''; S.secFilter = null;
    buildList(); renderDrill();
  };
  chips.appendChild(hc);
  if (S.secFilter) {
    var sqc = el('button', 'chip', '⚡ ' + S.secFilter.roman + '. ' + S.secFilter.name + ' ✕');
    sqc.setAttribute('aria-pressed', 'true');
    sqc.onclick = function () { S.secFilter = null; S.filter = 'all'; buildList(); renderDrill(); };
    chips.appendChild(sqc);
  } else if (S.filter !== 'all' && S.filter !== 'flk1' && S.filter !== 'flk2') {
    var sc = el('button', 'chip', (S.filter === 'wrong' ? '🎯 약점 공략' : (TABMAP[S.filter] ? TABMAP[S.filter].n : S.filter)) + ' ✕');
    sc.setAttribute('aria-pressed', 'true');
    sc.onclick = function () { S.filter = 'all'; buildList(); renderDrill(); };
    chips.appendChild(sc);
  }
  var fN = Object.keys(S.mine.flags || {}).length;
  var fc = el('button', 'chip flagchip', '🚩 깃발' + (fN ? ' ' + num(fN) : ''));
  fc.setAttribute('aria-pressed', S.flagOnly ? 'true' : 'false');
  fc.title = '깃발 찍은 문제만 모아 풀기';
  fc.onclick = function () { S.flagOnly = !S.flagOnly; S.reviewOnly = false; buildList(); renderDrill(); };
  chips.appendChild(fc);
  /* 🔥 오늘의 복습 — 오답·깃발에서 나온 간격 반복 */
  var dueN = 0;
  if (S.pool) S.pool.forEach(function (q) { if (srsDue(q.i)) dueN++; });
  if (dueN) {
    var rc = el('button', 'chip', '🔥 오늘의 복습 ' + num(dueN));
    rc.setAttribute('aria-pressed', S.reviewOnly ? 'true' : 'false');
    rc.title = '오답과 🚩 깃발 문제를 오늘 다시 풀기';
    rc.onclick = function () {
      S.reviewOnly = !S.reviewOnly;
      S.flagOnly = false; S.cardFilter = ''; S.secFilter = null;
      buildList(); renderDrill();
    };
    chips.appendChild(rc);
  }
  var orderLab = S.order === 'rand' ? '랜덤' : (S.order === 'seq' ? '순서대로' : (S.order === 'mixed' ? '푼 문제 포함' : '안 푼 문제만'));
  var fLabel = S.flagOnly ? '🚩 깃발' : (S.reviewOnly ? '🔥 복습' : scope);
  var dHead = el('div', 'drill-head');
  var fBtn = el('button', 'drill-fbtn' + (S.drillFilterOpen ? ' open' : ''),
    '<span class="df-main">' + esc(fLabel) + ' · ' + esc(orderLab) + '</span>' +
    '<span class="df-arw">' + (S.drillFilterOpen ? '▴' : '▾') + '</span>');
  fBtn.onclick = function () { S.drillFilterOpen = !S.drillFilterOpen; renderDrill(); };
  var dStat = el('div', 'drill-stat',
    '<span class="ok">' + num(c.r) + '</span>' +
    '<span class="sep">/</span>' +
    '<span class="bd">' + num(c.w) + '</span>' +
    '<span class="sep">·</span>' +
    '<span>남음 ' + num(c.n) + '</span>');
  dHead.appendChild(fBtn);
  dHead.appendChild(dStat);
  wrap.appendChild(dHead);

  if (S.drillFilterOpen) {
    var drawer = el('div', 'drill-drawer');
    var tb = el('div', 'toolbar'); tb.appendChild(chips); drawer.appendChild(tb);
    var subjRow = el('div', 'toolbar');
    var subjChips = el('div', 'chips');
    TABS.filter(function (t) { return t.id !== 'tab0' && t.id !== 'tab15'; }).forEach(function (t) {
      var sb = el('button', 'chip sm', t.n);
      sb.setAttribute('aria-pressed', S.filter === t.id && !S.flagOnly && !S.reviewOnly);
      sb.onclick = function () {
        S.tab = t.id; S.filter = t.id; S.cardFilter = ''; S.secFilter = null; S.flagOnly = false; S.reviewOnly = false;
        buildList(); renderDrill();
      };
      subjChips.appendChild(sb);
    });
    subjRow.appendChild(subjChips);
    drawer.appendChild(subjRow);
    var ord = el('div', 'toolbar');
    [['todo', '안 푼 문제만'], ['mixed', '푼 문제 포함'], ['rand', '랜덤'], ['seq', '순서대로']].forEach(function (o) {
      var b = el('button', 'chip sm', o[1]);
      b.setAttribute('aria-pressed', S.order === o[0]);
      b.title = o[0] === 'todo' ? '이미 푼 문제는 목록에서 빼고 안 푼 문제만 보여 줍니다'
        : (o[0] === 'mixed' ? '안 푼 문제를 먼저, 푼 문제는 뒤에 이어서' : (o[0] === 'rand' ? '범위 전체를 랜덤 순서로' : '번호 순서 그대로'));
      b.onclick = function () { S.order = o[0]; buildList(); renderDrill(); saveDrillPos(); };
      ord.appendChild(b);
    });
    if (S.cardFilter) {
      var cf = el('button', 'chip', '카드 ' + S.cardFilter + ' ✕');
      cf.setAttribute('aria-pressed', 'true');
      cf.onclick = function () { S.cardFilter = ''; buildList(); renderDrill(); };
      ord.appendChild(cf);
    }
    drawer.appendChild(ord);
    var cnt = el('div', 'counts');
    var flkRow = function (f, label) {
      var p = S.pool.filter(function (q) { return q.f === f; });
      var r = 0, w = 0;
      p.forEach(function (q) { var m = S.mine.prog[q.i]; if (!m) return; if (m[0] === 'r') r++; else w++; });
      return '<span style="min-width:0"><b>' + label + '</b> 맞음 <b class="ok" style="color:var(--ok)">' + num(r) +
        '</b> 틀림 <b style="color:var(--red)">' + num(w) + '</b> 남음 ' + num(p.length - r - w) + '</span>';
    };
    if (S.filter === 'all' && !S.cardFilter) {
      cnt.innerHTML = flkRow(1, 'FLK1') + flkRow(2, 'FLK2');
      cnt.style.flexWrap = 'wrap';
    } else {
      cnt.innerHTML = '<span>전체 ' + num(c.t) + '</span>';
    }
    drawer.appendChild(cnt);
    wrap.appendChild(drawer);
  }
  if (qPartsLeft()) wrap.appendChild(el('div', 'qnote', '<i></i>나머지 문제를 불러오는 중…'));
  var pb = el('div', 'pbar');
  pb.innerHTML = '<i class="r" style="width:' + (c.t ? c.r / c.t * 100 : 0) + '%"></i><i class="w" style="width:' + (c.t ? c.w / c.t * 100 : 0) + '%"></i>';
  wrap.appendChild(pb);

  if (!S.list.length) {
    var _all = poolFiltered(true), _done = 0;
    _all.forEach(function (q) { if (S.mine.prog[q.i]) _done++; });
    if (unsolvedOnly() && _done) {
      wrap.appendChild(allDoneBlock(_done, _all.length));
      updateMini();
      paintGame();
      return;
    }
    wrap.appendChild(el('div', 'empty', S.hardOnly ? '이 범위에는 아직 🔥 고난도 문제가 없어요. <b>전체</b>로 바꿔 보세요.' : (S.flagOnly ? '깃발 찍은 문제가 아직 없어요 — 문제 카드 상단 <b>🚩 다시 볼</b>을 눌러 모아 보세요.' : '이 조건의 문제가 없어요.')));
    return;
  }
  if (S.qi >= S.list.length) S.qi = 0;
  wrap.appendChild(qCard(S.list[S.qi]));
  updateMini();
  paintGame();
}
var SRCNAME = { k: '피클 문제', c: '쟁점 문제', b: '본문 문제', h: '고난도 실전' };
function qAct(q) { return (S.stat && (S.stat.p || {})[q.t] && (S.stat.p || {})[q.t][0]) || null; }
/* ── 문제 카드: 고르기 → 정답 확인 · 오답 소거 · 깃발 · 형광펜 ── */
function qFlagged(q) { return !!(S.mine.flags && S.mine.flags[q.i]); }
function toggleFlag(q, btn) {
  S.mine.flags = S.mine.flags || {};
  var on = !S.mine.flags[q.i];
  if (on) {
    S.mine.flags[q.i] = '1'; save('flag:' + q.i, '1', 0);
    var ss = S.mine.srs || (S.mine.srs = {});
    if (!ss[q.i]) { ss[q.i] = { due: todayStr(), interval: 0, reps: 0 }; save('srs:' + q.i, JSON.stringify(ss[q.i]), 400); }
  } else { delete S.mine.flags[q.i]; save('flag:' + q.i, null, 0); }
  if (on) addXp(1);
  if (btn) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  var chip = $('.flagchip');
  if (chip) chip.innerHTML = '🚩 깃발' + (Object.keys(S.mine.flags || {}).length ? ' ' + num(Object.keys(S.mine.flags).length) : '');
  toast(on ? '다시 볼 문제로 표시했어요' : '깃발을 풀었어요');
  if (S.flagOnly) setTimeout(function () { buildList(); renderDrill(); }, 260);
}
function gradeQ(q, k) {
  var m = (k === q.a ? 'r' : 'w') + k;
  var first = !S.mine.prog[q.i];
  var ok = k === q.a;
  var mstBefore = masteryOf(q.i);
  S.mine.prog[q.i] = m;
  save('prog:' + q.i, m, 0);
  delete S.xo[q.i];
  delete S.pend[q.i];
  srsAfter(q, ok);
  if (S.lang === 'en') seenFlag('enbattle');
  var gain = xpGain(mstBefore, masteryOf(q.i));
  if (gain) addXp(gain);
  gameQ(1);
  if (ok) { S.combo = (S.combo || 0) + 1; if (S.combo >= 2) comboShow(S.combo); }
  else S.combo = 0;
  renderDrill();
  checkBadges();
}
/* 간격 반복: 오답은 오늘 다시, 맞히면 간격을 늘려 예약한다 */
function srsDue(id) {
  var r = S.mine.srs && S.mine.srs[id];
  if (!r) return false;
  return String(r.due || '') <= todayStr();
}
function srsAfter(q, ok) {
  var s = S.mine.srs || (S.mine.srs = {});
  var cur = s[q.i] || null;
  var now = new Date();
  var rec;
  if (ok) {
    var iv = cur && cur.interval ? Math.min(60, Math.round(cur.interval * 2.5)) : 3;
    rec = { due: dayStr(new Date(now.getTime() + iv * 86400000)), interval: iv, reps: (cur ? cur.reps || 0 : 0) + 1 };
  } else {
    rec = { due: todayStr(), interval: (cur && cur.interval) || 0, reps: (cur ? cur.reps || 0 : 0) + 1 };
  }
  s[q.i] = rec;
  save('srs:' + q.i, JSON.stringify(rec), 400);
}

/* 형광펜 — 문제 카드 안에서만, 기억은 메모리(S.hl)에만 (임시 표시) */
function hlList(qi, key) {
  return (S.hl[qi] || []).filter(function (x) { return x.k === key; });
}
function unhl(host) {
  $$('mark.hmk', host).forEach(function (m) {
    var p = m.parentNode;
    while (m.firstChild) p.insertBefore(m.firstChild, m);
    p.removeChild(m);
  });
  host.normalize();
}
function paintHl(qi, host, key) {
  if (!host) return;
  var ranges = hlList(qi, key).slice().sort(function (a, b) { return a.s - b.s; });
  unhl(host);
  if (!ranges.length) return;
  ranges.forEach(function (rg, ri) {
    var nodes = [], total = 0, tw = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null), n;
    while ((n = tw.nextNode())) { nodes.push([n, total]); total += n.data.length; }
    var segs = [];
    nodes.forEach(function (p) {
      var a = Math.max(rg.s, p[1]), b = Math.min(rg.e, p[1] + p[0].data.length);
      if (b > a) segs.push([p[0], a - p[1], b - p[1]]);
    });
    for (var i = segs.length - 1; i >= 0; i--) {
      var sg = segs[i], node = sg[0], from = sg[1], to = sg[2];
      if (!node.parentNode) continue;
      if (to < node.data.length) node.splitText(to);
      var mid = from > 0 ? node.splitText(from) : node;
      var m = document.createElement('mark');
      m.className = 'hmk';
      m.dataset.hk = key;
      m.dataset.hr = ri;
      mid.parentNode.replaceChild(m, mid);
      m.appendChild(mid);
    }
  });
}
function hlFromSelection() {
  var sel = window.getSelection ? window.getSelection() : null;
  var range = (sel && sel.rangeCount && !sel.isCollapsed) ? sel.getRangeAt(0) : S._hlRange;
  if (!range || range.collapsed) return false;
  S._hlRange = null;
  var sc = range.startContainer, ec = range.endContainer;
  var sEl = sc.nodeType === 3 ? sc.parentElement : sc;
  var eEl = ec.nodeType === 3 ? ec.parentElement : ec;
  var card = (sEl && sEl.closest && sEl.closest('.qcard')) || (eEl && eEl.closest && eEl.closest('.qcard'));
  if (!card) return false;
  var qi = card.dataset.q;
  if (!qi) return false;
  var hosts = $$('[data-hk]', card).filter(function (h) {
    try { return range.intersectsNode(h); } catch (e) { return h.contains(sc) || h.contains(ec); }
  });
  if (!hosts.length) return false;
  var added = 0;
  hosts.forEach(function (host) {
    var rH = document.createRange();
    rH.selectNodeContents(host);
    var s = 0, e = rH.toString().length;
    if (host.contains(sc)) {
      var r0 = document.createRange(); r0.selectNodeContents(host); r0.setEnd(sc, range.startOffset);
      s = r0.toString().length;
    } else if (range.comparePoint) {
      try { if (range.comparePoint(host, 0) > 0) return; } catch (err) {}
    }
    if (host.contains(ec)) {
      var r1 = document.createRange(); r1.selectNodeContents(host); r1.setEnd(ec, range.endOffset);
      e = r1.toString().length;
    }
    if (e <= s) return;
    S.hl[qi] = (S.hl[qi] || []).concat([{ k: host.dataset.hk, s: s, e: e }]);
    paintHl(qi, host, host.dataset.hk);
    added++;
  });
  if (!added) return false;
  try { sel.removeAllRanges(); } catch (err) {}
  toast('형광펜 — 다시 누르면 지워져요');
  return true;
}
/* 형광펜 지우기: 선지 버튼 안을 눌러도 채점이 되지 않게 capture 단계에서 가로챈다 */
document.addEventListener('click', function (ev) {
  var mk = ev.target && ev.target.closest ? ev.target.closest('mark.hmk') : null;
  if (!mk) return;
  ev.preventDefault();
  ev.stopPropagation();
  var card = mk.closest('.qcard');
  var qi = card && card.dataset.q;
  if (!qi) return;
  var key = mk.dataset.hk, ri = +mk.dataset.hr;
  var ranges = hlList(qi, key);
  if (!ranges[ri]) return;
  S.hl[qi] = (S.hl[qi] || []).filter(function (x) { return x !== ranges[ri]; });
  paintHl(qi, mk.closest('.qstem, .qq, .qopt, [data-hk]'), key);
  toast('형광펜을 지웠어요');
}, true);

/* 해설 → 관련 본문(노트)의 정확한 하위목차까지 이동 */
function findSubHeading(secNode, subL, subN) {
  if (!secNode) return null;
  var h3Target = null;
  if (subL) {
    var re3 = new RegExp('^' + subL + '(?:\\.|\\s|$)');
    var h3s = $$('h3.sh', secNode);
    for (var i = 0; i < h3s.length; i++) {
      if (re3.test((h3s[i].textContent || '').trim())) { h3Target = h3s[i]; break; }
    }
  }
  if (!subN) return h3Target;
  var re4 = new RegExp('^' + subN + '(?:\\.|\\s|$)');
  var startEl = h3Target || secNode.firstElementChild;
  for (var cur = h3Target ? h3Target.nextElementSibling : startEl; cur; cur = cur.nextElementSibling) {
    if (h3Target && cur.matches && cur.matches('h3.sh')) break;
    if (cur.matches && cur.matches('h4.sh') && re4.test((cur.textContent || '').trim())) return cur;
    var inner = cur.querySelectorAll ? cur.querySelectorAll('h4.sh') : [];
    for (var j = 0; j < inner.length; j++) {
      if (re4.test((inner[j].textContent || '').trim())) return inner[j];
    }
  }
  return h3Target;
}
/* ── 문제 풀이 세션 — 공부노트를 보고 돌아와도 같은 문제·같은 상태로 ───────── */
var DRILL_SS = 'sqe1.drill_sess';
function drillSig(o) {
  o = o || S;
  return [o.filter, o.order, o.cardFilter || '',
    o.secFilter ? (o.secFilter.tab + '/' + o.secFilter.roman) : '',
    o.hardOnly ? 'h' : '', o.flagOnly ? 'f' : '', o.reviewOnly ? 'r' : ''].join('|');
}
function drillSnapshot() {
  var q = S.list[S.qi] || null;
  return {
    qid: q ? q.i : '', qi: S.qi, listLen: S.list.length, sig: drillSig(),
    tab: S.tab, scrollY: window.scrollY || 0,
    pend: q ? (S.pend[q.i] || '') : '', at: Date.now()
  };
}
/* 지금 보고 있는 문제·필터 상태를 남긴다 (노트로 가거나 앱을 다시 열어도 이어서) */
function saveDrillPos() {
  if (!S.list || !S.list.length) return;
  try {
    S._drillSess = drillSnapshot();
    sessionStorage.setItem(DRILL_SS, JSON.stringify(S._drillSess));
  } catch (e) {}
}
function loadDrillSess() {
  if (S._drillSess) return S._drillSess;
  try {
    var raw = sessionStorage.getItem(DRILL_SS);
    if (raw) { S._drillSess = JSON.parse(raw); return S._drillSess; }
  } catch (e) {}
  return null;
}
function findQById(id) {
  if (!id) return null;
  var src = [S.pool || [], S.q3 || []];
  for (var a = 0; a < src.length; a++) {
    for (var i = 0; i < src[a].length; i++) if (src[a][i].i === id) return src[a][i];
  }
  return null;
}
/* 세션 복원 — 같은 필터 상태일 때만(force면 방금 보던 문제는 반드시 되살림) */
function restoreDrillPos(sess, force) {
  if (!sess || !S.list) return false;
  if (!force && sess.sig !== drillSig()) return false;
  var idx = -1, k;
  for (k = 0; k < S.list.length; k++) if (S.list[k].i === sess.qid) { idx = k; break; }
  if (idx < 0 && sess.qid) {
    var qo = findQById(sess.qid);
    if (qo) { idx = Math.min(sess.qi || 0, S.list.length); S.list.splice(idx, 0, qo); }
  }
  if (!S.list.length) { S.qi = 0; return false; }
  S.qi = idx >= 0 ? idx : Math.min(sess.qi || 0, S.list.length - 1);
  var cur = S.list[S.qi];
  if (sess.pend && cur && !S.mine.prog[cur.i]) S.pend[cur.i] = sess.pend;
  if (sess.tab && TABMAP[sess.tab]) S.tab = sess.tab;
  renderDrill();
  var sy = sess.scrollY || 0;
  requestAnimationFrame(function () { window.scrollTo(0, sy); });
  return true;
}
function updateBackToQBtn() {
  var btn = $('#backToQBtn');
  if (!btn) return;
  var b = S._backFromNote;
  if (S.mode !== 'read' || !b) { btn.hidden = true; return; }
  btn.textContent = '← 문제 ' + (b.num || '') + '번으로 돌아가기';
  btn.hidden = false;
  btn.onclick = backToQuestion;
}
function backToQuestion() {
  var b = S._backFromNote;
  S._backFromNote = null;
  updateBackToQBtn();
  var sess = loadDrillSess();
  if (!sess && b) sess = { qid: b.qid, qi: b.qi, scrollY: b.scrollY, sig: drillSig(), pend: b.pend || '', tab: b.tab };
  setMode('drill');
  if (sess) restoreDrillPos(sess, true);
}
function gotoNote(q) {
  var m = String((q && q.ol) || '').match(/(?:^|›\s*)([IVX]+)(?:\.([A-Z]))?(?:\.(\d+))?/);
  var roman = (m && m[1]) || qRoman(q);
  var subL = m && m[2], subN = m && m[3];
  var tab = q.t;
  var ret = { qi: S.qi, qid: q.i, num: (S.qi || 0) + 1, scrollY: window.scrollY || 0, tab: S.tab, pend: S.pend[q.i] || '' };
  saveDrillPos();                       /* 노트로 떠나기 전 상태를 남겨 둔다 */
  hideResume();
  setMode('read');
  S._backFromNote = ret;
  updateBackToQBtn();
  openTab(tab).then(function () {
    if (!S.data || !roman) { window.scrollTo(0, 0); return; }
    var sec = null, secT = '';
    S.data.s.forEach(function (s) {
      var tp = titleParts((S.lang === 'ko' ? (s.t || s.te) : (s.te || s.t)) || '');
      if (tp.n === roman) { sec = s; secT = tp.t; }
    });
    var node = sec && document.getElementById('sec-' + sec.id);
    if (node) {
      var sub = findSubHeading(node, subL, subN);
      var target = sub || node;
      target.scrollIntoView({ block: 'start' });
      hideResume();
      var label = sub ? (q.ol || (roman + '.' + (subL || '') + (subN ? '.' + subN : ''))) : (roman + '. ' + secT);
      toast(label + ' — 본문으로 이동했어요');
    } else window.scrollTo(0, 0);
  }).catch(function () {});
}

function qCard(q) {
  if (!q) return el('div', 'empty', '끝');
  var wrap = el('div', 'qcard');
  wrap.dataset.q = q.i;
  var mark = S.mine.prog[q.i] || '';
  var picked = mark ? mark[1] : '';
  var pend = mark ? '' : (S.pend[q.i] || '');
  var subBtn = null;
  function paintConfirm() { if (subBtn) subBtn.disabled = !S.pend[q.i]; }

  var meta = el('div', 'qmeta');
  meta.innerHTML = '<span class="tag">' + esc(TABMAP[q.t] ? TABMAP[q.t].n : q.t) + '</span>' +
    (q.diff === 'hard' ? '<span class="hardtag">🔥 고난도</span>' : '') +
    '<span>FLK' + q.f + '</span><span>' + esc(SRCNAME[q.s] || '') + '</span>' +
    '<span class="idx">' + (S.qi + 1) + ' / ' + num(S.list.length) + '</span>';
  var on = qFlagged(q);
  var fb = el('button', 'qflag' + (on ? ' on' : ''), '🚩 다시 볼');
  fb.setAttribute('aria-pressed', on ? 'true' : 'false');
  fb.title = '헷갈린 문제로 표시 — 🚩 깃발 필터로 모아 봅니다';
  fb.onclick = function () { toggleFlag(q, fb); };
  meta.appendChild(fb);
  wrap.appendChild(meta);

  var body = el('div', 'qbody');
  var kk = q.k || {}, ko = S.lang === 'ko';
  var stem = ko ? (kk.st || q.st) : q.st;
  var qq = ko ? (kk.q || q.q) : q.q;
  var opts = (ko && kk.o && Object.keys(kk.o).length) ? kk.o : q.o;
  var act = qAct(q);
  var pStem = el('p', 'qstem');
  pStem.dataset.hk = 'stem';
  pStem.innerHTML = decorate(stem, { act: act }) || '';
  var pQ = el('p', 'qq');
  pQ.dataset.hk = 'qq';
  pQ.innerHTML = decorate(qq, { act: act }) || '';
  body.appendChild(pStem);
  body.appendChild(pQ);
  paintHl(q.i, pStem, 'stem');
  paintHl(q.i, pQ, 'qq');

  var xo = S.xo[q.i] || {};
  Object.keys(opts).sort().forEach(function (k) {
    var row = el('div', 'orow');
    var o = el('button', 'qopt');
    o.dataset.k = k;
    o.dataset.hk = 'opt' + k;
    o.innerHTML = '<span class="k">' + k + '</span><span class="tx">' + decorate(opts[k], { act: act }) + '</span>';
    if (mark) {
      o.disabled = true;
      if (k === q.a) o.classList.add('right');
      if (k === picked && k !== q.a) o.classList.add('wrong');
    } else {
      if (k === pend) o.classList.add('pend');
      if (xo[k]) o.classList.add('gone');
      o.onclick = function () {
        var next = S.pend[q.i] === k ? '' : k;
        S.pend[q.i] = next;
        $$('.orow .qopt', body).forEach(function (n2) {
          n2.classList.toggle('pend', !!next && n2.dataset.k === next);
        });
        paintConfirm();
      };
    }
    row.appendChild(o);
    if (!mark) {
      var x = el('button', 'xdel' + (xo[k] ? ' on' : ''), '✕');
      x.setAttribute('aria-label', k + ' 선지 지우기');
      x.setAttribute('aria-pressed', xo[k] ? 'true' : 'false');
      x.onclick = function () {
        S.xo[q.i] = S.xo[q.i] || {};
        if (S.xo[q.i][k]) {
          delete S.xo[q.i][k];
          o.classList.remove('gone');
          x.classList.remove('on');
          x.setAttribute('aria-pressed', 'false');
        } else {
          S.xo[q.i][k] = 1;
          o.classList.add('gone');
          x.classList.add('on');
          x.setAttribute('aria-pressed', 'true');
        }
      };
      row.appendChild(x);
    }
    body.appendChild(row);
    paintHl(q.i, o, 'opt' + k);
  });
  wrap.appendChild(body);

  var ans = el('div', 'qans');
  if (mark) {
    var why = el('div', 'why ' + (mark[0] === 'r' ? 'ok' : 'bad'));
    var good = mark[0] === 'r';
    why.innerHTML = '<span class="lead">' + mascot(good ? 't' : 'g', good ? { happy: 1 } : { sad: 1 }) +
      (good ? '맞았습니다' : '틀렸습니다') + ' · 정답 ' + esc(q.a) +
      (good && S.combo >= 2 ? ' · ' + S.combo + ' COMBO' : '') + '</span>';
    var whyMain = el('div', 'whymain');
    whyMain.style.marginTop = '6px';
    whyMain.dataset.hk = 'why';
    whyMain.innerHTML = decorate(q.w || '', { act: act });
    why.appendChild(whyMain);
    paintHl(q.i, whyMain, 'why');
    if (q.wo && Object.keys(q.wo).length) {
      var ul = el('ul');
      Object.keys(q.wo).sort().forEach(function (k) {
        if (k === q.a || k === picked) return;
        var li = el('li');
        li.dataset.hk = 'wo_' + k;
        li.innerHTML = '<b>' + k + '</b> ' + decorate(q.wo[k], { act: act });
        ul.appendChild(li);
        paintHl(q.i, li, 'wo_' + k);
      });
      if (picked && q.wo[picked]) {
        var li2 = el('li', '');
        li2.dataset.hk = 'wo_' + picked;
        li2.innerHTML = '<b style="color:var(--red)">' + picked + '</b> ' + decorate(q.wo[picked], { act: act });
        ul.insertBefore(li2, ul.firstChild);
        paintHl(q.i, li2, 'wo_' + picked);
      }
      if (ul.children.length) why.appendChild(ul);
    }
    if (!ko) why.appendChild(el('span', 'kt', '<b style="color:var(--pink)">한국어</b> ' +
      decorate(kk.st || '', { act: act }) + (kk.q ? ' ' + decorate(kk.q, { act: act }) : '')));
    ans.appendChild(why);
    if (q.ol) {
      var ol = el('div', 'ol', '본문 위치 · ' + esc(q.ol) + ' →');
      ol.onclick = function () { gotoOutline(q); };
      ans.appendChild(ol);
    }
    var nb = el('button', 'notego', '📖 관련 노트 바로 보기<span class="arw" aria-hidden="true">→</span>');
    nb.onclick = function () { gotoNote(q); };
    ans.appendChild(nb);
  } else {
    ans.appendChild(el('div', 'why', '<span class="lead">' +
      esc(q.tp || (pend ? '정답 확인을 누르면 채점합니다' : '선지를 고르면 정답 확인이 열립니다')) + '</span>'));
  }
  wrap.appendChild(ans);

  if (q.cd || mark) {
    var subBar = el('div', 'qact-sub');
    if (q.cd) {
      var cb = el('button', '', '🗂️ 쟁점 카드');
      cb.onclick = function () { showCardById(q.cd); };
      subBar.appendChild(cb);
    }
    if (mark) {
      var rs = el('button', '', '↺ 기록 지우기');
      rs.onclick = function () {
        delete S.mine.prog[q.i];
        save('prog:' + q.i, null, 0);
        renderDrill();
      };
      subBar.appendChild(rs);
    }
    wrap.appendChild(subBar);
  }

  var actBar = el('div', 'qact');
  var prev = el('button', '', '← 이전');
  prev.onclick = function () { stepQ(-1); };
  if (!mark) {
    subBtn = el('button', 'pri submit', '정답 확인');
    subBtn.disabled = !pend;
    subBtn.onclick = function () {
      if (!S.pend[q.i]) return;
      gradeQ(q, S.pend[q.i]);
    };
  }
  var next = el('button', mark ? 'pri next-full' : '', '다음 문제 →');
  next.onclick = function () { stepQ(1); };
  actBar.appendChild(prev);
  if (subBtn) actBar.appendChild(subBtn);
  actBar.appendChild(next);
  wrap.appendChild(actBar);
  return wrap;
}
function gotoOutline(q) { gotoNote(q); }

/* ------------------------------------------------------------------ question bank (tab15) */
function openQuestionBank() {
  if (S.mode !== 'read') return Promise.resolve();
  $('#view').innerHTML = '<div class="loading">본문 문제 420개…</div>';
  return loadData('d-q3').then(function (qs) {
    S.q3 = qs;
    var v = $('#view'); v.innerHTML = '';
    var wrap = el('div', 'wrap');
    var head = el('div', 'sec');
    head.innerHTML = '<h2 class="st"><span class="n">BANK</span><span class="tx">본문 연습문제 420</span></h2>';
    var cta = el('div', 'margin-note');
    cta.style.margin = '8px 0 10px';
    cta.innerHTML = '이 탭은 교과서 본문 420문항 목록입니다. <b>피클 500 + 쟁점 863 + 본문 420 + 고난도 98, 전체 1,881문항</b>은 아래 <b>문제</b> 모드에서 바로 풀 수 있습니다. ';
    var goAll = el('button', 'btn pri', '✓ 전체 1,881문항 풀기 →');
    goAll.style.marginTop = '10px';
    goAll.onclick = function () { setMode('drill'); };
    cta.appendChild(document.createElement('br'));
    cta.appendChild(goAll);
    head.appendChild(cta);
    var open = false;
    var btnToggle = el('div', 'collapse-head', '<span>▸</span><span>목록 펼치기</span><span class="cnt">420문제</span>');
    var box = el('div', '');
    box.hidden = true;
    btnToggle.onclick = function () {
      open = !open; box.hidden = !open;
      btnToggle.innerHTML = '<span>' + (open ? '▾' : '▸') + '</span><span>' + (open ? '목록 접기' : '목록 펼치기') + '</span><span class="cnt">420문제</span>';
    };
    head.appendChild(btnToggle);
    head.appendChild(box);
    var byTab = {};
    qs.forEach(function (q) { (byTab[q.t] = byTab[q.t] || []).push(q); });
    Object.keys(byTab).forEach(function (t) {
      var g = el('div', 'csec', esc(TABMAP[t] ? TABMAP[t].n : t) + ' <small>' + byTab[t].length + '</small>');
      box.appendChild(g);
      byTab[t].forEach(function (q) {
        var row = el('button', 'qrow');
        var qq2 = S.lang === 'ko' ? ((q.k && q.k.q) || q.q) : q.q;
        row.innerHTML = '<span class="n">' + q.n + '</span><span class="tx">' + esc(strip(qq2).slice(0, 90)) +
          '<div class="st">' + esc(q.ol || '') + '</div></span>';
        row.onclick = function () { jumpToQuestion(q.i); };
        box.appendChild(row);
      });
    });
    wrap.appendChild(head);
    v.appendChild(wrap);
    var toc = $('#toc'); toc.innerHTML = '';
    var a = el('a', 'cur', '<b>본문 연습문제 420</b>'); toc.appendChild(a);
    $('#crumb').textContent = '본문 연습문제 420';
    updateMini();
    paintReadProg();
  }).catch(function () { $('#view').innerHTML = '<div class="empty">문제 목록을 불러오지 못했어요.</div>'; });
}
function jumpToQuestion(i) {
  S.mode = 'drill'; paintModes(); S.cardFilter = ''; S.filter = 'all'; S.order = 'seq'; S.hardOnly = false;
  if (S.pool) {
    buildList();
    var k = S.list.findIndex(function (q) { return q.i === i; });
    if (k >= 0) S.qi = k;
    renderDrill();
    window.scrollTo(0, 0);
  } else {
    openDrill();
    var wait = setInterval(function () {
      if (!S.pool) return;
      clearInterval(wait);
      buildList();
      var k = S.list.findIndex(function (q) { return q.i === i; });
      if (k >= 0) S.qi = k;
      renderDrill();
    }, 120);
  }
}

/* ------------------------------------------------------------------ cards */
function openCards() {
  $('#view').innerHTML = '<div class="loading">쟁점 카드를 불러오는 중…</div>';
  var tab = (S.tab === 'tab0' || S.tab === 'tab15') ? 'tab1' : S.tab;
  loadData('d-cards-' + tab.replace('tab','')).then(function (d) {
    S.cards = d; S.tab = d.tab; localStorage.setItem('sqe1.tab', d.tab);
    $('#subjName').textContent = TABMAP[d.tab] ? TABMAP[d.tab].n : d.tab;
    paintRail(true);
    renderCards();
  }).catch(function () { $('#view').innerHTML = '<div class="empty">카드를 불러오지 못했어요.</div>'; });
}
function renderCards() {
  var d = S.cards, v = $('#view'), en = S.lang === 'en';
  v.innerHTML = '';
  $('#crumb').textContent = '쟁점 카드 · ' + d.s.reduce(function (n, s) { return n + s.c.length; }, 0) + '장';
  var wrap = el('div', 'cwrap');
  v.appendChild(wrap);
  var tnm = TABMAP[d.tab] || { n: d.tab, e: '' };
  wrap.appendChild(el('div', 'csec', esc(en ? (tnm.e || tnm.n) : (tnm.n + ' 쟁점 카드')) +
    '<small>' + esc(en ? tnm.n : (tnm.e || '')) + ' · ' +
    d.s.reduce(function (n, s) { return n + s.c.length; }, 0) + '장</small>'));
  var toc = $('#toc'); toc.innerHTML = '';
  d.s.forEach(function (sec) {
    wrap.appendChild(el('div', 'csec', esc(en ? (sec.he || sec.h) : sec.h) + (en && sec.h ? '<small>' + esc(sec.h) + '</small>' : '')));
    var a = el('a', '', '<b>' + esc(en ? (sec.he || sec.h) : sec.h) + '</b>');
    a.onclick = function (e) { e.preventDefault(); };
    toc.appendChild(a);
    sec.c.forEach(function (c) {
      var card = el('div', 'icard');
      var head = el('button', 'ih');
      head.innerHTML = '<span class="t">' + esc(en ? (c.te || c.t) : c.t) + '</span><span class="f">' + c.f + '</span>';
      var body = el('div', 'ibody');
      body.hidden = true;
      [['핵심', en ? c.ce : c.c, 'k'], ['근거', en ? c.be : c.b, ''], ['함정', en ? c.xe : c.x, 'x'], ['사례', en ? c.ee : c.e, '']].forEach(function (r) {
        if (!r[1]) return;
        var f = el('div', 'fld ' + r[2]);
        var lab = { '핵심': 'KEY', '근거': 'BASIS', '함정': 'TRAP', '사례': 'FACT' }[r[0]];
        f.innerHTML = '<div class="l">' + lab + '</div><div class="v">' + decorate(r[1], {}) + '</div>';
        body.appendChild(f);
      });
      body.appendChild(el('div', 'num', esc(c.i)));
      var go = el('button', 'go', '이 카드 문제 풀기 →');
      go.onclick = function (e) {
        e.stopPropagation();
        S.cardFilter = c.i; S.filter = 'all'; S.hardOnly = false; S.flagOnly = false; S.reviewOnly = false; S.mode = 'drill'; paintModes();
        if (S.pool) { buildList(); renderDrill(); } else openDrill();
        window.scrollTo(0, 0);
      };
      body.appendChild(go);
      head.onclick = function () {
        body.hidden = !body.hidden;
        card.classList.toggle('on', !body.hidden);
      };
      card.appendChild(head); card.appendChild(body);
      wrap.appendChild(card);
    });
  });
  updateMini();
}
function showCardById(id) {
  var tab = CARD_TAB[String(id).split('-')[0]] || 'tab1';
  loadData('d-cards-' + tab.replace('tab','')).then(function (d) {
    var found = null;
    d.s.forEach(function (s) { s.c.forEach(function (c) { if (c.i === id) found = c; }); });
    if (!found) { toast('카드를 찾지 못했어요'); return; }
    var en = S.lang === 'en';
    var html = '<div class="term">' + esc(en ? found.te : found.t) + '</div><div class="num">' + esc(found.i) + ' · 빈도 ' + found.f + '</div>';
    [['핵심', en ? found.ce : found.c], ['근거', en ? found.be : found.b], ['함정', en ? found.xe : found.x], ['사례', en ? found.ee : found.e]]
      .forEach(function (r) { if (r[1]) html += '<h5>' + r[0] + '</h5><p>' + decorate(r[1], {}) + '</p>'; });
    openSheet('쟁점 카드', html);
  });
}

/* ------------------------------------------------------------------ toc */
var io = null;
function observeSections() {
  if (io) io.disconnect();
  io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var id = e.target.dataset.sec;
      S.sec = id;
      $$('#toc a').forEach(function (a) { a.classList.toggle('cur', a.dataset.go === id); });
      $('#crumb').textContent = e.target.dataset.title || '';
      paintTocState();
    });
  }, { rootMargin: '-58px 0px -72% 0px' });
  $$('.sec').forEach(function (s) { io.observe(s); });
}

/* ── 목차 '권 지도' — 장별 읽음/지금 상태를 기기에 남긴다 ── */
var RKEY = 'sqe1.read';
function readAll() {
  try { var o = JSON.parse(localStorage.getItem(RKEY) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function readSet(tab) {
  var s = readAll()[tab];
  return (s && typeof s === 'object') ? s : {};
}
function readMark(tab, id) {
  if (!id) return;
  var all = readAll(), s = all[tab] || (all[tab] = {});
  if (s[id]) return;
  s[id] = 1;
  try { localStorage.setItem(RKEY, JSON.stringify(all)); } catch (e) {}
  paintTocState();
}
/* 1초마다 보이는 장에 머문 시간을 세어, 4초 넘게 머문 장을 '읽음'으로 */
var rdAcc = {};
function readTick() {
  if (S.mode !== 'read' || !S.data || document.hidden) return;
  var secs = $$('#view .sec');
  if (!secs.length) return;
  var vh = window.innerHeight || 0;
  secs.forEach(function (s) {
    var r = s.getBoundingClientRect();
    var vis = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    if (vis < vh * 0.28) return;
    var k = S.tab + '|' + s.dataset.sec;
    rdAcc[k] = (rdAcc[k] || 0) + 1;
    if (rdAcc[k] === 4) readMark(S.tab, s.dataset.sec);
  });
}
setInterval(readTick, 1000);
function paintTocState() {
  var rows = $$('#toc a.toc-row');
  if (!rows.length) return;
  var rs = readSet(S.tab), done = 0, left = 0;
  rows.forEach(function (a) {
    var id = a.dataset.go, now = id === S.sec, was = !!rs[id];
    a.classList.toggle('now', now);
    a.classList.toggle('read', was);
    var chip = a.querySelector('.ts');
    if (chip) chip.textContent = now ? '지금' : (was ? '읽음' : '');
    if (was) done++; else left += (+a.dataset.mins || 0);
  });
  var pr = $('#tocProg');
  if (pr) pr.textContent = done + '/' + rows.length + '장' + (left ? ' · 남은 ' + left + '분' : ' · 다 읽음');
}
/* 목차를 열었을 때 지금 보는 장이 화면 가운데 오도록 */
function tocScrollNow() {
  var box = $('#toc');
  if (!box) return;
  var row = box.querySelector('a.toc-row.now') || box.querySelector('a.toc-row.read') || box.querySelector('a.toc-row');
  if (!row) return;
  var br = box.getBoundingClientRect(), rr = row.getBoundingClientRect();
  var top = box.scrollTop + (rr.top - br.top) - Math.max(0, (box.clientHeight - rr.height) / 2);
  try { box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { box.scrollTop = Math.max(0, top); }
}
function updateMini() {
  var m = $('#progMini');
  if (!m) return;
  var total = 0, r = 0;
  Object.keys(S.mine.prog).forEach(function (k) { total++; if (S.mine.prog[k][0] === 'r') r++; });
  if (!total) { m.textContent = '아직 푼 문제가 없어요'; return; }
  m.innerHTML = '푼 문제 <b>' + num(total) + '</b> · 맞음 <b style="color:var(--ok)">' + num(r) + '</b>';
}

/* ------------------------------------------------------------------ chrome events */
$('#langBtn').onclick = function () { setLang(S.lang === 'ko' ? 'en' : 'ko'); };function closeDrawer() {
  var r = $('#rail');
  r.classList.remove('open');
  if (r._hd) { r._hd.remove(); r._hd = null; }
  if (r._bg) { r._bg.remove(); r._bg = null; }
}
$('#menu').onclick = function () {
  var r = $('#rail');
  if (r.classList.contains('open')) return closeDrawer();
  r.classList.add('open');
  if (r._hd) { r._hd.remove(); r._hd = null; }
  var hd = el('div', 'drawer-head');
  hd.innerHTML = '<b>목차 · ' + esc(TABMAP[S.tab] ? TABMAP[S.tab].n : '') + '</b><span class="toc-prog" id="tocProg"></span>';
  var x = el('button', 'ic', '✕');
  x.onclick = closeDrawer;
  hd.appendChild(x);
  r.insertBefore(hd, r.firstChild);
  r._hd = hd;
  var bg = el('div', 'sheet-bg');
  bg.onclick = closeDrawer;
  document.body.appendChild(bg);
  r._bg = bg;
  paintTocState();
  setTimeout(tocScrollNow, 40);
};
$('#subjBtn').onclick = openSubjects;
var podBtn = $('#podBtn');
if (podBtn) podBtn.onclick = function () { openPods(S.mode === 'read' ? S.tab : S.tab); };
var subjOpenBtn = $('#subjOpen');
if (subjOpenBtn) subjOpenBtn.onclick = openSubjects;
function openSubjects() {
  openSheet('과목 선택', '<div id="sbox"></div>');
  var box = $('#sbox');
  var groups = [
    { label: 'FLK 1', items: subjList().filter(function (t) { return t.f === 1; }) },
    { label: 'FLK 2', items: subjList().filter(function (t) { return t.f === 2; }) },
    { label: '공통 · 기타', items: subjList().filter(function (t) { return t.f === 0; }) }
  ];
  groups.forEach(function (grp) {
    if (!grp.items.length) return;
    box.appendChild(el('div', 'subj-grp', esc(grp.label)));
    var g = el('div', 'subj-grid');
    grp.items.forEach(function (t) {
      var b = el('button', 'srow');
      var rt = t.q ? num(t.q) + '문항' : (t.lines ? num(t.lines) + '줄' : '');
      b.innerHTML = '<span class="tx"><b>' + esc(t.n) + '</b><span>' + esc(t.e || '') + '</span></span>' +
        '<span class="rt">' + rt + '</span>';
      b.setAttribute('aria-pressed', t.id === S.tab);
      b.onclick = function () { closeSheet(); pickTab(t.id); };
      g.appendChild(b);
    });
    box.appendChild(g);
  });
}
$('#whoBtn').onclick = function () {
  openSheet('저장', (STATIC_HOST
    ? '<p>줄 편집·여백 메모·문제 기록은 <b>이 브라우저</b>에 저장돼요. 기기를 바꾸거나 브라우저 기록을 지우면 사본도 함께 사라져요.</p>'
    : '<p>줄 편집·여백 메모·문제 기록은 서버에 저장되어 <b>모든 기기에서 같게</b> 보여요. 문제 기록도 사람마다 따로 쌓입니다.</p>') +
    '<p class="num">' + (STATIC_HOST ? '이 기기에 저장' : (S.synced ? '연결됨' : '대기 중')) + ' · 남은 저장 ' + (S.pending + Object.keys(queue).length) + '건</p>');
};
function toast(msg) {
  var t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(t._t);
  t._t = setTimeout(function () { t.hidden = true; }, 2300);
}

document.addEventListener('visibilitychange', function () {
  if (document.hidden) { flush(); posSave(); podSavePos(true); }
});
window.addEventListener('pagehide', function () { flush(); podSavePos(true); });

if (window.visualViewport) {
  var vv = window.visualViewport;
  var fix = function () {
    var kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', (kb > 60 ? kb : 0) + 'px');
  };
  vv.addEventListener('resize', fix);
  vv.addEventListener('scroll', fix);
}
window.addEventListener('resize', placeModes);

function showMemoPopup(mn, id) {
  var isUserMemo = !!mn.dataset.mn;
  var body = mn.innerHTML.replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/gi, '');
  var html = '<div class="mn-pop">' + body + '</div>' +
    '<div class="mn-pop-acts"><button type="button" id="mnEditGo">메모 편집</button></div>';
  openSheet(isUserMemo ? '📝 내 메모' : '💬 설명 · 메모', html);
  $('#sheet').classList.add('memo-sheet');
  var btn = $('#mnEditGo');
  if (btn) btn.onclick = function () {
    closeSheet();
    editMemo(id, isUserMemo ? null : mn);
  };
}

var editTopBtn = $('#editBtn');
if (editTopBtn) editTopBtn.onclick = function () { toggleEdit(); };
function toggleEdit() {
  if (S.mode !== 'read') { setMode('read'); setTimeout(function () { enterEdit(); }, 260); return; }
  S.editing ? exitEdit() : enterEdit();
}

/* ------------------------------------------------------------------ 드래그 수정 제안 */
var suggestTimer = null;
function updateSuggestFab() {
  var btn = $('#suggestBtn');
  if (!btn) return;
  if ((S.mode !== 'read' && S.mode !== 'drill') || S.editing) { btn.hidden = true; return; }
  var sel = window.getSelection ? window.getSelection() : null;
  var txt = sel ? String(sel.toString() || '').replace(/\s+/g, ' ').trim() : '';
  if (txt.length < 2 || !sel.rangeCount) { btn.hidden = true; return; }
  var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
  var fnode = sel.focusNode && (sel.focusNode.nodeType === 1 ? sel.focusNode : sel.focusNode.parentElement);
  if (S.mode === 'drill') {
    var qc = (node && node.closest && node.closest('.qcard')) || (fnode && fnode.closest && fnode.closest('.qcard'));
    if (!qc) { btn.hidden = true; return; }
    var q = (S.pool && S.pool[S.qi]) ? S.pool[S.qi] : null;
    S._pendingSuggest = {
      tab: q ? q.t : S.tab,
      subj: (q && TABMAP[q.t]) ? TABMAP[q.t].n : (TABMAP[S.tab] ? TABMAP[S.tab].n : S.tab),
      sec: '문제 ' + (q ? q.i : ''),
      id: q ? ('문제 ' + q.i) : '',
      text: txt.slice(0, 500),
      ts: Date.now()
    };
    btn.hidden = false;
    return;
  }
  if (!node || !node.closest || !node.closest('#view')) { btn.hidden = true; return; }
  var lt = node.closest('[data-id]') || node.closest('[data-bid]');
  var lineId = lt ? (lt.dataset.id || lt.dataset.bid || '') : '';
  S._pendingSuggest = {
    tab: S.tab,
    subj: TABMAP[S.tab] ? TABMAP[S.tab].n : S.tab,
    sec: S.sec || '',
    id: lineId,
    text: txt.slice(0, 500),
    ts: Date.now()
  };
  btn.hidden = false;
}
document.addEventListener('selectionchange', function () {
  clearTimeout(suggestTimer);
  suggestTimer = setTimeout(function () { updateSuggestFab(); updateHlFab(); updateEditSelFab(); positionSelectionFabs(); updateFmtFab(); }, 110);
});
function hideSelFabs() {
  ['#hlBtn', '#suggestBtn', '#editSelBtn'].forEach(function (q) {
    var b = $(q);
    if (b) b.hidden = true;
  });
}
/* ── 드래그 선택 툴바의 「편집」 — 그 줄로 바로 들어간다 ───────── */
function updateEditSelFab() {
  var btn = $('#editSelBtn');
  if (!btn) return;
  if (S.mode !== 'read' || S.editing) { btn.hidden = true; return; }
  var sel = window.getSelection ? window.getSelection() : null;
  if (!sel || !sel.rangeCount || sel.isCollapsed) { btn.hidden = true; return; }
  var txt = String(sel.toString() || '').trim();
  if (!txt) { btn.hidden = true; return; }
  var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
  var lt = node && node.closest ? node.closest('#view .lt[data-id]') : null;
  if (!lt) { lt = null; }
  if (!lt) {
    var f = sel.focusNode && (sel.focusNode.nodeType === 1 ? sel.focusNode : sel.focusNode.parentElement);
    lt = f && f.closest ? f.closest('#view .lt[data-id]') : null;
  }
  if (!lt) { btn.hidden = true; S._editSelLine = null; return; }
  try {
    S._editSelLine = { id: lt.dataset.id, range: sel.getRangeAt(0).cloneRange() };
  } catch (e) { S._editSelLine = { id: lt.dataset.id, range: null }; }
  btn.hidden = false;
}
function goEditFromSelection() {
  var info = S._editSelLine;
  if (!info || !info.id) return;
  var y = window.scrollY || 0;
  var block = lineBlockById(info.id);
  var sp = block ? block.querySelector('.lt') : null;
  if (!sp) return toast('그 줄을 찾지 못했어요');
  hideSelFabs();
  if (!S.editing) enterEdit({ quiet: true });
  startEdit(sp);
  if (info.range) {
    try {
      var s = getSelection();
      s.removeAllRanges();
      s.addRange(info.range);
      S._selRange = info.range.cloneRange();
    } catch (e) {}
  }
  keepScroll(null, y);
  showBar('edit');
}

function positionSelectionFabs() {
  var hl = $('#hlBtn'), sg = $('#suggestBtn'), ed = $('#editSelBtn');
  var showHl = hl && !hl.hidden, showSg = sg && !sg.hidden, showEd = ed && !ed.hidden;
  if (!showHl && !showSg && !showEd) return;
  var sel = window.getSelection ? window.getSelection() : null;
  var range = (sel && sel.rangeCount) ? sel.getRangeAt(0) : S._hlRange;
  if (!range) return;
  /* 여러 줄을 잡으면 전체를 감싸는 상자 — iOS 메뉴 금역을 정확히 피하려고 위·아래 끝을 모두 잰다 */
  var rTop = Infinity, rBot = -Infinity, rLeft = Infinity, rRight = -Infinity, _q;
  var rects = range.getClientRects ? range.getClientRects() : null;
  for (var _i = 0; rects && _i < rects.length; _i++) {
    _q = rects[_i];
    if (!_q || (!_q.width && !_q.height)) continue;
    if (_q.top < rTop) rTop = _q.top;
    if (_q.bottom > rBot) rBot = _q.bottom;
    if (_q.left < rLeft) rLeft = _q.left;
    if (_q.right > rRight) rRight = _q.right;
  }
  if (rBot < rTop) {
    var rect = range.getBoundingClientRect ? range.getBoundingClientRect() : null;
    if (!rect || (!rect.width && !rect.height)) return;
    rTop = rect.top; rBot = rect.bottom; rLeft = rect.left; rRight = rect.right;
  }

  var z = parseFloat(document.documentElement.style.zoom) || 1;
  var vw = Math.min(document.documentElement.clientWidth || 390, (window.innerWidth || 390) / z);
  var vh = Math.min(document.documentElement.clientHeight || 844, (window.innerHeight || 844) / z);
  if (z !== 1) { rTop /= z; rBot /= z; rLeft /= z; rRight /= z; }
  var gap = 8;
  var h = Math.max(hl && !hl.hidden ? hl.offsetHeight : 0, sg && !sg.hidden ? sg.offsetHeight : 0,
    ed && !ed.hidden ? ed.offsetHeight : 0) || 36;
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  /* 아이폰 기본 선택 메뉴(복사하기·찾아보기·번역)는 구절 위에도, 아래에도 뜬다.
     어느 쪽에 뜰지 JS로는 알 수 없으므로 구절 위 64px·아래 64px을 모두 '메뉴 금역'으로 비우고
     그 바깥쪽에만 선다.  ① 구절 아래 바깥(bottom + 72)  ② 구절 위 바깥(top - 72 - 높이)
     ③ 둘 다 막히면(아주 긴 드래그) 하단 독 바로 위 */
  var SB_BAND = 64, SB_CLEAR = SB_BAND + 8, SB_DESK = 8, SB_EDGE = 12, SB_BOTTOM = 18;
  var head = $('.topwrap');
  var hr = head && head.getBoundingClientRect ? head.getBoundingClientRect() : null;
  var hi = ((hr && hr.height ? hr.bottom : 56) / z) + 6;
  var safeB = 0;
  try {
    var _d = document.createElement('div');
    _d.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(_d);
    safeB = _d.offsetHeight || 0;
    if (_d.parentNode) _d.parentNode.removeChild(_d);
  } catch (e) {}
  var lo = vh - SB_BOTTOM - safeB;
  var dock = document.getElementById('thumb');
  if (dock) {
    var dr = dock.getBoundingClientRect();
    if (dr && dr.height) lo = Math.min(lo, dr.top / z - 6);
  }
  ['podbar', 'ttsbar'].forEach(function (id) {
    var b = document.getElementById(id);
    if (!b || b.hidden) return;
    var br = b.getBoundingClientRect();
    if (br && br.height) lo = Math.min(lo, br.top / z - 6);
  });
  var below = rBot + (isTouch ? SB_CLEAR : SB_DESK);
  var above = rTop - (isTouch ? SB_CLEAR : SB_DESK) - h;
  var top;
  if (isTouch) {
    if (below >= hi && below + h <= lo) top = below;
    else if (above >= hi && above + h <= lo) top = above;
    else top = lo - h;
  } else {
    top = below;
    if (top + h > lo) top = Math.max(hi, above);
  }
  if (top + h > lo) top = lo - h;
  if (top < hi) top = hi;
  var wHl = showHl ? (hl.offsetWidth || 92) : 0;
  var wSg = showSg ? (sg.offsetWidth || 102) : 0;
  var wEd = showEd ? (ed.offsetWidth || 74) : 0;
  var nBtn = (showHl ? 1 : 0) + (showSg ? 1 : 0) + (showEd ? 1 : 0);
  var totalW = wHl + wSg + wEd + (nBtn > 1 ? gap * (nBtn - 1) : 0);
  var cx = (rLeft + rRight) / 2;
  var left = Math.round(cx - totalW / 2);
  if (left < SB_EDGE) left = SB_EDGE;
  if (left + totalW > vw - SB_EDGE) left = Math.max(SB_EDGE, vw - SB_EDGE - totalW);

  var cur = left;
  if (showEd) {
    ed.classList.add('near-sel');
    ed.style.top = Math.round(top) + 'px';
    ed.style.left = cur + 'px';
    cur += wEd + gap;
  }
  if (showHl) {
    hl.classList.add('near-sel');
    hl.style.top = Math.round(top) + 'px';
    hl.style.left = cur + 'px';
    cur += wHl + gap;
  }
  if (showSg) {
    sg.classList.add('near-sel');
    sg.style.top = Math.round(top) + 'px';
    sg.style.left = cur + 'px';
  }
}

/* 문제 지문·선지 위 선택 → 형광펜 버튼 */
function updateHlFab() {
  var btn = $('#hlBtn');
  if (!btn) return;
  if (S.mode !== 'drill' && S.mode !== 'read') { btn.hidden = true; return; }
  var sel = window.getSelection ? window.getSelection() : null;
  var txt = sel ? String(sel.toString() || '').trim() : '';
  if (!sel || !sel.rangeCount || txt.length < 1) { btn.hidden = true; return; }
  var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
  var fnode = sel.focusNode && (sel.focusNode.nodeType === 1 ? sel.focusNode : sel.focusNode.parentElement);
  var pick = (node && node.closest && node.closest('.qcard [data-hk]')) ? node : fnode;
  if (!pick || !pick.closest) { btn.hidden = true; return; }
  if (S.mode === 'read') {
    btn.hidden = !(pick.closest('#view .lt[data-id]')) || S.editing;
    return;
  }
  if (!pick.closest('.qcard [data-hk]') && !pick.closest('.qbody')) { btn.hidden = true; S._hlRange = null; return; }
  if (node && node.closest && node.closest('mark.hmk') && (!fnode || fnode === node)) { btn.hidden = true; S._hlRange = null; return; }
  try { S._hlRange = sel.getRangeAt(0).cloneRange(); } catch (e) {}
  btn.hidden = false;
}
document.addEventListener('touchend', function () {
  setTimeout(function () { updateSuggestFab(); updateHlFab(); updateEditSelFab(); positionSelectionFabs(); updateFmtFab(); }, 80);
}, { passive: true });
window.addEventListener('scroll', function () {
  if (($('#hlBtn') && !$('#hlBtn').hidden) || ($('#suggestBtn') && !$('#suggestBtn').hidden) || ($('#editSelBtn') && !$('#editSelBtn').hidden)) {
    positionSelectionFabs();
  }
  if ($('#fmtFab') && !$('#fmtFab').hidden) updateFmtFab();
}, { passive: true });
/* 「편집」 버튼 — 누르면 그 줄로 바로 편집모드 진입 */
var editSelEl = $('#editSelBtn');
if (editSelEl) {
  editSelEl.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  editSelEl.onclick = function (e) { e.preventDefault(); e.stopPropagation(); goEditFromSelection(); };
}

/* 드래그 선택 바로 위 미니 서식 바 — 누를 때 선택이 풀리지 않게 mousedown을 막는다 */
var fmtFabEl = $('#fmtFab');
if (fmtFabEl) {
  fmtFabEl.addEventListener('mousedown', function (e) { e.preventDefault(); });
  fmtFabEl.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var f = b.dataset.f;
    if (S._fabLine) adoptLine(S._fabLine);
    if (f === 'del') deleteSelection();
    else fmt(f);
    updateFmtFab();
  });
}
/* 본문을 새로 톡 친 경우엔 캐시된 드래그 범위를 버린다 (서식이 옛 선택에 붙지 않게) */
document.addEventListener('click', function (e) {
  if (!S.editing || !e.target || !e.target.closest) return;
  if (!e.target.closest('#view .lt')) return;
  var s = window.getSelection ? window.getSelection() : null;
  if (!s || s.isCollapsed) S._selRange = null;
}, true);
var hlBtnEl = $('#hlBtn');
if (hlBtnEl) {
  hlBtnEl.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  hlBtnEl.onclick = function () {
    if (S.mode === 'read') { if (hlReadFromSelection()) hlBtnEl.hidden = true; return; }
    if (hlFromSelection()) hlBtnEl.hidden = true;
  };
}
function getSugQueue() {
  try { return JSON.parse(localStorage.getItem('sqe1.suggest_queue') || '[]') || []; } catch (e) { return []; }
}
function saveSugQueue(q) {
  try { localStorage.setItem('sqe1.suggest_queue', JSON.stringify(q)); } catch (e) {}
}
function formatSugQueue(q) {
  return 'SQE1 스튜디오 수정 제안 (' + q.length + '건)\n\n' + q.map(function (item, idx) {
    return (idx + 1) + '. [' + (item.loc || '') + ']\n- 구절: "' + (item.text || '') + '"' + (item.note ? '\n- 요청: ' + item.note : '');
  }).join('\n\n');
}
function openSugQueue() {
  var q = getSugQueue();
  if (!q.length) {
    openSheet('<span class="g-badge">💡 모아둔 수정 제안</span>', '<p class="def" style="color:var(--text-muted)">아직 담아둔 수정 제안이 없어요. 본문에서 구절을 드래그해 <b>💡 수정 제안</b>으로 모아 보세요!</p>');
    return;
  }
  var fullText = formatSugQueue(q);
  var issueUrl = 'https://github.com/93sangyong-glitch/SQE1/issues/new?title=' +
    encodeURIComponent('SQE1 스튜디오 수정 제안 (' + q.length + '건)') +
    '&body=' + encodeURIComponent(fullText);
  var html =
    '<div class="term g-head">모아둔 수정 제안 (' + q.length + '건)</div>' +
    '<p class="def" style="font-size:12.6px;color:var(--text-muted);margin-bottom:8px">한 번에 복사해 피클에 붙여넣거나 GitHub Issue로 올리면 한꺼번에 반영해 드려요.</p>' +
    '<textarea id="ghSugAll" readonly rows="7" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--hairline-strong);background:var(--bg-subtle);color:var(--text-primary);font-size:12.8px;line-height:1.55;user-select:text;-webkit-user-select:text">' + esc(fullText) + '</textarea>' +
    '<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' +
    '<button id="ghSugCopyAll" class="btn" style="width:100%;justify-content:center;background:var(--accent);color:#fff">📋 전체 한 번에 복사</button>' +
    '<a href="' + esc(issueUrl) + '" target="_blank" rel="noopener" class="btn" style="width:100%;justify-content:center;text-decoration:none">🐙 GitHub Issue로 한 번에 올리기</a>' +
    '<button id="ghSugClear" class="btn" style="width:100%;justify-content:center;color:var(--bad-ink)">🗑️ 제안함 비우기</button>' +
    '</div>';
  openSheet('<span class="g-badge">💡 모아둔 수정 제안</span>', html);
  var cp = $('#ghSugCopyAll');
  if (cp) cp.onclick = function () {
    var ta = $('#ghSugAll');
    if (ta) {
      ta.focus(); ta.select();
      try { ta.setSelectionRange(0, 99999); } catch (e) {}
      try {
        if (document.execCommand('copy')) { toast('전체 ' + q.length + '건 복사했어요! 피클에 붙여넣으세요'); return; }
      } catch (e) {}
    }
    toast('위 박스를 길게 눌러 전체 복사해 주세요');
  };
  var cl = $('#ghSugClear');
  if (cl) cl.onclick = function () {
    saveSugQueue([]);
    closeSheet();
    toast('제안함을 비웠어요');
  };
}
var sBtn = $('#suggestBtn');
if (sBtn) {
  var isGhPages = /github\.io$/i.test(location.hostname || '');
  var persistSuggest = function () {
    if (!S._pendingSuggest) return;
    var raw = JSON.stringify(S._pendingSuggest);
    try { localStorage.setItem('sqe1.suggest_latest', raw); } catch (e) {}
    save('mn:__suggest_latest', raw, 0);
  };
  sBtn.addEventListener('pointerdown', persistSuggest);
  sBtn.addEventListener('click', function (ev) {
    persistSuggest();
    if (!isGhPages) return;
    ev.preventDefault();
    var p = S._pendingSuggest || {};
    var locStr = (p.subj || p.tab || '') + (p.sec ? ' · ' + p.sec : '') + (p.lineId ? ' (' + p.lineId + ')' : '');
    var qTxt = p.text || '';
    var qNow = getSugQueue();
    var html =
      '<div class="term g-head">수정 제안 담아두기</div>' +
      '<p class="def" style="font-size:12.5px;color:var(--text-muted);margin-bottom:8px">' + esc(locStr) + '</p>' +
      '<div style="padding:10px 12px;border-radius:12px;background:var(--bg-subtle);font-size:13.4px;line-height:1.55;margin-bottom:10px">"' + esc(qTxt) + '"</div>' +
      '<textarea id="ghSugNote" rows="3" placeholder="어떻게 고치면 좋을지 메모를 적어 주세요 (예: B 목차 크기 키워줘)" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--hairline-strong);background:var(--bg-surface);color:var(--text-primary);font-size:14px;line-height:1.5;resize:vertical"></textarea>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button id="ghSugAdd" class="btn" style="flex:1;justify-content:center;background:var(--accent);color:#fff">➕ 제안함에 담기</button>' +
      '<button id="ghSugOpenQ" class="btn" style="justify-content:center">📦 ' + qNow.length + '건 보기</button>' +
      '</div>';
    openSheet('<span class="g-badge">💡 수정 제안</span>', html);
    var addBtn = $('#ghSugAdd');
    if (addBtn) addBtn.onclick = function () {
      var note = ($('#ghSugNote') && $('#ghSugNote').value || '').trim();
      var q = getSugQueue();
      q.push({ loc: locStr, text: qTxt, note: note, ts: Date.now() });
      saveSugQueue(q);
      closeSheet();
      sBtn.hidden = true;
      toast('제안함에 담았어요 (총 ' + q.length + '건) · ⚙️에서 한 번에 보내기');
    };
    var openQBtn = $('#ghSugOpenQ');
    if (openQBtn) openQBtn.onclick = function () { openSugQueue(); };
  });
}

/* ═══════════════════════════════════════════════════════════════
   v6 모듈 — 피클 캐릭터 · 읽기 설정 · 듣기 · 학습도구 · 게이미피케이션
   app.js 안에서 함께 동작한다(같은 스코프).
   ═══════════════════════════════════════════════════════════════ */

/* ── 피클 친구들: 실제 피클 자음 캐릭터 14종 (c-*.png) ─────── */
var PALS = {
  d: { img: 'c-d.png', n: 'ㄷ 피클', t: 'ㄷ' },
  g: { img: 'c-g.png', n: 'ㄱ 피클', t: 'ㄱ' },
  n: { img: 'c-n.png', n: 'ㄴ 피클', t: 'ㄴ' },
  r: { img: 'c-r.png', n: 'ㄹ 피클', t: 'ㄹ' },
  m: { img: 'c-m.png', n: 'ㅁ 피클', t: 'ㅁ' },
  b: { img: 'c-b.png', n: 'ㅂ 피클', t: 'ㅂ' },
  s: { img: 'c-s.png', n: 'ㅅ 피클', t: 'ㅅ' },
  o: { img: 'c-o.png', n: 'ㅇ 피클', t: 'ㅇ' },
  j: { img: 'c-j.png', n: 'ㅈ 피클', t: 'ㅈ' },
  ch: { img: 'c-ch.png', n: 'ㅊ 피클', t: 'ㅊ' },
  k: { img: 'c-k.png', n: 'ㅋ 피클', t: 'ㅋ' },
  t: { img: 'c-t.png', n: 'ㅌ 피클', t: 'ㅌ' },
  p: { img: 'c-p.png', n: 'ㅍ 피클', t: 'ㅍ' },
  h: { img: 'c-h.png', n: 'ㅎ 피클', t: 'ㅎ' }
};
var PALKEYS = ['d', 'g', 'n', 'r', 'm', 'b', 's', 'o', 'j', 'ch', 'k', 't', 'p', 'h'];
function palFor(i) { return PALKEYS[Math.abs(i || 0) % PALKEYS.length]; }

/* 듣기·노트북 장식은 그림 위에 얹는 작은 SVG (크기에 맞춰 같이 줄어든다) */
var HP_SVG = '<svg class="pkl-hp" viewBox="0 0 64 64" aria-hidden="true">' +
  '<path d="M10.5 41a21.5 21.5 0 0 1 43 0" fill="none" stroke="#4A4356" stroke-width="4.6" stroke-linecap="round"/>' +
  '<rect x="6" y="37.5" width="9.4" height="15.5" rx="4.7" fill="#4A4356"/>' +
  '<rect x="48.6" y="37.5" width="9.4" height="15.5" rx="4.7" fill="#4A4356"/></svg>';
var LAP_SVG = '<svg class="pkl-lap" viewBox="0 0 64 64" aria-hidden="true">' +
  '<rect x="10" y="56.4" width="44" height="5.8" rx="2.9" fill="#C9C9D4"/>' +
  '<rect x="16.5" y="44.2" width="31" height="12.6" rx="2.4" fill="#F5F5F9" stroke="#C6C6D0" stroke-width="1.4"/>' +
  '<rect x="18.9" y="46.6" width="26.2" height="7.8" rx="1.4" fill="#9ED3FF"/>' +
  '<rect x="28" y="60" width="8" height="1.8" rx=".9" fill="#B6B6C2"/></svg>';
function mascot(kind, opts) {
  opts = opts || {};
  var key = PALS[kind] ? kind : 'd';
  var p = PALS[key];
  var cls = 'pkl' + (opts.cls ? ' ' + opts.cls : '') +
    (opts.happy ? ' pkl-happy' : '') + (opts.sad ? ' pkl-sad' : '');
  return '<span class="' + cls + '" data-pkl="' + key + '" aria-hidden="true">' +
    '<img src="' + p.img + '" alt="" draggable="false" decoding="async">' +
    (opts.headphones ? HP_SVG : '') + (opts.laptop ? LAP_SVG : '') + '</span>';
}

/* ── 읽기 설정 ─────────────────────────────────────────────── */
function cfgGet(k, d) {
  try { var v = localStorage.getItem('sqe1.' + k); return v == null ? d : v; } catch (e) { return d; }
}
function cfgSet(k, v) { try { localStorage.setItem('sqe1.' + k, String(v)); } catch (e) {} }
function seenFlag(k) { try { if (cfgGet(k, '0') !== '1') cfgSet(k, '1'); } catch (e) {} }
var CFG = { fs: 16.5, lh: 1.82, align: 'justify', theme: 'system', blind: false };
function applyCfg() {
  var h = document.documentElement;
  var fs = parseFloat(cfgGet('fs', '16.5')) || 16.5;
  var lh = parseFloat(cfgGet('lh', '1.82')) || 1.82;
  CFG.fs = fs; CFG.lh = lh;
  CFG.align = cfgGet('align', 'justify');
  CFG.theme = cfgGet('theme', 'system');
  CFG.blind = cfgGet('blind', '0') === '1';
  h.style.setProperty('--fs', fs + 'px');
  h.style.setProperty('--lh', String(lh));
  h.classList.toggle('al-left', CFG.align === 'left');
  h.setAttribute('data-theme', CFG.theme);
  h.classList.toggle('blind', CFG.blind);
  paintTopTools();
}
function setCfg(k, v) {
  cfgSet(k, v);
  if (k === 'theme') { CFG.theme = v; document.documentElement.setAttribute('data-theme', v); return; }
  if (k === 'blind') { CFG.blind = v === '1'; document.documentElement.classList.toggle('blind', CFG.blind); paintTopTools(); return; }
  applyCfg();
}

function segHTML(k, opts, cur) {
  return '<div class="segset" data-k="' + k + '">' + opts.map(function (o) {
    return '<button data-v="' + o[0] + '" aria-pressed="' + (String(o[0]) === String(cur)) + '">' + o[1] + '</button>';
  }).join('') + '</div>';
}
function openSettings() {
  var html = '';
  html += syncSectionHtml();
  html += '<div class="set-sec"><div class="set-lab">글자 크기</div>' +
    segHTML('fs', [['15', '작게'], ['16.5', '보통'], ['18', '크게']], cfgGet('fs', '16.5')) + '</div>';
  html += '<div class="set-sec"><div class="set-lab">줄간격</div>' +
    segHTML('lh', [['1.6', '좁게'], ['1.82', '보통'], ['2', '넓게']], cfgGet('lh', '1.82')) + '</div>';
  html += '<div class="set-sec"><div class="set-lab">문단 정렬</div>' +
    segHTML('align', [['justify', '양쪽 맞춤'], ['left', '왼쪽 정렬']], cfgGet('align', 'justify')) + '</div>';
  html += '<div class="set-sec"><div class="set-lab">테마</div>' +
    segHTML('theme', [['system', '시스템'], ['light', '라이트'], ['dark', '다크']], cfgGet('theme', 'system')) + '</div>';
  html += '<div class="set-sec"><div class="set-lab">보기</div>' +
    '<div class="rowset"><div class="rt">영문 병기<span class="rs">한국어 아래 작은 영문 표시</span></div>' +
    '<button class="swi" data-k="eg" data-v="' + (document.documentElement.classList.contains('eg-off') ? '0' : '1') + '" aria-pressed="' +
    (document.documentElement.classList.contains('eg-off') ? 'false' : 'true') + '"></button></div>' +
    '<div class="rowset"><div class="rt">🙈 암기 가리기<span class="rs">파란 핵심어를 덮고, 눌러서 확인</span></div>' +
    '<button class="swi" data-k="blind" data-v="' + (CFG.blind ? '1' : '0') + '" aria-pressed="' + (CFG.blind ? 'true' : 'false') + '"></button></div>' +
    '</div>';
  html += '<div class="set-sec"><div class="set-lab">언어</div>' +
    segHTML('lang', [['ko', '한국어'], ['en', 'English']], S.lang) + '</div>';
  html += '<div class="set-sec"><div class="set-lab">듣기 · 도구</div><div class="set-acts">' +
    '<button class="set-act" data-a="tts"><span class="em">🔊</span>본문 듣기</button>' +
    '<button class="set-act" data-a="pod"><span class="em">🎧</span>팟캐스트</button>' +
    '<button class="set-act" data-a="delta"><span class="em">🧠</span>영국법 함정</button>' +
    '<button class="set-act" data-a="cheat"><span class="em">▦</span>숫자·기한 치트시트</button>' +
    '<button class="set-act" data-a="game"><span class="em">🏅</span>레벨·마스터리</button>' +
    '<button class="set-act" data-a="sugq"><span class="em">💡</span>모아둔 수정 제안 (' + getSugQueue().length + '건)</button>' +
    '<button class="set-act" data-a="poddrive"><span class="em">📁</span>오디오 폴더</button>' +
    '</div></div>';
  openSheet('⚙️ 읽기 설정', html);
  wireSettings();
  syncWire();
  syncStatusRefresh();
}
function wireSettings() {
  $$('#sheetBody .segset').forEach(function (seg) {
    var k = seg.dataset.k;
    $$('button', seg).forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.v;
        $$('button', seg).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        if (k === 'lang') {
          setLang(v);
        } else setCfg(k, v);
        if (k === 'fs' || k === 'lh' || k === 'align') paintSegAll();
      };
    });
  });
  $$('#sheetBody .swi').forEach(function (sw) {
    sw.onclick = function () {
      var k = sw.dataset.k, on = sw.getAttribute('aria-pressed') !== 'true';
      sw.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (k === 'eg') { applyEg(on); try { localStorage.setItem('sqe1.eg', on ? '1' : '0'); } catch (e) {} }
      else setCfg(k, on ? '1' : '0');
    };
  });
  $$('#sheetBody .set-act').forEach(function (b) {
    b.onclick = function () {
      var a = b.dataset.a;
      if (a === 'tts') { closeSheet(); ttsStart(); }
      else if (a === 'pod') { openPods(S.tab); }
      else if (a === 'delta') { openDelta(); }
      else if (a === 'cheat') { openCheat(); }
      else if (a === 'game') { closeSheet(); openGameView(); }
      else if (a === 'sugq') { openSugQueue(); }
      else if (a === 'poddrive') { openPods(S.tab); }
    };
  });
}
function paintSegAll() { /* 선택 상태는 버튼이 직접 표시한다 */ }

/* ⚙️ 상단 버튼 */
var setBtn = document.getElementById('setBtn');
if (setBtn) setBtn.onclick = function () { openSettings(); };

/* ── 암기 가리기: 눌러서 잠깐 보기 ─────────────────────────── */
document.addEventListener('click', function (ev) {
  if (!CFG.blind) return;
  var s = ev.target.closest ? ev.target.closest('strong.hl, .lt span.hl') : null;
  if (!s || S.editing) return;
  ev.preventDefault();
  s.classList.toggle('revealed');
}, true);

/* ── 읽기 모드 형광펜 ─────────────────────────────────────── */
function hlOf(id) { return (S.mine.hl && S.mine.hl[id]) || []; }
function paintRanges(host, ranges, id) {
  if (!host) return;
  $$('mark.hmk.rd', host).forEach(function (m) {
    var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m);
  });
  host.normalize();
  if (!ranges || !ranges.length) return;
  var rr = ranges.map(function (r, i) { return { s: r[0], e: r[1], i: i }; })
    .sort(function (a, b) { return b.s - a.s; });
  rr.forEach(function (rg) {
    var nodes = [], total = 0;
    var tw = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null), n;
    while ((n = tw.nextNode())) { nodes.push([n, total]); total += n.data.length; }
    var segs = [];
    nodes.forEach(function (p) {
      var a = Math.max(rg.s, p[1]), b = Math.min(rg.e, p[1] + p[0].data.length);
      if (b > a) segs.push([p[0], a - p[1], b - p[1]]);
    });
    for (var i = segs.length - 1; i >= 0; i--) {
      var sg = segs[i], node = sg[0], from = sg[1], to = sg[2];
      if (!node.parentNode) continue;
      if (to < node.data.length) node.splitText(to);
      var mid = from > 0 ? node.splitText(from) : node;
      var m = document.createElement('mark');
      m.className = 'hmk rd';
      m.dataset.hid = id; m.dataset.hr = rg.i;
      mid.parentNode.replaceChild(m, mid);
      m.appendChild(mid);
    }
  });
}
function paintReadHl() {
  if (S.mode !== 'read' || !S.data) return;
  $$('#view .lt[data-id]').forEach(function (sp) {
    var id = sp.dataset.id;
    if (!id) return;
    var r = hlOf(id);
    if (r.length || $$('mark.hmk.rd', sp).length) paintRanges(sp, r, id);
  });
}
function hlReadFromSelection() {
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed) return false;
  var range = sel.getRangeAt(0);
  var sc = range.startContainer, ec = range.endContainer;
  var sEl = sc.nodeType === 3 ? sc.parentElement : sc;
  var host = sEl && sEl.closest ? sEl.closest('.lt[data-id]') : null;
  if (!host || !host.contains(ec)) return false;
  var id = host.dataset.id;
  var r0 = document.createRange(); r0.selectNodeContents(host); r0.setEnd(sc, range.startOffset);
  var s = r0.toString().length;
  var r1 = document.createRange(); r1.selectNodeContents(host); r1.setEnd(ec, range.endOffset);
  var e = r1.toString().length;
  if (e <= s) return false;
  var list = hlOf(id).slice();
  list.push([s, e]);
  S.mine.hl = S.mine.hl || {};
  S.mine.hl[id] = list;
  save('hl:' + id, JSON.stringify(list), 300);
  paintRanges(host, list, id);
  try { sel.removeAllRanges(); } catch (err) {}
  toast('형광펜 — 다시 누르면 지울 수 있어요');
  return true;
}
var _hlDelTarget = null, _hlDelTimer = null;
function clearHlDel() {
  if (_hlDelTimer) { clearTimeout(_hlDelTimer); _hlDelTimer = null; }
  _hlDelTarget = null;
  $$('mark.hmk.rd.del').forEach(function (m) { m.classList.remove('del'); });
  var b = $('#hlDelBtn'); if (b) b.hidden = true;
}
var hlDelEl = $('#hlDelBtn');
if (hlDelEl) {
  hlDelEl.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  hlDelEl.onclick = function (e) {
    e.preventDefault(); e.stopPropagation();
    if (!_hlDelTarget) return;
    var id = _hlDelTarget.id, ri = _hlDelTarget.ri;
    var list = hlOf(id).slice();
    if (list[ri]) {
      list.splice(ri, 1);
      if (list.length) S.mine.hl[id] = list; else delete S.mine.hl[id];
      save('hl:' + id, list.length ? JSON.stringify(list) : null, 200);
      var host = $('.lt[data-id="' + id + '"]');
      paintRanges(host, list, id);
      toast('형광펜을 지웠어요');
    }
    clearHlDel();
  };
}
document.addEventListener('click', function (ev) {
  var mk = ev.target && ev.target.closest ? ev.target.closest('mark.hmk.rd') : null;
  if (!mk) {
    if (_hlDelTarget && !(ev.target && ev.target.closest && ev.target.closest('#hlDelBtn'))) clearHlDel();
    return;
  }
  ev.preventDefault();
  ev.stopPropagation();
  var id = mk.dataset.hid, ri = +mk.dataset.hr;
  if (!hlOf(id)[ri]) return;
  if (_hlDelTarget && _hlDelTarget.id === id && _hlDelTarget.ri === ri) {
    clearHlDel();
    return;
  }
  clearHlDel();
  _hlDelTarget = { id: id, ri: ri };
  $$('mark.hmk.rd[data-hid="' + id + '"][data-hr="' + ri + '"]').forEach(function (m) { m.classList.add('del'); });
  var b = $('#hlDelBtn'); if (b) b.hidden = false;
  _hlDelTimer = setTimeout(clearHlDel, 3500);
}, true);

/* ── 숫자 · 기한 접기 + 전 과목 치트시트 ───────────────────── */
function numsBlocks(el, blocks, act, count) {
  var head = el2('button', 'nums-head');
  head.innerHTML = '<span class="cv" aria-hidden="true">▸</span><span class="lb">숫자 · 기한 모음 펼쳐보기</span>' +
    '<span class="cnt">' + num(count) + '항목</span>';
  var body = el2('div', 'nums-body');
  body.hidden = true;
  renderBlocks(body, blocks, act);
  var cheat = el2('button', 'btn', '▦ 전 과목 숫자·기한 치트시트');
  cheat.style.margin = '14px 0 4px';
  cheat.onclick = function (e) { e.stopPropagation(); openCheat(); };
  body.appendChild(cheat);
  head.onclick = function () {
    var on = body.hidden;
    body.hidden = !on;
    head.classList.toggle('on', on);
    head.querySelector('.lb').textContent = on ? '숫자 · 기한 모음 접기' : '숫자 · 기한 모음 펼쳐보기';
  };
  return [head, body];
}
function el2(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

var CHEAT = null;
function openCheat() {
  openSheet('▦ 숫자 · 기한 치트시트', '<div id="cbox"><div class="loading">불러오는 중…</div></div>');
  var done = function (d) {
    CHEAT = d || CHEAT || [];
    var box = $('#cbox');
    if (!box) return;
    if (!CHEAT.length) { box.innerHTML = '<div class="empty">치트시트를 불러오지 못했어요.</div>'; return; }
    box.innerHTML = '';
    CHEAT.forEach(function (g, gi) {
      var wrap = el2('div', 'cheat-grp');
      var head = el2('button', 'ch');
      head.innerHTML = '<span class="cv" aria-hidden="true">▸</span><span>' + esc(TABMAP[g.t] ? TABMAP[g.t].n : g.t) +
        '</span><span class="c">' + num(g.r.length) + '</span>';
      var rows = el2('div', 'cheat-rows');
      rows.hidden = true;
      g.r.forEach(function (r) {
        var row = el2('div', 'cheat-row');
        row.innerHTML = '<div class="k">' + decorate(r[0], {}) + '</div><div class="v">' + strip(r[1]) +
          '</div><div class="d">' + decorate(r[2], {}) + '</div>';
        rows.appendChild(row);
      });
      head.onclick = function () {
        rows.hidden = !rows.hidden;
        wrap.classList.toggle('on', !rows.hidden);
      };
      wrap.appendChild(head); wrap.appendChild(rows);
      box.appendChild(wrap);
    });
  };
  if (CHEAT) return done();
  loadData('d-nums').then(done).catch(function () {
    var box = $('#cbox');
    if (box) box.innerHTML = '<div class="empty">치트시트를 불러오지 못했어요.</div>';
  });
}

/* ── 영국법 함정(Delta) 모아보기 ───────────────────────────── */
function openDelta(tab) {
  seenFlag('deltaseen');
  var cur = tab || (S.tab === 'tab0' || S.tab === 'tab15' ? 'tab1' : S.tab);
  openSheet('🧠 영국법 함정', '<div id="dbox"><div class="loading">불러오는 중…</div></div>');
  var chips = ['tab1', 'tab2', 'tab3', 'tab4', 'tab5', 'tab6', 'tab7', 'tab8', 'tab9', 'tab10', 'tab11', 'tab12', 'tab13', 'tab14'];
  var box = $('#dbox');
  if (!box) return;
  box.innerHTML = '<div class="pod-chips" id="dchips"></div><div id="dlist"></div>';
  var cb = $('#dchips');
  chips.forEach(function (t) {
    var b = el2('button', '', TABMAP[t] ? TABMAP[t].n : t);
    if (!TABMAP[t]) { b.style.display = 'none'; }
    b.setAttribute('aria-pressed', String(t === cur));
    b.onclick = function () { openDelta(t); };
    cb.appendChild(b);
  });
  var list = $('#dlist');
  list.innerHTML = '<div class="loading">불러오는 중…</div>';
  loadData('d-cards-' + cur.replace('tab', '')).then(function (d) {
    list.innerHTML = '';
    var n = 0;
    (d.s || []).forEach(function (sec) {
      (sec.c || []).forEach(function (c) {
        if (!c.x) return;
        n++;
        var b = el2('button', 'delta-row');
        b.innerHTML = '<div class="dt">' + decorate(c.t || '', {}) + '</div><div class="dx">' + decorate(c.x, {}) +
          '</div><div class="dm">' + esc(c.i) + ' · ' + esc(sec.h || '') + '</div>';
        b.onclick = function () { closeSheet(); showCardById(c.i); };
        list.appendChild(b);
      });
    });
    if (!n) list.innerHTML = '<div class="empty">이 과목에 정리된 함정 카드가 없어요.</div>';
    addMistakeJump(cur, list);
  }).catch(function () { list.innerHTML = '<div class="empty">불러오지 못했어요.</div>'; });
}

/* 본문 '자주 하는 실수' 장으로 바로 가는 줄 */
function addMistakeJump(tab, list) {
  loadData('d-' + tab).then(function (bd) {
    var mis = null;
    (bd.s || []).forEach(function (x) {
      if (!mis && (x.t || '').indexOf('자주 하는 실수') >= 0) mis = x;
    });
    if (!mis || !list) return;
    var jb = el2('button', 'ep drive');
    jb.innerHTML = '<span class="ep-cv">📖</span><span class="ep-tx"><b>본문 — 자주 하는 실수</b>' +
      '<span>' + esc(plainTitle(mis.t).slice(0, 46)) + '</span></span>';
    jb.onclick = function () { goSection(tab, mis.id); };
    list.insertBefore(jb, list.firstChild);
  }).catch(function () {});
}
function goSection(tab, secId) {
  closeSheet();
  S.tab = tab;
  setMode('read');
  openTab(tab).then(function () {
    var n = document.getElementById('sec-' + secId);
    if (n) n.scrollIntoView({ block: 'start' });
  }).catch(function () {});
}

/* ── 🎧 팟캐스트 ──────────────────────────────────────────── */
var DRIVE_URL = 'https://drive.google.com/drive/folders/1_nCXM3BvIXxIh8-jAftA-KWFcgEr-7Zm';
/* 정적 호스팅(GitHub Pages) — 서버가 없다. 저장은 기기(localStorage)에만 하고,
   오디오는 audio/<파일>을 그대로 틀고, 목록은 아래 내장 13편을 쓴다.
   피클 미니앱처럼 api/load 가 살아 있는 곳에서는 예전과 똑같이 서버를 먼저 쓴다. */
var STATIC_HOST = /(^|\.)github\.io$/.test(location.hostname) || location.protocol === 'file:';
var STATIC_EPS = [
  { file: 'tab1-p1.mp3', tab: 'tab1', title: 'I. Business Organisations', bytes: 9043630 },
  { file: 'tab1-p2.mp3', tab: 'tab1', title: 'II. Corporate Governance and Compliance', bytes: 4720338 },
  { file: 'tab1-p3.mp3', tab: 'tab1', title: 'III. Finance', bytes: 4366046 },
  { file: 'tab1-p4.mp3', tab: 'tab1', title: 'IV. Partnership', bytes: 3348276 },
  { file: 'tab1-p5.mp3', tab: 'tab1', title: 'V. Insolvency', bytes: 4422971 },
  { file: 'tab1-p6.mp3', tab: 'tab1', title: 'VI. Taxation of Business', bytes: 4207761 },
  { file: 'tab1-p7.mp3', tab: 'tab1', title: 'VII. Common Mistakes', bytes: 4487142 },
  { file: 'tab1-nums.mp3', tab: 'tab1', title: '숫자·기한 모음 — Numbers and Time Limits', bytes: 3809484 },
  { file: 'tab2-glance.mp3', tab: 'tab2', title: '한눈에 보기 — Civil Claim At Glance', bytes: 3771778 },
  { file: 'tab2-p1.mp3', tab: 'tab2', title: 'I. Dispute Resolution Options', bytes: 3591679 },
  { file: 'tab2-p2.mp3', tab: 'tab2', title: 'II. Preliminary Considerations', bytes: 4164772 },
  { file: 'tab2-p3.mp3', tab: 'tab2', title: 'III. Where to Start Proceedings', bytes: 4820248 },
  { file: 'tab2-p4.mp3', tab: 'tab2', title: 'IV. Issuing and Serving Proceedings', bytes: 4841780 }
];
STATIC_EPS.forEach(function (e) { e.status = 'done'; e.subject = ''; e.static = true; });
var POD = { list: null, tab: 'tab1', file: null, title: '', url: null, audio: null, speed: 1, loading: false, part: 0, static: false };
var RATE = [1, 1.25, 1.5, 0.8];

/* ── 이어듣기 ────────────────────────────────────────────────
   트랙별 마지막 재생 위치와 배속을 기기(localStorage)에 남긴다.
   다시 열면 그 지점부터, 끝까지 들은 트랙은 0부터. (계정 동기화 없음) */
var POD_RATE = [0.9, 1, 1.25, 1.5, 1.75, 2];
var PKKEY = 'sqe1.pod';
function podStore() {
  try { var o = JSON.parse(localStorage.getItem(PKKEY) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function podStoreWrite(o) { try { localStorage.setItem(PKKEY, JSON.stringify(o)); } catch (e) {} }
function podProg(file) {
  if (!file) return null;
  var r = podStore()['f:' + file];
  return (r && typeof r === 'object' && r.t > 0) ? r : null;
}
/* 최근에 듣다 만 트랙 — 최신순 */
function podSavedList() {
  var o = podStore(), out = [];
  Object.keys(o).forEach(function (k) {
    if (k.indexOf('f:') !== 0) return;
    var r = o[k];
    if (r && typeof r === 'object' && r.t > 5) {
      out.push({ file: k.slice(2), t: r.t, d: r.d || 0, at: r.at || 0, tab: r.tab || '', title: r.title || k.slice(2) });
    }
  });
  out.sort(function (x, y) { return y.at - x.at; });
  return out;
}
function podSavePos(force, el) {
  var a = el || POD.audio; if (!a) return;
  var file = a._file || POD.file; if (!file) return;
  var d = a.duration || 0, t = a.currentTime || 0;
  if (!d || !isFinite(d) || !isFinite(t)) return;
  if (!force && Math.abs(t - (a._saved || 0)) < 3) return;
  a._saved = t;
  var o = podStore();
  if (t >= d - 8) {                       // 끝까지 들었으면 위치를 지운다 → 다음엔 처음부터
    if (o['f:' + file]) { delete o['f:' + file]; podStoreWrite(o); }
    return;
  }
  o['f:' + file] = { t: Math.round(t), d: Math.round(d), at: Date.now(), tab: a._tab || POD.tab, title: a._title || POD.title };
  podStoreWrite(o);
}
/* 메타데이터가 준비되는 순간 저장된 지점으로 옮긴다 */
function podApplyResume(a, file) {
  var p = podProg(file);
  if (!p) return;
  var go = function () {
    var d = a.duration || 0;
    if (!d || !isFinite(d) || p.t >= d - 8) return;
    try { a.currentTime = Math.max(0, Math.min(p.t, d - 2)); } catch (e) { return; }
    a._saved = a.currentTime;
    podPaint();
    toast('이어서 ' + fmtT(p.t) + '부터 들려드려요');
  };
  if (a.readyState >= 1 && a.duration) go();
  else a.addEventListener('loadedmetadata', go, { once: true });
}
function podSpeedSet(s) {
  POD.speed = s;
  var o = podStore(); o.spd = s; podStoreWrite(o);
  if (POD.audio) { try { POD.audio.playbackRate = s; } catch (e) {} }
  var sp = $('#pbSpd'); if (sp) sp.textContent = s + '×';
}
function podSpeedInit() {
  var s = +podStore().spd;
  if (POD_RATE.indexOf(s) >= 0) POD.speed = s;
}

function podAudio() {
  if (POD.audio) return POD.audio;
  var a = document.createElement('audio');
  a.preload = 'auto';
  a.setAttribute('playsinline', '');
  a.setAttribute('webkit-playsinline', '');
  a.style.display = 'none';
  document.body.appendChild(a);
  a.addEventListener('timeupdate', function () { podPaint(); podSavePos(false, a); });
  a.addEventListener('loadedmetadata', podPaint);
  a.addEventListener('pause', function () { podSavePos(true, a); podPaint(); });
  a.addEventListener('play', podPaint);
  a.addEventListener('ended', function () { podSavePos(true, a); podPaint(); });
  POD.audio = a;
  return a;
}
function fmtT(s) {
  s = Math.max(0, Math.floor(s || 0));
  var m = Math.floor(s / 60), x = s % 60;
  return m + ':' + (x < 10 ? '0' : '') + x;
}
function podPaint() {
  var a = POD.audio; if (!a) return;
  var t = $('#pbTitle'), s = $('#pbTime'), pr = $('#pbProg'), pl = $('#pbPlay');
  if (t) t.textContent = POD.title || '오디오';
  if (s) s.textContent = fmtT(a.currentTime) + ' / ' + fmtT(a.duration);
  if (pr) pr.style.width = (a.duration ? (a.currentTime / a.duration * 100) : 0) + '%';
  if (pl) pl.textContent = a.paused ? '▶' : '❚❚';
}
function stackBars() {
  var p = $('#podbar'), t = $('#ttsbar');
  document.body.classList.toggle('bars2', !!(p && !p.hidden && t && !t.hidden));
}
function podShowBar() {
  var bar = $('#podbar');
  if (!bar) return;
  bar.hidden = false;
  stackBars();
  var cv = $('#pbCv');
  if (cv) cv.innerHTML = mascot(palFor(POD.tab ? +POD.tab.replace('tab', '') : 1), { headphones: 1, cls: 'sm' });
  var sp = $('#pbSpd'); if (sp) sp.textContent = POD.speed + '×';
  podPaint();
  paintTopTools();
}
function podHideBar() { var b = $('#podbar'); if (b) { b.hidden = true; stackBars(); } paintTopTools(); }
function podStop() {
  podSavePos(true);
  if (POD.audio) { try { POD.audio.pause(); } catch (e) {} if (POD.audio.parentNode) POD.audio.parentNode.removeChild(POD.audio); }
  if (POD.url) { try { URL.revokeObjectURL(POD.url); } catch (e) {} }
  POD.url = null; POD.file = null; POD.title = ''; POD.audio = null;
  podHideBar();
}
function podLoad(ep, row) {
  if (POD.loading) { toast('이미 받고 있어요'); return; }
  if (ep.static || POD.static || STATIC_HOST) { podLoadDirect(ep, row); return; }
  if (POD.file === ep.file && POD.url) {
    podShowBar();
    if (POD.audio && POD.audio.paused) podTry(); else if (POD.audio) POD.audio.pause();
    podPaint();
    return;
  }
  podSavePos(true);
  if (POD.audio) { try { POD.audio.pause(); } catch (e) {} if (POD.audio.parentNode) POD.audio.parentNode.removeChild(POD.audio); }
  if (POD.url) { try { URL.revokeObjectURL(POD.url); } catch (e) {} POD.url = null; POD.audio = null; }
  POD.loading = true;
  var CH = 140000, n = Math.max(1, Math.ceil(ep.bytes / CH)), parts = new Array(n), done = 0, next = 0, bad = false;
  var setSt = function (t) {
    var st = row && row.querySelector('.ep-st');
    if (st) st.textContent = t;
  };
  setSt('0%');
  function finish() {
    var blob = new Blob(parts, { type: 'audio/mpeg' });
    POD.url = URL.createObjectURL(blob);
    POD.file = ep.file; POD.title = ep.title; POD.tab = ep.tab;
    POD.loading = false;
    POD.audio = podAudio();
    POD.audio.src = POD.url;
    POD.audio.playbackRate = POD.speed;
    POD.audio._file = ep.file; POD.audio._tab = ep.tab; POD.audio._title = ep.title;
    podApplyResume(POD.audio, ep.file);
    setSt('▶ 재생');
    if (row) { row.classList.add('cur'); }
    podShowBar();
    podTry();
  }
  function worker() {
    if (bad) return;
    var i = next++;
    if (i >= n) return;
    var off = i * CH, len = Math.min(CH, ep.bytes - off);
    fetch('api/audio_chunk?file=' + encodeURIComponent(ep.file) + '&offset=' + off + '&len=' + len)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(function (b) {
        parts[i] = b; done++;
        setSt(Math.round(done / n * 100) + '%');
        if (done === n) finish(); else worker();
      })
      .catch(function () {
        bad = true; POD.loading = false; setSt('다시');
        toast('오디오를 받지 못했어요 — 다시 눌러 주세요');
      });
  }
  for (var w = 0; w < 6; w++) worker();
}
/* 정적 호스팅 — audio/<파일>을 <audio src>로 바로 튼다(구간 요청 없음). */
function podLoadDirect(ep, row) {
  if (POD.file === ep.file && POD.audio) {
    podShowBar();
    if (POD.audio.paused) podTry(); else POD.audio.pause();
    podPaint();
    return;
  }
  podSavePos(true);
  if (POD.audio) { try { POD.audio.pause(); } catch (e) {} if (POD.audio.parentNode) POD.audio.parentNode.removeChild(POD.audio); }
  if (POD.url) { try { URL.revokeObjectURL(POD.url); } catch (e) {} POD.url = null; }
  POD.audio = null;
  POD.file = ep.file; POD.title = ep.title || ep.file; POD.tab = ep.tab || POD.tab;
  POD.audio = podAudio();
  POD.audio.src = 'audio/' + ep.file;
  POD.audio.playbackRate = POD.speed;
  POD.audio._file = ep.file; POD.audio._tab = POD.tab; POD.audio._title = POD.title;
  podApplyResume(POD.audio, ep.file);
  var st = row && row.querySelector('.ep-st');
  if (st) st.textContent = '▶ 재생';
  if (row) row.classList.add('cur');
  podShowBar();
  podTry();
}
function podTry() {
  var a = POD.audio; if (!a) return;
  seenFlag('podheard');
  var pr = a.play();
  if (pr && pr.catch) pr.catch(function () {
    podPaint();
    toast('아래 ▶ 를 누르면 재생돼요');
  });
  podPaint();
}
function openPods(tab) {
  POD.tab = tab || (S.tab === 'tab0' || S.tab === 'tab15' ? 'tab1' : S.tab);
  openSheet('🎧 팟캐스트', '<div id="pbox"><div class="loading">에피소드를 불러오는 중…</div></div>');
  paintTopTools();
  var paint = function (d) {
    POD.list = d;
    POD.static = !!(d && d.static);
    var box = $('#pbox');
    if (!box) return;
    var eps = (d && d.episodes) || [];
    var doneN = eps.filter(function (e) { return e.status === 'done'; }).length;
    var subs = [];
    eps.forEach(function (e) { if (e.tab && subs.indexOf(e.tab) < 0) subs.push(e.tab); });
    if (subs.indexOf(POD.tab) < 0 && subs.length) POD.tab = subs[0];
    box.innerHTML = '';
    var hero = el2('div', 'pod-hero');
    hero.innerHTML = mascot(palFor(2), { headphones: 1, happy: 1 }) +
      '<div class="ph-tx"><b>' + num(doneN) + '개 에피소드 준비됨</b><span>본문을 소리로 듣는 팟캐스트예요. 나머지 과목은 계속 만들어지고 있어요.</span></div>';
    box.appendChild(hero);
    var chips = el2('div', 'pod-chips');
    subs.forEach(function (t) {
      var b = el2('button', '', TABMAP[t] ? TABMAP[t].n : t);
      b.setAttribute('aria-pressed', String(t === POD.tab));
      b.onclick = function () { POD.tab = t; paint(POD.list); };
      chips.appendChild(b);
    });
    box.appendChild(chips);
    /* 이어 듣기 — 최근에 듣다 만 트랙(최대 3개) */
    var saved = podSavedList(), byFile = {};
    eps.forEach(function (e) { byFile[e.file] = e; });
    var rec = saved.filter(function (r) { return byFile[r.file]; });
    if (rec.length) {
      var rb = el2('div', 'pod-recent');
      rb.innerHTML = '<div class="pr-lb">이어 듣기</div>';
      rec.slice(0, 3).forEach(function (r) {
        var e = byFile[r.file];
        var pc = Math.max(1, Math.min(100, Math.round(r.t / Math.max(1, r.d) * 100)));
        var b = el2('button', 'ep prec');
        b.innerHTML = '<span class="ep-cv">' + mascot(palFor(1), { headphones: 1, happy: 1 }) + '</span>' +
          '<span class="ep-tx"><b>' + esc(e.title) + '</b><span>' + fmtT(r.t) + '부터 · ' + pc + '% 들었음</span></span>' +
          '<span class="ep-st">이어 ▶</span>';
        b.onclick = function () { podLoad(e, null); };
        rb.appendChild(b);
      });
      box.appendChild(rb);
    }
    var list = el2('div', '');
    eps.filter(function (e) { return e.tab === POD.tab; }).forEach(function (e, i) {
      var row = el2('button', 'ep' + (e.status === 'done' ? '' : ' todo') + (POD.file === e.file ? ' cur' : ''));
      var pg = podProg(e.file);
      var pct = pg ? Math.max(1, Math.min(100, Math.round(pg.t / Math.max(1, pg.d) * 100))) : 0;
      var st = e.status === 'done' ? (POD.file === e.file ? '재생 중' : (pg ? fmtT(pg.t) + '부터' : '▶')) : '준비 중';
      row.innerHTML = '<span class="ep-cv">' + mascot(palFor(i), { headphones: 1 }) + '</span>' +
        '<span class="ep-tx"><b>' + esc(e.title) + '</b><span>' + esc(TABMAP[e.tab] ? TABMAP[e.tab].n : e.tab) +
        ' · ' + (e.bytes ? (e.bytes / 1048576).toFixed(1) + 'MB' : '') + '</span></span>' +
        '<span class="ep-st">' + st + '</span>' +
        (pg ? '<span class="ep-pg" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' : '');
      if (e.status === 'done') row.onclick = function () { podLoad(e, row); };
      else row.onclick = function () { toast('이 에피소드는 아직 만들어지지 않았어요'); };
      list.appendChild(row);
    });
    box.appendChild(list);
    var dr = el2('a', 'ep drive');
    dr.href = DRIVE_URL; dr.target = '_blank'; dr.rel = 'noopener';
    dr.innerHTML = '<span class="ep-cv">📁</span><span class="ep-tx"><b>Google Drive 폴더 열기</b><span>원본 오디오 · 전체 목록</span></span>';
    box.appendChild(dr);
  };
  if (POD.list) return paint(POD.list);
  if (STATIC_HOST) { paint({ ok: true, drive: DRIVE_URL, episodes: STATIC_EPS, static: true }); return; }
  api('api/podcasts').then(paint).catch(function () {
    // 백엔드가 없으면(정적 호스팅) 내장 13편 목록으로 그대로 동작한다
    paint({ ok: true, drive: DRIVE_URL, episodes: STATIC_EPS, static: true });
  });
}
(function wirePod() {
  var pb = $('#pbPlay'), bk = $('#pbBack'), fw = $('#pbFwd'), sp = $('#pbSpd'), x = $('#pbX');
  if (pb) pb.onclick = function () {
    var a = POD.audio; if (!a) return;
    if (a.paused) podTry(); else a.pause();
    podPaint();
  };
  if (bk) bk.onclick = function () { var a = POD.audio; if (a) { a.currentTime = Math.max(0, a.currentTime - 15); podPaint(); } };
  if (fw) fw.onclick = function () { var a = POD.audio; if (a) { a.currentTime = Math.min(a.duration || 0, a.currentTime + 15); podPaint(); } };
  if (sp) sp.onclick = function () {
    var i = (POD_RATE.indexOf(POD.speed) + 1) % POD_RATE.length;
    podSpeedSet(POD_RATE[i]);
    toast('배속 ' + POD.speed + '×');
  };
  podSpeedInit();
  if (x) x.onclick = function () { podStop(); };
})();

/* ── 🔊 본문 듣기(TTS) ────────────────────────────────────── */
var TTS = { on: false, items: [], i: 0, rate: 1, playing: false };
function ttsSupported() {
  return typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function';
}
function ttsSent(txt) {
  var out = [], buf = '';
  for (var i = 0; i < txt.length; i++) {
    var c = txt[i];
    buf += c;
    if ((c === '.' || c === '!' || c === '?' || c === '。') && (i + 1 >= txt.length || /\s/.test(txt[i + 1]))) {
      if (buf.trim()) out.push(buf.trim());
      buf = '';
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}
function ttsCollect() {
  var items = [];
  var root = null;
  if (S.sec) root = document.getElementById('sec-' + S.sec);
  if (!root) {
    var y = window.scrollY + 120;
    var secs = $$('#view .sec');
    for (var i = 0; i < secs.length; i++) {
      if (secs[i].offsetTop >= y - 200) { root = secs[i]; break; }
    }
    if (!root) root = secs[0];
  }
  if (!root) return items;
  var secTop = root.offsetTop;
  $$('.lt', root).forEach(function (el) {
    if (el.closest('.mn') || el.closest('.sh') || !el.textContent.trim()) return;
    ttsSent(el.textContent.replace(/\s+/g, ' ').trim()).forEach(function (t) {
      items.push({ t: t, el: el, top: secTop });
    });
  });
  return items;
}
function ttsStart() {
  if (S.mode !== 'read') { setMode('read'); setTimeout(ttsStart, 320); return; }
  if (!ttsSupported()) return ttsUnsupported();
  var items = ttsCollect();
  if (!items.length) { toast('읽을 본문이 없어요'); return; }
  TTS.items = items; TTS.i = 0; TTS.on = true; TTS.playing = false;
  var bar = $('#ttsbar');
  if (bar) {
    bar.hidden = false;
    stackBars();
    var cv = $('#tbCv');
    if (cv) cv.innerHTML = mascot(palFor(3), { headphones: 1, happy: 1 });
    var sp = $('#tbSpd'); if (sp) sp.textContent = TTS.rate + '×';
  }
  paintTopTools();
  ttsSpeak();
}
function ttsNotifyBar(txt) {
  var el = $('#tbLine'); if (el) el.textContent = txt;
}
function ttsSpeak() {
  if (!TTS.on) return;
  if (TTS.i >= TTS.items.length) { ttsStop(true); return; }
  var it = TTS.items[TTS.i];
  $$('.tts-now').forEach(function (n) { n.classList.remove('tts-now'); });
  if (it.el) {
    it.el.classList.add('tts-now');
    var r = it.el.getBoundingClientRect();
    if (r.top < 120 || r.bottom > window.innerHeight - 140) {
      try { it.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }
  }
  ttsNotifyBar(it.t);
  var u = new SpeechSynthesisUtterance(it.t);
  u.lang = 'ko-KR';
  u.rate = TTS.rate;
  u.onend = function () { if (!TTS.on) return; TTS.i++; ttsSpeak(); };
  u.onerror = function () { TTS.playing = false; paintTtsPlay(); };
  try { window.speechSynthesis.speak(u); } catch (e) { ttsUnsupported(); return; }
  TTS.playing = true;
  paintTtsPlay();
}
function paintTtsPlay() {
  var b = $('#tbPlay'); if (b) b.textContent = TTS.playing ? '❚❚' : '▶';
}
function ttsStop(done) {
  TTS.on = false; TTS.playing = false;
  try { window.speechSynthesis.cancel(); } catch (e) {}
  $$('.tts-now').forEach(function (n) { n.classList.remove('tts-now'); });
  var bar = $('#ttsbar'); if (bar) bar.hidden = true;
  stackBars();
  paintTopTools();
  if (done) toast('끝까지 읽었어요');
}
function ttsUnsupported() {
  var body = '<div class="pod-hero">' + mascot('h', { sad: 1 }) +
    '<div class="ph-tx"><b>이 화면은 소리 읽기를 지원하지 않아요</b><span>대신 과목별 팟캐스트로 같은 본문을 들을 수 있어요.</span></div></div>';
  openSheet('🔊 본문 듣기', body +
    '<button class="btn pri" id="ttsPod" style="width:100%;margin-top:6px">🎧 이 과목 팟캐스트 열기</button>');
  var b = $('#ttsPod');
  if (b) b.onclick = function () { openPods(S.tab); };
}
(function wireTts() {
  var pl = $('#tbPlay'), nx = $('#tbNext'), sp = $('#tbSpd'), x = $('#tbX');
  if (pl) pl.onclick = function () {
    if (!TTS.on) return ttsStart();
    if (TTS.playing) { try { window.speechSynthesis.pause(); } catch (e) {} TTS.playing = false; }
    else { try { window.speechSynthesis.resume(); } catch (e) {} TTS.playing = true; }
    paintTtsPlay();
  };
  if (nx) nx.onclick = function () {
    if (!TTS.on) return;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    TTS.i++; ttsSpeak();
  };
  if (sp) sp.onclick = function () {
    var i = (RATE.indexOf(TTS.rate) + 1) % RATE.length;
    TTS.rate = RATE[i];
    sp.textContent = TTS.rate + '×';
    if (TTS.on) { try { window.speechSynthesis.cancel(); } catch (e) {} ttsSpeak(); }
  };
  if (x) x.onclick = function () { ttsStop(); };
})();

/* ── 상단 아이콘: 🔊 본문 듣기 · 🙈 암기 가리기 · 🎧 팟캐스트 ── */
function podOpen() {
  var b = $('#podbar'); if (b && !b.hidden) return true;
  var sh = $('#sheet'), tt = $('#sheetTitle');
  return !!(sh && !sh.hidden && tt && String(tt.textContent).indexOf('팟캐스트') >= 0);
}
function paintTopTools() {
  var a = $('#ttsTopBtn'); if (a) a.setAttribute('aria-pressed', TTS.on ? 'true' : 'false');
  var b = $('#blindTopBtn'); if (b) b.setAttribute('aria-pressed', CFG.blind ? 'true' : 'false');
  var p = $('#podTopBtn'); if (p) p.setAttribute('aria-pressed', podOpen() ? 'true' : 'false');
  var q = $('#podBtn'); if (q) q.setAttribute('aria-pressed', podOpen() ? 'true' : 'false');
}
(function wireTopTools() {
  var a = $('#ttsTopBtn'), b = $('#blindTopBtn'), p = $('#podTopBtn');
  if (a) a.onclick = function () {
    if (TTS.on) ttsStop(); else ttsStart();
    paintTopTools();
  };
  if (b) b.onclick = function () {
    var on = !CFG.blind;
    setCfg('blind', on ? '1' : '0');
    paintTopTools();
    toast(on ? '🙈 암기 가리기 켜짐 — 파란 핵심어를 누르면 보여요' : '암기 가리기 꺼짐');
  };
  if (p) p.onclick = function () {
    if (podOpen()) podStop(); else openPods(S.tab);
    paintTopTools();
  };
  paintTopTools();
})();

/* ── 게이미피케이션: XP · 숙달 단계 · 레벨 · 스트릭 · 배지 ────
   XP는 '처음 넘어선 숙달 단계'에만 준다 — 맞힌 문제를 다시 풀어도 무한 적립되지 않는다.
   오답에도 감점은 없다. 기록은 localStorage + api/mine(kv)의 기존 키만 쓴다. */

/* 레벨 1~50 — 영국 법조 경력 칭호 */
var RANKS = [[50, 'KC'], [40, 'Partner'], [30, 'Associate'], [20, 'Solicitor'], [10, 'Trainee'], [1, '수험생']];
var LEVELS = [];
(function () {
  for (var i = 1; i <= 50; i++) {
    var nm = '수험생';
    for (var r = 0; r < RANKS.length; r++) { if (i >= RANKS[r][0]) { nm = RANKS[r][1]; break; } }
    LEVELS.push({ x: Math.round(25 * Math.pow(i - 1, 2) + 25 * (i - 1)), n: nm, lv: i });
  }
})();
function levelOf(xp) {
  var lv = 0;
  for (var i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].x) lv = i;
  return { i: lv, cur: LEVELS[lv], next: LEVELS[lv + 1] || null };
}

var GAME = { xp: 0, days: {}, badges: {}, combo: 0, best: 0 };
var SEEN = {};
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function dayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayStr() { return dayStr(); }
function gameInit() {
  var raw = (S.kv && S.kv['game:state']) || null;
  if (!raw) raw = cfgGet('game', '');
  if (raw) {
    try {
      var o = JSON.parse(raw);
      GAME.xp = o.xp || 0; GAME.days = o.days || {}; GAME.badges = o.badges || {}; GAME.best = o.best || 0;
    } catch (e) {}
  }
  gameRebase();
  gameSaveQuiet();
  paintGame();
  paintTopTools();
}
function gameSaveQuiet() {
  var raw = JSON.stringify({ xp: GAME.xp, days: GAME.days, badges: GAME.badges, best: GAME.best });
  cfgSet('game', raw);
  if (S.kv) S.kv['game:state'] = raw;
  return raw;
}
function gameSave() { save('game:state', gameSaveQuiet(), 900); }
function dayRec(t) { return GAME.days[t] || (GAME.days[t] = { q: 0, lines: 0 }); }
function attended(rec) { return !!rec && (rec.q >= 1 || rec.lines >= 10); }

/* ── 숙달 단계: 0 안 풂 · 1 틀림 · 2 한 번 맞힘 · 3 복습 맞힘 · 4 숙달 ── */
var MST = ['안 풂', '틀림', '한 번 맞힘', '복습 맞힘', '숙달'];
function masteryOf(id) {
  var m = S.mine.prog && S.mine.prog[id];
  if (!m) return 0;
  if (m[0] === 'w') return 1;
  var s = (S.mine.srs && S.mine.srs[id]) || null;
  var reps = s ? (s.reps || 0) : 0, iv = s ? (s.interval || 0) : 0;
  if (iv >= 21 || reps >= 4) return 4;
  if (reps >= 2) return 3;
  return 2;
}
function mstCounts() {
  var c = [0, 0, 0, 0, 0];
  Object.keys(S.mine.prog || {}).forEach(function (id) { c[masteryOf(id)]++; });
  return c;
}
/* 단계가 올라간 만큼만 XP — 0→틀림 2 · 0→맞힘 6 · 틀림→맞힘 4 · →복습 3 · →숙달 6 */
function xpGain(before, after) {
  if (after <= before) return 0;
  if (before === 0) return after === 1 ? 2 : 6;
  if (before === 1) return 4;
  if (before === 2) return 3;
  if (before === 3) return 6;
  return 0;
}
/* 이미 풀어 둔 기록에서 XP·숙달도 소급 계산 (최댓값만 올린다) */
function gameRebase() {
  var xp = 0;
  Object.keys(S.mine.prog || {}).forEach(function (id) {
    var st = masteryOf(id);
    if (st === 1) xp += 2; else if (st === 2) xp += 6; else if (st === 3) xp += 13; else if (st === 4) xp += 19;
  });
  var lines = 0;
  Object.keys(GAME.days || {}).forEach(function (k) { lines += (GAME.days[k].lines || 0); });
  xp += Math.floor(lines / 25);
  if (xp > GAME.xp) GAME.xp = xp;
}

/* ── 연속 학습: 주 1회 '쉬는 날'은 끊기지 않는다 ─────────── */
function weekKey(d) {
  var t = new Date(d.getTime());
  var off = (t.getDay() + 6) % 7;            // 월요일 시작
  t.setDate(t.getDate() - off);
  return dayStr(t);
}
function gameStreak() {
  var n = 0, d = new Date(), first = true, pass = {};
  for (var i = 0; i < 400; i++) {
    var a = attended(GAME.days[dayStr(d)]);
    if (a) n++;
    else if (first) { /* 오늘 아직 안 했으면 어제까지로 센다 */ }
    else {
      var wk = weekKey(d);
      if (pass[wk]) break;
      pass[wk] = 1;                          // 이번 주 쉬는 날 1회는 보호
    }
    first = false;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function addXp(n) {
  if (!n) return;
  var before = levelOf(GAME.xp).i;
  GAME.xp += n;
  var after = levelOf(GAME.xp);
  if (after.i > before) toast('🎉 Lv.' + (after.i + 1) + ' ' + after.cur.n + ' — 레벨 업!');
  gameSave();
  paintGame();
}
function gameQ(delta) {
  var t = todayStr(), r = dayRec(t);
  r.q = Math.max(0, r.q + (delta || 1));
  gameSave();
  paintGame();
}
function gameLines(add) {
  if (!add) return;
  var r = dayRec(todayStr());
  var before = Math.floor(r.lines / 25);
  r.lines += add;
  if (Math.floor(r.lines / 25) > before) addXp(1);
  gameSave();
  paintGame();
}
function dailyGoal() {
  var r = GAME.days[todayStr()] || { q: 0, lines: 0 };
  var pq = Math.min(1, r.q / 10), pl = Math.min(1, r.lines / 30);
  return { q: r.q, lines: r.lines, p: Math.max(pq, pl), done: pq >= 1 || pl >= 1 };
}
function paintGame() {
  var gb = $('#gameBtn');
  if (gb) {
    var lv = levelOf(GAME.xp);
    gb.innerHTML = studyMascot() + '<span class="gbtn-lv">Lv.' + (lv.i + 1) + '</span>';
    if (!gb._wired) {
      gb._wired = 1;
      gb.onclick = function () { openGameView(); };
    }
  }
  var el = $('#gamebar');
  if (!el) return;
  el.hidden = true;
}
function trackLines() {
  if (S.mode !== 'read' || !S.data) return;
  var t = todayStr(), vh = window.innerHeight, add = 0;
  var rec = GAME.days[t];
  $$('#view .lt[data-id]').forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < vh - 30 && r.bottom > 70) {
      var k = t + '|' + el.dataset.id;
      if (!SEEN[k]) { SEEN[k] = 1; add++; }
    }
  });
  if (add) gameLines(add);
}
var lineTimer = 0;
window.addEventListener('scroll', function () {
  clearTimeout(lineTimer);
  lineTimer = setTimeout(trackLines, 1100);
}, { passive: true });

function comboShow(n) {
  var old = $('.combo'); if (old) old.remove();
  var d = el2('div', 'combo');
  d.innerHTML = mascot('d', { happy: 1 }) + '<span>' + n + ' COMBO!</span>';
  document.body.appendChild(d);
  clearTimeout(comboShow.t);
  comboShow.t = setTimeout(function () { if (d.parentNode) d.remove(); }, 1700);
}
function tabTotals() {
  var out = {};
  if (!S.pool) return out;
  S.pool.forEach(function (q) {
    var o = out[q.t] || (out[q.t] = { n: 0, a: 0, r: 0, m: 0 });
    o.n++;
    var m = S.mine.prog[q.i];
    if (m) { o.a++; if (m[0] === 'r') o.r++; }
    if (masteryOf(q.i) === 4) o.m++;
  });
  return out;
}
/* FLK 진도는 '과목' 기준으로 센다 — 마스터리 보드의 묶음과 숫자가 어긋나지 않게 */
function flkStats() {
  var o = { 0: { n: 0, a: 0, r: 0 }, 1: { n: 0, a: 0, r: 0 }, 2: { n: 0, a: 0, r: 0 } };
  var tot = tabTotals();
  Object.keys(tot).forEach(function (t) {
    var tb = TABMAP[t];
    if (!tb) return;
    var g = o[tb.f || 0];
    g.n += tot[t].n; g.a += tot[t].a; g.r += tot[t].r;
  });
  return o;
}
/* 2027년 7월 SQE1까지 남은 날 · 남은 문제 기준 하루 권장량 */
var SQE1_AT = new Date(2027, 6, 1);
function examInfo() {
  var now = new Date();
  var d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var days = Math.max(0, Math.round((SQE1_AT.getTime() - d0.getTime()) / 86400000));
  var all = S.meta && S.meta.counts ? (S.meta.counts.questions || 0) : 0;
  var done = Object.keys(S.mine.prog || {}).length;
  var left = Math.max(0, all - done);
  return { days: days, left: left, all: all || 1881, done: done, perDay: days ? Math.ceil(left / days) : left };
}
function checkBadges() {
  var tot = tabTotals();
  Object.keys(tot).forEach(function (t) {
    var o = tot[t];
    if (o.n && o.a >= o.n && !GAME.badges[t]) {
      GAME.badges[t] = 1;
      addXp(50);
      gameSave();
      toast('🏅 ' + (TABMAP[t] ? TABMAP[t].n : t) + ' 과목 정복 배지 획득!');
    }
  });
}

/* ── 피클 친구들 (대표 캐릭터) ─────────────────────────────── */
var AVATARS = [
  { k: 'd', n: 'ㄷ 피클', s: 'ㄷ', t: 'ㄷ', e: '기본 친구' },
  { k: 'g', n: 'ㄱ 피클', s: 'ㄱ', t: 'ㄱ', e: '붉은 친구' },
  { k: 'n', n: 'ㄴ 피클', s: 'ㄴ', t: 'ㄴ', e: '주황 친구' },
  { k: 'r', n: 'ㄹ 피클', s: 'ㄹ', t: 'ㄹ', e: '새싹 친구' },
  { k: 'm', n: 'ㅁ 피클', s: 'ㅁ', t: 'ㅁ', e: '단단한 친구' },
  { k: 'b', n: 'ㅂ 피클', s: 'ㅂ', t: 'ㅂ', e: '파란 친구' },
  { k: 's', n: 'ㅅ 피클', s: 'ㅅ', t: 'ㅅ', e: '보랏빛 친구' },
  { k: 'o', n: 'ㅇ 피클', s: 'ㅇ', t: 'ㅇ', e: '동글 친구' },
  { k: 'j', n: 'ㅈ 피클', s: 'ㅈ', t: 'ㅈ', e: '핫핑크 친구' },
  { k: 'ch', n: 'ㅊ 피클', s: 'ㅊ', t: 'ㅊ', e: '분홍 친구' },
  { k: 'k', n: 'ㅋ 피클', s: 'ㅋ', t: 'ㅋ', e: '크림 친구' },
  { k: 't', n: 'ㅌ 피클', s: 'ㅌ', t: 'ㅌ', e: '민트 친구' },
  { k: 'p', n: 'ㅍ 피클', s: 'ㅍ', t: 'ㅍ', e: '초록 친구' },
  { k: 'h', n: 'ㅎ 피클', s: 'ㅎ', t: 'ㅎ', e: '라벤더 친구' },
  { k: 'lap', n: '노트북 피클', s: 'ㄷ＋', t: 'ㄷ', e: 'Lv.2 해금', lock: 2 }
];
function avatarOf() {
  var v = cfgGet('avatar', 'd'), a = null;
  AVATARS.forEach(function (x) { if (x.k === v) a = x; });
  if (!a) return AVATARS[0];
  if (a.lock && levelOf(GAME.xp).i + 1 < a.lock) return AVATARS[0];
  return a;
}
function avatarSvg(a, opts) {
  a = a || avatarOf();
  opts = opts || {};
  if (a.k === 'lap') return mascot('d', { laptop: 1, happy: 1 });
  return mascot(a.k, opts);
}
function avatarImg(a, opts) { return avatarSvg(a, opts); }

/* ── 🎮 성장 · 마스터리 전용 뷰 ──────────────────────────── */
function gvDaysHtml() {
  var out = '<div class="gv-days">', d = new Date();
  for (var i = 6; i >= 0; i--) {
    var dd = new Date(d.getTime() - i * 86400000), k = dayStr(dd);
    var on = attended(GAME.days[k]);
    out += '<div class="gv-day' + (on ? ' on' : '') + (i === 0 ? ' today' : '') + '"><i></i>' + dd.getDate() + '</div>';
  }
  return out + '</div>';
}
function gvHeroHtml() {
  var lv = levelOf(GAME.xp), st = gameStreak(), g = dailyGoal();
  var need = lv.next ? Math.max(0, lv.next.x - GAME.xp) : 0;
  var p = lv.next ? Math.round((GAME.xp - lv.cur.x) / (lv.next.x - lv.cur.x) * 100) : 100;
  p = Math.max(0, Math.min(100, p));
  var mc = mstCounts();
  return '<div class="gv-hero">' +
    '<div class="gv-hrow"><span class="gv-av"><span class="halo"></span>' + avatarSvg(null, { happy: g.done ? 1 : 0 }) + '</span>' +
    '<span class="gv-hx">' +
      '<span class="gv-lv">LV.' + (lv.i + 1) + '</span>' +
      '<b class="gv-title">' + esc(lv.cur.n) + '</b>' +
      '<span class="gv-xp">' + num(GAME.xp) + ' XP' + (lv.next ? ' · 다음까지 ' + num(need) + ' XP' : ' · 최고 레벨') + '</span>' +
      '<span class="gv-bar"><i style="width:' + p + '%"></i></span>' +
    '</span></div>' +
    '<div class="gv-stats">' +
      '<div class="gv-stat"><b>🔥 ' + st + '일</b><span>연속 학습</span></div>' +
      '<div class="gv-stat"><b>' + g.q + '/10</b><span>오늘 문제</span></div>' +
      '<div class="gv-stat"><b>' + num(mc[4]) + '</b><span>숙달 문항</span></div>' +
    '</div>' + gvDaysHtml() +
    '<div class="gv-goal"><span class="gl"><b>' + (g.done ? '오늘 목표 달성 🎉' : '오늘 목표 ' + Math.round(g.p * 100) + '%') +
      '</b><span>문제 ' + g.q + '/10 · 읽은 줄 ' + g.lines + '/30 · 주 1회는 쉬어도 이어집니다</span></span>' +
      '<button class="gv-go" data-go="drill">문제 풀기</button></div>' +
    '</div>';
}
function gvExamHtml() {
  var e = examInfo(), f = flkStats();
  var fp = function (o) { return o.n ? Math.round(o.a / o.n * 100) : 0; };
  return '<div class="gv-exam">' +
    '<div class="gv-ex-h"><span class="gv-ex-l">2027년 7월 SQE1</span><b class="gv-ex-d">D-' + e.days + '</b></div>' +
    '<p class="gv-ex-p">' + (e.left ? '남은 <b>' + num(e.left) + '문항</b> · 하루 <b>' + e.perDay + '문항</b>이면 시험 전에 한 번씩 다 봅니다' : '1,881문항을 한 번씩 다 봤습니다 — 이제 복습만 남았어요') + '</p>' +
    '<div class="gv-flk">' +
      '<div class="gv-fl"><div class="gv-fl-h"><span>FLK 1</span><b>' + num(f[1].a) + '/' + num(f[1].n) + '</b></div><div class="gv-fl-b"><i style="width:' + fp(f[1]) + '%"></i></div></div>' +
      '<div class="gv-fl"><div class="gv-fl-h"><span>FLK 2</span><b>' + num(f[2].a) + '/' + num(f[2].n) + '</b></div><div class="gv-fl-b"><i style="width:' + fp(f[2]) + '%"></i></div></div>' +
    '</div>' +
    '<div class="gv-fl-g">공통 · 기타 ' + num(f[0].a) + '/' + num(f[0].n) + ' · FLK1 정답률 ' + (f[1].a ? Math.round(f[1].r / f[1].a * 100) + '%' : '–') + ' · FLK2 정답률 ' + (f[2].a ? Math.round(f[2].r / f[2].a * 100) + '%' : '–') + '</div>' +
    '</div>';
}
function gvPalsHtml() {
  var cur = avatarOf().k, lv = levelOf(GAME.xp).i + 1;
  return AVATARS.map(function (a) {
    var lock = !!(a.lock && lv < a.lock);
    var sub = lock ? 'Lv.' + a.lock + ' 해금' : (a.k === 'lap' ? '노트북' : '');
    return '<button class="gv-pal' + (lock ? ' lock' : '') + '" data-pal="' + a.k + '"' +
      ' title="' + esc(a.n) + '" aria-label="' + esc(a.n) + '" aria-pressed="' +
      (a.k === cur && !lock ? 'true' : 'false') + '">' +
      '<span class="chk">✓</span>' + avatarSvg(a, { happy: 1 }) +
      '<span class="pn">' + esc(a.s) + '</span>' +
      (sub ? '<span class="pk">' + esc(sub) + '</span>' : '') + '</button>';
  }).join('');
}
function gvSubjHtml() {
  if (!S.pool || !S.pool.length) return '<div class="gv-load">문제 기록을 불러오는 중…</div>';
  var tot = tabTotals(), out = '';
  [['FLK 1', 1], ['FLK 2', 2], ['공통 · 기타', 0]].forEach(function (grp) {
    var list = subjList().filter(function (t) { return t.f === grp[1]; });
    if (!list.length) return;
    var gn = 0, ga = 0;
    list.forEach(function (t) { var o = tot[t.id]; if (o) { gn += o.n; ga += o.a; } });
    out += '<div class="gv-grp">' + grp[0] + '<span>' + num(ga) + '/' + num(gn) + '</span></div>';
    list.forEach(function (t) {
      var o = tot[t.id] || { n: 0, a: 0, r: 0, m: 0 };
      if (!o.n) {
        out += '<button class="gv-subj" data-tab="' + t.id + '">' +
          '<span class="sh"><b>' + esc(t.n) + '</b><span class="mp">' + (t.lines ? num(t.lines) + '줄' : '') + '</span></span>' +
          '<span class="sf">' + esc(t.e || '') + ' — 문제 없이 읽는 과목</span></button>';
        return;
      }
      var pct = Math.round(o.a / o.n * 100), acc = o.a ? Math.round(o.r / o.a * 100) : 0;
      out += '<button class="gv-subj' + (pct >= 100 ? ' full' : '') + '" data-tab="' + t.id + '">' +
        '<span class="sh">' + (GAME.badges[t.id] ? '<span class="bg">🏅</span>' : '') +
        '<b>' + esc(t.n) + '</b><span class="mp">' + num(o.a) + '/' + num(o.n) + '</span></span>' +
        '<span class="sb"><i style="width:' + pct + '%"></i></span>' +
        '<span class="sf">' + pct + '% 진행 · 정답률 ' + (o.a ? acc + '%' : '–') + ' · 숙달 ' + num(o.m || 0) + '</span></button>';
    });
  });
  return out;
}
function gvBadgeList() {
  var tot = tabTotals(), solved = 0, right = 0;
  Object.keys(tot).forEach(function (t) { solved += tot[t].a; right += tot[t].r; });
  var st = gameStreak(), lv = levelOf(GAME.xp).i + 1;
  var f = flkStats();
  var eth = tot['tab4'] || { a: 0, r: 0 };
  return [
    ['🎯', '첫 문제', '1문제 풀기', solved >= 1],
    ['💯', '정답 10', '10문제 맞히기', right >= 10],
    ['🏆', '정답 100', '100문제 맞히기', right >= 100],
    ['🔥', '3일 연속', '3일 연속 학습', st >= 3],
    ['⚡', '7일 연속', '7일 연속 학습', st >= 7],
    ['🎓', 'Solicitor', 'LV.20 달성', lv >= 20],
    ['🎧', '팟캐스트', '에피소드 1편 재생', cfgGet('podheard', '0') === '1'],
    ['🧠', '함정 탐지기', '함정 카드 열어 보기', cfgGet('deltaseen', '0') === '1'],
    ['⚖️', '윤리 수호자', '윤리 50문항 · 정답률 80%', eth.a >= 50 && eth.r >= eth.a * 0.8],
    ['🌐', '이중 언어', 'English 모드로 문제 풀기', cfgGet('enbattle', '0') === '1'],
    ['🏅', '과목 정복', '한 과목 100% 풀기', QORD.some(function (t) { return GAME.badges[t]; })],
    ['🚩', 'FLK1 완주', 'FLK1 전 과목 100%', f[1].n > 0 && f[1].a >= f[1].n]
  ];
}
function gvBadgeHtml() {
  return gvBadgeList().map(function (b) {
    return '<div class="gv-badge' + (b[3] ? '' : ' off') + '"><span class="be">' + b[0] + '</span>' +
      '<span class="bn">' + b[1] + '</span><span class="bd">' + (b[3] ? '달성' : b[2]) + '</span></div>';
  }).join('');
}
function gvDueN(kind) {
  var n = 0;
  if (!S.pool) return 0;
  S.pool.forEach(function (q) {
    var m = S.mine.prog[q.i];
    if (kind === 'wrong' && m && m[0] === 'w') n++;
    if (kind === 'review' && srsDue(q.i)) n++;
  });
  return n;
}
function gvActsHtml() {
  var rv = gvDueN('review'), wr = gvDueN('wrong');
  return '<div class="gv-acts">' +
    '<button class="gv-act" data-go="review"><span class="ae">🔥</span><span class="ax"><b>오늘의 복습</b>' +
    '<span>' + (rv ? num(rv) + '문항 대기' : '지금은 복습할 문제가 없어요') + '</span></span></button>' +
    '<button class="gv-act" data-go="wrong"><span class="ae">🎯</span><span class="ax"><b>약점 공략</b>' +
    '<span>' + (wr ? '틀린 문제 ' + num(wr) + '개' : '틀린 문제가 없어요') + '</span></span></button>' +
    '</div>';
}
function gvRender() {
  var box = $('#gvBody');
  if (!box) return;
  var bl = gvBadgeList();
  box.innerHTML = gvHeroHtml() + gvExamHtml() +
    '<div class="gv-sec"><h3>내 피클 친구들</h3><span class="gv-sub">' + AVATARS.length + '명</span></div>' +
    '<p class="gv-hint">대표 캐릭터를 고르면 노트 위의 피클이 바뀝니다.</p>' +
    '<div class="gv-pals">' + gvPalsHtml() + '</div>' +
    '<div class="gv-sec"><h3>과목 마스터리</h3><span class="gv-sub">15과목 · FLK1 / FLK2</span></div>' +
    '<p class="gv-hint">진행 = 한 번이라도 푼 문항 · 숙달 = 다시 풀어 맞힌 문항</p>' +
    '<div id="gvSubj">' + gvSubjHtml() + '</div>' +
    '<div class="gv-sec"><h3>업적 배지</h3><span class="gv-sub">' +
      bl.filter(function (b) { return b[3]; }).length + '/' + bl.length + '</span></div>' +
    '<div class="gv-badges">' + gvBadgeHtml() + '</div>' +
    gvActsHtml();
  wireGv();
}
var GVOBS = 0;
function openGameView() {
  var g = $('#gview');
  if (!g) return;
  if (g.hidden) { g.hidden = false; document.body.classList.add('gvopen'); g.scrollTop = 0; }
  gvRender();
  if ((!S.pool || !S.pool.length) && !GVOBS) {
    GVOBS = 1;
    prefetchQuestions();
    var w = setInterval(function () {
      var box = $('#gview');
      if (!box || box.hidden) { clearInterval(w); GVOBS = 0; return; }
      if (S.pool && S.pool.length) { clearInterval(w); GVOBS = 0; gvRender(); }
    }, 350);
  }
}
function closeGameView() {
  var g = $('#gview');
  if (!g || g.hidden) return;
  g.hidden = true;
  document.body.classList.remove('gvopen');
  g.scrollTop = 0;
}
function goDrill(kind) {
  closeGameView();
  var wrongN = gvDueN('wrong'), dueN = gvDueN('review');
  if (kind === 'wrong' && S.pool && !wrongN) toast('아직 틀린 문제가 없어요 — 먼저 문제를 풀어 보세요');
  if (kind === 'review' && S.pool && !dueN) toast('지금은 복습할 문제가 없어요 — 문제를 풀면 여기에 다시 모여요');
  S.reviewOnly = kind === 'review';
  S.filter = kind === 'wrong' ? 'wrong' : 'all';
  S.flagOnly = false; S.cardFilter = ''; S.secFilter = null; S.order = 'todo';
  if (S.mode !== 'drill') setMode('drill');
  else { buildList(); renderDrill(); }
  window.scrollTo(0, 0);
}
function wireGv() {
  var back = $('#gvBack');
  if (back) back.onclick = function () { closeGameView(); };
  $$('#gvBody [data-pal]').forEach(function (b) {
    b.onclick = function () {
      var k = b.dataset.pal, a = null;
      AVATARS.forEach(function (x) { if (x.k === k) a = x; });
      if (!a) return;
      if (a.lock && levelOf(GAME.xp).i + 1 < a.lock) {
        toast('LV.' + a.lock + ' 부터 열려요 — 문제를 풀어 경험치를 쌓아 보세요');
        return;
      }
      cfgSet('avatar', k);
      gvRender(); paintGame();
      toast(a.n + ' 선택 — 노트 위 피클이 바뀌었어요');
    };
  });
  $$('#gvBody [data-tab]').forEach(function (b) {
    b.onclick = function () { var t = b.dataset.tab; closeGameView(); pickTab(t); window.scrollTo(0, 0); };
  });
  $$('#gvBody [data-go]').forEach(function (b) {
    b.onclick = function () { goDrill(b.dataset.go); };
  });
}
document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'f') {
    if (S.mode === 'read' || S.mode === 'cards') {
      e.preventDefault();
      openFindBar();
    }
    return;
  }
  var gv = $('#gview');
  if (e.key === 'Escape') {
    var fb = $('#findBar');
    if (fb && !fb.hidden) { e.preventDefault(); closeFindBar(); return; }
    if (gv && !gv.hidden) { e.preventDefault(); closeGameView(); }
  }
});

/* ------------------------------------------------------------------ 노트 내 찾기 (Ctrl+F) */
function clearFindMarks() {
  var view = $('#view');
  if (!view) return;
  var marks = view.querySelectorAll('mark.find-hit');
  for (var i = 0; i < marks.length; i++) {
    var mk = marks[i], p = mk.parentNode;
    if (!p) continue;
    p.replaceChild(document.createTextNode(mk.textContent || ''), mk);
    p.normalize();
  }
  S._findHits = [];
  S._findIdx = -1;
}
function updateFindCount() {
  var elCnt = $('#findCount');
  if (!elCnt) return;
  var n = (S._findHits && S._findHits.length) || 0;
  var idx = n ? ((S._findIdx >= 0 ? S._findIdx : 0) + 1) : 0;
  elCnt.textContent = idx + '/' + n;
}
function focusFindHit(idx) {
  var hits = S._findHits || [];
  if (!hits.length) { S._findIdx = -1; updateFindCount(); return; }
  for (var i = 0; i < hits.length; i++) hits[i].classList.remove('cur');
  S._findIdx = ((idx % hits.length) + hits.length) % hits.length;
  var cur = hits[S._findIdx];
  cur.classList.add('cur');
  try { cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { cur.scrollIntoView(true); }
  updateFindCount();
}
function runFind(query) {
  clearFindMarks();
  var q = String(query || '').trim();
  if (!q) { updateFindCount(); return; }
  var view = $('#view');
  if (!view) return;
  var ql = q.toLowerCase();
  var walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, null);
  var nodes = [];
  var n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue;
    var p = n.parentElement;
    if (!p || p.closest('script,style,.findbar')) continue;
    nodes.push(n);
  }
  var hits = [];
  for (var i = 0; i < nodes.length; i++) {
    var tn = nodes[i];
    var text = tn.nodeValue;
    var tl = text.toLowerCase();
    var pos = tl.indexOf(ql);
    if (pos === -1) continue;
    var frag = document.createDocumentFragment();
    var last = 0;
    while (pos !== -1) {
      if (pos > last) frag.appendChild(document.createTextNode(text.slice(last, pos)));
      var mk = document.createElement('mark');
      mk.className = 'find-hit';
      mk.textContent = text.slice(pos, pos + q.length);
      frag.appendChild(mk);
      hits.push(mk);
      last = pos + q.length;
      pos = tl.indexOf(ql, last);
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    tn.parentNode.replaceChild(frag, tn);
  }
  S._findHits = hits;
  if (hits.length) focusFindHit(0);
  else { S._findIdx = -1; updateFindCount(); }
}
function openFindBar() {
  var fb = $('#findBar'), inp = $('#findInput');
  if (!fb || !inp) return;
  fb.hidden = false;
  inp.focus();
  if (inp.value) { inp.select(); runFind(inp.value); }
  else updateFindCount();
}
function closeFindBar() {
  var fb = $('#findBar');
  if (fb) fb.hidden = true;
  clearFindMarks();
  updateFindCount();
}
(function initFindBar() {
  var btn = $('#findTopBtn'), fb = $('#findBar'), inp = $('#findInput');
  var prev = $('#findPrev'), next = $('#findNext'), cls = $('#findClose');
  if (btn) btn.onclick = function () { fb && !fb.hidden ? closeFindBar() : openFindBar(); };
  if (inp) {
    var ft = null;
    inp.oninput = function () { clearTimeout(ft); ft = setTimeout(function () { runFind(inp.value); }, 120); };
    inp.onkeydown = function (e) {
      if (e.key === 'Enter') { e.preventDefault(); focusFindHit((S._findIdx || 0) + (e.shiftKey ? -1 : 1)); }
      else if (e.key === 'Escape') { e.preventDefault(); closeFindBar(); }
    };
  }
  if (prev) prev.onclick = function () { focusFindHit((S._findIdx || 0) - 1); };
  if (next) next.onclick = function () { focusFindHit((S._findIdx || 0) + 1); };
  if (cls) cls.onclick = closeFindBar;
})();

/* 타이핑하는 피클 — 오늘의 목표 카드 */
function studyMascot() { return avatarSvg(null, { happy: 1 }); }

/* 게임바 · 레벨 영역 클릭 → 성장 코너 */
var gbar = $('#gamebar');
if (gbar) gbar.onclick = function () { openGameView(); };

/* ═══ ☁️ 클라우드 자동 동기화 (비공개 GitHub Gist) ════════════════════════
   피클 앱은 피클 서버(kv)에, 사파리 웹앱은 그 기기(localStorage)에 기록을 남긴다.
   그래서 두 화면은 서로의 기록을 모른다 — 비공개 Gist 한 장을 가운데 두고
   양쪽이 같은 파일을 읽어 '합친' 다음 다시 쓴다. 덮어쓰기가 아니라
   최댓값·합집합으로 합치므로 어느 쪽에서 풀어도 기록이 사라지지 않는다.

   토큰은 코드에 절대 넣지 않는다(이 저장소와 GitHub Pages는 공개다).
   · 사파리 웹앱 → 이 기기의 localStorage['sqe1.sync_tok'] 에만 (기기 밖으로 나가지 않는다)
   · 피클 앱    → 미니앱 서버(이 사람만 읽는 sqlite)에만 두고, 화면 저장값에는 남기지 않는다.
                  이 미니앱은 '보기 전용 링크'가 켜져 있어 화면 저장값은 링크를 아는 사람에게 보인다.
   피클 앱 화면은 바깥 인터넷에 닿을 수 없으므로(앱이 페이지의 fetch를 자기 서버로만 통과시킨다)
   서버의 /api/sync 가 GitHub로 중계한다. 토큰은 그 요청에만 쓰고 서버도 저장하지 않는다.
   ─────────────────────────────────────────────────────────────────────── */
var SYNC_FILE = 'sqe1_sync.json';
var SYNC_API = 'https://api.github.com';
var SYNC_GIST_ID = '';          // 비워 둔다 — 처음 연결할 때 그 계정에 비공개 Gist를 새로 만든다
var SYNC_BUDGET = 150000;       // 피클 미니앱 요청 한도(192KB) 안쪽으로
var SYNC = {
  mode: STATIC_HOST ? 'direct' : 'relay',
  gid: '', hasTok: false, at: 0, busy: 0, again: 0, timer: 0, dirtyTimer: 0,
  applying: 0, lastErr: '', skipped: []
};
var DIRTY = {};

/* ── 바뀐 키 표시: 이 기기에서 마지막으로 바꾼 값이 다른 기기 사본에 지지 않게 ── */
function syncDirtyLoad() {
  try { DIRTY = JSON.parse(localStorage.getItem('sqe1.dirty') || '{}') || {}; }
  catch (e) { DIRTY = {}; }
  if (!DIRTY || typeof DIRTY !== 'object') DIRTY = {};
}
function syncDirtyFlush() {
  clearTimeout(SYNC.dirtyTimer);
  SYNC.dirtyTimer = setTimeout(function () {
    try { localStorage.setItem('sqe1.dirty', JSON.stringify(DIRTY)); } catch (e) {}
  }, 600);
}
function syncTouch(key, delay) {
  if (SYNC.applying || !key) return;
  DIRTY[key] = Date.now();
  syncDirtyFlush();
  syncSchedule(delay);
}
function syncSchedule(delay) {
  if (!SYNC.hasTok || SYNC.applying) return;
  clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(function () {
    syncPushOnce().catch(function (e) { SYNC.lastErr = e.message || String(e); syncStatusPaint(); });
  }, delay || 1500);
}

/* ── 전송 ─────────────────────────────────────────────────────────────────
   direct: 브라우저 → api.github.com  (사파리 웹앱: CORS 허용)
   relay : 화면 → 미니앱 서버 /api/sync → api.github.com  (피클 앱)          */
function syncGh(method, path, tok, body) {
  var o = {
    method: method || 'GET', cache: 'no-store',
    headers: {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + tok,
      'Content-Type': 'application/json'
    }
  };
  if (body) o.body = JSON.stringify(body);
  return fetch(SYNC_API + path, o).then(function (r) {
    return r.text().then(function (t) {
      var j = null;
      try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
      if (r.ok) return j;
      var msg = (j && j.message) || ('HTTP ' + r.status);
      if (r.status === 401) msg = '토큰이 올바르지 않습니다 (401)';
      else if (r.status === 403) msg = '토큰에 gist 권한이 없습니다 (403)';
      else if (r.status === 404) msg = '동기화 공간을 찾을 수 없습니다 (404) — 동기화 코드를 확인해 주세요';
      var err = new Error(msg); err.status = r.status;
      throw err;
    });
  });
}
function syncTokLocal() {
  try { return localStorage.getItem('sqe1.sync_tok') || ''; } catch (e) { return ''; }
}
function syncGidLocal() {
  try { return localStorage.getItem('sqe1.sync_gid') || SYNC_GIST_ID || ''; } catch (e) { return SYNC_GIST_ID || ''; }
}
function syncGistData(j) {
  var f = (j && j.files && j.files[SYNC_FILE]) || null;
  var txt = (f && f.content) || '';
  if (!txt) return {};
  try { var d = JSON.parse(txt); return (d && typeof d === 'object') ? d : {}; }
  catch (e) { return {}; }
}
function syncStartDoc() {
  return {
    v: 1, updatedAt: new Date().toISOString(),
    game: {}, prog: {}, flags: {}, srs: {}, hl: {}, pos: {}
  };
}
function syncFindGist(tok) {
  /* 같은 계정에 이미 만들어 둔 동기화 Gist가 있으면 그걸 이어 쓴다(다른 기기에서 코드를 옮겨 적지 않도록) */
  return syncGh('GET', '/gists?per_page=100', tok).then(function (list) {
    if (!Array.isArray(list)) return '';
    var hit = '', best = 0;
    list.forEach(function (g) {
      if (!g || !g.id) return;
      var hasFile = !!(g.files && g.files[SYNC_FILE]);
      var marked = String(g.description || '').indexOf('SQE1') >= 0;
      if (!hasFile && !marked) return;
      var t = Date.parse(g.updated_at || g.created_at || '') || 0;
      if (t >= best) { best = t; hit = g.id; }
    });
    return hit;
  }).catch(function () { return ''; });
}
function syncDirect(action, o) {
  o = o || {};
  var tok = (o.tok != null) ? String(o.tok) : syncTokLocal();
  var gid = (o.gid != null) ? String(o.gid) : syncGidLocal();
  if (action === 'status') {
    return Promise.resolve({
      ok: true, linked: !!syncTokLocal(), gid: syncGidLocal(),
      at: parseInt(cfgGet('sync_at', '0'), 10) || 0
    });
  }
  if (action === 'disconnect') {
    try { localStorage.removeItem('sqe1.sync_tok'); localStorage.removeItem('sqe1.sync_at'); } catch (e) {}
    return Promise.resolve({ ok: true, gid: gid });
  }
  if (!tok.trim()) return Promise.reject(new Error('GitHub 토큰을 먼저 넣어 주세요'));
  if (action === 'connect') {
    gid = gid.trim();
    return syncGh('GET', '/user', tok).then(function (u) {
      var login = (u && u.login) || '';
      if (gid) {
        return syncGh('GET', '/gists/' + gid, tok).then(function (g) {
          return { ok: true, gid: (g && g.id) || gid, login: login, created: false };
        });
      }
      return syncFindGist(tok).then(function (found) {
        if (found) {
          return syncGh('GET', '/gists/' + found, tok).then(function (g) {
            return { ok: true, gid: (g && g.id) || found, login: login, created: false };
          });
        }
        var files = {};
        files[SYNC_FILE] = { content: JSON.stringify(syncStartDoc()) };
        return syncGh('POST', '/gists', tok, {
          description: 'SQE1 스튜디오 자동 동기화 (비공개)',
          public: false,
          files: files
        }).then(function (g) {
          if (!g || !g.id) throw new Error('비공개 Gist 주소를 받지 못했습니다');
          return { ok: true, gid: g.id, login: login, created: true };
        });
      });
    });
  }
  if (!gid.trim()) return Promise.reject(new Error('동기화 코드가 없습니다 — 먼저 연결해 주세요'));
  if (action === 'pull') {
    return syncGh('GET', '/gists/' + gid, tok).then(function (j) {
      return { ok: true, gid: gid, at: Date.now(), data: syncGistData(j) };
    });
  }
  if (action === 'push') {
    var files = {};
    files[SYNC_FILE] = { content: JSON.stringify(o.data || {}) };
    return syncGh('PATCH', '/gists/' + gid, tok, { files: files }).then(function () {
      cfgSet('sync_at', Date.now());
      return { ok: true, gid: gid, at: Date.now() };
    });
  }
  return Promise.reject(new Error('알 수 없는 동기화 요청입니다'));
}
function syncRelay(action, o) {
  o = o || {};
  var body = { action: action, gid: o.gid || '', tok: o.tok || '', data: o.data || null };
  var opts = {
    method: action === 'status' ? 'GET' : 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }
  };
  if (action !== 'status') opts.body = JSON.stringify(body);
  return fetch('api/sync', opts).then(function (r) {
    return r.text().then(function (t) {
      var j = null;
      try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
      if (j && j.ok === true) return j;
      throw new Error((j && j.error) || ('동기화 서버 응답 ' + r.status));
    });
  });
}
function syncCall(action, o) {
  return SYNC.mode === 'direct' ? syncDirect(action, o) : syncRelay(action, o);
}

/* ── 병합: 양쪽 기록을 합친다(덮어쓰지 않는다) ───────────────────────────── */
function syncJson(v) {
  if (v == null) return null;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return null; }
}
function syncWireVal(prefix, v) {
  if (v == null) return null;
  if (prefix === 'hl' || prefix === 'srs' || prefix === 'add') {
    if (typeof v === 'string') return v;
    try { return JSON.stringify(v); } catch (e) { return null; }
  }
  if (prefix === 'flag') return '1';
  return String(v);
}
function syncPickVal(prefix, cur, wire) {
  if (cur == null) return wire;
  if (prefix === 'prog') {
    /* 틀림(w)보다 맞힘(r)을 남긴다 — 다른 기기에서 맞힌 기록을 지우지 않는다 */
    return (String(cur)[0] === 'w' && String(wire)[0] === 'r') ? wire : cur;
  }
  if (prefix === 'srs') {
    var a = syncJson(cur), b = syncJson(wire);
    if (!a) return wire;
    if (!b) return cur;
    if ((+b.reps || 0) > (+a.reps || 0)) return wire;
    if ((+b.reps || 0) === (+a.reps || 0) && (+b.interval || 0) > (+a.interval || 0)) return wire;
    return cur;
  }
  if (prefix === 'hl') {
    var la = syncJson(cur) || [], lb = syncJson(wire) || [];
    if (!Array.isArray(la) || !Array.isArray(lb)) return cur;
    var seen = {}, out = [];
    la.concat(lb).forEach(function (r) {
      if (!r || !r.length) return;
      var k = r[0] + '-' + r[1];
      if (seen[k]) return;
      seen[k] = 1; out.push([r[0], r[1]]);
    });
    out.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    var s = JSON.stringify(out);
    return s === JSON.stringify(la) ? cur : s;
  }
  if (prefix === 'add') {
    var xa = syncJson(cur) || [], xb = syncJson(wire) || [];
    if (!Array.isArray(xa) || !Array.isArray(xb)) return cur;
    var s2 = {}, o2 = [];
    xa.concat(xb).forEach(function (e) { var k = JSON.stringify(e); if (s2[k]) return; s2[k] = 1; o2.push(e); });
    var t2 = JSON.stringify(o2);
    return t2 === JSON.stringify(xa) ? cur : t2;
  }
  if (prefix === 'flag') return cur || wire;
  /* 편집·메모·들여쓰기: 이 기기에서 바꾸지 않았으면(표시 없음) remote가 더 새것이다 */
  return wire;
}
function syncMerge(remote, markDirty) {
  if (!remote || typeof remote !== 'object') return 0;
  var kv = S.kv || (S.kv = {}), n = 0;
  SYNC.applying = 1;
  try {
    var rg = remote.game;
    if (rg && typeof rg === 'object') {
      /* XP · 레벨은 최댓값 */
      var xp = Math.max(+GAME.xp || 0, +rg.xp || 0);
      if (xp !== (+GAME.xp || 0)) { GAME.xp = xp; n++; }
      /* 날짜별 {q, lines} 최댓값 */
      if (rg.days && typeof rg.days === 'object') {
        Object.keys(rg.days).forEach(function (d) {
          var a = GAME.days[d] || { q: 0, lines: 0 }, b = rg.days[d] || {};
          var q = Math.max(+a.q || 0, +b.q || 0), l = Math.max(+a.lines || 0, +b.lines || 0);
          if (q !== (+a.q || 0) || l !== (+a.lines || 0)) { GAME.days[d] = { q: q, lines: l }; n++; }
        });
      }
      /* 배지는 합집합, 최고 콤보는 최댓값 */
      if (rg.badges && typeof rg.badges === 'object') {
        Object.keys(rg.badges).forEach(function (k) {
          if (rg.badges[k] && !GAME.badges[k]) { GAME.badges[k] = rg.badges[k]; n++; }
        });
      }
      if (+rg.best > (+GAME.best || 0)) { GAME.best = +rg.best; n++; }
      /* 이 버전에 없는 게임 항목(마스터리 stage·ok·seen, 연속일 보호 등)도 숫자는 최댓값으로 */
      Object.keys(rg).forEach(function (k) {
        if (k === 'xp' || k === 'days' || k === 'badges' || k === 'best') return;
        var rv = rg[k];
        if (typeof rv === 'number') { if (rv > (+GAME[k] || 0)) { GAME[k] = rv; n++; } return; }
        if (!rv || typeof rv !== 'object' || Array.isArray(rv)) return;
        GAME[k] = GAME[k] || {};
        Object.keys(rv).forEach(function (id) {
          var cur = GAME[k][id], b = rv[id];
          if (cur == null) { GAME[k][id] = b; n++; return; }
          if (typeof b === 'number') { if (b > (+cur || 0)) { GAME[k][id] = b; n++; } return; }
          if (!b || typeof b !== 'object') return;
          var o = {};
          Object.keys(b).forEach(function (f) {
            o[f] = (typeof b[f] === 'number' && typeof cur[f] === 'number') ? Math.max(b[f], cur[f])
              : (cur[f] !== undefined ? cur[f] : b[f]);
          });
          Object.keys(cur).forEach(function (f) { if (o[f] === undefined) o[f] = cur[f]; });
          if (JSON.stringify(o) !== JSON.stringify(cur)) { GAME[k][id] = o; n++; }
        });
      });
      if (n) gameSaveQuiet();
    }
    /* 풀이 · 깃발 · 간격반복 · 형광펜 · 편집 · 메모 · 들여쓰기 · 삽입 줄 */
    var MAP = [['prog', 'prog'], ['flags', 'flag'], ['srs', 'srs'], ['hl', 'hl'],
               ['mn', 'mn'], ['ind', 'ind'], ['ed', 'ed'], ['add', 'add'],
               ['del', 'del'], ['mv', 'mv']];
    MAP.forEach(function (m) {
      var src = remote[m[0]];
      if (!src || typeof src !== 'object') return;
      Object.keys(src).forEach(function (id) {
        var key = m[1] + ':' + id;
        if (DIRTY[key]) return;                       // 이 기기에서 방금 바꾼 값이 이긴다
        var wire = syncWireVal(m[1], src[id]);
        if (wire == null) return;
        var cur = (kv[key] == null) ? null : kv[key];
        var pick = syncPickVal(m[1], cur, wire);
        if (pick === cur) return;
        kv[key] = pick; save(key, pick, 400); n++;
        if (markDirty) { DIRTY[key] = Date.now(); }
      });
    });
    if (markDirty) syncDirtyFlush();
    /* 과목별 읽은 위치 — 더 최근 것 */
    if (remote.pos && typeof remote.pos === 'object') {
      var all = posAll(), ch = 0;
      Object.keys(remote.pos).forEach(function (t) {
        var b = remote.pos[t];
        if (!b || typeof b !== 'object') return;
        var a = all[t];
        if (!a || (+b.t || 0) > (+a.t || 0)) { all[t] = b; ch = 1; }
      });
      if (ch) { try { localStorage.setItem(PKEY, JSON.stringify(all)); } catch (e) {} n++; }
    }
  } finally {
    SYNC.applying = 0;
  }
  if (n) { S.mine = bucket(kv); writeCache(); }
  return n;
}

/* ── 올릴 사본 만들기: 중요한 것부터, 192KB 한도 안에서 ─────────────────── */
function syncKvVal(prefix, v) {
  if (prefix === 'hl' || prefix === 'srs' || prefix === 'add') return syncJson(v);
  return v;
}
function syncGameOut() {
  var o = {};
  Object.keys(GAME).forEach(function (k) { if (k !== 'combo') o[k] = GAME[k]; });
  o.xp = +GAME.xp || 0; o.days = GAME.days || {}; o.badges = GAME.badges || {}; o.best = +GAME.best || 0;
  return o;
}
function syncPack() {
  var out = { v: 1, updatedAt: new Date().toISOString(), game: syncGameOut(), pos: posAll() };
  var size = JSON.stringify(out).length, skipped = [];
  var PRI = [['prog', 'prog'], ['flag', 'flags'], ['srs', 'srs'], ['hl', 'hl'],
             ['mn', 'mn'], ['ind', 'ind'], ['ed', 'ed'], ['add', 'add'],
             ['del', 'del'], ['mv', 'mv']];
  PRI.forEach(function (p) {
    var obj = {}, over = 0;
    Object.keys(S.kv || {}).forEach(function (k) {
      if (k.indexOf(p[0] + ':') !== 0) return;
      var v = S.kv[k];
      if (v == null) return;
      var id = k.slice(p[0].length + 1), val = syncKvVal(p[0], v);
      var cost = JSON.stringify(id).length + JSON.stringify(val).length + 2;
      if (size + cost > SYNC_BUDGET) { over++; return; }
      size += cost; obj[id] = val;
    });
    if (over) skipped.push(p[1]);
    out[p[1]] = obj;
  });
  return { payload: out, skipped: skipped };
}

/* ── 당기고 올리기 ───────────────────────────────────────────────────────── */
function syncMark(ts) {
  SYNC.at = +ts || Date.now();
  if (SYNC.mode === 'direct') cfgSet('sync_at', SYNC.at);
}
function syncPullOnce() {
  return syncCall('pull').then(function (j) {
    if (j.gid) SYNC.gid = j.gid;
    var n = syncMerge(j.data, false);
    syncMark(j.at);
    return n;
  });
}
function syncPushOnce() {
  if (SYNC.busy) { SYNC.again = 1; return Promise.resolve(0); }
  SYNC.busy = 1;
  var changed = 0, t0 = Date.now();
  return syncPullOnce().then(function (n) {
    changed = n;
    var pk = syncPack();
    SYNC.skipped = pk.skipped;
    return syncCall('push', { data: pk.payload });
  }).then(function (j) {
    syncMark(j.at);
    /* 올리는 동안에 새로 바뀐 키는 표시를 남겨 둔다 — 다음 pull에서 지지 않도록 */
    Object.keys(DIRTY).forEach(function (k) { if ((DIRTY[k] || 0) <= t0) delete DIRTY[k]; });
    syncDirtyFlush();
    if (changed) {
      paintGame();
      if (typeof updateMini === 'function') updateMini();
      if (S.mode === 'read' && !S.editing && typeof paintReadHl === 'function') paintReadHl();
    }
    return changed;
  }).then(function (n) {
    SYNC.busy = 0; syncStatusPaint();
    if (SYNC.again) { SYNC.again = 0; syncSchedule(400); }
    return n;
  }, function (e) {
    SYNC.busy = 0;
    SYNC.lastErr = e.message || String(e);
    syncStatusPaint();
    throw e;
  });
}
function syncBoot() {
  syncDirtyLoad();
  syncCall('status').then(function (j) {
    SYNC.hasTok = !!j.linked;
    SYNC.gid = j.gid || SYNC.gid;
    SYNC.at = +j.at || SYNC.at;
    syncStatusPaint();
  }).catch(function () { return null; }).then(function () {
    if (!SYNC.hasTok) return null;
    if (Object.keys(DIRTY).length) return syncPushOnce();
    return syncPullOnce().then(function (n) {
      if (!n) return n;
      paintGame();
      if (typeof updateMini === 'function') updateMini();
      if (!S.editing) {
        if (S.mode === 'drill' && S.pool) renderDrill();
        else if (S.mode === 'cards' && S.cards) renderCards();
        else if (S.mode === 'read' && typeof paintReadHl === 'function') paintReadHl();
      }
      return n;
    });
  }).catch(function (e) { SYNC.lastErr = e.message || String(e); syncStatusPaint(); });
}
function syncRepaintView() {
  paintGame();
  if (typeof updateMini === 'function') updateMini();
  if (typeof paintTopTools === 'function') paintTopTools();
  if (S.editing) return;
  if (S.mode === 'drill' && S.pool) renderDrill();
  else if (S.mode === 'cards' && S.cards) renderCards();
  else if (S.mode === 'read' && typeof paintReadHl === 'function') paintReadHl();
}

/* ── 설정 화면 ─────────────────────────────────────────────────────────── */
function syncClock(ts) {
  if (!ts) return '';
  var d = new Date(+ts), now = new Date();
  var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  if (d.toDateString() === now.toDateString()) return hm;
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
}
function syncStatusText() {
  if (!SYNC.hasTok) {
    if (SYNC.lastErr) return '⚠️ 미연결 — ' + esc(SYNC.lastErr);
    return '미연결 — GitHub 토큰(gist 권한)을 붙여 넣으면 웹앱·피클이 자동으로 맞춰집니다.';
  }
  var t = SYNC.at ? '마지막 동기화 ' + syncClock(SYNC.at) : '아직 동기화 전';
  var where = SYNC.mode === 'relay' ? '피클 서버 경유' : '이 기기에서 직접';
  var warn = SYNC.lastErr ? ' · ⚠️ ' + esc(SYNC.lastErr) : '';
  var skip = SYNC.skipped.length ? ' · 큰 기록 일부는 다음 기회에' : '';
  return '✅ 연결됨 · ' + t + ' (' + where + ')' + skip + warn;
}
function syncSectionHtml() {
  var on = SYNC.hasTok;
  return '<div class="set-sec sync-sec">' +
    '<div class="set-lab">☁️ 클라우드 자동 동기화<span class="sync-tag">웹앱 ↔ 피클</span></div>' +
    '<div id="syncStatus" class="sync-status">' + syncStatusText() + '</div>' +
    '<div class="sync-row">' +
      '<input id="syncTok" class="sync-in" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' +
        (on ? '새 토큰으로 바꾸기 (선택)' : 'GitHub 토큰 (gist 권한)') + '">' +
      '<button class="sync-btn" data-a="synctok">' + (on ? '변경' : '연결') + '</button>' +
    '</div>' +
    '<div class="sync-row">' +
      '<input id="syncGid" class="sync-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="동기화 코드 (다른 기기와 같게)" value="' + esc(SYNC.gid || '') + '">' +
      '<button class="sync-btn" data-a="syncgid">적용</button>' +
    '</div>' +
    '<div class="set-acts sync-acts">' +
      '<button class="set-act" data-a="syncnow"><span class="em">🔄</span>지금 동기화</button>' +
      '<button class="set-act" data-a="synccopy"><span class="em">📤</span>기록 복사</button>' +
      '<button class="set-act" data-a="syncpaste"><span class="em">📥</span>붙여넣기</button>' +
      '<button class="set-act" data-a="syncoff"><span class="em">🔓</span>연결 해제</button>' +
    '</div>' +
    '<textarea id="syncIo" class="sync-io" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" hidden></textarea>' +
    '<button class="sync-btn wide" id="syncIoApply" data-a="syncio" hidden>가져오기</button>' +
    '<a class="sync-link" href="https://github.com/settings/tokens/new?scopes=gist&amp;description=SQE1-Studio-Sync" target="_blank" rel="noopener">🔑 GitHub 토큰 발급 (gist 권한만 · 1회)</a>' +
    '</div>';
}
function syncStatusPaint() {
  var st = $('#syncStatus');
  if (st) st.innerHTML = syncStatusText();
  var b = $('#sheetBody [data-a="synctok"]');
  if (b) b.textContent = SYNC.hasTok ? '변경' : '연결';
  var g = $('#syncGid');
  if (g && document.activeElement !== g) g.value = SYNC.gid || '';
}
function syncStatusRefresh() {
  syncCall('status').then(function (j) {
    SYNC.hasTok = !!j.linked;
    SYNC.gid = j.gid || SYNC.gid;
    SYNC.at = +j.at || SYNC.at;
    if (SYNC.hasTok) SYNC.lastErr = '';
    syncStatusPaint();
  }).catch(function () {
    SYNC.lastErr = (SYNC.mode === 'relay')
      ? (SYNC.hasTok ? '동기화 서버에 닿지 않습니다 — 피클 앱으로 열어 주세요' : '이 화면에서는 피클 서버에 닿지 않습니다 (보기 전용 링크)')
      : 'GitHub에 닿지 않습니다 — 연결을 확인해 주세요';
    syncStatusPaint();
  });
}
function syncRepaintSection() {
  var sh = $('#sheet');
  if (sh && !sh.hidden) openSettings();
  else syncStatusPaint();
}
function syncNotify(msg, bad) {
  if (typeof toast === 'function') toast(msg);
  if (bad) SYNC.lastErr = msg;
  syncStatusPaint();
}
function syncConnect(tok, gid, btn) {
  tok = String(tok || '').trim(); gid = String(gid || '').trim();
  if (!tok) {
    syncNotify(SYNC.hasTok ? '바꿀 토큰을 입력해 주세요' : 'GitHub 토큰을 붙여 넣어 주세요');
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = '연결 중…'; }
  syncCall('connect', { tok: tok, gid: gid }).then(function (j) {
    SYNC.hasTok = true; SYNC.gid = j.gid || gid || SYNC.gid; SYNC.lastErr = '';
    if (SYNC.mode === 'direct') {
      try {
        localStorage.setItem('sqe1.sync_tok', tok);
        localStorage.setItem('sqe1.sync_gid', SYNC.gid || '');
      } catch (e) {}
    }
    syncDirtyLoad();
    return syncPushOnce().then(function () { return j; });
  }).then(function (j) {
    if (btn) { btn.disabled = false; btn.textContent = '변경'; }
    syncNotify(j && j.created
      ? '☁️ 비공개 동기화 공간을 만들었어요 — 동기화 코드 ' + SYNC.gid
      : '☁️ 연결됐어요 — ' + (SYNC.gid ? '동기화 코드 ' + SYNC.gid : '자동 동기화 시작'));
    syncRepaintSection();
  }).catch(function (e) {
    if (btn) { btn.disabled = false; btn.textContent = SYNC.hasTok ? '변경' : '연결'; }
    SYNC.lastErr = e.message || String(e);
    syncNotify('연결 실패 — ' + SYNC.lastErr, true);
  });
}
function syncUseCode(gid, btn) {
  gid = String(gid || '').trim();
  if (!gid) { syncNotify('동기화 코드를 입력해 주세요'); return; }
  SYNC.gid = gid;
  if (SYNC.mode === 'direct') { try { localStorage.setItem('sqe1.sync_gid', gid); } catch (e) {} }
  if (!SYNC.hasTok) { syncNotify('코드를 넣었어요 — 토큰을 함께 넣고 [연결]을 눌러 주세요'); syncStatusPaint(); return; }
  syncCall('connect', { tok: '', gid: gid }).then(function (j) {
    SYNC.gid = j.gid || gid; SYNC.lastErr = '';
    return syncPullOnce().then(function (n) { if (n) syncRepaintView(); });
  }).then(function () {
    syncNotify('☁️ 동기화 코드를 맞췄어요');
    syncRepaintSection();
  }).catch(function (e) {
    SYNC.lastErr = e.message || String(e);
    syncNotify('코드 적용 실패 — ' + SYNC.lastErr, true);
    syncRepaintSection();
  });
}
function syncNow(btn) {
  if (!SYNC.hasTok) { syncNotify('먼저 GitHub 토큰으로 연결해 주세요'); return; }
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="em">⏳</span>동기화 중…'; }
  syncPushOnce().then(function (n) {
    if (n) syncRepaintView();
    syncNotify('☁️ 지금 동기화 완료' + (SYNC.skipped.length ? ' (큰 기록 일부는 다음에)' : ''));
  }).catch(function (e) {
    syncNotify('동기화 실패 — ' + (e.message || e), true);
  }).then(function () {
    if (btn) { btn.disabled = false; btn.innerHTML = '<span class="em">🔄</span>지금 동기화'; }
    syncStatusPaint();
  });
}
function syncDisconnect() {
  syncCall('disconnect').then(function () {
    SYNC.hasTok = false; SYNC.at = 0; SYNC.lastErr = '';
    DIRTY = {}; syncDirtyFlush();
    try { localStorage.removeItem('sqe1.sync_tok'); localStorage.removeItem('sqe1.sync_at'); } catch (e) {}
    syncNotify('☁️ 연결을 끊었어요 — 이 기기의 기록은 그대로 남습니다');
    syncRepaintSection();
  }).catch(function (e) {
    syncNotify('해제 실패 — ' + (e.message || e), true);
  });
}
function syncIoApply(on) {
  var ap = $('#syncIoApply');
  if (ap) ap.hidden = !on;
}
function syncCopyOut() {
  var pk = syncPack(), io = $('#syncIo'), txt = JSON.stringify(pk.payload);
  if (io) {
    io.hidden = false; io.value = txt;
    io.placeholder = '이 글자를 길게 눌러 모두 선택 → 복사';
    try { io.focus(); io.select(); } catch (e) {}
  }
  syncIoApply(false);
  syncNotify('📤 아래 칸의 글자를 길게 눌러 복사하세요 — 다른 기기의 [붙여넣기]에 넣으면 됩니다');
}
function syncPasteIn() {
  var io = $('#syncIo');
  if (!io) return;
  io.hidden = false; io.value = ''; io.placeholder = '여기에 기록 JSON을 붙여넣고 [가져오기]를 누르세요';
  try { io.focus(); } catch (e) {}
  syncIoApply(true);
  syncNotify('📥 붙여넣은 뒤 [가져오기]를 누르세요');
}
function syncApplyText() {
  var io = $('#syncIo'), txt = io ? String(io.value || '').trim() : '';
  if (!txt) { syncNotify('붙여넣은 기록이 없어요'); return; }
  var data = null;
  try { data = JSON.parse(txt); } catch (e) { data = null; }
  if (!data || typeof data !== 'object') { syncNotify('기록 JSON을 읽지 못했어요'); return; }
  var n = syncMerge(data, true);
  if (n) syncRepaintView();
  if (io) io.hidden = true;
  syncIoApply(false);
  SYNC.lastErr = '';
  if (n) syncNotify('📥 기록을 가져왔어요 (' + n + '개 항목 합침)');
  else syncNotify('📥 새로 합칠 기록이 없어요');
  syncRepaintSection();
}
function syncWire() {
  $$('#sheetBody [data-a^="sync"]').forEach(function (b) {
    b.onclick = function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var a = b.dataset.a;
      var tokEl = $('#syncTok'), gidEl = $('#syncGid');
      if (a === 'synctok') syncConnect(tokEl && tokEl.value, gidEl && gidEl.value, b);
      else if (a === 'syncgid') syncUseCode(gidEl && gidEl.value, b);
      else if (a === 'syncnow') syncNow(b);
      else if (a === 'synccopy') syncCopyOut();
      else if (a === 'syncpaste') syncPasteIn();
      else if (a === 'syncio') syncApplyText();
      else if (a === 'syncoff') syncDisconnect();
    };
  });
  var io = $('#syncIo');
  if (io) io.oninput = function () { /* 붙여넣는 글자는 그대로 둔다 */ };
}


window.__SQE_V6 = {
  mascot: mascot, applyCfg: applyCfg, gameInit: gameInit, paintGame: paintGame, studyMascot: studyMascot,
  openPods: openPods, ttsStart: ttsStart, openCheat: openCheat, openDelta: openDelta, openGame: openGameView, openGameView: openGameView, closeGameView: closeGameView,
  masteryOf: masteryOf, xpGain: xpGain, levelOf: levelOf, gameStreak: gameStreak, gameRebase: gameRebase, examInfo: examInfo, game: GAME
};

window.__SQE_SYNC = {
  state: SYNC, pack: syncPack, merge: syncMerge, call: syncCall, push: syncPushOnce,
  pull: syncPullOnce, connect: syncConnect, now: syncNow, direct: syncDirect,
  touch: syncTouch, dirty: function () { return DIRTY; }, file: SYNC_FILE
};

window.__S = S;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

/* PC Ctrl/Cmd + 마우스 휠 확대·축소 */
(function () {
  var ZK = 'sqe.pcZoom', z = 1, zt = null, zp = null;
  try { var v = parseFloat(localStorage.getItem(ZK)); if (v >= 0.65 && v <= 1.8) z = v; } catch (e) {}
  function showPill(pct) {
    if (!zp) {
      zp = document.createElement('div');
      zp.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9999;padding:5px 10px;border-radius:999px;background:rgba(17,24,39,.84);color:#fff;font-size:12px;font-weight:700;pointer-events:none;transition:opacity .18s;font-variant-numeric:tabular-nums';
      document.body.appendChild(zp);
    }
    zp.textContent = pct + '%';
    zp.style.opacity = '1';
    clearTimeout(zt);
    zt = setTimeout(function () { if (zp) zp.style.opacity = '0'; }, 900);
  }
  function applyZ(v, show) {
    z = Math.min(1.8, Math.max(0.65, Math.round(v * 20) / 20));
    document.documentElement.style.zoom = String(z);
    try { localStorage.setItem(ZK, String(z)); } catch (e) {}
    if (show) showPill(Math.round(z * 100));
  }
  if (z !== 1 && window.innerWidth >= 760) applyZ(z, false);
  window.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    applyZ(z + (e.deltaY < 0 ? 0.05 : -0.05), true);
  }, { passive: false });
})();
})();

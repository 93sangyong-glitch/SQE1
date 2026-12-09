
{
  const LS = 'sqe1-ko:';
  const HANG = /[가-힣]/g, LAT = /[A-Za-z]/g;
  const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = s => esc(String(s)).replace(/“\*\*([^*“”]+?)\*\*”/g, '<strong class="hl">$1</strong>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/⟦(.+?)⟧/g, '<sup class="eg">$1</sup>').replace(/△/g, '<span class="tri">△</span>').replace(/⟪(.+?)⟫/g, '<span class="mn">$1</span>').replace(/⟬([^|⟭]+)\|(.+?)⟭/g, (m, kd, b) => '<span class="kx">' + b.split('|').map((p, i) => '<span class="kxi"><b class="kxl">' + (kd === '예시' ? '예시' + (i + 1) + ':' : '(' + ['i','ii','iii','iv','v','vi','vii','viii'][i] + ')') + '</b> ' + p + '</span>').join('') + '</span>');
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

  // Split every tab into sections at each h2; collect the translatable items in each.
  const secs = [];
  document.querySelectorAll('.pane').forEach(p => {
    let cur = null;
    for (const el of [...p.children]) {
      if (el.tagName === 'H2') { cur = { tab: p.dataset.tab, id: el.id, h: el, els: [el] }; secs.push(cur); }
      else if (cur) cur.els.push(el);
    }
  });
  const SEL = 'p,li,th,td,h2,h3,h4';
  const srcOf = el => {
    const c = el.cloneNode(true);
    c.querySelectorAll('ul,ol,.ko,.kobar,button,summary').forEach(x => x.remove());
    c.querySelectorAll('strong,b').forEach(s => s.replaceWith('**' + s.textContent + '**'));
    c.querySelectorAll('br').forEach(b => b.replaceWith(' / '));
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  secs.forEach(s => {
    const items = [];
    s.els.forEach(el => {
      const list = el.matches(SEL) ? [el] : [];
      list.push(...el.querySelectorAll(SEL));
      list.forEach(x => {
        if (x.closest('summary')) return;
        const t = srcOf(x);
        const lat = (t.match(LAT) || []).length, han = (t.match(HANG) || []).length;
        if (lat < 3 || han > lat * 0.3 || /^Question \d+$/.test(t)) return;   // already Korean, or nothing to translate
        items.push({ el: x, t });
      });
    });
    s.items = items;
    s.key = s.tab + '-' + s.id;
    s.hash = hash(items.map(i => i.t).join('\n'));
  });

  const put = (el, tr) => {
    let k = el.querySelector(':scope > .ko');
    if (!k) {
      k = document.createElement('span'); k.className = 'ko';
      const sub = el.querySelector(':scope > ul, :scope > ol');
      sub ? el.insertBefore(k, sub) : el.append(k);
    }
    k.innerHTML = fmt(tr);
  };
  const render = (s, arr) => { s.items.forEach((it, i) => { if (arr[i]) put(it.el, arr[i]); }); };
  const setOff = (s, off) => s.els.forEach(e => e.classList.toggle('ko-off', off));

  // Controls under each h2
  secs.forEach(s => {
    if (!s.items.length) return;
    const bar = document.createElement('div'); bar.className = 'kobar';
    const b = document.createElement('button'); b.className = 'kobtn'; b.type = 'button'; b.textContent = '한국어 보기';
    const again = document.createElement('button'); again.className = 'kobtn sub'; again.type = 'button'; again.textContent = '다시 번역'; again.hidden = true;
    const st = document.createElement('span'); st.className = 'kost';
    bar.append(b, again, st); s.h.after(bar);
    s.btn = b; s.again = again; s.st = st; s.done = false; s.shown = false;
    b.onclick = () => {
      if (s.busy) { s.ctl?.abort(); return; }
      if (s.done) { s.shown = !s.shown; setOff(s, !s.shown); b.textContent = s.shown ? '한국어 숨기기' : '한국어 보기'; return; }
      translate(s, false);
    };
    again.onclick = () => { if (!s.busy) translate(s, true); };
  });

  let sample = null, db = null, EMB = {};
  const embReady = fetch('ko.json').then(r => r.ok ? r.json() : {}).then(j => { EMB = j || {}; }).catch(() => {});
  const ready = (async () => {
    await embReady;
    if (!window.claude?.use) return;
    [sample, db] = await Promise.all([claude.use('sample').catch(() => null), claude.use('db').catch(() => null)]);
    if (!sample) secs.forEach(s => { if (s.btn && !s.done && !embOf(s)) { s.btn.hidden = true; } });
  })();

  const finish = s => {
    s.done = true; s.shown = true; setOff(s, false);
    s.btn.textContent = '한국어 숨기기'; s.btn.hidden = false; s.again.hidden = !sample;
  };
  const embOf = s => { const v = EMB[s.key]; return v && v.h === s.hash && Array.isArray(v.items) ? v.items : null; };
  const cacheGet = async s => {
    const e = embOf(s); if (e) return e;
    try { const v = JSON.parse(localStorage.getItem(LS + s.key) || 'null'); if (v && v.h === s.hash) return v.items; } catch (e) {}
    if (db) {
      try {
        const snap = await db.doc('ko/' + s.key).get();
        const v = snap.exists ? snap.data() : null;
        if (v && v.h === s.hash && Array.isArray(v.items)) { try { localStorage.setItem(LS + s.key, JSON.stringify(v)); } catch (e) {} return v.items; }
      } catch (e) {}
    }
    return null;
  };
  const cachePut = async (s, items) => {
    const v = { h: s.hash, items, at: new Date().toString() };
    try { localStorage.setItem(LS + s.key, JSON.stringify(v)); } catch (e) {}
    if (db) { try { await db.doc('ko/' + s.key).set(v); } catch (e) {} }
  };

  const RULES = [
    '너는 잉글랜드ㆍ웨일스 법(SQE1 시험) 아웃라인을 한국 독자가 읽기 좋게 옮기는 번역가다.',
    '아래 JSON 배열의 문자열을 하나씩 한국어로 옮겨라.',
    '규칙:',
    '- 배열 길이와 순서를 그대로 지킨다. 항목 하나에 번역 하나.',
    '- 판례명(Salomon v Salomon), 법령명, 조문ㆍ규칙 번호(s.168, CPR 7.5, AR 4.1), 약어(LLP, CGT, SRA, IHT)는 영어 그대로 둔다.',
    '- 영국 법률용어는 한국어로 옮기고 괄호 안에 영어 원어를 남긴다. 예: 형평법상 권리(equitable interest).',
    '- **로 감싼 말은 번역문에서도 대응하는 말을 **로 감싼다.',
    '- 숫자, 금액, 기간, 퍼센트는 바꾸지 않는다.',
    '- 짧고 평이한 문장으로, "~다" 체로 쓴다.',
    '출력: 한국어 문자열로 된 JSON 배열 하나만. 예: ["…", "…"]',
    '',
    '입력:'
  ].join('\n');

  const chunks = items => {
    const out = []; let cur = [], n = 0;
    items.forEach((it, i) => {
      if (cur.length && (n + it.t.length > 3500 || cur.length >= 40)) { out.push(cur); cur = []; n = 0; }
      cur.push(i); n += it.t.length;
    });
    if (cur.length) out.push(cur);
    return out;
  };

  async function translate(s, fresh) {
    await ready;
    s.busy = true; s.again.hidden = true; s.btn.textContent = '멈추기'; s.st.textContent = '불러오는 중…';
    try {
      if (!fresh) {
        const hit = await cacheGet(s);
        if (hit) { render(s, hit); finish(s); s.st.textContent = ''; return; }
      }
      if (!sample) { s.st.textContent = '이 화면에서는 번역을 쓸 수 없다.'; s.btn.textContent = '한국어 보기'; return; }
      const parts = chunks(s.items), out = new Array(s.items.length).fill('');
      for (let k = 0; k < parts.length; k++) {
        s.st.textContent = `번역 중 ${k + 1}/${parts.length}…`;
        s.ctl = new AbortController();
        const idx = parts[k];
        const arr = await sample.json(RULES + '\n' + JSON.stringify(idx.map(i => s.items[i].t)),
          Object.assign({ signal: s.ctl.signal }, fresh ? { cache: false } : {}));
        if (!Array.isArray(arr)) throw { code: 'invalid_json' };
        idx.forEach((i, j) => { if (typeof arr[j] === 'string') { out[i] = arr[j]; put(s.items[i].el, arr[j]); } });
      }
      setOff(s, false);
      finish(s); s.st.textContent = '';
      await cachePut(s, out);
    } catch (e) {
      const c = e && e.code;
      s.btn.textContent = s.done ? '한국어 숨기기' : '한국어 보기';
      s.again.hidden = !s.done;
      s.st.textContent =
        c === 'cancelled' ? '멈췄다.' :
        c === 'not_granted' || c === 'sampling_disabled' ? 'Claude 사용이 허용되지 않아 번역할 수 없다.' :
        c === 'rate_limited' ? '요청이 많다. 잠시 뒤 다시 눌러 달라.' :
        c === 'invalid_json' ? '번역 형식이 어긋났다. 다시 눌러 달라.' :
        '번역하지 못했다. 다시 눌러 달라.';
    } finally { s.busy = false; }
  }

  // 늦게 채운 과목의 목차ㆍ표 머리 이름을 한국어로 맞춘다
  const koOf = el => { const k = el && el.querySelector(':scope > .ko'); if (!k) return ''; const c = k.cloneNode(true); c.querySelectorAll('sup.eg').forEach(x => x.remove()); return c.textContent.trim(); };
  const relabel = p => {
    if (!document.body.classList.contains('kr')) return;
    document.querySelectorAll('.toc[data-tab="' + p.dataset.tab + '"] a[data-go]').forEach(a => {
      const h = p.querySelector('#' + CSS.escape(a.dataset.go)); if (!h) return;
      if (!a.dataset.en) a.dataset.en = a.textContent;
      const k = koOf(h).split(' — ')[0]; if (k) a.textContent = k;
    });
    p.querySelectorAll('table.stack').forEach(t => {
      const hs = [...t.rows[0].cells].map(c => koOf(c) || c.textContent);
      [...t.rows].slice(1).forEach(r => [...r.cells].forEach((c, i) => c.dataset.l = (hs[i] || '').trim()));
    });
  };
  const fillSec = s => { if (!s.btn) return; const e = embOf(s); if (e && !s.filled) { render(s, e); s.filled = true; s.done = true; } setOff(s, false); };
  // lazy: 보이는 과목은 바로, 나머지 과목은 그 과목을 열 때 채운다(속도)
  const fillAll = async (lazy) => {
    await embReady;
    if (lazy && window.__eachPane) {
      let first = true;
      __eachPane('.pane', p => { secs.forEach(s => { if (s.h.parentElement === p) fillSec(s); }); if (!first) relabel(p); });
      first = false; return;
    }
    secs.forEach(fillSec);
  };
  window.SQE = { secs, embOf, fillAll, get emb() { return EMB; }, ready: embReady };
  // One switch in the header: show or hide Korean for every section that already has a translation
  const g = document.createElement('button'); g.className = 'kobtn'; g.type = 'button'; g.textContent = '한국어 전체 보기';
  let all = false;
  g.onclick = async () => {
    await ready; all = !all;
    for (const s of secs) {
      if (!s.btn) continue;
      if (all && !s.done) { const hit = await cacheGet(s); if (hit) { render(s, hit); finish(s); } }
      if (s.done) { s.shown = all; setOff(s, !all); s.btn.textContent = all ? '한국어 숨기기' : '한국어 보기'; }
    }
    g.textContent = all ? '한국어 전체 숨기기' : '한국어 전체 보기';
  };
  document.querySelector('.top h1').append(g);
}

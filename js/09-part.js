
{
  const IA = window.IA; if (!IA || !window.LINES) throw 0;
  const { st, save, $, $$, mk } = IA, L = window.LINES;
  st.uhl = st.uhl || {};
  // 줄 안의 글자(언어별)만 따라가는 텍스트 노드 목록
  const kr = () => document.body.classList.contains('kr');
  function textNodes(line, lang) {
    const box = lang === 'ko' ? line.querySelector(':scope > .ko') : line; if (!box) return [];
    const out = []; const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: t => { const p = t.parentElement; if (p.closest('button,.lqb,.kobar')) return 2; if (lang === 'en' && p.closest('.ko') ) return 2; const nest = p.closest('ul,ol'); if (nest && line.contains(nest) && nest !== line && !nest.contains(line)) return 2; return 1; } });
    while (tw.nextNode()) out.push(tw.currentNode); return out;
  }
  const fullText = ns => ns.map(n => n.data).join('');
  function wrap(line, lang, start, end, cls, id) {
    const ns = textNodes(line, lang); let pos = 0;
    ns.forEach(n => {
      const a = pos, b = pos + n.data.length; pos = b;
      const s = Math.max(start, a), e = Math.min(end, b); if (s >= e) return;
      let t = n; if (s > a) t = t.splitText(s - a); if (e < b) t.splitText(e - s);
      const m = document.createElement('mark'); m.className = 'uhl ' + cls; m.dataset.id = id; t.replaceWith(m); m.append(t);
    });
  }
  function apply(id, h) {
    if (!h || h.del) return; const line = L.el(h.line); if (!line) return;
    if (line.querySelector(`mark.uhl[data-id="${id}"]`)) return;
    const ns = textNodes(line, h.lang); if (!ns.length) return; const txt = fullText(ns);
    let s = h.s; if (txt.slice(s, s + h.text.length) !== h.text) { s = txt.indexOf(h.text); if (s < 0) return; }
    wrap(line, h.lang, s, s + h.text.length, h.c, id);
  }
  const applyAll = () => Object.entries(st.uhl).forEach(([id, h]) => apply(id, h));
  function unwrap(id) { $$(`mark.uhl[data-id="${id}"]`).forEach(m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); m.remove(); p.normalize(); }); }

  // 드래그 메뉴
  const pop = mk('div', 'selpop'); document.body.append(pop);
  let cur = null;   // {segs:[{line,lang,s,e,text}], text, line}  or {erase:id}
  function selInfo() {
    const sel = getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0); const txt = String(sel).trim(); if (!txt || txt.length > 400) return null;
    const segs = [];
    L.MAP.forEach((m, line) => {
      if (!line.closest('.pane.on') || !r.intersectsNode(line)) return;
      [kr() && line.querySelector(':scope > .ko') ? 'ko' : 'en'].forEach(lang => {
        const ns = textNodes(line, lang); if (!ns.length) return; let pos = 0, s = -1, e = -1;
        ns.forEach(n => { const a = pos; pos += n.data.length; if (!r.intersectsNode(n)) return;
          const ns0 = n === r.startContainer ? r.startOffset : 0, ne = n === r.endContainer ? r.endOffset : n.data.length;
          if (ne <= ns0) return; if (s < 0) s = a + ns0; e = a + ne; });
        if (s >= 0 && e > s) { const t = fullText(ns).slice(s, e); if (t.trim()) segs.push({ line: L.id(line), lang, s, e, text: t, el: line }); }
      });
    });
    if (!segs.length) return null;
    return { segs, text: txt, rect: r.getBoundingClientRect(), line: segs[0].el, range: r.cloneRange() };
  }
  function place(rect) {
    pop.classList.add('on');
    if (matchMedia('(pointer:coarse)').matches) { pop.classList.add('dock'); pop.style.left = ''; pop.style.top = ''; return; }
    pop.classList.remove('dock'); const w = pop.offsetWidth, h = pop.offsetHeight;
    let x = Math.min(innerWidth - w - 8, Math.max(8, rect.left + rect.width / 2 - w / 2));
    let y = matchMedia('(pointer:coarse)').matches ? rect.bottom + 12 : rect.top - h - 10; if (y < 8) y = rect.bottom + 12; if (y + h > innerHeight - 8) y = Math.max(8, rect.top - h - 10);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  function showSel() {
    if (pop.contains(document.activeElement)) return;
    if (document.body.classList.contains('editing')) { if (cur) hide(); return; }
    const info = selInfo(); if (!info) { if (cur && !cur.erase) hide(); return; }
    cur = info;
    pop.innerHTML = '<button type="button" data-a="ask">질문</button><span class="sep"></span><button type="button" class="dot c1" data-c="c1" aria-label="노랑 형광펜"></button><button type="button" class="dot c2" data-c="c2" aria-label="분홍 형광펜"></button><button type="button" class="dot c3" data-c="c3" aria-label="초록 형광펜"></button><span class="sep"></span><button type="button" data-a="star">★ 헷갈림</button><span class="sp-ed"><span class="sp-ic">✦</span><input type="text" enterkeyhint="send" autocomplete="off" placeholder="Claude에게 — 예: 요건을 ①②로"></span>';
    if (!window.SQEDIT || !window.SQEDIT.vibe) $('.sp-ed', pop).remove();
    if (!window.ASK || !document.querySelector('.fab [data-f="ask"]:not([hidden])')) $('[data-a="ask"]', pop).style.display = 'none';
    place(info.rect);
  }
  function hide() { pop.classList.remove('on'); cur = null; }
  let tm = 0;
  document.addEventListener('selectionchange', () => { clearTimeout(tm); tm = setTimeout(showSel, 280); });
  document.addEventListener('scroll', () => { if (cur && cur.erase) hide(); }, { passive: true });
  pop.addEventListener('pointerdown', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }); // 선택 유지
  pop.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') return; e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); hide(); return; }
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const q = e.target.value.trim(); if (!q || !cur || !cur.line) return; const c = cur; e.target.blur(); hide(); getSelection().removeAllRanges(); window.SQEDIT.vibe(c.line, c.text, q); } });
  pop.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT' && !pop.contains(e.relatedTarget)) setTimeout(() => { if (!pop.contains(document.activeElement) && !String(getSelection()).trim()) hide(); }, 200); });
  pop.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !cur) return;
    if (cur.erase) { const id = cur.erase; unwrap(id); st.uhl[id] = { del: 1, t: Date.now() }; save(); hide(); return; }
    if (b.dataset.c) {
      cur.segs.forEach(sg => { const id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); st.uhl[id] = { line: sg.line, lang: sg.lang, s: sg.s, text: sg.text, c: b.dataset.c, t: Date.now() }; apply(id, st.uhl[id]); });
      save(); getSelection().removeAllRanges(); hide(); return;
    }
    if (b.dataset.a === 'ask' && pop.querySelector('[data-a="share"]')) { pop.innerHTML = '<button type="button" data-a="ask2">Claude에게 묻기</button><span class="sep"></span><button type="button" class="sub" data-a="share">같이 묻기</button>'; return; }
    if ((b.dataset.a === 'ask' || b.dataset.a === 'ask2') && window.ASK) { const t = cur.text, line = cur.line; getSelection().removeAllRanges(); hide(); window.ASK.openAsk(line, t); return; }
    if (b.dataset.a === 'star') { const lines = [...new Set(cur.segs.map(x => x.el))]; let on = false; lines.forEach(el => { on = window.STAR.toggle(el) || on; }); getSelection().removeAllRanges(); hide(); return; }
    if (b.dataset.a === 'sug') { const c = cur; hide(); window.SUGGEST && window.SUGGEST(c.line, c.range, c.text); return; }
    if (b.dataset.a === 'find') { const t = cur.text; getSelection().removeAllRanges(); hide(); IA.openSearch(); setTimeout(() => { const i = document.querySelector('.srch input'); if (i) { i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); } }, 60); }
  });
  // 칠한 곳을 누르면 지우기
  document.addEventListener('click', e => {
    const m = e.target.closest('mark.uhl'); if (!m) { if (cur && cur.erase && !e.target.closest('.selpop')) hide(); return; }
    if (String(getSelection()).trim()) return;
    cur = { erase: m.dataset.id }; pop.innerHTML = '<button type="button" data-a="erase">형광펜 지우기</button>'; place(m.getBoundingClientRect());
  });
  // 처음ㆍ언어 전환ㆍ번역 채움ㆍ다른 기기 기록 합침 뒤 다시 칠하기
  setTimeout(applyAll, 1200); setTimeout(applyAll, 4000);
  let rt = 0; const again = () => { clearTimeout(rt); rt = setTimeout(applyAll, 200); };
  new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.classList.contains('ko') || n.querySelector && n.querySelector('.ko'))) || (m.target.classList && m.target.classList.contains('ko')))) again(); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(applyAll, 2000); });
  window.UHL = { applyAll };
  // 소제목 번호에 색
  const numH = box => { if (!box || box.querySelector(':scope > .hn')) return; let t = box.firstChild; while (t && t.nodeType === 3 && !t.data.trim()) t = t.nextSibling; if (t && t.nodeType === 3) { const m = /^\s*(\d+\.)\s*/.exec(t.data); if (m) { t.data = t.data.slice(m[0].length); box.insertBefore(mk('span', 'hn', m[1]), t); } } };
  const numAll = () => $$('.pane h4').forEach(h => { numH(h.querySelector(':scope > .en') || h); numH(h.querySelector(':scope > .ko')); });
  numAll(); let nh = 0; new MutationObserver(ms => { if (ms.some(m => m.target.closest && m.target.closest('h4'))) { clearTimeout(nh); nh = setTimeout(numAll, 120); } }).observe(document.body, { childList: true, subtree: true });
  // '정의'가 아닌 규칙 문장은 '핵심 규칙'으로
  // 상자는 시험에 꼭 나오는 핵심만: 나머지는 보통 줄로 풀어 둔다
  const KEEP = { 'Floating charge': 'd', 'Small claims track': 'r', 'Direct discrimination': 'd', 'Criminal property': 'd', 'Integrity': 'd', 'Undertaking': 'd', 'Frolic of own': 'd', 'Ratio decidendi': 'd', 'Surviving spouse/civil partner standard': 'd', 'Client money': 'd', 'Firm money': 'd', 'Direct intent': 'd', 'Voluntary intoxication': 'r', 'Consent': 'r', 'Appropriation': 'd', 'Dishonestly': 'r', 'Confession': 'd', 'Bad character': 'd' };
  $$('.pane blockquote > p.bqlab').forEach(lab => { const bq = lab.parentElement, nx = lab.nextElementSibling; const en = nx && (nx.querySelector(':scope > .en') || nx); const mm = en && /^\s*[“"]?(.+?)[”"]?\s+(?:is|are|means)\b/.exec(en.textContent); const term = mm ? mm[1].trim() : ''; const k = KEEP[term]; if (!k) { bq.classList.add('plainbq'); lab.remove(); } else if (k === 'r') lab.classList.add('rule'); });
  // EN/KR 바꿀 때 보던 문장 그대로
  document.addEventListener('click', e => {
    const b = e.target.closest('.langsw button'); if (!b) return;
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 0, lim = (document.body.classList.contains('hidehead') ? 0 : hh) + 8;
    const el = [...document.querySelectorAll('.pane.on :is(h2,h3,h4,p,li,td)')].find(x => x.offsetParent && x.getBoundingClientRect().bottom > lim); if (!el) return;
    const off = el.getBoundingClientRect().top; const hidden = document.body.classList.contains('hidehead');
    const fix = () => { if (hidden) document.body.classList.add('hidehead'); const y = el.getBoundingClientRect().top + scrollY - off; scrollTo(0, Math.max(0, y)); };
    [60, 350, 900, 1800].forEach(t => setTimeout(fix, t));
  }, true);
  // 제안: 노트 화면에서는 Claude 댓글 창을 그 자리에 열고, 파일로 볼 때는 붙여 넣을 글을 복사
  let CM = null; window.__owner = false;
  (async () => { try { if (!(window.claude && claude.use)) return; const U = await claude.use('user'); window.__owner = !!(U && await U.isOwner()); if (window.__owner) CM = await claude.use('comments'); document.body.classList.toggle('is-owner', window.__owner); } catch (e) { CM = null; } })();
  const note = mk('div', 'gtoast'); document.body.append(note);
  const say = (a, b) => { note.innerHTML = ''; const w = mk('div', 'tw'); w.append(mk('b', '', a)); if (b) w.append(mk('span', '', b)); note.append(w); note.classList.add('on'); setTimeout(() => note.classList.remove('on'), 3200); };
  const where = el => { const pane = el && el.closest('.pane'); const tab = pane && pane.dataset.tab; const t = tab && document.querySelector('.tabs button[data-tab="' + tab + '"] .lb'); let h = null; if (el) { const hs = [...pane.querySelectorAll('h2,h3')]; for (const x of hs) { if (x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) h = x; else break; } } return (t ? t.textContent : '') + (h ? ' › ' + h.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : ''); };
  async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} a.remove(); return ok; } }
  window.SUGGEST = async (line, range, text) => {
    if (!window.__owner) return;
    const el = line || document.querySelector('.pane.on h2');
    if (CM && CM.openComposer) {
      try { let r = range ? await CM.openComposer({ range }) : { opened: false }; if (!r.opened) r = await CM.openComposer({ element: el }); if (r.opened) return; } catch (e) {}
    }
    const t = `[두더지의 SQE1 공부 노트] ${where(el)}\n${text ? '“' + text.trim().slice(0, 300) + '”\n' : ''}제안: `;
    const ok = await copyText(t);
    say(ok ? '제안할 위치를 복사했어요' : '복사하지 못했어요', ok ? 'Claude 대화창에 붙여 넣고 고칠 점을 적어 주세요' : '');
  };
}

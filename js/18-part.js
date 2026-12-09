
{
  const IA = window.IA, L = () => window.LINES; if (!IA) throw 0;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let db = null, U = null, me = null, docs = [], names = {}, canWrite = true;
  const SEEN = 'sqe-qa-seen'; let seen = {}; try { seen = JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch (e) {}
  const saveSeen = () => { try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {} };
  const lineText = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('ul,ol,button,.ko,sup').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const lineEl = id => { try { return L() && L().el(id); } catch (e) { return null; } };
  const when = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const nm = id => id === me ? '나' : (names[id] || '같이 공부하는 사람');

  // ---- 패널
  const ov = mk('div', 'qaov'); ov.innerHTML = '<div class="pn" role="dialog" aria-label="같이 묻기"><div class="hd"><b>같이 묻기</b><button type="button" data-x>닫기</button></div><div class="bd"></div><div class="ft"></div></div>';
  document.body.append(ov);
  const bd = ov.querySelector('.bd'), ft = ov.querySelector('.ft');
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
  let curLine = null;
  function close() { ov.classList.remove('on'); curLine = null; }
  const threads = line => docs.filter(d => d.k === 'q' && d.line === line).sort((a, b) => a.at - b.at);
  const replies = id => docs.filter(d => d.k === 'r' && d.p === id).sort((a, b) => a.at - b.at);
  function openLine(line, quote) {
    curLine = line; ov.classList.add('on'); render(quote);
    threads(line).forEach(t => { seen[t.id] = Math.max(t.at, ...replies(t.id).map(r => r.at)); }); saveSeen(); paint();
  }
  function render(quote) {
    if (!curLine) return;
    bd.innerHTML = ''; ft.innerHTML = '';
    const el = lineEl(curLine);
    bd.append(mk('div', 'cx', lineText(el) || '(이 줄을 찾지 못했다)'));
    const ts = threads(curLine);
    if (!ts.length) bd.append(mk('p', 'empty', '아직 질문이 없다. 이 줄에서 헷갈리는 점을 같이 공부하는 사람들에게 물어보세요.'));
    ts.forEach(t => {
      const box = mk('div', 'th');
      if (t.quote) box.append(mk('div', 'qq', '“' + t.quote + '”'));
      box.append(mk('div', 'qt', t.q), mk('div', 'who', nm(t.by) + ' · ' + when(t.at)));
      replies(t.id).forEach(r => { const rp = mk('div', 'rp'); rp.append(mk('p', '', r.t), mk('div', 'who', nm(r.by) + ' · ' + when(r.at))); if (r.by === me) { const del = mk('button', '', '지우기'); del.type = 'button'; del.style.marginTop = '4px'; del.onclick = () => remove(r.id); rp.append(del); } box.append(rp); });
      const row = mk('div'); row.style.cssText = 'display:flex;gap:6px;margin-top:8px';
      const rb = mk('button', '', '답하기'); rb.type = 'button'; rb.onclick = () => compose('r', t.id, '답을 적어 주세요');
      row.append(rb);
      if (t.by === me) { const del = mk('button', '', '질문 지우기'); del.type = 'button'; del.onclick = () => { if (confirmDel(del)) { replies(t.id).forEach(r => remove(r.id)); remove(t.id); } }; row.append(del); }
      box.append(row); bd.append(box);
    });
    compose('q', null, '이 줄에 대해 묻고 싶은 것', quote);
  }
  const confirmDel = b => { if (b.dataset.arm) return true; b.dataset.arm = 1; b.textContent = '정말 지울까요?'; setTimeout(() => { delete b.dataset.arm; b.textContent = '질문 지우기'; }, 3000); return false; };
  function compose(kind, parent, ph, quote) {
    ft.innerHTML = '';
    if (!db) { ft.append(mk('p', 'empty', '이 화면에서는 같이 묻기를 쓸 수 없다(로그인한 Claude 앱에서 열어 주세요).')); return; }
    if (!canWrite) { ft.append(mk('p', 'empty', '이 노트에 글을 쓸 권한이 없다.')); return; }
    const ta = mk('textarea'); ta.placeholder = ph; ta.maxLength = 1500;
    const row = mk('div', 'row'); const hint = mk('span', '', kind === 'r' ? '답하기' : (quote ? '고른 부분과 함께 올린다' : '모두에게 보인다'));
    const cancel = mk('button', '', kind === 'r' ? '취소' : '닫기'); cancel.type = 'button'; cancel.onclick = () => kind === 'r' ? render() : close();
    const go = mk('button', 'pri', '올리기'); go.type = 'button';
    go.onclick = async () => {
      const t = ta.value.trim(); if (!t) { ta.focus(); return; }
      go.disabled = true; go.textContent = '올리는 중…';
      const id = (kind === 'q' ? 'q' : 'r') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const d = kind === 'q' ? { k: 'q', line: curLine, q: t, quote: (quote || '').slice(0, 200), by: me, at: Date.now() } : { k: 'r', p: parent, line: curLine, t, by: me, at: Date.now() };
      try { await db.doc('qa/' + id).set(d); seen[id] = d.at; saveSeen(); if (!docs.some(x => x.id === id)) docs.push({ id, ...d }); render(); paint(); }
      catch (e) { go.disabled = false; go.textContent = '올리기'; hint.textContent = e && e.code === 'invalid_argument' ? '이 노트에 글을 쓸 권한이 없다.' : '올리지 못했다. 다시 눌러 주세요.'; }
    };
    row.append(hint, cancel, go); ft.append(ta, row);
    if (kind === 'r') ta.focus();
  }
  async function remove(id) { try { await db.doc('qa/' + id).delete(); } catch (e) {} docs = docs.filter(d => d.id !== id); render(); paint(); }

  // ---- 모든 질문 목록
  function openAll() {
    curLine = null; ov.classList.add('on'); bd.innerHTML = ''; ft.innerHTML = '';
    const qs = docs.filter(d => d.k === 'q').sort((a, b) => Math.max(b.at, ...replies(b.id).map(r => r.at)) - Math.max(a.at, ...replies(a.id).map(r => r.at)));
    if (!db) bd.append(mk('p', 'empty', '이 화면에서는 같이 묻기를 쓸 수 없다.'));
    else if (!qs.length) bd.append(mk('p', 'empty', '아직 질문이 없다. 본문에서 글자를 드래그하고 "같이 묻기"를 누르면 그 줄에 질문을 남길 수 있다.'));
    qs.forEach(t => {
      const n = replies(t.id).length, last = Math.max(t.at, ...replies(t.id).map(r => r.at)), isNew = !(seen[t.id] >= last);
      const b = mk('button', 'ln'); b.type = 'button';
      b.append(mk('span', '', (isNew ? '● ' : '') + t.q.slice(0, 90)), mk('small', '', nm(t.by) + ' · 답 ' + n + ' · ' + when(last) + ' · ' + lineText(lineEl(t.line)).slice(0, 50)));
      b.onclick = () => { close(); const el = lineEl(t.line); if (el) { if (IA.goEl) IA.goEl(el); else el.scrollIntoView({ block: 'center' }); } setTimeout(() => openLine(t.line), 450); };
      bd.append(b);
    });
  }

  // ---- 줄 옆 표시
  function paint() {
    document.querySelectorAll('.qab').forEach(b => b.remove());
    const by = {}; docs.filter(d => d.k === 'q').forEach(d => { (by[d.line] = by[d.line] || []).push(d); });
    let newN = 0;
    Object.entries(by).forEach(([line, ts]) => {
      const el = lineEl(line); const isNew = ts.some(t => { const last = Math.max(t.at, ...replies(t.id).map(r => r.at)); return !(seen[t.id] >= last); });
      if (isNew) newN++;
      if (!el) return;
      const b = mk('button', 'qab' + (isNew ? ' new' : ''), '질문 ' + ts.length); b.type = 'button'; b.title = '같이 묻기';
      b.onclick = e => { e.stopPropagation(); openLine(line); };
      const sub = el.querySelector(':scope > ul, :scope > ol'); sub ? el.insertBefore(b, sub) : el.append(b);
    });
    allBtn.textContent = '같이 묻기' + (newN ? ' ' + newN : '');
    allBtn.classList.toggle('pri', !!newN);
  }
  const allBtn = mk('button', 'kobtn qall', '같이 묻기'); allBtn.type = 'button'; allBtn.onclick = openAll;
  const place = () => { const t = document.querySelector('.top .tools'); if (t) { if (!allBtn.isConnected) t.append(allBtn); return true; } return false; };
  if (!place()) { const mo = new MutationObserver(() => { if (place()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }

  // ---- 드래그 메뉴에 "같이 묻기"
  let lastSel = null;
  document.addEventListener('selectionchange', () => {
    const s = getSelection(); if (!s || !s.rangeCount || !String(s).trim()) return;
    const n = s.anchorNode; const el = n && (n.nodeType === 1 ? n : n.parentElement); const line = el && el.closest('.pane :is(li,p)');
    const id = line && L() && L().id(line); if (id) lastSel = { line: id, text: String(s).trim().slice(0, 200) };
  });
  const addBtn = pop => { if (!pop.classList.contains('on') || pop.querySelector('[data-a="share"]') || pop.querySelector('[data-a="erase"]')) return; const b = mk('button', '', '같이 묻기'); b.type = 'button'; b.dataset.a = 'share'; const first = pop.querySelector('[data-a="ask"]'); first ? first.after(b) : pop.prepend(b); };
  const watchPop = () => { const pop = document.querySelector('.selpop'); if (!pop) return false; new MutationObserver(() => addBtn(pop)).observe(pop, { childList: true, attributes: true, attributeFilter: ['class'] }); pop.addEventListener('click', e => { const b = e.target.closest('[data-a="share"]'); if (!b || !lastSel) return; e.stopPropagation(); const s = lastSel; getSelection().removeAllRanges(); pop.classList.remove('on'); openLine(s.line, s.text); }, true); return true; };
  if (!watchPop()) { const mo = new MutationObserver(() => { if (watchPop()) mo.disconnect(); }); mo.observe(document.body, { childList: true }); }

  // ---- 데이터
  (async () => {
    try {
      if (!window.claude || !claude.use) return;
      U = await claude.use('user'); db = await claude.use('db'); if (!db || !U) { db = null; return; }
      me = await U.id(); if (!me) { db = null; return; }
      if (U.can) { try { if (await U.can('data.write') === false) canWrite = false; } catch (e) {} }
      db.collection('qa').onSnapshot(async sn => {
        docs = sn.docs.filter(d => d.exists).map(d => ({ id: d.id, ...d.data() })).filter(d => d && (d.k === 'q' || d.k === 'r'));
        const ids = [...new Set(docs.map(d => d.by).filter(x => x && x !== me && !names[x]))];
        if (ids.length) { try { const p = await U.profiles(ids) || {}; Object.entries(p).forEach(([k, v]) => { names[k] = (v && (v.name || v.displayName)) || names[k]; }); } catch (e) {} }
        paint(); if (ov.classList.contains('on')) { if (curLine) render(); else openAll(); }
      }, () => {});
    } catch (e) { db = null; }
  })();
  // 언어 전환ㆍ번역 채움 뒤 표시 다시 달기
  document.addEventListener('click', e => { if (e.target.closest('.langsw button')) [800, 2000].forEach(t => setTimeout(paint, t)); });
  setTimeout(paint, 1500);
  window.SHAREQA = { openLine, openAll };
}

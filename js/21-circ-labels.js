
{
  const CIRC = /[①-⑳]/;
  // "(①, ②)", "①~③"처럼 번호를 가리키기만 하는 곳은 항목 머리가 아님
  const REF = (t, i) => { const rx = /[(（]\s*[①-⑳](?:\s*[,~～ㆍ·、]\s*[①-⑳])*\s*[)）]|[①-⑳](?:\s*[,~～ㆍ·、]\s*[①-⑳])+(?=\s*[)）이가은는을를의와과에]|$)|[①-⑳](?=[이가은는을를의와과에])/g; let m; while ((m = rx.exec(t))) { if (i >= m.index && i < m.index + m[0].length) return true; } return false; };
  const ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
  const romRx = /(^|[\s:：;,—–(“"])\((i|ii|iii|iv|v|vi|vii|viii|ix|x)\)(?=\s)/g;
  const boxesOf = el => { const s = [...el.querySelectorAll(':scope > .en, :scope > .ko')]; return s.length ? s : [el]; };
  function markers(box) {
    // 직접 자식 텍스트 노드에서만 표지 위치를 찾는다
    const out = [];
    [...box.childNodes].forEach(n => {
      if (n.nodeType === 1 && n.classList.contains('cl') && CIRC.test(n.textContent)) { let a = '', b = '', x = n.previousSibling, y = n.nextSibling; for (let q = 0; q < 3 && x; q++, x = x.previousSibling) a = x.textContent + a; for (let q = 0; q < 3 && y; q++, y = y.nextSibling) b += y.textContent; a = a.slice(-6); if (!REF(a + n.textContent + b.slice(0, 8), a.length)) out.push({ el: n, k: 'c' }); return; }
      if (n.nodeType !== 3) return;
      const t = n.data; let m;
      for (let i = 0; i < t.length; i++) if (CIRC.test(t[i]) && !REF(t, i)) out.push({ n, i, k: 'c' });
      romRx.lastIndex = 0;
      while ((m = romRx.exec(t))) out.push({ n, i: m.index + m[1].length, k: 'r', r: m[2] });
    });
    return out;
  }
  function split(box) {
    if (document.body.classList.contains('editing') || box.closest('[contenteditable="true"]')) return;
    if (box.querySelector(':scope > .ei')) return;
    let ms = markers(box);
    const c = ms.filter(x => x.k === 'c'), r = ms.filter(x => x.k === 'r');
    if (c.length >= 2) ms = c;
    else if (r.length >= 2 && r[0].r === 'i' && r[1].r === 'ii' && r.every((x, j) => x.r === ROM[j])) ms = r;
    else return;
    // 표지 앞에서 텍스트 노드를 자르고 자리표를 넣는다 (뒤에서부터)
    const ph = [];
    ms.slice().reverse().forEach(({ n, i, el }) => {
      const p = document.createElement('i'); p.className = 'ei-ph';
      if (el) el.before(p); else { const tail = n.splitText(i); tail.before(p); }
      ph.unshift(p);
    });
    ph.forEach((p, j) => {
      const sp = document.createElement('span'); sp.className = 'ei';
      let x = p.nextSibling; while (x && !(x.nodeType === 1 && x.classList.contains('ei-ph'))) { const nx = x.nextSibling; if (x.nodeType === 1 && x.matches('ul,ol,.kobar,button,.qab')) break; sp.append(x); x = nx; }
      p.replaceWith(sp);
      // 표지 글자를 따로 감싼다
      const f = sp.firstChild; if (f && f.nodeType === 3) {
        const mm = /^(\s*)([①-⑳]|\((?:i|ii|iii|iv|v|vi|vii|viii|ix|x)\))\s*/.exec(f.data);
        if (mm) { f.data = f.data.slice(mm[0].length); const b = document.createElement('span'); b.className = 'ein'; b.textContent = mm[2]; sp.prepend(b); }
      }
      else if (f && f.nodeType === 1 && f.classList.contains('cl')) { const b = document.createElement('span'); b.className = 'ein'; f.before(b); b.append(f); const nx = b.nextSibling; if (nx && nx.nodeType === 3) nx.data = nx.data.replace(/^\s+/, ''); }
      // 끝의 쉼표·and·or 정리 (마지막 항목은 마침표 유지)
      const l = sp.lastChild; if (l && l.nodeType === 3 && j < ph.length - 1) l.data = l.data.replace(/\s*[,;]?\s*(and|or|및|또는|그리고)?\s*$/, '');
    });
  }
  function run(root) {
    (root || document).querySelectorAll('.pane li, .pane p').forEach(el => {
      if (el.closest('td,th,summary,.kobar,.sv') || el.classList.contains('opt')) return;
      const t = el.textContent; if (!(CIRC.test(t) || /\(ii\)/.test(t))) return;
      boxesOf(el).forEach(split);
    });
  }
  setTimeout(run, 1600); setTimeout(run, 4500);
  let tm = 0; const pend = new Set();
  new MutationObserver(ms => { for (const m of ms) { if (![...m.addedNodes].some(n => n.nodeType === 1 && !/^(ei|ein|ei-ph|gx|tipin|dm)$/.test(n.className))) continue; const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; const el = t && t.closest('.pane li, .pane p'); if (el && el.parentElement) pend.add(el.parentElement); } if (pend.size) { clearTimeout(tm); tm = setTimeout(() => { const a = [...pend]; pend.clear(); a.forEach(r => r.isConnected && run(r)); }, 300); } }).observe(document.body, { childList: true, subtree: true, characterData: false });
}

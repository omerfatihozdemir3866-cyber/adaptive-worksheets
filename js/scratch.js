/* Scratchpad: drawing, base-ten blocks, abacus. Opens and closes beside the question. */
(function (root) {
  'use strict';
  const T = root.I18n, { h, icon } = root.U;
  let panel = null, open = false, tab = 'draw', reset = null;
  const strokes = new Map(); // question → strokes, so the drawing is still there when you come back

  function drawPad(q) {
    const list = strokes.get(q) || strokes.set(q, []).get(q), c = h('canvas.pad', { role: 'img', 'aria-label': T.t('sc_draw') }), x = c.getContext('2d'); let erase = false, cur = null;
    const paint = () => { const r = c.getBoundingClientRect(), k = root.devicePixelRatio || 1; if (!r.width) return; c.width = r.width * k; c.height = r.height * k; x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = x.lineJoin = 'round'; list.forEach(line); };
    const line = (s) => { x.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over'; x.strokeStyle = '#21409a'; x.lineWidth = s.erase ? 26 : 3.2; x.beginPath(); s.p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (s.p.length === 1) x.lineTo(s.p[0][0] + 0.1, s.p[0][1]); x.stroke(); };
    const at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); cur = { erase, p: [at(e)] }; list.push(cur); line(cur); });
    c.addEventListener('pointermove', (e) => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach((v) => cur.p.push(at(v))); line({ erase: cur.erase, p: cur.p.slice(-6) }); });
    ['pointerup', 'pointercancel'].forEach((n) => c.addEventListener(n, () => { cur = null; }));
    const er = h('button.small', { type: 'button', 'aria-pressed': false, html: icon('eraser') + T.t('sc_erase'), onclick: () => { erase = !erase; er.setAttribute('aria-pressed', erase); } });
    new ResizeObserver(paint).observe(c);
    return h('div', c, h('div.row', er, h('button.small', { type: 'button', onclick: () => { list.pop(); paint(); } }, T.t('sc_undo')), h('button.small', { type: 'button', html: icon('trash') + T.t('sc_clear'), onclick: () => { list.length = 0; paint(); } })));
  }
  function blockPad() {
    const area = h('div.blk-area', { role: 'group', 'aria-label': T.t('sc_blocks') }), sum = h('output.blk-sum', '0'), count = () => { sum.textContent = [...area.children].reduce((t, b) => t + Number(b.dataset.v), 0); };
    function add(v, x, y) {
      const b = h('button.blk.v' + v, { type: 'button', 'data-v': v, 'aria-label': String(v), title: v > 1 ? T.t('sc_break_h') : '' });
      const n = area.children.length; b.style.left = (x === undefined ? { 100: 8, 10: 118, 1: 205 }[v] + (v === 1 ? (n % 5) * 24 : (n % 4) * 20) : x) + 'px'; b.style.top = (y === undefined ? 8 + (v === 1 ? Math.floor(n / 5) * 24 : (n % 3) * 12) : y) + 'px';
      let moved = false;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); moved = false; const sx = e.clientX - b.offsetLeft, sy = e.clientY - b.offsetTop, ox = e.clientX, oy = e.clientY;
        const mv = (m) => { if (Math.hypot(m.clientX - ox, m.clientY - oy) > 5) moved = true; b.style.left = Math.max(-20, Math.min(area.clientWidth - 12, m.clientX - sx)) + 'px'; b.style.top = Math.max(-20, Math.min(area.clientHeight - 12, m.clientY - sy)) + 'px'; };
        b.addEventListener('pointermove', mv); b.addEventListener('pointerup', () => { b.removeEventListener('pointermove', mv); if (!moved) split(); }, { once: true }); b.addEventListener('pointercancel', () => b.removeEventListener('pointermove', mv), { once: true }); });
      const split = () => { if (v === 1) return; const l = b.offsetLeft, t = b.offsetTop, w = v / 10; b.remove(); for (let i = 0; i < 10; i++) add(w, Math.min(area.clientWidth - 24, w === 1 ? l + (i % 2) * 24 : l + i * 20), Math.min(area.clientHeight - 24, w === 1 ? t + Math.floor(i / 2) * 24 : t)); count(); };
      b.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); b.remove(); count(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); split(); } });
      b.addEventListener('dblclick', () => { if (v === 1) { b.remove(); count(); } });
      area.append(b); count();
    }
    return h('div', h('div.row', [100, 10, 1].map((v) => h('button.small', { type: 'button', onclick: () => add(v) }, '+' + v)), sum, h('button.small', { type: 'button', html: icon('trash') + T.t('sc_clear'), onclick: () => { area.replaceChildren(); count(); } })), h('p.hint', T.t('sc_blocks_h')), area);
  }
  function abacus() {
    const v = [0, 0, 0, 0], names = ['p1', 'p10', 'p100', 'p1000'], out = h('output.blk-sum', '0'), cols = h('div.aba');
    const change = (i, d) => { let k = i; if (d > 0) { while (k < 4 && v[k] === 9) k++; if (k === 4) return; for (let j = i; j < k; j++) v[j] = 0; v[k]++; } else { while (k < 4 && v[k] === 0) k++; if (k === 4) return; for (let j = i; j < k; j++) v[j] = 9; v[k]--; } draw(k !== i); };
    const draw = (carry) => { out.textContent = v.reduce((t, x, i) => t + x * 10 ** i, 0); cols.replaceChildren(...[3, 2, 1, 0].map((i) => h('div.rod', h('b', T.t('tu_' + names[i])), h('button.small', { type: 'button', 'aria-label': '+' + 10 ** i, onclick: () => change(i, 1) }, '+'), h('div.beads' + (carry ? '.flash' : ''), Array.from({ length: 9 }, (_, k) => h('i' + (8 - k < v[i] ? '.on.c' + i : '')))), h('button.small', { type: 'button', 'aria-label': '−' + 10 ** i, onclick: () => change(i, -1) }, '−'), h('span', String(v[i]))))); };
    draw(); return h('div', cols, h('div.row.center', out), h('p.hint', T.t('sc_aba_h')));
  }
  let now = null;
  function draw() {
    if (!panel) return;
    const make = { draw: () => drawPad(now), blocks: blockPad, abacus };
    panel.replaceChildren(h('div.row.spread', h('div.seg', { role: 'tablist' }, Object.keys(make).map((k) => h('button', { type: 'button', role: 'tab', 'aria-selected': tab === k, 'aria-checked': tab === k, onclick: () => { tab = k; draw(); } }, T.t('sc_' + k)))), h('button.icon', { type: 'button', 'aria-label': T.t('close'), html: icon('x'), onclick: () => { close(); open = false; if (reset) reset(); } })), make[tab]());
  }
  const close = () => { if (panel) panel.remove(); panel = null; };
  root.Scratch = {
    isOpen: () => open,
    toggle(wrap, q) { open = !open; if (!open) close(); else { now = q; panel = h('aside.scratch', { 'aria-label': T.t('scratch') }); reset = () => { const b = wrap.querySelector('.tool[aria-pressed=true]'); if (b) b.setAttribute('aria-pressed', 'false'); }; wrap.querySelector('.stage').after(panel); draw(); panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return open; },
    question(q) { now = q; if (open && !panel) { const s = document.querySelector('.solve .stage'); if (s) { panel = h('aside.scratch'); s.after(panel); } } if (tab === 'draw' || (panel && !panel.children.length)) draw(); },
    close() { close(); strokes.clear(); }
  };
})(self);

/* Answer inputs: text box, options, draggable clock, paintable shape, syllable splitter */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, { h, icon } = root.U;
  const svgPoint = (svg, e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100 - 50, ((e.clientY - r.top) / r.height) * 100 - 50]; };

  /** A draggable dial. The hour hand creeps along as the minute hand turns, like on a real clock. */
  function dial(t, onChange) {
    let cur = t;
    const box = h('div.dial'), face = h('div.dial-face');
    const say = h('output.dial-say', { 'aria-live': 'polite' });
    const hand = (key, min, max) => h('button.hand', { type: 'button', role: 'slider', 'aria-label': T.t(key), 'aria-valuemin': min, 'aria-valuemax': max });
    const hh = hand('hour_hand', 1, 12), mh = hand('minute_hand', 0, 59);
    function draw() {
      face.innerHTML = V.clock(cur, { label: '' });
      const { h: H, m } = E.clockParts(cur);
      hh.setAttribute('aria-valuenow', H); mh.setAttribute('aria-valuenow', m);
      const at = (btn, deg, r) => { const [x, y] = V.pt(50, 50, r, deg); btn.style.left = x + '%'; btn.style.top = y + '%'; };
      at(hh, cur / 2, 20); at(mh, m * 6, 30);
    }
    const set = (v) => { cur = ((v % 720) + 720) % 720; draw(); onChange(cur); };
    const drag = (btn, move) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); btn.focus(); btn.setPointerCapture(e.pointerId); btn.classList.add('on');
        const mv = (ev) => { const [x, y] = svgPoint(face, ev); if (Math.hypot(x, y) > 4) move((Math.atan2(y, x) * 180 / Math.PI + 450) % 360); };
        const up = () => { btn.classList.remove('on'); btn.removeEventListener('pointermove', mv); };
        btn.addEventListener('pointermove', mv);
        btn.addEventListener('pointerup', up, { once: true }); btn.addEventListener('pointercancel', up, { once: true });
      });
    };
    drag(mh, (deg) => { let d = (Math.round(deg / 30) % 12) * 5 - (cur % 60); if (d > 30) d -= 60; if (d < -30) d += 60; if (d) set(cur + d); });
    drag(hh, (deg) => { const m = cur % 60, H = Math.round((deg - m / 2 + 360) / 30) % 12; if (H * 60 + m !== cur) set(H * 60 + m); });
    const keys = (btn, step) => btn.addEventListener('keydown', (e) => {
      const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); e.stopPropagation(); set(cur + k * step); }
    });
    keys(hh, 60); keys(mh, 5);
    const step = (key, d) => h('button.small', { type: 'button', onclick: () => set(cur + d) }, T.t(key));
    box.append(h('div.dial-wrap', face, hh, mh), h('div.row.center', step('minus_h', -60), step('plus_h', 60), step('minus_m', -5), step('plus_m', 5)), say);
    draw();
    return { el: box, set: (v) => { cur = v; draw(); }, get: () => cur, focus: () => mh.focus() };
  }

  /** A fraction shape that is shaded by tapping its slices */
  function painter(f, n, onChange) {
    const on = new Set(Array.from({ length: n }, (_, i) => i)), [w, hgt] = V.sliceBox(f.type);
    const box = h('div.paint', { role: 'group', html: `<svg class="fig ${f.type} live" viewBox="0 0 ${w} ${hgt}">${V.sliceShapes(f).map((s, i) => `${s} data-i="${i}" tabindex="0" role="checkbox" aria-label="${T.t('slice', { n: i + 1 })}"/>`).join('')}</svg>` });
    const parts = [...box.querySelectorAll('[data-i]')];
    const draw = () => parts.forEach((p, i) => { p.setAttribute('class', on.has(i) ? 'on' : 'off'); p.setAttribute('aria-checked', on.has(i)); });
    const flip = (i) => { if (on.has(i)) on.delete(i); else on.add(i); draw(); onChange(on.size); };
    parts.forEach((p, i) => { p.addEventListener('click', () => flip(i)); p.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); flip(i); } }); });
    draw();
    return { el: box, focus: () => parts[0].focus() };
  }

  const digitsOnly = (s, max) => s.replace(/\D/g, '').slice(0, max);
  function parseDecimal(s) {
    const m = /^(\d{0,6})(?:[.,](\d{0,2}))?$/.exec(s.trim());
    if (!m || (!m[1] && !m[2])) return null;
    return Number(m[1] || 0) * 100 + Number((m[2] || '').padEnd(2, '0'));
  }

  /**
   * An input for one value. o: { value, change(v), done() }
   * Returns { el, focus(), put(v) }; put() fills in a value given by voice.
   */
  function field(q, o) {
    const change = (v) => o.change(v);
    const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); o.done(); } };
    const inp = (cls, attrs) => h('input.num' + cls, Object.assign({ type: 'text', autocomplete: 'off', inputmode: 'numeric', onkeydown: enter }, attrs));
    if (q.kind === 'clock') {
      const p = o.value === null ? null : E.clockParts(o.value);
      const hour = inp('.two', { 'aria-label': T.t('hour'), placeholder: '—', value: p ? String(p.h) : '' }), min = inp('.two', { 'aria-label': T.t('minute'), placeholder: '—', value: p ? String(p.m).padStart(2, '0') : '' });
      const read = () => {
        const a = hour.value, b = min.value, H = Number(a), M = Number(b);
        change(a === '' || b === '' || H > 23 || M > 59 ? null : E.clock(H, M));
      };
      hour.addEventListener('input', () => { hour.value = digitsOnly(hour.value, 2); read(); if (hour.value.length === 2 || Number(hour.value) > 2) min.focus(); });
      min.addEventListener('input', () => { min.value = digitsOnly(min.value, 2); read(); });
      hour.addEventListener('keydown', (e) => { if (e.key === ':' || (e.key === 'Enter' && min.value === '')) { e.preventDefault(); e.stopPropagation(); min.focus(); } }, true);
      min.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && min.value === '') { e.preventDefault(); hour.focus(); } });
      const lab = (t, x) => h('label.under', x, h('small', t));
      return { el: h('div.ans-row', lab(T.t('hour'), hour), h('span.colon', ':'), lab(T.t('minute'), min)), focus: () => hour.focus(), put(v) { const c = E.clockParts(v); hour.value = c.h; min.value = String(c.m).padStart(2, '0'); change(v); } };
    }
    if (q.kind === 'frac') {
      const [a, b] = o.value ? o.value.split('/') : ['', ''], n = inp('.two', { 'aria-label': T.t('numerator'), value: a }), d = inp('.two', { 'aria-label': T.t('denominator'), value: b });
      const read = () => change(Number(n.value) && Number(d.value) ? `${Number(n.value)}/${Number(d.value)}` : null);
      [n, d].forEach((x) => x.addEventListener('input', () => { x.value = digitsOnly(x.value, 3); read(); }));
      n.addEventListener('keydown', (e) => { if (e.key === '/' || e.key === 'ArrowDown' || (e.key === 'Enter' && d.value === '')) { e.preventDefault(); e.stopPropagation(); d.focus(); } }, true);
      d.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp') { e.preventDefault(); n.focus(); } });
      return { el: h('div.frac-in', n, h('span.bar'), d), focus: () => n.focus(), put(v) { [n.value, d.value] = v.split('/'); change(v); } };
    }
    if (q.kind === 'text') return cutter(q, o);
    const dec = q.kind === 'dec' || q.kind === 'money', unit = q.unit || (q.kind === 'money' ? V.SYMBOL[q.cur] : q.money ? V.SYMBOL[q.money] : '');
    const show = (v) => (v === null ? '' : dec ? V.decimal(v) : String(v));
    const x = inp('', { 'aria-label': T.t('your_answer'), inputmode: dec ? 'decimal' : 'numeric', value: show(o.value) });
    x.addEventListener('input', () => {
      if (dec) { x.value = x.value.replace(/[^\d.,]/g, '').slice(0, 9); change(parseDecimal(x.value)); }
      else { x.value = digitsOnly(x.value, 7); change(x.value === '' ? null : Number(x.value)); }
    });
    return { el: h('div.ans-row', x, unit ? h('span.unit', unit) : null), focus: () => x.focus(), put(v) { x.value = show(v); change(v); } };
  }
  /** Split a word into syllables by tapping between letters */
  function cutter(q, o) {
    const w = q.word, cuts = new Set();
    let touched = o.value !== null;
    if (o.value) { let p = 0; o.value.split('-').slice(0, -1).forEach((s) => { p += s.length; cuts.add(p); }); }
    const box = h('div.cutter', { role: 'group' }), gaps = [];
    const val = () => [...w].map((c, i) => (cuts.has(i) ? '-' : '') + c).join('');
    const draw = () => gaps.forEach((g, i) => { g.classList.toggle('on', cuts.has(i + 1)); g.setAttribute('aria-pressed', cuts.has(i + 1)); });
    [...w].forEach((c, i) => {
      if (i) { const g = h('button.gap', { type: 'button', 'aria-label': T.t('cut_here', { a: w[i - 1], b: c }), onclick: () => { if (cuts.has(i)) cuts.delete(i); else cuts.add(i); touched = true; draw(); o.change(val()); } }); gaps.push(g); box.append(g); }
      box.append(h('span', c));
    });
    draw();
    return { el: h('div', box, h('p.hint', T.t('cut_hint'))), focus: () => gaps[0].focus(), put(v) { cuts.clear(); let p = 0; v.split('-').slice(0, -1).forEach((s) => { p += s.length; cuts.add(p); }); draw(); o.change(v); }, touched };
  }

  /** The full answer input for a question. The value has the same shape Engine.grade expects. */
  function create(q, value, change, done) {
    if (!q.options) {
      const input = E.SKILL[q.skill].input;
      if (input === 'setclock') {
        const start = q.answer === 0 ? 180 : 0, d = dial(value === null ? start : value, change);
        return { el: d.el, focus: d.focus, put(v) { d.set(v); change(v); }, choose() {} };
      }
      if (input === 'paint') { const n = value ? E.fracParts(value)[0] : 0, p = painter(q.figure, n, (k) => change(k ? `${k}/${q.figure.d}` : null)); return { el: p.el, focus: p.focus, put() {}, choose() {} }; }
      const f = field(q, { value, change, done });
      return { el: f.el, focus: f.focus, put: f.put, choose() {} };
    }
    let val = q.second ? Object.assign({ o: null, s: null }, value) : value, secondField = null;
    const fig = E.SKILL[q.skill].optionFigure, box = h('div.opts' + (fig ? '.figs' : '') + (E.SKILL[q.skill].optionText ? '.long' : ''), { role: 'radiogroup', 'aria-label': T.t('s_options') });
    const picked = () => (q.second ? val.o : val);
    const btns = q.options.map((op, i) => h('button.opt', { type: 'button', role: 'radio', 'aria-label': fig ? `${E.LETTERS[i]}: ${V.sayValue(q, op.v)}` : null, onclick: () => choose(i) }, h('b', E.LETTERS[i]), h('span', { html: V.optionHtml(q, op.v) })));
    const draw = () => btns.forEach((b, i) => { b.classList.toggle('on', picked() === i); b.setAttribute('aria-checked', picked() === i); b.tabIndex = picked() === i || (picked() === null && i === 0) ? 0 : -1; });
    function choose(i, keepFocus) {
      if (q.second) { val.o = i; change(Object.assign({}, val)); if (secondBox) secondBox.hidden = false; } else { val = i; change(i); }
      draw(); if (!keepFocus) btns[i].focus();
    }
    box.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], p = picked();
      if (d) { e.preventDefault(); e.stopPropagation(); choose(p === null ? 0 : (p + d + 4) % 4); }
    });
    box.append(...btns); draw();
    let secondBox = null;
    if (q.second) {
      const sq = Object.assign({ skill: q.base.skill }, q.second);
      secondField = field(sq, { value: val.s, change: (v) => { val.s = v; change(Object.assign({}, val)); }, done });
      secondBox = h('div.second', { hidden: val.o === null }, h('h3', T.t('fix_it')), secondField.el);
    }
    return {
      el: q.second ? h('div', h('h3', T.t('pick_reason')), box, secondBox) : box,
      focus: () => btns[picked() === null ? 0 : picked()].focus({ preventScroll: true }), choose,
      put(v) { if (q.second) secondField.put(v); }
    };
  }
  const isBlank = (r) => r === null || r === undefined || (typeof r === 'object' && r.o === null);
  root.Answer = { create, field, dial, isBlank, parseDecimal };
})(self);

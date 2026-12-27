/* How questions look: text, drawing (SVG) and spoken form. None of them gives the answer away. */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, { esc } = root.U;
  const tr = () => T.lang === 'tr';

  /* ---------- clock wording ---------- */
  const SUF = { // Turkish dative, accusative, genitive
    dat: ['', 'e', 'ye', 'e', 'e', 'e', 'ya', 'ye', 'e', 'a', 'a', 'e', 'ye'],
    acc: ['', 'i', 'yi', 'ü', 'ü', 'i', 'yı', 'yi', 'i', 'u', 'u', 'i', 'yi'],
    gen: ['', 'in', 'nin', 'ün', 'ün', 'in', 'nın', 'nin', 'in', 'un', 'un', 'in', 'nin']
  };
  const suf = (n, c) => (tr() ? `${n}’${SUF[c][n]}` : String(n));
  function clockWords(t) {
    const { h, m } = E.clockParts(t), nx = (h % 12) + 1;
    if (tr()) {
      if (m === 0) return `saat ${h}`;
      if (m === 30) return h === 12 ? 'yarım' : `${h} buçuk`;
      if (m === 15) return `${suf(h, 'acc')} çeyrek geçe`;
      if (m === 45) return `${suf(nx, 'dat')} çeyrek kala`;
      return m < 30 ? `${suf(h, 'acc')} ${m} geçe` : `${suf(nx, 'dat')} ${60 - m} kala`;
    }
    if (m === 0) return `${h} o’clock`;
    if (m === 30) return `half past ${h}`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 45) return `quarter to ${nx}`;
    return m < 30 ? `${m} past ${h}` : `${60 - m} to ${nx}`;
  }
  const digital = (t) => { const { h, m } = E.clockParts(t); return (T.lang === 'tr' ? String(h).padStart(2, '0') : h) + ':' + String(m).padStart(2, '0'); };

  /* ---------- writing values ---------- */
  const dot = () => (tr() ? ',' : '.');
  function decimal(v, pad) {
    const w = Math.floor(v / 100), f = String(v % 100).padStart(2, '0');
    if (pad) return w + dot() + f;
    return v % 100 === 0 ? String(w) : w + dot() + f.replace(/0$/, '');
  }
  const SYMBOL = { TRY: 'TL', USD: '$', EUR: '€', GBP: '£' };
  function money(v, cur) {
    const n = v % 100 ? decimal(v, true) : String(v / 100);
    return cur === 'TRY' ? n + ' TL' : SYMBOL[cur] + n;
  }
  const fracHtml = (v) => { const [n, d] = String(v).split('/'); return `<span class="frac" role="img" aria-label="${n}/${d}"><span>${n}</span><span>${d}</span></span>`; };
  /** A value as plain text (uses the kind and the question) */
  function text(q, v) {
    if (v === null || v === undefined) return T.t('blank');
    if (q.kind === 'clock') return digital(v);
    if (q.kind === 'dec') return decimal(v);
    if (q.kind === 'money') return money(v, q.cur);
    if (E.SKILL[q.skill].optionText === 'why') return T.t('err_' + v);
    if (q.unit) return v + ' ' + q.unit;
    if (q.kind === 'int' && q.money) return money(v * 100, q.money);
    return String(v);
  }
  const html = (q, v) => (q.kind === 'frac' && v !== null && v !== undefined ? fracHtml(v) : esc(text(q, v)));
  function optionHtml(q, v) {
    const f = E.SKILL[q.skill].optionFigure;
    if (f === 'clock') return clock(v, { label: '' });
    if (f === 'pie') { const [n, d] = E.fracParts(v); return shaded({ type: q.figure.type, n, d }); }
    return html(q, v);
  }

  /* ---------- drawings ---------- */
  const svg = (w, h, inner, cls, label) => `<svg class="fig ${cls}" viewBox="0 0 ${w} ${h}"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'}>${inner}</svg>`;
  const pt = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [(cx + r * Math.cos(a)).toFixed(2), (cy + r * Math.sin(a)).toFixed(2)]; };
  function clockFace() {
    let s = '<circle cx="50" cy="50" r="47" class="face"/>';
    for (let i = 0; i < 60; i++) {
      const [x1, y1] = pt(50, 50, i % 5 ? 43.5 : 41.5, i * 6), [x2, y2] = pt(50, 50, 46, i * 6);
      s += `<path d="M${x1} ${y1}L${x2} ${y2}" class="${i % 5 ? 'tick' : 'tick big'}"/>`;
    }
    for (let n = 1; n <= 12; n++) { const [x, y] = pt(50, 50, 34.5, n * 30); s += `<text x="${x}" y="${y}" dy=".36em" class="num">${n}</text>`; }
    return s;
  }
  const hands = (t) => {
    const [hx, hy] = pt(50, 50, 21, t / 2), [mx, my] = pt(50, 50, 30, (t % 60) * 6);
    return `<path d="M50 50L${hx} ${hy}" class="hh"/><path d="M50 50L${mx} ${my}" class="mh"/><circle cx="50" cy="50" r="2.6" class="pin"/>`;
  };
  function clockSpeech(t) {
    const { h, m } = E.clockParts(t), nx = (h % 12) + 1, mark = m / 5 || 12;
    return m === 0 ? T.t('s_clock_on', { h: suf(h, 'gen'), m: suf(mark, 'gen') }) : T.t('s_clock_mid', { a: h, h: suf(nx, 'gen'), m: suf(mark, 'gen') });
  }
  const clock = (t, o) => svg(100, 100, clockFace() + (t === null ? '<circle cx="50" cy="50" r="2.6" class="pin"/>' : hands(t)), 'clock', o && o.label !== undefined ? o.label : t === null ? '' : clockSpeech(t));

  function sliceShapes({ type, d }) { // one SVG shape per slice
    if (type === 'bar') { const w = 120 / d; return Array.from({ length: d }, (_, i) => `<rect x="${(2 + i * w).toFixed(2)}" y="2" width="${w.toFixed(2)}" height="36"`); }
    return Array.from({ length: d }, (_, i) => {
      const a = 360 / d, [x1, y1] = pt(50, 50, 46, i * a), [x2, y2] = pt(50, 50, 46, (i + 1) * a);
      return `<path d="M50 50L${x1} ${y1}A46 46 0 ${a > 180 ? 1 : 0} 1 ${x2} ${y2}Z"`;
    });
  }
  const sliceBox = (type) => (type === 'bar' ? [124, 40] : [100, 100]);
  function shaded(f, label) {
    const [w, h] = sliceBox(f.type);
    return svg(w, h, sliceShapes(f).map((s, i) => `${s} class="${i < f.n ? 'on' : 'off'}"/>`).join(''), f.type, label);
  }
  const COIN = { TRY: [100, 50, 25], USD: [25, 10, 5], EUR: [200, 100, 50, 20, 10], GBP: [200, 100, 50, 20, 10] };
  const NOTE_COLOR = ['#cfe3ff', '#ffd9d6', '#d7f0d2', '#ffe6bd', '#e3dbff', '#d3f0f0'];
  function moneyFig({ items, cur }) {
    let x = 2, y = 2, rowH = 34, W = 2, s = '';
    items.forEach((v) => {
      const coin = COIN[cur].includes(v), w = coin ? 32 : 60;
      if (x + w > 192) { x = 2; y += rowH + 4; }
      const lab = v < 100 ? v + ({ TRY: ' kr', GBP: 'p' }[cur] || '¢') : money(v, cur);
      s += coin
        ? `<circle cx="${x + 16}" cy="${y + 17}" r="15.500" class="coin${v < 100 ? ' small' : ''}"/><circle cx="${x + 16}" cy="${y + 17}" r="12.800" class="rim"/><text x="${x + 16}" y="${y + 17}" dy=".36em" class="cval">${lab}</text>`
        : `<rect x="${x}" y="${y + 1}" width="60" height="32" rx="3" class="note" style="fill:${NOTE_COLOR[Math.round(Math.log2(v / 100)) % 6]}"/><rect x="${x + 3}" y="${y + 4}" width="54" height="26" rx="2" class="rim"/><text x="${x + 30}" y="${y + 17}" dy=".36em" class="nval">${lab}</text>`;
      x += w + 4; W = Math.max(W, x);
    });
    return svg(W - 2, y + rowH + 2, s, 'money', items.map((v) => money(v, cur)).join(' + '));
  }
  function shapeFig(f) {
    if (f.type === 'tri') {
      const [a, b, c] = f.sides, k = 80 / Math.max(a, b, c), x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(Math.max(1, c * c - x * x));
      const minX = Math.min(0, x), w = (Math.max(a, x) - minX) * k, H = y * k, X = (v) => 18 + (v - minX) * k;
      return svg(w + 40, H + 28, `<path d="M${X(0)} ${H + 10}L${X(a)} ${H + 10}L${X(x)} 10Z" class="shape"/><text x="${X(a / 2)}" y="${H + 23}" class="dim">${a} cm</text><text x="${X((a + x) / 2) + 6}" y="${H / 2 + 6}" class="dim st">${b} cm</text><text x="${X(x / 2) - 6}" y="${H / 2 + 6}" class="dim en">${c} cm</text>`, 'geo', T.t('s_tri', { a, b, c }));
    }
    const k = Math.min(100 / f.w, 62 / f.h), w = f.w * k, H = f.h * k;
    let s = `<rect x="4" y="4" width="${w}" height="${H}" class="shape"/>`;
    if (f.grid) { for (let i = 1; i < f.w; i++) s += `<path d="M${4 + i * k} 4v${H}" class="gl"/>`; for (let i = 1; i < f.h; i++) s += `<path d="M4 ${4 + i * k}h${w}" class="gl"/>`; }
    s += `<text x="${4 + w / 2}" y="${H + 17}" class="dim">${f.w} cm</text><text x="${w + 9}" y="${4 + H / 2}" dy=".36em" class="dim st">${f.h} cm</text>`;
    return svg(w + 44, H + 22, s, 'geo', T.t('s_rect', f));
  }
  function balanceFig({ left, right }, label) {
    const box = (cx, v) => `<rect x="${cx - 17}" y="30" width="34" height="24" rx="3" class="${v === null ? 'ask' : 'wt'}"/><text x="${cx}" y="42" dy=".36em" class="wval">${v === null ? '?' : v}</text>`;
    const pan = (cx, a) => `<path d="M${cx - 42} 55h84q-6 12-42 12t-42-12z" class="pan"/>${box(cx - 19, a[0])}${box(cx + 19, a[1])}`;
    return svg(220, 104, `<path d="M52 67v6h116v-6M110 73v22M84 98h52l-8-6h-36z" class="arm"/>${pan(52, left)}${pan(168, right)}<text x="110" y="46" dy=".36em" class="eq">=</text>`, 'balance', label);
  }
  const patternFig = ({ seq }) => `<div class="pattern">${seq.map((x) => (x === null ? '<span class="ask">?</span>' : `<span>${x}</span>`)).join('')}</div>`;
  const emojiFig = ({ rows }) => `<div class="emo">${rows.map((r) => `<div>${r.items.join(' + ')} = <b>${r.sum}</b></div>`).join('')}</div>`;
  function figure(q, o) {
    const f = q.figure;
    if (!f) return '';
    if (f.type === 'clock') return clock(f.t);
    if (f.type === 'pie' || f.type === 'bar') return shaded(f, f.n ? T.t('s_shaded', f) : '');
    if (f.type === 'money') return moneyFig(f);
    if (f.type === 'rect' || f.type === 'tri') return shapeFig(f) + (f.grid ? `<small class="note-t">${T.t('grid_note')}</small>` : '');
    if (f.type === 'balance') return balanceFig(f, T.t('s_balance', { a: f.left[0], b: f.left[1], c: f.right[0] }));
    if (f.type === 'pattern') return patternFig(f);
    if (f.type === 'emoji') return emojiFig(f);
    return f.svg || '';
  }

  /* ---------- question text ---------- */
  const OP = { '+': '+', '-': '−', '×': '×', '÷': '÷' };
  const num = (q, n) => (q.dec ? decimal(n) : String(n));
  const inline = (q) => q.nums.map((n) => num(q, n)).join(` ${OP[q.op]} `);
  function stacked(q) {
    const w = q.dec ? q.nums.map((n) => (q.nums.some((x) => x % 10) ? decimal(n, true) : decimal(n - (n % 10), true).slice(0, -1))) : q.nums.map(String);
    return `<div class="stack">${w.map((n, i) => `<span>${i === w.length - 1 ? `<i>${OP[q.op]}</i>` : ''}${n}</span>`).join('')}</div>`;
  }
  /** The instruction. raw: fractions as plain text (for reading aloud) */
  function prompt(q, o) {
    const f = (v) => (o && o.raw ? v.replace('/', tr() ? ' bölü ' : ' over ') : fracHtml(v)), e = o && o.raw ? String : esc;
    if (q.text) return e(T.pick(q.text));
    if (q.story) return e(T.pick(q.story));
    if (q.op) return T.t('p_calc');
    const p = q.expr || q.prompt;
    switch (q.prompt === 'clock_set' ? 'clock_set' : p) {
      case 'clock_set': return T.t(q.options ? 'p_clock_set_mc' : o && o.paper ? 'p_clock_draw' : 'p_clock_set', { t: `${digital(q.answer)} (${clockWords(q.answer)})` });
      case 'frac_paint': return T.t(q.options ? 'p_frac_paint_mc' : 'p_frac_paint', { f: f(q.answer) });
      case 'frac_of': return T.t('p_frac_of', { w: q.whole, f: f(q.frac) });
      case 'frac_eq': return T.t('p_frac_eq', { f: f(q.frac) });
      case 'money_change': return T.t('p_money_change', { p: money(q.price, q.cur), b: money(q.paid, q.cur) });
      case 'emoji': return T.t('p_emoji', { e: q.ask });
      default: return T.t('p_' + p, { w: e(q.word || '') });
    }
  }
  /** The body of the question (calculation or drawing) */
  function body(q, o) {
    const paper = o && o.paper;
    if (q.base) return `<div class="err-q">${q.base.op ? `<span class="calc">${inline(q.base)} = <b class="bad">${text(q.base, q.shown)}</b></span>` : `${clock(q.base.answer)}<span class="said">${T.t('says')}: <b class="bad">${digital(q.shown)}</b>${paper && !q.mcSheet ? `<br>${T.t('correct_answer')}:<i class="fix-l"></i>` : ''}</span>`}</div>`;
    if (q.op) return paper && !q.options && (q.op !== '÷') && !(q.op === '×' && q.nums[0] < 11) ? stacked(q) : `<span class="calc">${inline(q)} =${q.options ? ' ?' : ''}</span>`;
    if (q.expr === 'frac_add') return `<span class="calc">${fracHtml(q.fracs[0])} + ${fracHtml(q.fracs[1])} =${q.options ? ' ?' : ''}</span>`;
    if (q.prompt === 'clock_set') return q.options ? '' : paper ? clock(null) : '';
    if (q.prompt === 'frac_paint') return q.options ? '' : paper ? figure(q) : '';
    return figure(q);
  }

  /* ---------- spoken form ---------- */
  const sayMoney = (v, cur) => {
    const w = Math.floor(v / 100), c = v % 100, U = { TRY: ['lira', 'kuruş'], USD: tr() ? ['dolar', 'sent'] : ['dollars', 'cents'], EUR: tr() ? ['avro', 'sent'] : ['euros', 'cents'], GBP: tr() ? ['sterlin', 'peni'] : ['pounds', 'pence'] }[cur];
    return [w ? `${w} ${U[0]}` : '', c ? `${c} ${U[1]}` : ''].filter(Boolean).join(' ') || '0';
  };
  function sayValue(q, v) {
    if (q.kind === 'clock') return clockWords(v);
    if (q.kind === 'frac') return String(v).replace('/', tr() ? ' bölü ' : ' over ');
    if (q.kind === 'money') return sayMoney(v, q.cur);
    if (q.kind === 'text') return String(v).replace(/-/g, ', ');
    return text(q, v);
  }
  const sayCalc = (q) => q.nums.map((n) => num(q, n)).join(` ${T.t('op_' + q.op)} `);
  function speech(q) {
    const f = q.figure, out = [];
    if (q.base) {
      out.push(q.base.op ? `${sayCalc(q.base)}, ${T.t('s_makes')} ${text(q.base, q.shown)}.` : `${clockSpeech(q.base.answer)} ${T.t('says')}: ${clockWords(q.shown)}.`, prompt(q, { raw: true }));
    } else if (q.op) out.push(`${sayCalc(q)}, ${T.t('s_equals')}`);
    else if (f && f.type === 'clock') out.push(clockSpeech(f.t));
    else if (q.prompt === 'frac_shaded') out.push(T.t('s_shaded', f));
    else if (q.expr === 'frac_add') out.push(q.fracs.map((x) => sayValue({ kind: 'frac' }, x)).join(` ${T.t('op_+')} `) + ', ' + T.t('s_equals'));
    else {
      if (f && f.type === 'rect') out.push(T.t('s_rect', f));
      if (f && f.type === 'tri') out.push(T.t('s_tri', { a: f.sides[0], b: f.sides[1], c: f.sides[2] }));
      if (f && f.type === 'balance') out.push(T.t('s_balance', { a: f.left[0], b: f.left[1], c: f.right[0] }));
      if (f && f.type === 'pattern') out.push(f.seq.map((x) => (x === null ? T.t('s_missing') : x)).join(', ') + '.');
      if (f && f.type === 'emoji') out.push(f.rows.map((r) => `${r.items.join(` ${T.t('op_+')} `)} ${T.t('s_makes')} ${r.sum}`).join('. ') + '.');
      if (f && f.type === 'money') out.push(f.items.map((v) => sayMoney(v, f.cur)).join(', ') + '.');
      if (q.expr === 'money_change') out.push(T.t('p_money_change', { p: sayMoney(q.price, q.cur), b: sayMoney(q.paid, q.cur) }));
      else out.push(prompt(q, { raw: true }));
    }
    if (q.options && !E.SKILL[q.skill].optionFigure) out.push(q.options.map((o, i) => `${E.LETTERS[i]}: ${sayValue(q, o.v)}`).join('. ') + '.');
    return out.join(' ');
  }
  const skillName = (id) => T.pick(E.SKILL[id].name), topicName = (id) => T.pick(E.TOPIC[id].name);
  root.View = { SYMBOL, clockWords, digital, decimal, money, text, html, optionHtml, fracHtml, clock, clockFace, hands, pt, shaded, sliceShapes, sliceBox, moneyFig, balanceFig, figure, inline, stacked, prompt, body, speech, sayValue, skillName, topicName };
})(self);

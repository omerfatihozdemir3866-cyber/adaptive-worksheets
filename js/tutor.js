/* Step-by-step visual tutor. Rule based: the steps are computed for every topic, with no AI and no internet. */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, { h, icon, dialog } = root.U;
  const t = (k, v) => T.t('tu_' + k, v);
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const PLACE = ['p1', 'p10', 'p100', 'p1000', 'p10000'];

  /* ---------- base-ten blocks ---------- */
  // cols[i]: { keep, add, gone } — block counts in column i (add: arriving, gone: leaving)
  function blocks(cols, hi) {
    return `<div class="tb">${cols.map((c, i) => ({ c, i })).reverse().map(({ c, i }) => `<div class="tb-col${hi === i ? ' hi' : ''}"><b>${t(PLACE[i])}</b><div class="tb-box k${i}">${range(c.keep || 0).map(() => '<i></i>').join('')}${range(c.add || 0).map((_, k) => `<i class="new" style="--d:${k * 60}ms"></i>`).join('')}${range(c.gone || 0).map((_, k) => `<i class="gone" style="--d:${300 + k * 60}ms"></i>`).join('')}</div><span>${(c.keep || 0) + (c.add || 0)}</span></div>`).join('')}</div>`;
  }
  const digits = (n, len) => range(len).map((i) => Math.floor(n / 10 ** i) % 10);
  const describe = (n) => digits(n, String(n).length).map((d, i) => (d ? `${d} ${t(PLACE[i]).toLocaleLowerCase(T.lang)}` : '')).filter(Boolean).reverse().join(', ') || '0';
  function subSteps(a, b, fmt) {
    const f = fmt || String, len = String(a).length, d = digits(a, len), e = digits(b, len), out = [], head = `<div class="tu-calc">${f(a)} − ${f(b)}</div>`;
    const cols = (over) => d.map((x, i) => (over && over[i]) || { keep: x });
    out.push([t('start', { n: f(a), d: describe(a) }), head + blocks(cols())]);
    for (let i = 0; i < len; i++) {
      if (d[i] < e[i]) {
        let j = i + 1; while (j < len && !d[j]) j++;
        out.push([t('cannot', { a: d[i], b: e[i], p: t(PLACE[i]).toLocaleLowerCase(T.lang) }), head + blocks(cols(), i)]);
        for (let k = j; k > i; k--) { d[k]--; const o = {}; o[k] = { keep: d[k], gone: 1 }; o[k - 1] = { keep: d[k - 1], add: 10 }; d[k - 1] += 10; out.push([t('break', { p: t(PLACE[k]).toLocaleLowerCase(T.lang), q: t(PLACE[k - 1]).toLocaleLowerCase(T.lang), n: d[k - 1] }), head + blocks(cols(o), k - 1)]); }
      }
      if (e[i]) { const was = d[i]; d[i] -= e[i]; out.push([`${t(PLACE[i])}: ${was} − ${e[i]} = ${d[i]}`, head + blocks(cols({ [i]: { keep: d[i], gone: e[i] } }), i)]); }
    }
    out.push([t('answer', { n: f(a - b) }), `<div class="tu-calc">${f(a)} − ${f(b)} = <b class="good">${f(a - b)}</b></div>` + blocks(cols())]);
    return out;
  }
  function addSteps(nums, fmt) {
    const f = fmt || String, sum = nums.reduce((x, y) => x + y), len = String(sum).length, ds = nums.map((n) => digits(n, len)), d = range(len).map((i) => ds.reduce((s, x) => s + x[i], 0)), head = `<div class="tu-calc">${nums.map(f).join(' + ')}</div>`, out = [];
    const cols = (over) => d.map((x, i) => (over && over[i]) || { keep: x });
    out.push([t('together'), head + blocks(cols())]);
    for (let i = 0; i < len; i++) {
      const parts = ds.map((x) => x[i]).filter(Boolean), carried = d[i] - ds.reduce((s, x) => s + x[i], 0);
      if (!d[i]) continue;
      if (parts.length + (carried ? 1 : 0) > 1) out.push([`${t(PLACE[i])}: ${parts.concat(carried ? [carried] : []).join(' + ')} = ${d[i]}`, head + blocks(cols(), i)]);
      if (d[i] > 9) { const c = Math.floor(d[i] / 10); d[i] %= 10; d[i + 1] += c; out.push([t('carry', { p: t(PLACE[i]).toLocaleLowerCase(T.lang), q: t(PLACE[i + 1]).toLocaleLowerCase(T.lang), n: d[i], c }), head + blocks(cols({ [i]: { keep: d[i], gone: 10 * c }, [i + 1]: { keep: d[i + 1] - c, add: c } }), i + 1)]); }
    }
    out.push([t('answer', { n: f(sum) }), `<div class="tu-calc">${nums.map(f).join(' + ')} = <b class="good">${f(sum)}</b></div>` + blocks(cols())]);
    return out;
  }
  /* ---------- multiplication and division ---------- */
  const dots = (rows, cols, on) => `<div class="tu-dots" style="--c:${cols}">${range(rows * cols).map((i) => `<i class="${Math.floor(i / cols) < on ? 'on' : ''}"></i>`).join('')}</div>`;
  function mulSteps([a, b]) {
    if (a <= 10 && b <= 10) {
      const out = [[t('rows', { a, b }), dots(a, b, 0)]];
      const stops = a > 5 ? [1, 2, a > 6 ? 5 : 4, a] : range(a).map((i) => i + 1);
      [...new Set(stops)].forEach((k) => out.push([`${k} × ${b} = ${k * b}`, dots(a, b, k)]));
      return out.concat([[t('answer', { n: a * b }), dots(a, b, a) + `<div class="tu-calc">${a} × ${b} = <b class="good">${a * b}</b></div>`]]);
    }
    const pa = [Math.floor(a / 10) * 10, a % 10].filter(Boolean), pb = b > 10 ? [Math.floor(b / 10) * 10, b % 10].filter(Boolean) : [b], cells = pb.flatMap((y) => pa.map((x) => [x, y]));
    const area = (n) => `<div class="tu-area" style="--c:${pa.length}"><span></span>${pa.map((x) => `<b>${x}</b>`).join('')}${pb.map((y, r) => `<b>${y}</b>${pa.map((x, c) => { const i = r * pa.length + c; return `<div class="${i === n - 1 ? 'now' : ''}">${i < n ? `${x} × ${y}<br><b>${x * y}</b>` : ''}</div>`; }).join('')}`).join('')}</div>`;
    return [[t('split', { n: a, p: pa.join(' + ') }) + (pb.length > 1 ? ' ' + t('split', { n: b, p: pb.join(' + ') }) : ''), area(0)]].concat(cells.map(([x, y], i) => [`${x} × ${y} = ${x * y}`, area(i + 1)]), [[`${cells.map(([x, y]) => x * y).join(' + ')} = ${a * b}`, area(9) + `<div class="tu-calc">${a} × ${b} = <b class="good">${a * b}</b></div>`]]);
  }
  function divSteps([n, b]) {
    const q = n / b;
    if (q <= 10 && b <= 10) return [[t('groups', { n, b }), dots(q, b, 0)], [t('count_groups', { b }), dots(q, b, Math.ceil(q / 2))], [t('div_done', { q, b, n }), dots(q, b, q) + `<div class="tu-calc">${n} ÷ ${b} = <b class="good">${q}</b></div>`]];
    const parts = String(q).split('').map((d, i, a) => Number(d) * 10 ** (a.length - 1 - i)).filter(Boolean), out = [[t('div_big', { n, b }), `<div class="tu-calc">${n} ÷ ${b}</div>`]];
    let left = n; const done = [];
    parts.forEach((p) => { const was = left; left -= p * b; done.push(`<li>${p} × ${b} = ${p * b} <span>${was} − ${p * b} = ${left}</span></li>`); out.push([t('div_part', { p, b, v: p * b, l: left }), `<ul class="tu-list">${done.join('')}</ul>`]); });
    out.push([`${parts.join(' + ')} = ${q}`, `<ul class="tu-list">${done.join('')}</ul><div class="tu-calc">${n} ÷ ${b} = <b class="good">${q}</b></div>`]);
    return out;
  }
  /* ---------- clock ---------- */
  function clockSteps(ans) {
    const { h: H, m } = E.clockParts(ans), nx = (H % 12) + 1, start = ans - m;
    const spin = (from, to, extra) => (box) => { // the hands move the way they do on a real clock
      const c = h('div.tu-clock'); box.append(c); const t0 = performance.now(), dur = root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 500 + (to - from) * 45;
      const count = h('div.tu-count'); if (extra) box.append(count);
      const f = () => { if (!c.isConnected && performance.now() - t0 > 300) return; const p = Math.min(1, (performance.now() - t0) / dur), v = from + (to - from) * p; c.innerHTML = V.clock(v % 720, { label: '' }); if (extra) count.textContent = range(Math.floor(((v % 60) || (p === 1 ? m : 0)) / 5)).map((i) => (i + 1) * 5).join(' '); if (p < 1) requestAnimationFrame(f); }; f();
    };
    const out = [[t('clk_hands'), `<div class="tu-clock">${V.clock(ans, { label: '' })}</div>`]];
    if (m) { out.push([t('clk_full', { h: H }), spin(start, start)]); out.push([t('clk_count', { n: m / 5, m }), spin(start, ans, true)]); out.push([t('clk_between', { h: H, x: nx }), `<div class="tu-clock">${V.clock(ans, { label: '' })}</div>`]); }
    else out.push([t('clk_oclock', { h: H }), `<div class="tu-clock">${V.clock(ans, { label: '' })}</div>`]);
    out.push([t('answer', { n: `${V.digital(ans)} (${V.clockWords(ans)})` }) + ' ' + t('clk_try'), (box) => { const say = h('p.tu-calc'), show = (v) => { say.textContent = `${V.digital(v)} · ${V.clockWords(v)}`; }; box.append(root.Answer.dial(ans, show).el, say); show(ans); }]);
    return out;
  }
  /* ---------- other topics ---------- */
  const bar = (n, d, lab) => `<div class="tu-bar">${range(d).map((i) => `<i class="${i < n ? 'on' : ''}">${lab ? lab : ''}</i>`).join('')}</div>`, big = (s) => `<div class="tu-calc">${s}</div>`, F = V.fracHtml;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function steps(q) {
    if (q.base) return steps(q.base);
    const f = q.figure, dec = (v) => V.decimal(v, true);
    if (q.story) {
      const text = `<p class="tu-story">${V.prompt(q)}</p>`;
      if (q.steps) return [[t('st_two'), text]].concat(q.steps.map((s, i) => [t('st_step', { i: i + 1 }), text + `<ul class="tu-list">${q.steps.slice(0, i + 1).map((x) => `<li>${x}</li>`).join('')}</ul>`]), [[t('answer', { n: V.text(q, q.answer) }), big(`<b class="good">${V.text(q, q.answer)}</b>`)]]);
      const op = { add_c: '+', sub_b: '-', mul_t: '×', div_t: '÷' }[q.as];
      const rest = steps({ op, nums: q.nums, answer: q.answer, skill: q.as }), last = rest[rest.length - 1];
      return [[t('st_op_' + op), text + big(q.nums.join(` ${op === '-' ? '−' : op} `))]].concat(rest.slice(0, -1), [[t('answer', { n: V.text(q, q.answer) }), last[1]]]);
    }
    if (q.op === '+') return q.dec ? [[t('dec_line'), V.stacked(q)]].concat(addSteps(q.nums, dec).slice(1).map(([a, b]) => [a, b.replace(/tb-col/g, 'tb-col dec')])) : addSteps(q.nums);
    if (q.op === '-') return q.dec ? [[t('dec_line'), V.stacked(q)]].concat(subSteps(q.nums[0], q.nums[1], dec).slice(1)) : subSteps(q.nums[0], q.nums[1]);
    if (q.op === '×') return mulSteps(q.nums);
    if (q.op === '÷') return divSteps(q.nums);
    if (q.kind === 'clock') return clockSteps(q.answer);
    if (q.prompt === 'frac_shaded') return [[t('frc_all', { d: f.d }), V.shaded({ type: f.type, n: 0, d: f.d })], [t('frc_on', { n: f.n }), V.shaded(f)], [t('answer', { n: '' }), V.shaded(f) + big(`<b class="good">${F(q.answer)}</b>`)]];
    if (q.prompt === 'frac_paint') { const [n, d] = E.fracParts(q.answer); return [[t('frc_den', { d }), V.shaded({ type: f.type, n: 0, d }) + big(F(q.answer))], [t('frc_num', { n }), V.shaded({ type: f.type, n, d }) + big(F(q.answer))]]; }
    if (q.expr === 'frac_of') { const [n, d] = E.fracParts(q.frac), k = q.whole / d; return [[t('frc_split', { w: q.whole, d }), bar(0, d)], [`${q.whole} ÷ ${d} = ${k}`, bar(0, d, k)], [t('frc_take', { n }) + ` ${n} × ${k} = ${q.answer}`, bar(n, d, k) + big(`<b class="good">${q.answer}</b>`)]]; }
    if (q.expr === 'frac_add') { const [a, d] = E.fracParts(q.fracs[0]), [b] = E.fracParts(q.fracs[1]), g = gcd(a + b, d); return [[t('frc_same', { d }), bar(a, d) + bar(b, d)], [`${a} + ${b} = ${a + b}`, bar(a + b, d)], [t('answer', { n: '' }), bar(a + b, d) + big(`${F(q.fracs[0])} + ${F(q.fracs[1])} = <b class="good">${F(q.answer)}</b>${g > 1 ? ` = ${F(`${(a + b) / g}/${d / g}`)}` : ''}`)]]; }
    if (q.expr === 'frac_eq') { const [n, d] = E.fracParts(q.frac); return [[t(d === 10 ? 'dec_ten' : 'dec_hun', { n }), d === 10 ? bar(n, 10) : `<div class="tu-hun">${range(100).map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`], [t(d === 10 ? 'dec_one' : 'dec_two'), big(`${F(q.frac)} = <b class="good">${V.decimal(q.answer)}</b>`)]]; }
    if (q.prompt === 'money_count') { let sum = 0; return f.items.map((v, i) => { sum += v; return [i ? `+ ${V.money(v, f.cur)} = ${V.money(sum, f.cur)}` : t('mon_big', { v: V.money(v, f.cur) }), V.moneyFig({ items: f.items.slice(0, i + 1), cur: f.cur }) + (i === f.items.length - 1 ? big(`<b class="good">${V.money(sum, f.cur)}</b>`) : '')]; }); }
    if (q.expr === 'money_change') { const m = (v) => V.money(v, q.cur), out = [[t('mon_up', { p: m(q.price), b: m(q.paid) }), big(m(q.price) + ' → ' + m(q.paid))]], list = []; let at = q.price; [100, 1000, 10000, q.paid].forEach((s) => { const to = Math.min(q.paid, Math.ceil(at / s) * s); if (to > at) { list.push(`<li>${m(at)} → ${m(to)} <span>+ ${m(to - at)}</span></li>`); at = to; out.push([t('mon_add', { v: m(to) }), `<ul class="tu-list">${list.join('')}</ul>`]); } }); out.push([t('answer', { n: m(q.answer) }), `<ul class="tu-list">${list.join('')}</ul>` + big(`<b class="good">${m(q.answer)}</b>`)]); return out; }
    if (q.prompt === 'perimeter') { const s = f.type === 'tri' ? f.sides : [f.w, f.h, f.w, f.h]; return [[t('geo_walk'), V.figure(q)], [s.join(' + ') + ' = ' + q.answer, V.figure(q) + big(`<b class="good">${q.answer} cm</b>`)]]; }
    if (q.prompt === 'area') return [[t('geo_rows', { a: f.h, b: f.w }), dots(f.h, f.w, 0)], [`${f.h} × ${f.w} = ${q.answer}`, dots(f.h, f.w, f.h) + big(`<b class="good">${q.answer} cm²</b>`)]];
    if (q.prompt === 'balance') { const [a, b] = f.left, c = f.right[0]; return [[`${t('bal_left')} ${a} + ${b} = ${a + b}`, V.balanceFig(f)], [`${t('bal_right')} ${a + b} − ${c} = ${q.answer}`, V.balanceFig({ left: f.left, right: [c, q.answer] }) + big(`${a} + ${b} = ${c} + <b class="good">${q.answer}</b>`)]]; }
    if (q.prompt === 'pattern') { const full = f.seq.map((x) => (x === null ? q.answer : x)), dbl = q.rule === 'double', sign = dbl ? '× 2' : (q.rule === 'up' ? '+ ' : '− ') + q.stepBy; return [[t('pat_look'), V.figure(q)], [t('pat_rule', { r: sign }), V.figure(q)], [t('answer', { n: q.answer }), V.figure({ figure: { type: 'pattern', seq: full } })]]; }
    if (q.prompt === 'emoji') { const val = {}, out = []; f.rows.forEach(({ items: [a, b], sum }) => { if (a === b) { val[a] = sum / 2; out.push([`${a} + ${a} = ${sum} → ${a} = ${sum} ÷ 2 = ${val[a]}`, V.figure(q)]); } else { val[b] = sum - val[a]; out.push([`${a} + ${b} = ${sum} → ${b} = ${sum} − ${val[a]} = ${val[b]}`, V.figure(q)]); } }); out[out.length - 1][1] += big(`${q.ask} = <b class="good">${q.answer}</b>`); return out; }
    if (q.prompt === 'syllables') { const s = q.answer.split('-'); return [[t('syl_vowel'), big([...q.word].map((c) => ('aeıioöuü'.includes(c) ? `<b class="bad">${c}</b>` : c)).join(''))], [t('syl_count', { n: s.length }), big(s.join('<span class="cut">-</span>'))]]; }
    return null;
  }
  const can = (q) => { try { return Boolean(steps(q)); } catch (e) { return false; } };
  function open(q) {
    const list = steps(q), view = h('div.tu-view'), cap = h('p.tu-cap', { 'aria-live': 'polite' }), pos = h('span.hint'); let i = 0;
    const show = (k) => { i = k; const [txt, v] = list[k]; cap.textContent = txt; view.replaceChildren(); if (typeof v === 'function') v(view); else view.innerHTML = v; pos.textContent = `${k + 1} / ${list.length}`; back.disabled = k === 0; fwd.innerHTML = k === list.length - 1 ? icon('refresh') + T.t('tu_again') : T.t('next') + icon('right'); };
    const back = h('button', { type: 'button', onclick: () => show(i - 1), html: icon('left') + T.t('prev') }), fwd = h('button.primary', { type: 'button', autofocus: true, onclick: () => show(i === list.length - 1 ? 0 : i + 1) });
    show(0);
    return dialog(T.t('how'), h('div.tutor', cap, view, h('div.row.spread', back, pos, fwd)), null, 'wide');
  }
  root.Tutor = { can, open, steps };
})(self);

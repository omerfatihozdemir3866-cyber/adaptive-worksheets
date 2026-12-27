/* Paper layout. Units are millimetres; the bubble positions in GEO are shared with the camera reader. */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, { h, icon, esc } = root.U;
  const GEO = {
    marks: [[11.5, 11.5], [198.5, 11.5], [198.5, 285.5], [11.5, 285.5]], mark: 7,
    qr: { x: 164, y: 10, s: 24 },
    rows: { y: 54, pitch: 8.4, no: 161 }, cols: [168.5, 176.8, 185.1, 193.4], r: 2.9
  };
  function qrSvg(data, cls) {
    const q = root.qrcode(0, 'M');
    q.addData(data, /^[0-9A-Z $%*+\-./:]*$/.test(data) ? 'Alphanumeric' : 'Byte'); q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1; }
    return `<svg class="${cls || 'qr'}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}" fill="#000"/></svg>`;
  }
  const at = (x, y, w, hh) => `left:${x}mm;top:${y}mm;` + (w ? `width:${w}mm;` : '') + (hh ? `height:${hh}mm;` : '');
  const listenUrl = (label, n) => root.Setup.siteUrl() + '#listen=' + label.replace(/-/g, '') + '.' + n;

  function head(sheet, page, o) {
    const c = sheet.cfg, sub = T.t('sheet_sub', { g: T.t('grade_n', { n: c.grade }), d: T.t('diff_' + c.diff), n: E.totalOf(c) });
    const line = (label, val, cls) => `<span class="line ${cls}"><b>${label}:</b><i>${val ? esc(val) : ''}</i></span>`;
    return `<div class="p-head"><h1>${esc(o.title || T.t('sheet_title'))}</h1><p class="p-sub">${page > 1 ? `${sheet.name ? esc(sheet.name) + ' · ' : ''}${page}` : sub}</p>${page > 1 ? '' : `<div class="lines">${line(T.t('name'), sheet.name, 'nm')}${line(T.t('date'), '', 'dt')}</div>`}</div>`;
  }
  function options(q) {
    const kind = E.SKILL[q.skill], cls = kind.optionFigure ? 'fig-o' : kind.optionText ? 'long' : q.kind === 'text' ? 'syl' : '';
    return `<ol class="p-opts ${cls}">${q.options.map((x, i) => `<li><b>${E.LETTERS[i]})</b> <span>${V.optionHtml(q, x.v)}</span></li>`).join('')}</ol>`;
  }
  function blank(q) {
    if (q.prompt === 'clock_set' || q.prompt === 'frac_paint') return '';
    if (q.kind === 'clock') return '<p class="p-ans clk"><i></i>:<i></i></p>';
    if (q.kind === 'frac') return `<p class="p-ans fr"><span class="frac"><span>&nbsp;</span><span>&nbsp;</span></span></p>`;
    if (q.kind === 'text') return '<p class="p-ans"><i class="w"></i></p>';
    if (q.op && q.op !== '÷' && !(q.op === '×' && q.nums[0] < 11)) return '';
    const u = q.unit || (q.kind === 'money' ? V.SYMBOL[q.cur] : q.money ? V.SYMBOL[q.money] : '');
    return `<p class="p-ans"><i></i> ${u}</p>`;
  }
  function cell(q, label, o) {
    const fix = q.second && !q.mcSheet && q.base.op ? `<p class="p-ans">${T.t('correct_answer')}: <i></i></p>` : '';
    const calc = q.op && !q.options;
    return `<div class="q${calc ? ' calc-q' : ''}${q.story ? ' story' : ''}${q.story && T.pick(q.story).length > 125 ? ' tight' : ''}"><div class="q-t"><b class="n">${q.n}.</b>${q.op ? '' : `<span>${V.prompt(q, { paper: true })}</span>`}${o.listen ? qrSvg(listenUrl(label, q.n), 'lqr') : ''}</div><div class="q-b">${V.body(q, { paper: true })}</div>${q.options ? options(q) + fix : blank(q)}</div>`;
  }
  function puzzle(cfg) {
    const g = E.generate({ type: 'open', grade: cfg.grade, diff: 3, cur: 'TRY', seed: cfg.seed ^ 0x15a5, skills: ['log_emo'], total: 10 })[0];
    return { q: g, html: `<div class="puzzle"><h2>★ ${T.t('puzzle_title')}</h2><div>${V.body(g)}</div><p>${V.prompt(g)} <i></i></p></div>` };
  }
  const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };

  /** The pages of one sheet (array of HTML) */
  function pages(sheet, o) {
    const qs = E.questionsOf(sheet), label = E.sheetLabel(sheet), data = E.sheetPayload(sheet), out = [];
    const code = `<div class="p-code">${label}</div>`;
    let pz = o.puzzle ? puzzle(sheet.cfg).html : '';
    if (sheet.cfg.type === 'mc') {
      qs.forEach((q) => { q.mcSheet = true; });
      const M = GEO.mark / 2;
      let p = GEO.marks.map(([x, y]) => `<div class="omr-mark" style="${at(x - M, y - M, GEO.mark, GEO.mark)}"></div>`).join('') + `<div class="p-abs" style="${at(20, 9, 138, 32)}">${head(sheet, 1, o)}</div><div class="p-abs" style="${at(GEO.qr.x, GEO.qr.y, GEO.qr.s, GEO.qr.s)}">${qrSvg(data)}</div><div class="p-abs" style="${at(156, 35, 40)}">${code}</div>`;
      p += `<div class="omr-box" style="${at(155, 41.5, 45, GEO.rows.y - 41.5 + (qs.length - 1) * GEO.rows.pitch + 6)}"><b>${T.t('form_title')}</b></div>`;
      qs.forEach((q, i) => {
        const y = GEO.rows.y + i * GEO.rows.pitch;
        p += `<span class="omr-no" style="${at(GEO.rows.no - 5, y - 3, 8, 6)}">${q.n}</span>` + GEO.cols.map((x, k) => `<span class="omr-b" style="${at(x - GEO.r, y - GEO.r, GEO.r * 2, GEO.r * 2)}">${E.LETTERS[k]}</span>`).join('');
      });
      p += `<p class="p-abs omr-hint" style="${at(18, 281.5, 174)}">${T.t('form_hint')}</p>`;
      out.push(`<div class="page mc">${p}<div class="grid two" style="${at(12, 43, 139, 237)}">${qs.slice(0, 10).map((q) => cell(q, label, o)).join('')}</div></div>`);
      const rest = qs.slice(10);
      if (rest.length || pz) {
        const fits = rest.length <= 12;
        out.push(`<div class="page"><div class="p-abs" style="${at(12, 9, 186)}">${head(sheet, 2, o)}${code}</div><div class="grid three five" style="${at(12, 24, 186, 262)}">${rest.map((q) => cell(q, label, o)).join('')}${fits ? pz : ''}</div></div>`);
        if (!fits && pz) out.push(`<div class="page"><div class="grid three five" style="${at(12, 24, 186, 262)}">${pz}</div></div>`);
      }
    } else {
      const first = [qs.slice(0, 12)].concat(chunk(qs.slice(12), 15));
      first.forEach((part, i) => {
        const lastP = i === first.length - 1, fits = lastP && part.length <= (i ? 12 : 9);
        out.push(`<div class="page">${i ? '' : `<div class="p-abs" style="${at(180, 8, 18, 18)}">${qrSvg(data)}</div>`}<div class="p-abs" style="${at(12, 9, i ? 186 : 164)}">${head(sheet, i + 1, o)}</div><div class="p-abs right" style="${at(148, 28, 50)}">${i ? '' : code}</div><div class="grid three${i ? ' five' : ''}" style="${i ? at(12, 24, 186, 262) : at(12, 36, 186, 250)}">${part.map((q) => cell(q, label, o)).join('')}${fits ? pz : ''}</div></div>`);
        if (fits) pz = '';
      });
      if (pz) out.push(`<div class="page"><div class="grid three" style="${at(12, 24, 186, 262)}">${pz}</div></div>`);
    }
    return out;
  }
  /** Answer key for all sheets, on as many pages as needed */
  function keyPages(sheets, o) {
    const blocks = sheets.map((s) => {
      const qs = E.questionsOf(s), mc = s.cfg.type === 'mc';
      const one = (q) => (mc ? `<b>${E.LETTERS[q.correct]}</b>` : q.options ? `<b>${E.LETTERS[q.correct]}</b>${q.second ? ` (${V.text({ kind: q.second.kind, skill: q.base.skill }, q.second.answer)})` : ''}` : `<b>${V.html(q, q.answer)}</b>`);
      const pz = o.puzzle ? puzzle(s.cfg).q : null;
      return { n: Math.ceil(qs.length / (mc ? 12 : 5)) + 2, html: `<section class="key"><h2>${s.name ? `${s.student ? s.student + '. ' : ''}${esc(s.name)} · ` : ''}${E.sheetLabel(s)}</h2><ol class="${mc ? 'mc' : ''}">${qs.map((q) => `<li><span>${q.n}.</span> ${one(q)}</li>`).join('')}${pz ? `<li><span>★</span> <b>${pz.answer}</b></li>` : ''}</ol></section>` };
    });
    const out = []; let cur = '', used = 0;
    blocks.forEach((b) => { if (used && used + b.n > 32) { out.push(cur); cur = ''; used = 0; } cur += b.html; used += b.n; });
    out.push(cur);
    return out.map((x) => `<div class="page keys"><div class="p-abs" style="${at(12, 10, 186, 277)}"><h1>${T.t('key_title')}</h1>${x}</div></div>`);
  }

  /** Print preview page. p: { sheets, title } */
  root.Pages.print = function (p) {
    const App = root.App, o = p.o || (p.o = { key: true, listen: false, puzzle: false, title: p.title }), area = h('div.paper', { 'aria-hidden': 'true' }), count = h('span.hint');
    function draw() {
      const all = p.sheets.flatMap((s) => pages(s, o)).concat(o.key ? keyPages(p.sheets, o) : []);
      area.innerHTML = all.join(''); count.textContent = T.t('pages_n', { n: all.length });
    }
    const sw = (key, k) => root.Setup.check(key, null, () => o[k], (v) => { o[k] = v; draw(); });
    draw();
    return h('div.print-view',
      h('div.print-bar', h('div', h('h1', T.t('print_title')), h('p', T.t('print_tip', { p: root.Setup.paper() === 'A4' ? 'A4' : 'US Letter' }))),
        h('div.row', h('button.primary.huge', { type: 'button', html: icon('printer') + T.t('print'), onclick: () => window.print() }), p.sheets.length === 1 && !p.fixed ? h('button', { type: 'button', html: icon('refresh') + T.t('new_questions'), onclick: () => { p.sheets[0].cfg = Object.assign({}, p.sheets[0].cfg, { seed: E.newSeed() }); draw(); } }) : null),
        h('div.checks', sw('opt_key', 'key'), sw('opt_puzzle', 'puzzle'), root.Setup.online() ? sw('opt_listen', 'listen') : h('p.hint', T.t('opt_listen_no'))), count),
      area);
  };
  root.Sheet = { GEO, pages, keyPages, qrSvg, at, cell, blank };
})(self);

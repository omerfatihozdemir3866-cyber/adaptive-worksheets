/* Design studio: drag question, text and line boxes onto a blank page */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, S = root.Store, Sh = root.Sheet, { h, icon, esc, toast, save, confirmBox, dateText } = root.U, Pages = root.Pages;
  const COLS = 12, ROWS = 25, CW = 15.5, RH = 10, X0 = 12, Y0 = 34; // grid: 12 columns × 25 rows (mm)
  const TYPES = ['questions', 'own', 'text', 'lines', 'puzzle'], SIZE = { questions: [6, 5], own: [12, 5], text: [12, 2], lines: [12, 4], puzzle: [12, 5] };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(Number(v)) || a));
  const blank = () => ({ v: 1, title: '', blocks: [] });
  const newBlock = (type) => Object.assign({ type, x: 0, y: 0, w: SIZE[type][0], h: SIZE[type][1] }, type === 'questions' ? { skill: 'add_c', n: 6, grade: 2, diff: 1, mc: false, cur: root.Setup.defaultCur(), seed: E.newSeed() } : type === 'puzzle' ? { grade: 2, seed: E.newSeed() } : type === 'lines' ? {} : { text: '' }, type === 'own' ? { answer: '' } : {});

  /** Validates a design from outside: only known fields within valid limits are kept. */
  function clean(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.blocks)) return null;
    const str = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
    const blocks = d.blocks.slice(0, 30).filter((b) => b && TYPES.includes(b.type)).map((b) => {
      const w = clamp(b.w, 2, COLS), hh = clamp(b.h, 1, ROWS), o = { type: b.type, w, h: hh, x: clamp(b.x, 0, COLS - w), y: clamp(b.y, 0, ROWS - hh) };
      if (b.type === 'questions') { if (typeof b.skill !== 'string' || !Object.prototype.hasOwnProperty.call(E.SKILL, b.skill)) return null; const g = E.SKILL[b.skill].grades; Object.assign(o, { skill: b.skill, n: clamp(b.n, 1, 20), grade: g.includes(b.grade) ? b.grade : g[0], diff: clamp(b.diff, 1, 3), mc: b.mc === true, cur: E.CURRENCIES.includes(b.cur) ? b.cur : 'TRY', seed: clamp(b.seed, 0, 262143) }); }
      if (b.type === 'puzzle') Object.assign(o, { grade: clamp(b.grade, 1, 4), seed: clamp(b.seed, 0, 262143) });
      if (b.type === 'text' || b.type === 'own') o.text = str(b.text, 600);
      if (b.type === 'own') o.answer = str(b.answer, 60);
      return o;
    }).filter(Boolean);
    return { v: 1, title: str(d.title, 60), blocks };
  }
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  function place(blocks, b) { for (let y = 0; y <= ROWS - b.h; y++) for (let x = 0; x <= COLS - b.w; x++) { const t = Object.assign({}, b, { x, y }); if (!blocks.some((o) => hit(o, t))) { b.x = x; b.y = y; return true; } } return false; }

  const questions = (b) => (b.type === 'puzzle' ? E.generate({ type: 'open', grade: b.grade, diff: 3, cur: 'TRY', seed: b.seed, skills: ['log_emo'], total: 10 }).slice(0, 1) : E.generate({ type: b.mc ? 'mc' : 'open', grade: b.grade, diff: b.diff, cur: b.cur, seed: b.seed, counts: { [b.skill]: b.n } }));
  const isCalc = (b) => ['add', 'sub', 'mul', 'div'].includes(E.subjectOf(b.skill)) && !b.mc;
  const cellMin = (b) => (b.skill === 'add_3' && !b.mc ? [62, 9] : isCalc(b) ? [44, 9] : /^(prb|err)_/.test(b.skill) || b.mc ? [60, 44] : E.subjectOf(b.skill) === 'clk' ? [42, 48] : [54, 40]);
  const layout = (b) => { const [mw] = cellMin(b), c = Math.max(1, Math.min(b.n, Math.floor((b.w * CW) / mw))); return { c, r: Math.ceil(b.n / c) }; };
  const fitHeight = (b) => { if (b.type === 'questions') b.h = clamp(Math.ceil((layout(b).r * cellMin(b)[1]) / RH), 1, ROWS - b.y); };
  function blockHtml(b, no) {
    if (b.type === 'text') return `<div class="sb-text">${esc(b.text || T.t('stu_text_ph'))}</div>`;
    if (b.type === 'lines') return `<div class="sb-lines">${'<i></i>'.repeat(b.h)}</div>`;
    if (b.type === 'own') return `<div class="sb-own"><p><b>${no}.</b> ${esc(b.text || T.t('stu_own_ph'))}</p><p class="p-ans">${T.t('answer')}: <i></i></p></div>`;
    if (b.type === 'puzzle') { const q = questions(b)[0]; return `<div class="puzzle"><h2>★ ${T.t('puzzle_title')}</h2><div>${V.body(q)}</div><p>${V.prompt(q)} <i></i></p></div>`; }
    const { c, r } = layout(b), qs = questions(b), tall = (b.h * RH) / r >= 40;
    return `<div class="sb-q" style="grid-template-columns:repeat(${c},1fr);grid-template-rows:repeat(${r},minmax(0,1fr))">${qs.map((q, i) => { q.n = no + i; return isCalc(b) && !tall ? `<div class="mini"><b>${q.n}.</b> ${V.inline(q)} = <i></i></div>` : Sh.cell(q, '', {}); }).join('')}</div>`;
  }
  const order = (d) => d.blocks.slice().sort((a, b) => a.y - b.y || a.x - b.x);
  function numbered(d) { let no = 1; return order(d).map((b) => { const at = no; if (b.type === 'questions') no += b.n; else if (b.type === 'own') no += 1; return { b, no: at }; }); }
  const pos = (b) => Sh.at(X0 + b.x * CW, Y0 + b.y * RH, b.w * CW, b.h * RH);
  const headHtml = (d) => `<div class="p-abs" style="${Sh.at(12, 9, 186)}"><div class="p-head"><h1>${esc(d.title || T.t('sheet_title'))}</h1><div class="lines"><span class="line nm"><b>${T.t('name')}:</b><i></i></span><span class="line dt"><b>${T.t('date')}:</b><i></i></span></div></div></div>`;
  function pagesOf(d, key) {
    const list = numbered(d), page = `<div class="page">${headHtml(d)}${list.map(({ b, no }) => `<div class="sb" style="${pos(b)}">${blockHtml(b, no)}</div>`).join('')}</div>`;
    if (!key) return page;
    const li = list.flatMap(({ b, no }) => (b.type === 'questions' ? questions(b).map((q, i) => `<li><span>${no + i}.</span> <b>${q.options ? E.LETTERS[q.correct] : V.html(q, q.answer)}</b>${q.second ? ` (${V.text({ kind: q.second.kind, skill: q.base.skill }, q.second.answer)})` : ''}</li>`) : b.type === 'own' ? [`<li><span>${no}.</span> <b>${esc(b.answer || '—')}</b></li>`] : b.type === 'puzzle' ? [`<li><span>★</span> <b>${questions(b)[0].answer}</b></li>`] : []));
    return page + `<div class="page keys"><div class="p-abs" style="${Sh.at(12, 10, 186)}"><h1>${T.t('key_title')}</h1><section class="key"><ol>${li.join('')}</ol></section></div></div>`;
  }

  Pages.design = ({ d }) => { const paper = h('div.paper', { html: pagesOf(d, true) }); return h('div.print-view', h('div.print-bar', h('h1', T.t('print_title')), h('p', T.t('print_tip', { p: root.Setup.paper() === 'A4' ? 'A4' : 'US Letter' })), h('div.row', h('button.primary.huge', { type: 'button', html: icon('printer') + T.t('print'), onclick: () => window.print() }), h('button.huge', { type: 'button', onclick: () => root.App.go('studio', { d }) }, T.t('back'))), root.Setup.check('opt_key', null, () => true, (v) => { paper.innerHTML = pagesOf(d, v); })), paper); };

  let draft = null; // keep the design while moving between pages
  Pages.studio = function (p) {
    const App = root.App, d = (p && p.d) || draft || clean(S.data.draft) || blank(); draft = d;
    let sel = null; const page = h('div.page.edit'), props = h('div.card.props'), list = h('div.list');
    const keep = () => { S.data.draft = d; S.save(); };
    const title = h('input', { value: d.title, maxlength: 60, placeholder: T.t('sheet_title'), 'aria-label': T.t('stu_title'), oninput: () => { d.title = title.value; page.querySelector('.p-head h1').textContent = d.title || T.t('sheet_title'); keep(); } });
    const mm = () => page.getBoundingClientRect().width / 210;
    function draw() {
      page.innerHTML = headHtml(d) + `<div class="sb-grid" style="${Sh.at(X0, Y0, COLS * CW, ROWS * RH)}"></div>`;
      numbered(d).forEach(({ b, no }) => {
        const el = h('div.sb' + (b === sel ? '.sel' : ''), { tabindex: 0, role: 'group', 'aria-label': T.t('stu_' + b.type), html: `<div class="sb-in" inert>${blockHtml(b, no)}</div>` }), grip = h('span.grip', { 'aria-hidden': 'true' });
        el.style.cssText = pos(b); el.append(grip); page.append(el); b.el = el; Object.defineProperty(b, 'el', { enumerable: false, writable: true, configurable: true });
        el.addEventListener('focus', () => { if (sel !== b) { sel = b; page.querySelectorAll('.sb.sel').forEach((x) => x.classList.remove('sel')); el.classList.add('sel'); panel(); } });
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); const size = e.target === grip, s = Object.assign({}, b), sx = e.clientX, sy = e.clientY, k = mm();
          const mv = (m) => { const dx = Math.round((m.clientX - sx) / k / CW), dy = Math.round((m.clientY - sy) / k / RH); if (size) { b.w = clamp(s.w + dx, 2, COLS - b.x); b.h = clamp(s.h + dy, 1, ROWS - b.y); } else { b.x = clamp(s.x + dx, 0, COLS - b.w); b.y = clamp(s.y + dy, 0, ROWS - b.h); } el.style.cssText = pos(b); };
          el.addEventListener('pointermove', mv);
          const up = () => { el.removeEventListener('pointermove', mv); if (b.x !== s.x || b.y !== s.y || b.w !== s.w || b.h !== s.h) { draw(); focusSel(); } };
          el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', up, { once: true });
        });
        el.addEventListener('keydown', (e) => {
          const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (m) { e.preventDefault(); if (e.shiftKey) { b.w = clamp(b.w + m[0], 2, COLS - b.x); b.h = clamp(b.h + m[1], 1, ROWS - b.y); } else { b.x = clamp(b.x + m[0], 0, COLS - b.w); b.y = clamp(b.y + m[1], 0, ROWS - b.h); } draw(); focusSel(); }
          if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
        });
      });
      check(); keep();
    }
    const focusSel = () => { if (sel && sel.el) sel.el.focus({ preventScroll: true }); };
    function check() { // mark boxes that overlap or whose content does not fit
      d.blocks.forEach((b) => { const box = b.el.querySelector('.sb-in'), r = b.el.getBoundingClientRect(), k = mm(), over = [...box.querySelectorAll('.q>*,.mini,.sb-text,.sb-own>*,.puzzle>*')].some((c) => { const z = c.getBoundingClientRect(), q = c.closest('.q'), lim = q ? q.getBoundingClientRect() : r; return z.height && (z.bottom > lim.bottom + k || z.right > lim.right + k || c.scrollWidth > c.clientWidth + 4 || (c.className === 'mini' && c.scrollHeight > c.clientHeight + 4)); }); b.el.classList.toggle('bad-hit', d.blocks.some((o) => o !== b && hit(o, b))); b.el.classList.toggle('bad-size', over); });
      const el = sel && sel.el, note = props.querySelector('.warn'); if (note) note.textContent = !el ? '' : el.classList.contains('bad-hit') ? T.t('stu_hit') : el.classList.contains('bad-size') ? T.t('stu_small') : '';
    }
    function add(type, x, y) {
      const b = newBlock(type); if (x === undefined) { if (!place(d.blocks, b)) { b.w = 6; b.h = Math.min(b.h, 3); if (!place(d.blocks, b)) return toast(T.t('stu_full')); } } else { b.x = clamp(x, 0, COLS - b.w); b.y = clamp(y, 0, ROWS - b.h); }
      if (type === 'questions') fitHeight(b); d.blocks.push(b); sel = b; draw(); panel(); focusSel();
    }
    const remove = () => { d.blocks = d.blocks.filter((b) => b !== sel); sel = null; draw(); panel(); };
    function panel() {
      const b = sel; if (!b) { props.replaceChildren(h('p.hint', T.t('stu_pick'))); return; }
      const upd = (fit) => { if (fit) fitHeight(b); draw(); }, lab = (k, el) => h('label.lab', T.t(k), el);
      const pick = (list, val, fn) => h('select', { onchange: (e) => fn(e.target.value) }, list.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)));
      const kids = [h('h2', T.t('stu_' + b.type)), h('p.warn', { role: 'status' })];
      if (b.type === 'questions') {
        const g = E.SKILL[b.skill].grades;
        kids.push(lab('stu_skill', h('select', { onchange: (e) => { b.skill = e.target.value; const gs = E.SKILL[b.skill].grades; if (!gs.includes(b.grade)) b.grade = gs[0]; upd(true); panel(); } }, Object.keys(E.SUBJECTS).map((s) => h('optgroup', { label: V.topicName(s) }, E.SUBJECTS[s].filter((k) => k === b.skill || root.Setup.offered(k)).map((k) => h('option', { value: k, selected: k === b.skill }, V.skillName(k))))))),
          h('div.pair', lab('grade', pick(g.map((x) => [x, x]), b.grade, (v) => { b.grade = +v; upd(); })), lab('level', pick([1, 2, 3].map((x) => [x, T.t('diff_' + x)]), b.diff, (v) => { b.diff = +v; upd(); }))),
          h('div.pair', lab('count', h('input', { type: 'number', min: 1, max: 20, value: b.n, onchange: (e) => { b.n = clamp(e.target.value, 1, 20); e.target.value = b.n; upd(true); } })), lab('type', pick([['', T.t('type_open')], [1, T.t('type_mc')]], b.mc ? 1 : '', (v) => { b.mc = !!v; upd(true); }))),
          /^(mon|prb)_/.test(b.skill) ? lab('currency', pick(E.CURRENCIES.map((c) => [c, T.t('cur_' + c)]), b.cur, (v) => { b.cur = v; upd(); })) : null, h('button', { type: 'button', html: icon('refresh') + T.t('new_questions'), onclick: () => { b.seed = E.newSeed(); upd(); } }));
      } else if (b.type === 'puzzle') kids.push(lab('grade', pick([1, 2, 3, 4].map((x) => [x, x]), b.grade, (v) => { b.grade = +v; upd(); })), h('button', { type: 'button', html: icon('refresh') + T.t('new_questions'), onclick: () => { b.seed = E.newSeed(); upd(); } }));
      else if (b.type !== 'lines') { kids.push(lab(b.type === 'own' ? 'stu_q' : 'stu_text', h('textarea', { rows: 5, maxlength: 600, value: b.text, oninput: (e) => { b.text = e.target.value; draw(); } }))); if (b.type === 'own') kids.push(lab('stu_answer', h('input', { value: b.answer, maxlength: 60, oninput: (e) => { b.answer = e.target.value; keep(); } }))); }
      kids.push(h('button.danger', { type: 'button', html: icon('trash') + T.t('stu_remove'), onclick: remove })); props.replaceChildren(...kids.filter(Boolean)); check();
    }
    const palette = h('div.palette', TYPES.map((t) => {
      const b = h('button', { type: 'button', html: icon({ questions: 'plus', own: 'pencil', text: 'layout', lines: 'layout', puzzle: 'star' }[t]) + T.t('stu_' + t) }); let ghost = null, moved = false;
      b.addEventListener('pointerdown', (e) => { const sx = e.clientX, sy = e.clientY; moved = false; b.setPointerCapture(e.pointerId); const mv = (m) => { if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 9) return; moved = true; if (!ghost) { ghost = h('div.ghost-b', T.t('stu_' + t)); document.body.append(ghost); } ghost.style.left = m.clientX + 'px'; ghost.style.top = m.clientY + 'px'; };
        const up = (m) => { b.removeEventListener('pointermove', mv); if (ghost) ghost.remove(); ghost = null; if (!moved) return; const r = page.getBoundingClientRect(), k = mm(); if (m.type === 'pointerup' && m.clientX > r.left && m.clientX < r.right && m.clientY > r.top && m.clientY < r.bottom) add(t, Math.floor(((m.clientX - r.left) / k - X0) / CW), Math.floor(((m.clientY - r.top) / k - Y0) / RH)); };
        b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up, { once: true }); b.addEventListener('pointercancel', up, { once: true }); });
      b.addEventListener('click', () => { if (moved) { moved = false; return; } add(t); });
      return b;
    }));
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { let v = null; try { if (file.files[0].size < 200000) v = clean(JSON.parse(await file.files[0].text())); } catch (e) { /* not a valid file */ } file.value = ''; if (v) App.go('studio', { d: v }); else toast(T.t('stu_bad')); } });
    const plain = () => clean(d);
    function saved() { const all = S.data.designs; list.replaceChildren(...all.map((s, i) => h('div.list-row', h('div', h('b', s.title || T.t('sheet_title')), h('p.hint', dateText(new Date(s.at)))), h('div.row', h('button.small', { type: 'button', onclick: () => App.go('studio', { d: clean(s) }) }, T.t('open')), h('button.icon', { type: 'button', 'aria-label': T.t('delete'), html: icon('trash'), onclick: async () => { if (await confirmBox(T.t('delete'), s.title || T.t('sheet_title'), T.t('delete'))) { S.data.gone['d' + s.at] = Date.now(); all.splice(i, 1); S.save(); saved(); } } }))))); box.hidden = !all.length; }
    const box = h('section.card', h('h2', T.t('stu_saved')), list);
    const el = h('div.studio', h('div.hero', h('h1', T.t('stu_h1')), h('p', T.t('stu_h'))), h('div.stu-main', h('div.stu-side', h('label.lab', T.t('stu_title'), title), palette, props), h('div.paper.edit', page)),
      h('div.go.wraps', h('button.primary.huge', { type: 'button', html: icon('printer') + T.t('go_print'), onclick: () => (d.blocks.length ? App.go('design', { d }) : toast(T.t('stu_pick'))) }), h('button', { type: 'button', onclick: () => { S.data.designs = [Object.assign(plain(), { at: Date.now() })].concat(S.data.designs).slice(0, 50); S.save(); saved(); toast(T.t('stu_ok')); } }, T.t('save')), h('button', { type: 'button', html: icon('link') + T.t('stu_link'), onclick: async () => root.Setup.linkDialog(T.t('stu_link'), root.Setup.siteUrl() + '#s=' + (await root.Pack.pack(plain())), 'stu_link_h') }), h('button', { type: 'button', onclick: () => save(new Blob([JSON.stringify(plain(), null, 2)], { type: 'application/json' }), 'worksheet-design.json') }, T.t('stu_json')), h('button', { type: 'button', onclick: () => file.click() }, T.t('stu_open')), h('button', { type: 'button', onclick: async () => { if (!d.blocks.length || (await confirmBox(T.t('stu_new'), T.t('stu_new_ask'), T.t('stu_new')))) App.go('studio', { d: blank() }); } }, T.t('stu_new')), file), box);
    el.ready = () => { draw(); panel(); }; saved();
    return el;
  };
  root.LinkHandlers.s = async (val, open) => { const d = clean(await root.Pack.unpack(val)); if (d) open('studio', { d }); else { open('home'); toast(T.t('bad_code')); } };
  root.Studio = { clean, pagesOf, place, fitHeight };
})(self);

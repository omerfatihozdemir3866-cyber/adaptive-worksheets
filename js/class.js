/* Teacher mode: class list, named sheets, continuous scanning, class report, Excel/CSV */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, S = root.Store, { h, icon, toast, dialog, confirmBox, save, dateText } = root.U, Pages = root.Pages;
  const MAX = 60;
  const D = () => S.data;
  const active = () => D().classes.find((c) => c.id === D().classId) || D().classes[0] || null;
  const uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  const codeOf = (test, n) => (Array.isArray(test.codes) ? test.codes[n - 1] : test.codes);
  function find(sheet) {
    const code = E.encode(sheet.cfg);
    for (const c of D().classes) for (const t of c.tests) if (t.shuffled === sheet.shuffled && codeOf(t, sheet.student) === code) return { c, t };
    return null;
  }
  const ClassStore = {
    active, find,
    studentOf(sheet) { if (!sheet.student) return null; const f = find(sheet), c = f ? f.c : active(); return c && c.students[sheet.student - 1] ? { name: c.students[sheet.student - 1], c } : null; },
    /** Writes a scanned sheet to its test. If the test was not made on this device it is added to the active class. */
    record(sheet, result, picks) {
      let f = find(sheet);
      if (!f) {
        const c = active(); if (!c) return null;
        const code = E.encode(sheet.cfg);
        let t = !sheet.shuffled && c.tests.find((x) => x.foreign && !x.shuffled && !codeOf(x, sheet.student));
        if (t) t.codes[sheet.student - 1] = code;
        else { t = { id: uid(), at: Date.now(), shuffled: sheet.shuffled, codes: sheet.shuffled ? code : [], results: {}, foreign: true }; if (!sheet.shuffled) t.codes[sheet.student - 1] = code; c.tests.unshift(t); }
        f = { c, t };
      }
      const blank = result.items.filter((x) => x.blank).length;
      f.t.results[sheet.student] = { at: Date.now(), right: result.right, blank, total: result.total, skills: result.skills, picks: picks || null };
      S.save();
      return f;
    }
  };
  root.ClassStore = ClassStore;

  /** Sheets for every student in a test */
  function sheetsFor(c, t) { return c.students.map((name, i) => { const s = E.parseSheet(codeOf(t, i + 1) || ''); return s ? { cfg: s.cfg, student: i + 1, shuffled: t.shuffled, name } : null; }).filter(Boolean); }
  function createTest(c, cfg, shuffled) {
    const t = { id: uid(), at: Date.now(), shuffled, results: {}, codes: shuffled ? E.encode(cfg) : c.students.map(() => E.encode(Object.assign({}, cfg, { seed: E.newSeed() }))) };
    c.tests.unshift(t); c.tests = c.tests.slice(0, 40); S.save();
    return t;
  }
  const testInfo = (t) => { const s = E.parseSheet(Array.isArray(t.codes) ? t.codes.find(Boolean) : t.codes); return s ? s.cfg : null; };
  const parseNames = (text) => text.split(/[\n;,\t]+/).map((x) => x.replace(/^\s*\d+\s*[.)-]?\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean).slice(0, MAX);

  Pages.class = function () {
    const App = root.App, c = active(), o = root.Setup.cleanCfg(Object.assign({}, D().classCfg || Object.assign({}, D().cfg, { type: 'mc' })));
    const editNames = (cls) => {
      const name = h('input.wide', { value: cls ? cls.name : '', placeholder: T.t('cls_name_ph'), maxlength: 30, 'aria-label': T.t('cls_name') }), list = h('textarea', { rows: 9, value: cls ? cls.students.join('\n') : '', placeholder: T.t('cls_list_ph'), 'aria-label': T.t('cls_list') }), n = h('b');
      const cnt = () => { n.textContent = T.t('cls_n', { n: parseNames(list.value).length }); }; list.addEventListener('input', cnt); cnt();
      dialog(T.t(cls ? 'cls_edit' : 'cls_new'), h('div', h('label', T.t('cls_name'), name), h('label', T.t('cls_list'), list), h('p.hint', T.t('cls_list_h')), n), [{ label: T.t('cancel'), value: false }, { label: T.t('save'), value: true, main: true }]).then((ok) => {
        if (!ok) return; const st = parseNames(list.value); if (!st.length) return toast(T.t('cls_empty'));
        if (cls) { cls.name = name.value.trim() || cls.name; cls.students = st; cls.mod = Date.now(); } else { const k = { id: uid(), mod: Date.now(), name: name.value.trim() || T.t('cls_default'), students: st, tests: [] }; D().classes.push(k); D().classId = k.id; }
        S.save(); App.render();
      });
    };
    if (!c) return h('div', h('div.hero', h('h1', T.t('cls_title')), h('p', T.t('cls_h'))), h('section.card.empty', h('ol.steps', [1, 2, 3].map((i) => h('li', T.t('cls_step' + i)))), h('button.primary.huge', { type: 'button', html: icon('plus') + T.t('cls_new'), onclick: () => editNames(null) }), h('p.hint', T.t('privacy'))));
    let mode = D().classShuffle !== false;
    const make = () => {
      if (!o.skills.length) return toast(T.t('need_topic'));
      const t = createTest(c, root.Setup.newCfg(o), mode); D().classCfg = o; D().classShuffle = mode; S.save();
      App.print(sheetsFor(c, t), { fixed: true });
    };
    const form = root.Setup.setup(o, { changed: () => { D().classCfg = o; S.save(); }, keep: true });
    return h('div', h('div.hero', h('h1', T.t('cls_title')), h('p', T.t('cls_h'))),
      h('section.card.row.spread', h('div', D().classes.length > 1 ? h('select', { 'aria-label': T.t('cls_title'), onchange: (e) => { D().classId = e.target.value; S.save(); App.render(); } }, D().classes.map((k) => h('option', { value: k.id, selected: k === c }, k.name))) : h('h2', c.name), h('p.hint', T.t('cls_n', { n: c.students.length }))),
        h('div.row', h('button', { type: 'button', html: icon('pencil') + T.t('cls_edit'), onclick: () => editNames(c) }), h('button', { type: 'button', html: icon('plus') + T.t('cls_new'), onclick: () => editNames(null) }), h('button.icon', { type: 'button', 'aria-label': T.t('cls_delete'), html: icon('trash'), onclick: async () => { if (await confirmBox(T.t('cls_delete'), T.t('cls_delete_ask', { n: c.name }), T.t('delete'))) { D().gone[c.id] = Date.now(); D().classes = D().classes.filter((k) => k !== c); S.save(); App.render(); } } }))),
      c.tests.length ? h('section.card', h('h2', T.t('cls_tests')), h('div.list', c.tests.map((t) => { const cfg = testInfo(t), done = Object.keys(t.results).length; return cfg ? h('div.list-row', h('div', h('b', dateText(new Date(t.at))), h('p.hint', (cfg.skills || Object.keys(cfg.counts)).map(E.subjectOf).filter((x, i, a) => a.indexOf(x) === i).map(V.topicName).join(', '), ' · ', T.t('cls_read', { n: done, t: c.students.length }))), h('div.row', h('button.small', { type: 'button', html: icon('printer') + T.t('print'), onclick: () => App.print(sheetsFor(c, t), { fixed: true }) }), done ? h('button.small.primary', { type: 'button', html: icon('chart') + T.t('cls_report'), onclick: () => App.go('classreport', { c, t }) }) : null)) : null; })), h('button.primary', { type: 'button', html: icon('camera') + T.t('serial_go'), onclick: () => App.go('serial') })) : null,
      h('details.card.open-form', { open: !c.tests.length }, h('summary', T.t('cls_make')), form,
        h('div.card', h('h2', T.t('cls_order')), root.Setup.segment(T.t('cls_order'), [[true, T.t('cls_same'), T.t('cls_same_h')], [false, T.t('cls_diff'), T.t('cls_diff_h')]], mode, (v) => { mode = v; }, '.wide')),
        h('button.primary.huge', { type: 'button', html: icon('printer') + T.t('cls_print', { n: c.students.length }), onclick: make })));
  };

  /** Continuous scanning: the phone stays still and sheets are placed under it one by one. */
  Pages.serial = function () {
    const App = root.App, c = active();
    if (!c) return Pages.class();
    let cam = null, lastTest = null; const got = new Map(), list = h('div.scan-list'), big = h('p.scan-now', { role: 'status' }, T.t('serial_h')), count = h('b');
    const draw = () => {
      count.textContent = lastTest ? T.t('cls_read', { n: Object.keys(lastTest.t.results).length, t: lastTest.c.students.length }) : '';
      list.replaceChildren(...[...got.values()].reverse().map((r) => h('button.scan-item' + (r.unsure ? '.unsure' : ''), { type: 'button', onclick: () => edit(r) }, h('span', r.name), h('b', `${r.result.right}/${r.result.total}`), r.unsure ? h('small', T.t('look_again')) : null)));
      end.disabled = !lastTest;
    };
    const put = (r) => { const qs = E.questionsOf(r.sheet); r.result = E.grade(qs, r.picks.map((x) => x.pick)); r.unsure = r.picks.filter((x) => !x.sure).length; lastTest = ClassStore.record(r.sheet, r.result, r.picks.map((x) => x.pick)) || lastTest; };
    const edit = (r) => dialog(r.name, root.Check.marksTable(E.questionsOf(r.sheet), r.picks, () => { put(r); draw(); }), [{ label: T.t('close'), value: 1, main: true }], 'wide').then(() => { r.picks.forEach((p) => { p.sure = true; }); put(r); draw(); });
    const end = h('button.huge', { type: 'button', disabled: true, html: icon('chart') + T.t('serial_end'), onclick: () => App.go('classreport', lastTest) });
    let quiet = '';
    cam = root.Check.camera((r) => {
      if (r.classic || !r.sheet.student) { big.textContent = T.t(r.classic ? 'serial_classic' : 'serial_noname'); return true; }
      const id = E.sheetPayload(r.sheet), sig = id + r.picks.map((x) => x.pick);
      if (sig === quiet) return true; // the same sheet is still under the camera
      quiet = sig;
      const item = { sheet: r.sheet, picks: r.picks, name: root.Check.nameOf(r.sheet) || T.t('class_no') + ' ' + r.sheet.student };
      put(item); got.delete(id); got.set(id, item);
      big.textContent = `${item.name}: ${item.result.right}/${item.result.total}`;
      if (root.Sound) root.Sound.play('scan', true);
      draw(); return true;
    });
    const el = h('div.serial', h('div.row.spread', h('h1', T.t('serial_title')), count), cam.el, big, list, h('div.go', end));
    el.leave = () => cam.stop();
    return el;
  };

  /* ---------- class report ---------- */
  function analyse(c, t) {
    const rows = c.students.map((name, i) => ({ n: i + 1, name, r: t.results[i + 1] || null })), done = rows.filter((x) => x.r), skills = {}, sum = {};
    done.forEach(({ r }) => Object.entries(r.skills).forEach(([id, s]) => {
      const k = skills[id] || (skills[id] = { asked: 0, hard: 0, right: 0, wrong: 0 }); k.right += s.right; k.wrong += s.wrong;
      if (s.right + s.wrong) { k.asked++; if (s.wrong / (s.right + s.wrong) >= 0.5) k.hard++; }
      sum[id] = { right: k.right, wrong: k.wrong };
    }));
    const hard = Object.entries(skills).map(([id, k]) => ({ id, pct: Math.round((k.hard / k.asked) * 100), k })).sort((a, b) => b.pct - a.pct);
    return { rows, done, hard, sum, avg: done.length ? Math.round((done.reduce((a, x) => a + x.r.right / x.r.total, 0) / done.length) * 100) : 0 };
  }
  function csv(c, t) {
    const a = analyse(c, t), ids = E.SKILLS.filter((id) => a.sum[id]), sep = T.lang === 'tr' ? ';' : ',';
    // Keep spreadsheets from reading names as formulas; escape separators and quotes
    const cell = (v) => { let s = String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";,\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = [T.t('class_no'), T.t('name'), T.t('right'), T.t('wrong'), T.t('blank'), T.t('csv_total'), T.t('csv_pct')].concat(ids.map((id) => V.skillName(id) + ' %'));
    const body = a.rows.map(({ n, name, r }) => (r ? [n, name, r.right, r.total - r.right - r.blank, r.blank, r.total, Math.round((r.right / r.total) * 100)].concat(ids.map((id) => { const s = r.skills[id]; return s && s.right + s.wrong ? Math.round((s.right / (s.right + s.wrong)) * 100) : ''; })) : [n, name].concat(Array(5 + ids.length).fill(''))));
    return '\ufeff' + [head].concat(body).map((l) => l.map(cell).join(sep)).join('\r\n') + '\r\n';
  }
  Pages.classreport = function ({ c, t }) {
    const App = root.App, a = analyse(c, t), cfg = testInfo(t), missing = a.rows.filter((x) => !x.r);
    const adapt = () => { const n = E.adapt(cfg, a.sum); App.print(sheetsFor(c, createTest(c, n, true)), { fixed: true }); };
    return h('div.report', h('div.row.spread', h('div', h('h1', T.t('rep_title', { n: c.name })), h('p.hint', dateText(new Date(t.at)) + ' · ' + T.t('cls_read', { n: a.done.length, t: c.students.length }))), h('div.row.no-print', h('button', { type: 'button', html: icon('layout') + T.t('rep_csv'), onclick: () => save(new Blob([csv(c, t)], { type: 'text/csv;charset=utf-8' }), `${c.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-${root.U.today(new Date(t.at))}.csv`) }), root.Cloud && root.Cloud.available() ? h('button', { type: 'button', html: icon('cloud') + T.t('gb_go'), onclick: () => root.Cloud.toSheets(c, t) }) : null, h('button', { type: 'button', html: icon('printer') + T.t('print'), onclick: () => window.print() }))),
      h('section.card', h('h2', T.t('rep_class', { p: a.avg })), a.hard.filter((x) => x.pct >= 25).length ? h('ul.find', a.hard.filter((x) => x.pct >= 25).slice(0, 5).map((x) => h('li', T.t('rep_hard', { p: x.pct, s: V.skillName(x.id) })))) : h('p', T.t('rep_none')),
        E.adapt(cfg, a.sum) ? h('button.primary.no-print', { type: 'button', html: icon('printer') + T.t('rep_adapt'), onclick: adapt }) : null),
      h('section.card', h('h2', T.t('by_skill')), root.Results.skillBars(a.sum)),
      h('section.card', h('h2', T.t('rep_students')), h('div.scroll', h('table', h('thead', h('tr', [T.t('class_no'), T.t('name'), T.t('right'), T.t('blank'), T.t('rep_weak')].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', a.done.map(({ n, name, r }) => { const w = Object.entries(r.skills).filter(([, s]) => s.wrong && s.wrong >= s.right).map(([id]) => V.skillName(id)); return h('tr', h('td', String(n)), h('th', { scope: 'row' }, name), h('td', `${r.right}/${r.total}`), h('td', String(r.blank)), h('td', w.slice(0, 2).join(', ') || '—')); })))), missing.length ? h('p.hint', T.t('rep_missing') + ' ' + missing.map((x) => x.name).join(', ')) : null));
  };
  root.ClassTools = { csv, analyse, parseNames, createTest, sheetsFor };
})(self);

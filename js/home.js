/* Home page: choosing grade, topics and level */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, S = root.Store, P = root.Progress, { h, icon, dialog, copy } = root.U;
  const EMOJI = { add: '+', sub: '−', mul: '×', div: '÷', clk: '🕒', frc: '½', dec: '0,5', mon: '₺', geo: '◱', wrd: 'Aa', eng: 'EN', prb: '📖', log: '⚖', err: '🔍' };
  const DEFAULT = { type: 'open', grade: 2, diff: 1, total: 10, cur: 'TRY', skills: ['add_nc', 'add_c', 'sub_nb', 'sub_b'], instant: false, timed: false };
  /** First-visit defaults from the browser's region: currency and paper size */
  const region = () => (/[-_]([A-Z]{2})\b/i.exec(navigator.language || '') || [])[1] || '';
  const defaultCur = () => { const r = region().toUpperCase(); return r === 'GB' ? 'GBP' : /^(AT|BE|CY|DE|EE|ES|FI|FR|GR|HR|IE|IT|LT|LU|LV|MT|NL|PT|SI|SK)$/.test(r) ? 'EUR' : r === 'TR' || (!r && T.lang === 'tr') ? 'TRY' : 'USD'; };
  const paper = () => S.data.paper || (/^(US|CA|MX|CO|CL|PH)$/i.test(region()) ? 'Letter' : 'A4');
  // Turkish vocabulary topics are only offered while the interface is Turkish; codes and links that use them always work.
  const offered = (s) => T.lang === 'tr' || E.SKILL[s].lang !== 'tr';
  const skillsFor = (s, g) => E.skillsFor(s, g).filter(offered);
  const cleanCfg = (c) => {
    const o = Object.assign({}, DEFAULT, { cur: defaultCur() }, c || {});
    o.skills = (o.skills || []).filter((s) => E.SKILL[s] && E.SKILL[s].grades.includes(o.grade) && offered(s));
    if (!E.COUNTS.includes(o.total)) o.total = 10;
    return o;
  };
  const newCfg = (o) => ({ type: o.type, grade: o.grade, diff: o.diff, cur: o.cur, seed: E.newSeed(), skills: E.SKILLS.filter((s) => o.skills.includes(s)), total: o.total });

  /** A group of choice buttons */
  function segment(name, list, value, onpick, cls) {
    const box = h('div.seg' + (cls || ''), { role: 'radiogroup', 'aria-label': name });
    const btns = list.map(([v, label, small]) => h('button', { type: 'button', role: 'radio', 'aria-checked': v === value, onclick: () => pick(v) }, h('span', label), small ? h('small', small) : null));
    const pick = (v) => { btns.forEach((b, i) => { b.setAttribute('aria-checked', list[i][0] === v); b.tabIndex = list[i][0] === v ? 0 : -1; }); onpick(v); };
    btns.forEach((b, i) => { b.tabIndex = list[i][0] === value ? 0 : -1; });
    box.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = btns.indexOf(document.activeElement);
      if (d && i >= 0) { e.preventDefault(); const j = (i + d + btns.length) % btns.length; btns[j].focus(); pick(list[j][0]); }
    });
    box.append(...btns);
    return box;
  }
  /** Topic picker: large buttons plus skills. Updates the o.skills array. */
  function topicPicker(o, changed) {
    const box = h('div.topics');
    function draw(openSub) {
      const subs = Object.keys(E.SUBJECTS).filter((s) => skillsFor(s, o.grade).length);
      const state = (s) => { const a = skillsFor(s, o.grade), n = a.filter((k) => o.skills.includes(k)).length; return n === 0 ? 'false' : n === a.length ? 'true' : 'mixed'; };
      const toggle = (s) => { const a = skillsFor(s, o.grade), off = state(s) === 'false'; o.skills = o.skills.filter((k) => !a.includes(k)); if (off) o.skills = o.skills.concat(a); draw(det.open); box.querySelector(`[data-s=${s}]`).focus(); changed(); };
      const chips = h('div.chips', subs.map((s) => h('button.chip', { type: 'button', 'data-s': s, role: 'checkbox', 'aria-checked': state(s), onclick: () => toggle(s) }, h('i', { 'aria-hidden': 'true' }, s === 'dec' ? (T.lang === 'tr' ? '0,5' : '0.5') : s === 'mon' ? V.SYMBOL[o.cur].replace('TL', '₺') : EMOJI[s] || '★'), h('span', V.topicName(s)))));
      const det = h('details', { open: openSub }, h('summary', T.t('subskills')), h('div.subs', subs.map((s) => h('fieldset', h('legend', V.topicName(s)), skillsFor(s, o.grade).map((k) => h('label.tick', h('input', { type: 'checkbox', checked: o.skills.includes(k), onchange: (e) => { o.skills = o.skills.filter((x) => x !== k); if (e.target.checked) o.skills.push(k); const c = box.querySelector(`[data-s=${s}]`); c.setAttribute('aria-checked', state(s)); changed(); } }), h('span', V.skillName(k))))))));
      box.replaceChildren(chips, det);
    }
    draw(false);
    return { el: box, redraw: () => draw(false) };
  }
  /** The settings form, shared by the home, class and studio pages. */
  function setup(o, opts) {
    const changed = () => { if (!opts || !opts.keep) { S.data.cfg = o; S.save(); } curBox.hidden = !o.skills.some((s) => /^(mon|prb)_/.test(s)); if (opts && opts.changed) opts.changed(); };
    const topics = topicPicker(o, () => changed());
    const setGrade = (g) => {
      const subs = Object.keys(E.SUBJECTS).filter((s) => E.SUBJECTS[s].some((k) => o.skills.includes(k)));
      o.grade = g; o.skills = subs.flatMap((s) => skillsFor(s, g)); // chosen topics carry over to the skills of the new grade
      if (!o.skills.length) o.skills = E.skillsFor('add', g);
      topics.redraw(); changed();
    };
    const pick = (k) => (v) => { o[k] = v; changed(); };
    const curBox = h('div.field', h('h3', T.t('currency')), segment(T.t('currency'), E.CURRENCIES.map((c) => [c, T.t('cur_' + c)]), o.cur, pick('cur')));
    const el = h('div.setup',
      h('section.card', h('h2', T.t('grade')), segment(T.t('grade'), [1, 2, 3, 4].map((g) => [g, String(g)]), o.grade, setGrade, '.big')),
      h('section.card', h('h2', T.t('topics'), ' ', h('small', T.t('topics_h'))), topics.el, curBox),
      h('section.card.two', h('div', h('h2', T.t('level')), segment(T.t('level'), [1, 2, 3].map((d) => [d, T.t('diff_' + d)]), o.diff, pick('diff'))), h('div', h('h2', T.t('count')), segment(T.t('count'), E.COUNTS.map((n) => [n, String(n)]), o.total, pick('total')))),
      opts && opts.noType ? null : h('section.card', h('h2', T.t('type')), segment(T.t('type'), [['open', T.t('type_open'), T.t('type_open_h')], ['mc', T.t('type_mc'), T.t('type_mc_h')]], o.type, pick('type'), '.wide')));
    curBox.hidden = !o.skills.some((s) => /^(mon|prb)_/.test(s));
    return el;
  }
  const check = (key, sub, get, set) => h('label.switch', h('input', { type: 'checkbox', checked: get(), onchange: (e) => set(e.target.checked) }), h('span', T.t(key), sub ? h('small', T.t(sub)) : null));

  const siteUrl = () => location.href.split(/[?#]/)[0] + (T.lang === 'en' ? '' : '?lang=' + T.lang);
  const online = () => /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname);
  function linkDialog(title, url, note) {
    const inp = h('input.wide', { value: url, readonly: true, 'aria-label': title, onfocus: (e) => e.target.select() });
    return dialog(title, h('div', h('p', T.t(note || 'link_h')), inp, online() ? null : h('p.hint', T.t('link_file')), h('div.row', h('button.primary', { type: 'button', autofocus: true, onclick: () => copy(url), html: icon('link') + T.t('copy') }), navigator.share ? h('button', { type: 'button', onclick: () => navigator.share({ url }).catch(() => {}) }, '…') : null)));
  }

  root.Pages = root.Pages || {};
  root.Pages.home = function () {
    const App = root.App, o = cleanCfg(S.data.cfg), weak = P.weak().filter((k) => E.SKILL[k].grades.includes(o.grade)), cur = S.data.current;
    if (!o.skills.length) o.skills = E.skillsFor('add', o.grade);
    const ready = (go) => () => { if (!o.skills.length) return root.U.toast(T.t('need_topic')); go(newCfg(o)); };
    return h('div',
      h('div.hero', h('h1', T.t('app')), h('p', T.t('tagline'))),
      cur ? h('div.banner', h('p', T.t('resume')), h('button', { type: 'button', onclick: () => App.resume() }, T.t('resume_go'))) : null,
      weak.length ? h('div.banner.weak', h('div', h('b', T.t('weak_title')), h('p', weak.slice(0, 3).map(V.skillName).join(' · '))), h('button', { type: 'button', onclick: () => App.solve(P.adaptAll(Object.assign({ counts: null }, newCfg(o))), { instant: o.instant }) }, T.t('weak_go'))) : null,
      setup(o),
      h('details.card.more', h('summary', T.t('extras')),
        check('opt_instant', null, () => o.instant, (v) => { o.instant = v; S.data.cfg = o; S.save(); }),
        check('opt_timed', null, () => o.timed, (v) => { o.timed = v; S.data.cfg = o; S.save(); }),
        h('div.row', h('button', { type: 'button', html: icon('link') + T.t('go_link'), onclick: ready((c) => linkDialog(T.t('link_title'), siteUrl() + '#t=' + E.encode(c))) }), root.Pages.live ? h('button', { type: 'button', html: icon('live') + T.t('go_live'), onclick: ready((c) => App.go('live', { cfg: c })) }) : null)),
      h('div.go', h('button.primary.huge', { type: 'button', html: icon('screen') + T.t('go_solve'), onclick: ready((c) => App.solve(c, { instant: o.instant, timed: o.timed })) }), h('button.huge', { type: 'button', html: icon('printer') + T.t('go_print'), onclick: ready((c) => App.print([{ cfg: c }])) })));
  };
  root.Setup = { paper, offered, defaultCur, setup, segment, cleanCfg, newCfg, check, linkDialog, siteUrl, online, topicPicker };
})(self);

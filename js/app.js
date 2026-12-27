/* App shell: page navigation, settings, tests opened from links */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, S = root.Store, P = root.Progress, { h, icon, dialog, confirmBox, toast } = root.U, Pages = root.Pages;
  const NAV = [['home', 'pencil'], ['check', 'scan'], ['class', 'people'], ['studio', 'layout'], ['report', 'chart']];
  const main = () => document.getElementById('main');
  let page = null, now = { name: 'home', params: undefined }, internal = false;

  function applyPrefs() {
    const a = S.data.a11y;
    document.documentElement.lang = T.lang;
    document.documentElement.classList.toggle('dys', !!a.dys);
    document.documentElement.classList.toggle('con', !!a.con);
    document.title = T.t('app');
    const size = root.Setup.paper(); document.documentElement.dataset.paper = size; // the 210 × 297 mm layout is scaled to fit US Letter
    let rule = document.getElementById('paper-size'); if (!rule) { rule = root.U.h('style', { id: 'paper-size' }); document.head.append(rule); }
    rule.textContent = `@page{size:${size} portrait;margin:0}@page land{size:${size} landscape;margin:0}`;
  }
  function drawBar() {
    const bar = document.getElementById('bar'), cur = { solve: 'home', results: 'home', print: 'home', live: 'home', listen: 'check', confirm: 'check', manual: 'check', serial: 'class', classreport: 'class', poster: 'report', design: 'studio', join: 'home' }[now.name] || now.name;
    const other = T.LANGS.filter((l) => l !== T.lang)[0];
    bar.replaceChildren(
      h('button.brand', { type: 'button', onclick: () => go('home'), html: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="2" width="24" height="28" rx="3" fill="#fff" stroke="currentColor" stroke-width="2.500"/><path d="M9 10h8M9 16h5" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/><path d="M12 22l4 4 9-12" fill="none" stroke="var(--red)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' }, h('span', T.t('app'))),
      h('nav', { 'aria-label': T.t('app') }, NAV.filter(([n]) => Pages[n]).map(([n, ic]) => h('button', { type: 'button', 'aria-current': cur === n ? 'page' : null, onclick: () => go(n), html: icon(ic) }, h('span', T.t('nav_' + n))))),
      h('div.bar-end', root.Cloud.button(), h('button.lang', { type: 'button', lang: other, 'aria-label': other === 'en' ? 'Switch to English' : 'Türkçeye geç', onclick: () => setLang(other) }, other.toUpperCase()), h('button.icon', { type: 'button', 'aria-label': T.t('settings'), html: icon('gear'), onclick: settings })));
    document.getElementById('skip').textContent = T.t('skip');
  }
  function setLang(l) { if (/[?&]lang=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash); T.lang = l; S.data.lang = l; S.save(); applyPrefs(); render(); }
  function settings() {
    const sw = (k, prop) => root.Setup.check(k, k + '_h', () => !!S.data.a11y[prop], (v) => { S.data.a11y[prop] = v; S.save(); applyPrefs(); });
    dialog(T.t('settings'), (close) => h('div.settings', h('h3', T.t('language')), root.Setup.segment(T.t('language'), [['en', 'English'], ['tr', 'Türkçe']], T.lang, (l) => { close(); setLang(l); }),
      h('h3', T.t('paper')), root.Setup.segment(T.t('paper'), [['A4', 'A4'], ['Letter', 'US Letter']], root.Setup.paper(), (v) => { S.data.paper = v; S.save(); applyPrefs(); if (now.name === 'print' || now.name === 'design') render(true); }),
      sw('set_dys', 'dys'), sw('set_con', 'con'), root.Sound ? sw('set_snd', 'snd') : null, root.Voice && root.Voice.canSpeak() ? sw('set_read', 'read') : null,
      root.Cloud.panel(close),
      h('p.hint', T.t('privacy'), ' ', h('a', { href: 'privacy.html', target: '_blank' }, T.t('privacy_link'))), h('button.danger', { type: 'button', html: icon('trash') + T.t('set_wipe'), onclick: async () => { if (await confirmBox(T.t('set_wipe'), T.t('wipe_ask'), T.t('delete'))) { const l = T.lang; root.Cloud.disconnect(); S.wipe(); S.data.lang = l; close(); applyPrefs(); go('home'); toast(T.t('wiped')); } } }), root.CONFIG.supportUrl ? h('p', h('a', { href: root.CONFIG.supportUrl, target: '_blank', rel: 'noopener' }, '♥ ' + T.t('support'))) : null));
  }
  function render(keepScroll) {
    if (page && page.leave) page.leave();
    drawBar();
    page = (Pages[now.name] || Pages.home)(now.params);
    main().replaceChildren(page);
    if (page.ready) page.ready(); // work that needs the element to be in the page first, such as focus
    document.body.dataset.page = now.name;
    if (!keepScroll) scrollTo(0, 0);
  }
  function go(name, params, replace) {
    now = { name, params };
    const hash = '#' + name;
    if (location.hash !== hash) { internal = true; if (replace) location.replace(hash); else location.hash = hash; }
    render();
    if (!/solve/.test(name)) { main().focus({ preventScroll: true }); }
  }
  /* ---------- test flow ---------- */
  function start(t) { go('solve', t); }
  function solve(cfg, o) {
    const sheet = Object.assign({ cfg }, (o && o.sheet) || {}), questions = E.questionsOf(sheet);
    start(Object.assign({ cfg, sheet, questions, responses: questions.map(() => null), idx: 0, elapsed: 0, checked: [] }, { instant: !!(o && o.instant), timed: !!(o && o.timed) }));
  }
  function keep(t) { if (t.live) { t.live(t); return; } if (!t.cfg) return; S.data.current = { p: E.sheetPayload(t.sheet), r: t.responses, i: t.idx, e: t.elapsed, k: t.checked, instant: t.instant, timed: t.timed }; S.save(); }
  function resume() {
    const c = S.data.current, sheet = c && E.parseSheet(c.p);
    if (!sheet) { S.data.current = null; S.save(); return go('home'); }
    start({ cfg: sheet.cfg, sheet, questions: E.questionsOf(sheet), responses: c.r, idx: c.i, elapsed: c.e, checked: c.k || [], instant: c.instant, timed: c.timed });
  }
  function finish(t) {
    t.result = E.grade(t.questions, t.responses);
    t.fresh = t.cfg ? P.add(t.cfg, t.result, t.elapsed, t.timed) : [];
    if (t.live) t.live(t, true); else S.data.current = null;
    S.save();
    if (root.Sound) root.Sound.play('done');
    go('results', t, true);
  }
  const print = (sheets, extra) => go('print', Object.assign({ sheets }, extra || {}));

  Pages.homework = function (sheet) {
    const c = sheet.cfg, skills = c.skills || Object.keys(c.counts);
    return h('section.card.homework', h('h1', T.t('hw_title')), h('p', T.t('sheet_sub', { g: T.t('grade_n', { n: c.grade }), d: T.t('diff_' + c.diff), n: E.totalOf(c) })), h('ul', skills.map((s) => h('li', root.View.skillName(s)))), h('div.row', h('button.primary.huge', { type: 'button', html: icon('play') + T.t('hw_start'), onclick: () => solve(c, { sheet }) }), h('button.huge', { type: 'button', html: icon('printer') + T.t('go_print'), onclick: () => print([sheet], { fixed: true }) })));
  };
  /** Handles the # part of the address */
  function route() {
    const raw = location.hash.slice(1), m = /^(\w+)=(.*)$/.exec(raw);
    if (m) {
      const val = decodeURIComponent(m[2]), handlers = root.LinkHandlers || {};
      if (m[1] === 't') { const s = E.parseSheet(val); if (s) { now = { name: 'homework', params: s }; return render(); } }
      else if (handlers[m[1]]) return handlers[m[1]](val, (name, params) => { now = { name, params }; render(); });
      now = { name: 'home' }; render(); return toast(T.t('bad_code'));
    }
    if (now.name === raw && now.params) return render();
    // After a reload the test is no longer in memory: resume from storage
    if (raw === 'solve' && S.data.current) return resume();
    now = { name: NAV.some(([n]) => n === raw) && Pages[raw] ? raw : 'home' };
    render();
  }
  root.LinkHandlers = root.LinkHandlers || {};
  root.App = { go, solve, start, keep, resume, finish, print, render, get page() { return now; } };

  document.addEventListener('DOMContentLoaded', () => {
    S.load();
    // English first. A link can ask for another language (?lang=tr), so a homework link opens in the language it was made in.
    const asked = new URLSearchParams(location.search).get('lang');
    if (T.LANGS.includes(asked)) { T.lang = asked; if (!S.data.lang) { S.data.lang = asked; S.save(); } } else T.lang = S.data.lang || 'en';
    applyPrefs();
    addEventListener('hashchange', () => { if (internal) { internal = false; return; } route(); });
    route();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* without offline support the site still works */ });
  });
})(self);

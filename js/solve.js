/* On-screen solving and the results page */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, S = root.Store, P = root.Progress, A = root.Answer, { h, icon, confirmBox, clockTime } = root.U;
  const Pages = root.Pages;
  const plugin = (n) => root[n]; // Tutor, Scratch, Voice and Sound are optional

  /** Explains with the actual numbers how the wrong answer came about */
  function diagnose(x) {
    if (x.ok || x.blank) return null;
    if (x.resp === -1) return T.t('multi');
    if (x.firstOk && x.q.second) return T.t('fix_it') + ': ' + (x.second === null ? T.t('blank') : V.text({ kind: x.q.second.kind, skill: x.q.base.skill }, x.second));
    if (!x.why || x.q.base) return null;
    const why = T.t('why_' + x.why), n = x.q.nums, tr = T.lang === 'tr';
    const dig = (v, i) => Math.floor(v / 10 ** i) % 10;
    let more = '';
    if (n && !x.q.dec && !x.q.story) {
      const len = Math.max(...n.map((v) => String(v).length)), cols = Array.from({ length: len }, (_, i) => i);
      const op = x.q.op;
      if (op === '+' && (x.why === 'carry_written' || x.why === 'carry_forgot')) {
        const parts = cols.map((i) => { const d = n.filter((v) => v >= 10 ** i || i === 0).map((v) => dig(v, i)); return d.length > 1 ? d.join('+') + '=' + d.reduce((t, v) => t + v) : String(d[0]); });
        more = (x.why === 'carry_written' ? parts.reverse() : parts.filter((p) => Number(p.split('=')[1]) > 9)).join(', ');
      } else if (op === '-' && ['borrow_flip', 'zero_stays'].includes(x.why)) {
        const i = cols.find((c) => dig(n[0], c) < dig(n[1], c)), a = dig(n[0], i), b = dig(n[1], i);
        more = x.why === 'borrow_flip' ? (tr ? `${a}−${b} yerine ${b}−${a}=${b - a}` : `${b}−${a}=${b - a} instead of ${a}−${b}`) : `${a}−${b} → 0`;
      } else if (op === '-' && x.why === 'borrow_keep') more = tr ? `10 aldığı basamağı azaltmamış` : `the column that lent 10 was not lowered`;
      else if (op === '×' && x.why === 'carry_written') more = `${dig(n[0], 1)}×${n[1]}=${dig(n[0], 1) * n[1]}, ${dig(n[0], 0)}×${n[1]}=${dig(n[0], 0) * n[1]}`;
      else if (op === '×' && x.why === 'shift_forgot') more = `${n[0]}×${dig(n[1], 0)} + ${n[0]}×${dig(n[1], 1)}`;
      if (more) more = ` (${more} → ${V.text(x.q, valueOf(x))})`;
    }
    if (x.why === 'hour_near' && x.q.kind === 'clock' && x.q.answer % 60 >= 30) {
      const { h: H } = E.clockParts(x.q.answer), nx = (H % 12) + 1;
      if (E.clockParts(valueOf(x)).h === nx) return tr ? `Akrep ${nx} sayısına yaklaştığı için saati ${nx} olarak okumuş; akrep henüz ${nx} olmamış.` : `The hour hand is close to ${nx}, so it was read as ${nx}; it has not reached ${nx} yet.`;
    }
    return why + more;
  }
  const valueOf = (x) => (x.q.options ? (x.q.options[x.resp] || {}).v : x.resp);
  const answerOf = (x) => { const v = valueOf(x); return x.unknown ? T.t('unknown') : x.blank ? T.t('blank') : v === undefined ? T.t('multi') : V.html(x.q, v); };
  function rightAnswer(q) { return V.html(q, q.answer) + (q.second ? ` → <b>${V.text({ kind: q.second.kind, skill: q.base.skill }, q.second.answer)}</b>` : ''); }

  Pages.solve = function (t) {
    const App = root.App, n = t.questions.length, wrap = h('div.solve'), Voice = plugin('Voice'), Sound = plugin('Sound');
    let ans, last = performance.now(), checked = t.checked || (t.checked = []);
    const tick = () => { const now = performance.now(); if (!document.hidden) t.elapsed += (now - last) / 1000; last = now; if (timeEl) { timeEl.textContent = clockTime(t.elapsed); if (ghost) ghost.style.width = Math.min(100, (t.elapsed / rec.sec) * 100) + '%'; } };
    const rec = t.timed ? P.best(t.cfg) : null, timeEl = t.timed ? h('span.time', '0:00') : null, ghost = rec ? h('div.ghost') : null, me = h('div.me');
    const timer = setInterval(tick, 500);
    const dots = h('div.dots', { role: 'group', 'aria-label': T.t('q_of', { n: '', t: n }) }), stage = h('div.stage'), live = h('p.sr', { 'aria-live': 'polite' });
    const bottom = h('div.solve-nav');
    const done = () => t.responses.filter((r) => !A.isBlank(r)).length;
    function drawDots() {
      dots.replaceChildren(...t.questions.map((q, i) => {
        const res = checked[i] ? (checked[i] === 1 ? '.ok' : '.no') : '';
        return h('button' + (A.isBlank(t.responses[i]) ? '' : '.full') + res, { type: 'button', 'aria-label': T.t('q_of', { n: i + 1, t: n }) + (A.isBlank(t.responses[i]) ? ', ' + T.t('blank') : ''), 'aria-current': i === t.idx ? 'step' : null, onclick: () => show(i) }, String(i + 1));
      }));
      me.style.width = (done() / n) * 100 + '%';
    }
    const feedback = (i) => { const r = E.grade([t.questions[i]], [t.responses[i]]).items[0]; return resultRow(r, true); };
    function show(i, quiet) {
      t.idx = i; const q = t.questions[i]; App.keep(t);
      if (Voice) Voice.stop();
      ans = A.create(q, t.responses[i], (v) => { t.responses[i] = v; App.keep(t); const d = dots.children[i]; if (d) d.classList.toggle('full', !A.isBlank(v)); me.style.width = (done() / n) * 100 + '%'; }, next);
      const lock = Boolean(checked[i]), body = V.body(q);
      const tools = h('div.tools',
        Voice && Voice.canSpeak() ? h('button.tool', { type: 'button', onclick: () => Voice.say(V.speech(q)), html: icon('sound') + `<span>${T.t('listen')}</span>` }) : null,
        Voice && Voice.canHear() && !lock ? h('button.tool', { type: 'button', onclick: (e) => Voice.hear(q, ans, e.currentTarget), html: icon('mic') + `<span>${T.t('speak')}</span>` }) : null,
        plugin('Scratch') ? h('button.tool', { type: 'button', 'aria-pressed': plugin('Scratch').isOpen(), onclick: (e) => e.currentTarget.setAttribute('aria-pressed', plugin('Scratch').toggle(wrap, q)), html: icon('pencil') + `<span>${T.t('scratch')}</span>` }) : null);
      const inlineAns = !q.options && (q.op || q.expr === 'frac_add') && q.kind !== 'text';
      const box = h('div.answer' + (lock ? '.lock' : ''), { inert: lock }, ans.el);
      const card = h('section.qcard', { 'aria-label': T.t('q_of', { n: i + 1, t: n }) }, h('div.qhead', h('span.qno', String(i + 1)), h('h1.prompt', { html: V.prompt(q) }), tools),
        h('div.qbody' + (inlineAns ? '.inline' : ''), body ? h('div.qfig', { html: body }) : null, box), lock ? feedback(i) : null);
      stage.replaceChildren(card);
      const need = t.instant && !lock, lastQ = i === n - 1;
      bottom.replaceChildren(h('button', { type: 'button', disabled: i === 0, onclick: () => show(i - 1), html: icon('left') + T.t('prev') }),
        h('button.primary', { type: 'button', onclick: next, html: need ? icon('check') + T.t('check_one') : lastQ ? icon('check') + T.t('finish') : T.t('next') + icon('right') }));
      if (lastQ && n > 1 && need) bottom.append(h('button', { type: 'button', onclick: finish }, T.t('finish')));
      drawDots();
      live.textContent = T.t('q_of', { n: i + 1, t: n });
      if (plugin('Scratch')) plugin('Scratch').question(q);
      if (!quiet && !lock) ans.focus();
      if (lock) bottom.querySelector('.primary').focus();
      if (Voice && S.data.a11y.read) Voice.say(V.speech(q));
    }
    function next() {
      const i = t.idx;
      if (t.instant && !checked[i] && !A.isBlank(t.responses[i])) {
        const ok = E.grade([t.questions[i]], [t.responses[i]]).right === 1;
        checked[i] = ok ? 1 : 2;
        if (Sound) Sound.play(ok ? 'ok' : 'bad');
        return show(i);
      }
      if (i < n - 1) return show(i + 1);
      finish();
    }
    async function finish() {
      const blanks = t.questions.map((_, i) => i).filter((i) => A.isBlank(t.responses[i]));
      if (blanks.length) {
        const go = await root.U.dialog(T.t('finish'), h('p', T.t('finish_ask', { n: blanks.length })), [{ label: T.t('finish_yes'), value: 'go' }, { label: T.t('finish_no'), value: 'stay', main: true }]);
        if (go !== 'go') { if (go === 'stay') show(blanks[0]); return; }
      }
      tick(); clearInterval(timer);
      App.finish(t);
    }
    const onKey = (e) => {
      if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
      const inText = e.target.matches && e.target.matches('input:not([type=checkbox]), textarea'), q = t.questions[t.idx];
      if (e.key === 'Enter' && !(e.target.matches && e.target.matches('button:not(.opt):not(.hand):not(.gap), a, summary'))) { e.preventDefault(); next(); return; }
      if (inText && e.target.value !== '' && e.key.startsWith('Arrow')) return;
      if (e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); if (t.idx < n - 1) show(t.idx + 1); return; }
      if (e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); if (t.idx > 0) show(t.idx - 1); return; }
      if (!inText && q.options && !checked[t.idx]) { const k = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase()); if (k >= 0 && e.key.length === 1) { e.preventDefault(); ans.choose(k); } }
    };
    document.addEventListener('keydown', onKey);
    wrap.append(h('div.solve-top', dots, timeEl ? h('div.race', { title: rec ? T.t('ghost_h', { t: clockTime(rec.sec) }) : '' }, me, ghost) : null, timeEl), stage, bottom, h('p.hint.keyhint', T.t(t.cfg && t.cfg.type === 'mc' ? 'keys_mc' : 'keys_open')), live);
    wrap.leave = () => { clearInterval(timer); document.removeEventListener('keydown', onKey); if (Voice) Voice.stop(); if (plugin('Scratch')) plugin('Scratch').close(); };
    wrap.ready = () => show(t.idx);
    return wrap;
  };

  /** The result of one question. compact: the short form shown while solving */
  function resultRow(x, compact) {
    const d = diagnose(x), Tutor = plugin('Tutor');
    const how = Tutor && Tutor.can(x.q) && !x.ok ? h('button.small', { type: 'button', html: icon('bulb') + T.t('how'), onclick: () => Tutor.open(x.q) }) : null;
    const mark = h('span.mark' + (x.ok ? '.ok' : '.no'), { html: icon(x.ok ? 'check' : 'x') }, h('span.sr', T.t(x.ok ? 'right' : x.blank ? 'blank' : 'wrong')));
    const lines = h('div.res-main',
      compact ? h('b', T.t(x.ok ? 'right' : 'wrong')) : h('div.res-q', { html: `<b>${x.q.n}.</b> ${x.q.op || x.q.base ? '' : V.prompt(x.q)} ${E.SKILL[x.q.skill].input === 'paint' || x.q.prompt === 'clock_set' ? '' : V.body(x.q)}` }),
      x.ok && compact ? null : h('p.res-a', x.ok ? h('span.good', { html: rightAnswer(x.q) }) : [h('span', T.t('your_answer') + ': ', h('s', { html: answerOf(x) })), ' ', h('span', T.t('correct_answer') + ': ', h('b.good', { html: rightAnswer(x.q) }))]),
      d ? h('p.why', d) : null, how);
    return h('div.res' + (x.ok ? '.ok' : '.no'), { role: compact ? 'status' : null }, mark, lines);
  }
  function skillBars(skills) {
    return h('div.bars', Object.keys(skills).filter((id) => skills[id].right + skills[id].wrong).sort((a, b) => skills[a].right / (skills[a].right + skills[a].wrong) - skills[b].right / (skills[b].right + skills[b].wrong)).map((id) => {
      const s = skills[id], n = s.right + s.wrong, p = Math.round((s.right / n) * 100);
      return h('div.bar-row', h('span', V.skillName(id)), h('div.meter', h('div', { style: `width:${p}%`, class: p < 50 ? 'low' : p < 80 ? 'mid' : 'high' })), h('b', `${s.right}/${n}`));
    }));
  }
  Pages.results = function (t) {
    const App = root.App, r = t.result, p = r.right / r.total, wrong = r.items.filter((x) => !x.ok);
    const again = t.cfg ? E.adapt(t.cfg, r.skills) : null;
    const fresh = () => Object.assign({}, t.cfg, { seed: E.newSeed() });
    return h('div.results',
      h('section.card.score', h('div.ring', { style: `--p:${p * 100}` }, h('b', String(r.right)), h('small', '/ ' + r.total)), h('div', t.name ? h('p.hint', t.name) : null, h('h1', T.t(p === 1 ? 'good_1' : p >= 0.8 ? 'good_2' : 'good_3')), h('p', T.t('score', { r: r.right, t: r.total }), t.timed ? ' · ' + T.t('time_took', { t: clockTime(t.elapsed) }) : ''), r.record ? h('p.record', '⚡ ' + T.t('new_record')) : null, (t.fresh || []).length ? h('div.new-badges', t.fresh.map((id) => h('span.badge', P.BADGES.find((b) => b[0] === id)[1], ' ', T.t('bdg_' + id)))) : null)),
      again ? h('section.card.adapt', h('p', T.t('adapt_h')), h('div.row', h('button.primary.huge', { type: 'button', html: icon('screen') + T.t('adapt_solve'), onclick: () => App.solve(E.adapt(t.cfg, r.skills), { instant: t.instant, timed: t.timed }) }), h('button.huge', { type: 'button', html: icon('printer') + T.t('adapt_print'), onclick: () => App.print([{ cfg: E.adapt(t.cfg, r.skills) }]) }))) : null,
      wrong.length ? h('section.card', h('h2', T.t('diagnosis')), wrong.map((x) => resultRow(x))) : null,
      h('section.card', h('h2', T.t('by_skill')), skillBars(r.skills)),
      h('details.card', h('summary', T.t('all_answers')), r.items.map((x) => resultRow(x))),
      h('div.go', t.cfg ? h('button', { type: 'button', html: icon('refresh') + T.t('again'), onclick: () => App.solve(fresh(), { instant: t.instant, timed: t.timed }) }) : null, h('button', { type: 'button', onclick: () => App.go('home') }, T.t('nav_home'))));
  };
  root.Results = { resultRow, skillBars, diagnose };
})(self);

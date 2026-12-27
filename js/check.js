/* Checking paper: camera, photo, or by hand with the sheet code */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, S = root.Store, P = root.Progress, A = root.Answer, O = root.Omr, { h, icon, toast } = root.U, Pages = root.Pages;

  /** Camera panel. If onread(result) returns true scanning goes on, otherwise it stops. */
  function camera(onread, o) {
    const video = h('video', { playsinline: true, muted: true }), status = h('p.cam-status', { role: 'status' }, T.t('cam_load')), box = h('div.cam', h('div.cam-view', video, h('div.cam-frame', h('i'), h('i'), h('i'), h('i'))), status);
    video.muted = true;
    let stream = null, on = true, last = '', seen = 0, tick = 0;
    const canvas = document.createElement('canvas');
    const say = (k) => { if (status.dataset.k !== k) { status.dataset.k = k; status.textContent = T.t(k); } };
    async function loop() {
      if (!on) return;
      if (video.readyState >= 2) {
        O.toCanvas(video, video.videoWidth, video.videoHeight, 1400, canvas);
        let r;
        try { r = O.read(canvas, { quick: ++tick % 3 !== 0 }); } catch (e) { r = { error: 'marks' }; }
        if (r.sheet && !r.error) {
          const sig = E.sheetPayload(r.sheet) + (r.picks || []).map((x) => x.pick);
          seen = sig === last ? seen + 1 : 1; last = sig; // do not trust one shaky frame: require two identical reads in a row
          say('cam_hold');
          if (seen >= 2) { box.classList.add('hit'); setTimeout(() => box.classList.remove('hit'), 500); if (!onread(r)) return stop(); }
        } else say(r.error === 'code' ? 'cam_closer' : 'cam_all');
      }
      setTimeout(loop, 60);
    }
    function stop() { on = false; if (stream) stream.getTracks().forEach((t) => t.stop()); }
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('none');
        [stream] = await Promise.all([navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }), O.ready()]);
        if (!on) return stop();
        video.srcObject = stream; await video.play(); say('cam_all'); loop();
      } catch (e) { stop(); say(e.name === 'NotAllowedError' ? 'cam_denied' : e.name === 'NotFoundError' || e.message === 'none' ? 'cam_none' : 'cam_fail'); if (o && o.fail) o.fail(); }
    })();
    return { el: box, stop };
  }
  async function readFile(file) {
    await O.ready();
    const bmp = await createImageBitmap(file);
    let r = null;
    for (const max of [1600, 2400, 1000]) { r = O.read(O.toCanvas(bmp, bmp.width, bmp.height, max)); if (r.sheet && !r.error) break; }
    return r;
  }

  /** Shows the marks that were read; every row can be corrected by hand. */
  function marksTable(qs, picks, changed) {
    return h('div.omr-rows', qs.map((q, i) => {
      const row = h('div.omr-row' + (picks[i].sure ? '' : '.unsure'), { role: 'group', 'aria-label': T.t('q_of', { n: i + 1, t: qs.length }) }, h('b', String(i + 1)));
      const draw = () => [...row.querySelectorAll('button')].forEach((b, k) => { b.setAttribute('aria-pressed', picks[i].pick === k); });
      E.LETTERS.forEach((l, k) => row.append(h('button', { type: 'button', onclick: () => { picks[i] = { pick: picks[i].pick === k ? null : k, sure: true }; row.classList.remove('unsure'); note.textContent = ''; draw(); changed(); } }, l)));
      const note = h('small', picks[i].sure ? '' : T.t(picks[i].pick === -1 ? 'multi' : 'look_again'));
      row.append(note); draw();
      return row;
    }));
  }
  const nameOf = (sheet) => { const c = root.ClassStore && root.ClassStore.studentOf(sheet); return c ? c.name : sheet.student ? T.t('class_no') + ' ' + sheet.student : ''; };
  /** Saves the result: to the class book for a class sheet, otherwise to the report card */
  function finish(sheet, responses, extra) {
    const questions = E.questionsOf(sheet), result = E.grade(questions, responses);
    if (extra) extra(result);
    const t = { cfg: sheet.cfg, sheet, questions, responses, result, elapsed: 0, fresh: [], name: nameOf(sheet) };
    if (sheet.student && root.ClassStore) root.ClassStore.record(sheet, result); else t.fresh = P.add(sheet.cfg, result, 0, false);
    if (root.Sound) root.Sound.play('done');
    root.App.go('results', t, true);
  }
  Pages.confirm = function (r) {
    const qs = E.questionsOf(r.sheet), picks = r.picks, info = h('p.hint');
    const count = () => { const n = picks.filter((x) => !x.sure).length; info.textContent = n ? T.t('scan_unsure', { n }) : T.t('scan_ok'); };
    count();
    return h('div', h('section.card', h('h1', nameOf(r.sheet) || T.t('scan_title')), h('p.hint', E.sheetLabel(r.sheet)), info, marksTable(qs, picks, count)),
      h('div.go', h('button.primary.huge', { type: 'button', html: icon('check') + T.t('scan_grade'), onclick: () => finish(r.sheet, picks.map((x) => x.pick)) }), h('button.huge', { type: 'button', html: icon('camera') + T.t('scan_again'), onclick: () => root.App.go('check') })));
  };
  /** Classic sheet: tap the wrong ones and optionally type the child's answer */
  Pages.manual = function (r) {
    const qs = E.questionsOf(r.sheet), wrong = qs.map(() => false), given = qs.map(() => null), sum = h('b');
    const count = () => { sum.textContent = T.t('score', { r: wrong.filter((x) => !x).length, t: qs.length }); };
    count();
    const rows = qs.map((q, i) => {
      const slot = h('div.given', { hidden: true }), can = !q.options && !['setclock', 'paint'].includes(E.SKILL[q.skill].input);
      const btn = h('button.verdict', { type: 'button', 'aria-pressed': false, onclick: () => {
        wrong[i] = !wrong[i]; btn.setAttribute('aria-pressed', wrong[i]); btn.innerHTML = icon(wrong[i] ? 'x' : 'check') + T.t(wrong[i] ? 'wrong' : 'right');
        slot.hidden = !wrong[i] || !can;
        if (!slot.hidden && !slot.children.length) slot.append(h('span', T.t('given_h')), A.field(q, { value: null, change: (v) => { given[i] = v; }, done() {} }).el);
        count();
      }, html: icon('check') + T.t('right') });
      return h('div.man-row', h('b', q.n + '.'), h('div.man-q', { html: `${q.op || q.base ? '' : V.prompt(q)} ${['clock_set', 'frac_paint'].includes(q.prompt) ? '' : V.body(q)}<p>${T.t('correct_answer')}: <b class="good">${q.options ? E.LETTERS[q.correct] + ') ' : ''}${V.html(q, q.answer)}</b></p>` }), btn, slot);
    });
    return h('div', h('section.card', h('h1', nameOf(r.sheet) || T.t('man_title')), h('p.hint', E.sheetLabel(r.sheet)), h('p', T.t('man_h')), rows),
      h('div.go', h('button.primary.huge', { type: 'button', html: icon('check') + T.t('scan_grade'), onclick: () => finish(r.sheet, qs.map((q, i) => (wrong[i] ? given[i] : q.options ? q.correct : q.answer)), (res) => { res.items.forEach((x, i) => { if (wrong[i] && x.blank) x.unknown = true; }); }) })), h('p.center-t', sum));
  };
  function opened(r) { root.App.go(r.classic || r.sheet.cfg.type === 'open' ? 'manual' : 'confirm', r); }

  Pages.check = function () {
    let cam = null;
    const area = h('div'), code = h('input', { 'aria-label': T.t('sheet_code'), placeholder: 'E8R0-09ZZ-…', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
      if (!file.files[0]) return;
      area.replaceChildren(h('p.busy', { role: 'status' }, T.t('cam_load')));
      let r; try { r = await readFile(file.files[0]); } catch (e) { r = { error: 'file' }; }
      file.value = '';
      if (r.sheet && !r.error) return opened(r);
      area.replaceChildren(h('div.banner', { role: 'alert' }, h('p', T.t(r.error === 'file' ? 'photo_bad' : 'photo_fail'))));
    } });
    const pic = `samples/form-${T.lang}.jpg`;
    const trySample = async () => { area.replaceChildren(h('p.busy', { role: 'status' }, T.t('cam_load'))); try { const r = await readFile(await (await fetch(pic)).blob()); if (r.sheet && !r.error) return opened(r); } catch (e) { /* shown below */ } area.replaceChildren(h('div.banner', { role: 'alert' }, h('p', T.t('photo_bad')))); };
    const sample = location.protocol === 'file:' ? null : h('section.card.sample', h('img', { src: pic, alt: T.t('sample_alt'), loading: 'lazy' }), h('div', h('h2', T.t('sample_t')), h('p.hint', T.t('sample_h')), h('div.row', h('button', { type: 'button', html: icon('scan') + T.t('sample_go'), onclick: trySample }), h('a', { href: pic, target: '_blank', rel: 'noopener' }, T.t('sample_open')))));
    const byCode = () => { const s = E.parseSheet(code.value); if (!s) { toast(T.t('bad_code')); code.focus(); return; } opened(s.cfg.type === 'mc' ? { sheet: s, picks: E.questionsOf(s).map(() => ({ pick: null, sure: true })) } : { sheet: s, classic: true }); };
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') byCode(); });
    const el = h('div', h('div.hero', h('h1', T.t('check_title')), h('p', T.t('check_h'))),
      h('div.go.first', h('button.primary.huge', { type: 'button', html: icon('camera') + T.t('check_cam'), onclick: () => { if (cam) cam.stop(); cam = camera((r) => { opened(r); return false; }); area.replaceChildren(cam.el); cam.el.scrollIntoView({ block: 'nearest' }); } }), h('button.huge', { type: 'button', html: icon('scan') + T.t('check_photo'), onclick: () => file.click() }), file),
      area, sample,
      h('section.card', h('h2', T.t('check_code')), h('p.hint', T.t('check_code_h')), h('div.row', code, h('button', { type: 'button', onclick: byCode }, T.t('open')))),
      root.Pages.serial ? h('section.card', h('h2', T.t('serial_title')), h('p.hint', T.t('serial_h')), h('button', { type: 'button', html: icon('people') + T.t('serial_go'), onclick: () => root.App.go('serial') })) : null);
    el.leave = () => { if (cam) cam.stop(); };
    return el;
  };
  root.Check = { camera, readFile, marksTable, nameOf };
})(self);

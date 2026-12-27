/* Reading aloud and answering by voice (the browser's Web Speech API) */
(function (root) {
  'use strict';
  const T = root.I18n, V = root.View, E = root.Engine, W = root.Words, S = root.Store, { h, icon, toast, dialog } = root.U, Pages = root.Pages;
  const synth = root.speechSynthesis, Rec = () => root.SpeechRecognition || root.webkitSpeechRecognition, code = () => (T.lang === 'tr' ? 'tr-TR' : 'en-US');
  let rec = null;
  function voice() { const all = synth.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(T.lang)); return all.find((v) => /natural|google|online|premium|enhanced/i.test(v.name)) || all[0] || null; }
  if (synth) synth.getVoices(); // some browsers load voices late
  function say(text, done) {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/−/g, T.lang === 'tr' ? ' eksi ' : ' minus ').replace(/['’]/g, "'")); u.lang = code(); u.rate = 0.88;
    const v = voice(); if (v) u.voice = v; else if (synth.getVoices().length) toast(T.t('voice_none'));
    if (done) u.onend = done;
    synth.speak(u);
  }
  function stop() { if (synth) synth.cancel(); if (rec) { rec.onend = null; rec.abort(); rec = null; } document.querySelectorAll('.tool.hearing').forEach((b) => b.classList.remove('hearing')); }
  /** Can speech be processed on the device? If not, the browser may send audio to its own server, so ask first. */
  async function local() { try { return Rec().available && (await Rec().available({ langs: [code()], processLocally: true })) === 'available'; } catch (e) { return false; } }
  async function allowed() {
    const onDevice = await local();
    if (onDevice || S.data.a11y.mic) return { onDevice };
    const ok = await dialog(T.t('mic_title'), h('p', T.t('mic_ask')), [{ label: T.t('cancel'), value: false }, { label: T.t('mic_ok'), value: true, main: true }]);
    if (!ok) return null;
    S.data.a11y.mic = true; S.save(); return { onDevice };
  }
  /** Puts a spoken answer into the inputs. Returns true if it was understood */
  function accept(alts, q, ans) {
    const lang = T.lang;
    for (const a of alts) {
      const c = W.command(a, lang); if (c) { const nav = [...document.querySelectorAll('.solve-nav button')]; if (c === 'repeat') say(V.speech(q)); else if (c === 'next') nav[1].click(); else nav[0].click(); return true; }
      if (q.options) {
        const chosen = document.querySelector('.opt.on');
        if (q.second && chosen) { const v = W.parse(a, q.second.kind, lang); if (v !== null) { ans.put(v); return true; } }
        const i = W.option(a, q.options.map((o) => V.text(q, o.v)), lang); if (i !== null) { ans.choose(i); return true; }
        const v = W.parse(a, q.kind, lang), k = v === null ? -1 : q.options.findIndex((o) => E.valueKey(q.kind, o.v) === E.valueKey(q.kind, v)); if (k >= 0) { ans.choose(k); return true; }
      } else { const v = q.kind === 'text' ? null : W.parse(a, q.kind, lang); if (v !== null && E.validValue(q.kind, v)) { ans.put(v); return true; } }
    }
    return false;
  }
  async function hear(q, ans, btn) {
    if (btn.classList.contains('hearing')) return stop();
    const how = await allowed(); if (!how) return;
    stop(); rec = new (Rec())(); rec.lang = code(); rec.maxAlternatives = 5; rec.interimResults = false; if (how.onDevice) rec.processLocally = true;
    btn.classList.add('hearing'); toast(T.t(q.options ? 'mic_say_opt' : 'mic_say'));
    rec.onresult = (e) => { const alts = [...e.results[0]].map((x) => x.transcript); if (!accept(alts, q, ans)) toast(T.t('mic_miss', { t: alts[0] })); else toast(`“${alts[0]}”`); };
    rec.onerror = (e) => toast(T.t(e.error === 'not-allowed' ? 'mic_denied' : e.error === 'network' ? 'mic_net' : 'mic_quiet'));
    rec.onend = () => { btn.classList.remove('hearing'); rec = null; };
    rec.start();
  }
  /** The page opened by the listening QR code on paper */
  Pages.listen = function ({ sheet, n }) {
    const qs = E.questionsOf(sheet), box = h('section.card.listen');
    const show = (i) => { n = i; stop(); const q = qs[i - 1]; box.replaceChildren(h('h1', T.t('q_of', { n: i, t: qs.length })), synth ? h('button.primary.huge', { type: 'button', html: icon('sound') + T.t('listen'), onclick: () => say(V.speech(q)) }) : h('p', T.t('voice_none')), h('div.prompt', { html: V.prompt(q, { paper: true }) }), h('div.qfig', { html: V.body(q, { paper: true }) }), q.options ? h('ol.lopts', q.options.map((o, k) => h('li', h('b', E.LETTERS[k] + ') '), h('span', { html: V.optionHtml(q, o.v) })))) : null); [...dots.children].forEach((b, k) => b.setAttribute('aria-current', k + 1 === i)); };
    const dots = h('div.dots', qs.map((q, i) => h('button', { type: 'button', 'aria-label': T.t('q_of', { n: i + 1, t: qs.length }), onclick: () => { show(i + 1); say(V.speech(q)); } }, String(i + 1))));
    show(n); const el = h('div', box, h('h2', T.t('listen_all')), dots); el.leave = stop; return el;
  };
  root.LinkHandlers = root.LinkHandlers || {};
  root.LinkHandlers.listen = (val, open) => { const i = val.lastIndexOf('.'), sheet = E.parseSheet(val.slice(0, i)), n = Number(val.slice(i + 1)); if (sheet && n >= 1 && n <= E.totalOf(sheet.cfg)) open('listen', { sheet, n }); else { open('home'); toast(T.t('bad_code')); } };
  root.Voice = { canSpeak: () => Boolean(synth), canHear: () => Boolean(Rec()), say, stop, hear, accept };
})(self);

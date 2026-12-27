/* Short, soft sounds (no audio files; the browser generates them) */
(function (root) {
  'use strict';
  let ctx = null;
  const TUNES = { ok: [[660, 0, 0.09], [880, 0.09, 0.14]], bad: [[300, 0, 0.16]], done: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.22]], scan: [[1180, 0, 0.09]] };
  root.Sound = {
    play(name, force) {
      if (!force && !root.Store.data.a11y.snd) return;
      try {
        ctx = ctx || new (root.AudioContext || root.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        TUNES[name].forEach(([f, at, len]) => {
          const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
          o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + len);
          o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
        });
      } catch (e) { /* no audio: carry on silently */ }
      if (name === 'scan' && navigator.vibrate) navigator.vibrate(60);
    }
  };
})(self);

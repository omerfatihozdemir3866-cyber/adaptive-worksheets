/* Telling time. Value: minutes 0–719 on a 12-hour dial. */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const make = (minutes) => (r) => { const answer = E.clock(r.int(1, 12), r.pick(minutes)); return { answer, prompt: 'clock', figure: { type: 'clock', t: answer } }; };
  function mistakes({ answer }) {
    const { h, m } = E.clockParts(answer), c = E.clock;
    const out = [[c(m / 5 || 12, (h % 12) * 5), 'hands_swapped']];
    if (m === 0) return out.concat([[c(h + 1, 0), 'hour_near'], [c(h, 30), 'minute_misread'], [c(h - 1, 0), 'hour_near']]);
    if (m >= 30) out.push([c(h + 1, m), 'hour_near']);
    if (m === 15 || m === 45) out.push([c(h, 60 - m), 'quarter_mix']);
    out.push([c(h, m / 5), 'minute_literal'], [c(h, 60 - m), 'minute_misread'], [c(h - 1, m), 'hour_near']);
    return out;
  }
  const s = (grades, tr, en, minutes) => ({ kind: 'clock', grades, name: { tr, en }, make: make(minutes), mistakes });
  E.register({
    id: 'clk', name: { tr: 'Saat okuma', en: 'Telling time' },
    skills: {
      clk_h: s([1, 2, 3, 4], 'Tam saatler', 'O’clock', [0]),
      clk_half: s([1, 2, 3, 4], 'Buçuklu saatler', 'Half past', [30]),
      clk_qp: s([2, 3, 4], 'Çeyrek geçe', 'Quarter past', [15]),
      clk_qt: s([2, 3, 4], 'Çeyrek kala', 'Quarter to', [45]),
      clk_5: s([3, 4], 'Beşer dakikalık saatler', 'Five-minute steps', [5, 10, 20, 25, 35, 40, 50, 55]),
      clk_set: {
        kind: 'clock', grades: [2, 3, 4], name: { tr: 'Saati ayarlama', en: 'Setting the clock' }, mistakes, input: 'setclock', optionFigure: 'clock',
        make(r, g, d) { const answer = E.clock(r.int(1, 12), r.pick(d === 1 ? [0, 30] : d === 2 ? [0, 15, 30, 45] : [5, 10, 15, 20, 25, 35, 40, 45, 50, 55])); return { answer, key: 'set' + answer, prompt: 'clock_set' }; }
      }
    }
  });
});

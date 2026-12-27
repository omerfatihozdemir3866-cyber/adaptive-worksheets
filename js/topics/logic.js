/* Logic: balance scale, patterns, picture puzzle */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const TOP = { 1: [6, 9, 12], 2: [12, 20, 40], 3: [30, 60, 120], 4: [60, 200, 500] };
  const EMOJI = [['🍎', '🍌', '🍇'], ['🐶', '🐱', '🐰'], ['⚽', '🏀', '🎈'], ['🚗', '🚲', '🚀'], ['⭐', '🌙', '🌞'], ['🍓', '🍋', '🍒'], ['🐟', '🐢', '🦋']];
  E.register({
    id: 'log', name: { tr: 'Mantık ve örüntü', en: 'Logic and patterns' },
    skills: {
      log_bal: {
        kind: 'int', grades: [1, 2, 3, 4], name: { tr: 'Terazi dengeleme', en: 'Balancing the scale' },
        make(r, g, d) {
          const top = TOP[g][d - 1], a = r.int(2, top), b = r.int(2, top), c = r.until(() => r.int(1, a + b - 1), (x) => x !== a && x !== b);
          return { answer: a + b - c, key: `bal${a},${b},${c}`, prompt: 'balance', figure: { type: 'balance', left: [a, b], right: [c, null] } };
        },
        mistakes({ figure: { left: [a, b], right: [c] } }) { return [[a + b, 'balance_total'], [a + b + c, 'balance_total'], [Math.abs(a - c), 'balance_part'], [Math.abs(b - c), 'balance_part']]; }
      },
      log_pat: {
        kind: 'int', grades: [1, 2, 3, 4], name: { tr: 'Sayı örüntüleri', en: 'Number patterns' },
        make(r, g, d) {
          const len = 5, kind = r.pick(g >= 3 && d >= 2 ? ['up', 'down', 'double'] : ['up', 'down']);
          const step = r.int(g === 1 ? 1 : 2, [3, 5, 10, 25][g - 1] + (d - 1) * g), seq = [];
          if (kind === 'double') { const s = r.int(1, 6); for (let i = 0; i < len; i++) seq.push(s * 2 ** i); }
          else { const lo = r.int(1, TOP[g][d - 1]); for (let i = 0; i < len; i++) seq.push(lo + step * (kind === 'up' ? i : len - 1 - i)); }
          const hole = r.int(2, len - 1), answer = seq[hole];
          return { answer, key: 'pat' + seq + '|' + hole, prompt: 'pattern', figure: { type: 'pattern', seq: seq.map((x, i) => (i === hole ? null : x)) }, rule: kind, stepBy: step };
        },
        mistakes({ figure: { seq }, answer, rule, stepBy }) {
          const i = seq.indexOf(null), prev = seq[i - 1];
          return [[prev + 1, 'pattern_count'], [prev - 1, 'pattern_count'], rule === 'double' ? [prev + (prev - seq[i - 2]), 'pattern_rule'] : [2 * prev - answer, 'pattern_dir'], [answer + 1, 'count_slip'], [answer + (stepBy > 1 ? stepBy : 2), 'pattern_skip']];
        }
      },
      log_emo: {
        kind: 'int', grades: [1, 2, 3, 4], name: { tr: 'Resimli şifre', en: 'Picture puzzle' },
        make(r, g, d) {
          const top = [5, 9, 15, 25][g - 1], [x, y, z] = r.shuffle(r.pick(EMOJI)), a = r.int(1, top), b = r.until(() => r.int(1, top), (v) => v !== a);
          const rows = [{ items: [x, x], sum: 2 * a }, { items: [x, y], sum: a + b }];
          if (d === 1) return { answer: b, key: `emo${a},${b}`, prompt: 'emoji', ask: y, figure: { type: 'emoji', rows, ask: y } };
          const c = r.until(() => r.int(1, top), (v) => v !== b);
          rows.push({ items: [y, z], sum: b + c });
          return { answer: c, key: `emo${a},${b},${c}`, prompt: 'emoji', ask: z, figure: { type: 'emoji', rows, ask: z } };
        },
        mistakes({ figure: { rows } }) { const l = rows[rows.length - 1].sum, f = rows[0].sum; return [[l, 'emoji_sum'], [f / 2, 'emoji_other'], [Math.abs(l - f), 'emoji_half'], [f, 'emoji_half']]; }
      }
    }
  });
});

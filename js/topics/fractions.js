/* Fractions. Value: a "numerator/denominator" string; 2/4 and 1/2 count as equal. */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const DENS = { 2: [[2, 4], [2, 3, 4], [2, 3, 4, 6]], 3: [[2, 3, 4], [3, 4, 5, 6], [5, 6, 7, 8]], 4: [[3, 4, 5, 6], [5, 6, 7, 8], [7, 8, 9, 10]] };
  E.register({
    id: 'frc', name: { tr: 'Kesirler', en: 'Fractions' },
    skills: {
      frc_name: {
        kind: 'frac', grades: [2, 3, 4], name: { tr: 'Boyalı kesri okuma', en: 'Reading a shaded fraction' },
        make(r, g, d) {
          const den = r.pick(DENS[g] ? DENS[g][d - 1] : [2, 4]), n = r.int(1, den - 1), shape = r.pick(['pie', 'bar']);
          return { answer: `${n}/${den}`, key: `${shape}${n}/${den}`, prompt: 'frac_shaded', figure: { type: shape, n, d: den } };
        },
        mistakes({ figure: { n, d } }) { return [[`${n}/${d - n}`, 'part_to_part'], [`${d - n}/${d}`, 'unshaded'], [`${d}/${n}`, 'frac_flipped']]; }
      },
      frc_paint: {
        kind: 'frac', grades: [2, 3, 4], name: { tr: 'Kesri boyama', en: 'Shading a fraction' }, input: 'paint', optionFigure: 'pie',
        make(r, g, d) {
          const den = r.pick(DENS[g][d - 1]), n = r.int(1, den - 1);
          return { answer: `${n}/${den}`, key: `paint${n}/${den}`, prompt: 'frac_paint', figure: { type: r.pick(['pie', 'bar']), n: 0, d: den } };
        },
        mistakes({ answer }) { const [n, d] = E.fracParts(answer); return [[`${d - n}/${d}`, 'unshaded'], [`1/${d}`, 'frac_numerator_missed'], [`1/${n + 1}`, 'part_to_part']]; },
        validOption(v) { const [n, d] = E.fracParts(v); return n < d && d <= 12; }
      },
      frc_of: {
        kind: 'int', grades: [3, 4], name: { tr: 'Bir çokluğun kesri', en: 'Fraction of an amount' },
        make(r, g, d) {
          const den = r.pick(d === 1 ? [2, 3, 4] : d === 2 ? [3, 4, 5, 6] : [5, 6, 7, 8, 9]), n = d === 1 ? 1 : r.int(1, den - 1), k = r.int(2, d === 3 ? 10 : 6);
          return { answer: k * n, key: `of${n}/${den}/${den * k}`, frac: `${n}/${den}`, whole: den * k, expr: 'frac_of' };
        },
        mistakes({ frac, whole }) { const [n, d] = E.fracParts(frac); return [[whole / d, 'frac_numerator_missed'], [whole - whole / d * n, 'unshaded'], [Math.max(0, whole - d), 'wrong_op'], [whole * n, 'frac_not_divided']]; }
      },
      frc_add: {
        kind: 'frac', grades: [4], name: { tr: 'Paydası eşit kesirleri toplama', en: 'Adding like fractions' },
        make(r, g, d) {
          const den = r.pick(d === 1 ? [3, 4, 5] : d === 2 ? [5, 6, 7, 8] : [7, 8, 9, 10]), a = r.int(1, den - 2), b = r.int(1, den - 1 - a);
          return { answer: `${a + b}/${den}`, key: `fa${Math.min(a, b)},${Math.max(a, b)}/${den}`, fracs: [`${a}/${den}`, `${b}/${den}`], expr: 'frac_add' };
        },
        mistakes({ fracs }) { const [a, d] = E.fracParts(fracs[0]), [b] = E.fracParts(fracs[1]); return [[`${a + b}/${2 * d}`, 'dens_added'], [`${Math.abs(a - b)}/${d}`, 'wrong_op'], [`${a * b}/${d}`, 'wrong_op']]; }
      }
    }
  });
});

/* Decimals. The value is a whole number of hundredths: 1.25 → 125 */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const amount = (r, d) => (d === 1 ? 10 * r.int(1, 9) + 100 * r.int(0, 2) : d === 2 ? 10 * r.int(11, 99) : r.int(101, 999));
  E.register({
    id: 'dec', name: { tr: 'Ondalık sayılar', en: 'Decimals' },
    skills: {
      dec_frac: {
        kind: 'dec', grades: [4], name: { tr: 'Kesri ondalık yazma', en: 'Fraction to decimal' },
        make(r, g, d) {
          const den = d === 1 ? 10 : r.pick([10, 100]), n = den === 10 ? r.int(1, 9) : r.int(d === 2 ? 11 : 1, 99);
          return { answer: n * (100 / den), key: `${n}/${den}`, frac: `${n}/${den}`, expr: 'frac_eq', step: den === 10 ? 10 : 1 };
        },
        mistakes({ frac }) { const [n, d] = E.fracParts(frac); return d === 10 ? [[n, 'dec_place'], [n * 100, 'dec_place'], [n * 100 + 10, 'dec_frac_literal']] : [[n * 10, 'dec_place'], [n * 100, 'dec_place'], [n * 100 + 10, 'dec_frac_literal']]; }
      },
      dec_add: {
        kind: 'dec', grades: [4], name: { tr: 'Ondalık toplama', en: 'Adding decimals' },
        make(r, g, d) { const nums = [amount(r, d), amount(r, d)]; return { op: '+', nums, dec: true, answer: nums[0] + nums[1], step: d === 3 ? 1 : 10 }; },
        mistakes({ nums: [a, b] }) {
          const w = (x) => Math.floor(x / 100), f = (x) => x % 100, tenths = a % 10 === 0 && b % 10 === 0, out = [];
          out.push([(w(a) + w(b)) * 100 + ((f(a) + f(b)) % 100), 'carry_forgot']);
          if (tenths && f(a) + f(b) >= 100) out.push([(w(a) + w(b)) * 100 + (f(a) + f(b)) / 10, 'dec_carry_after']); // 1.5 + 0.7 → 1.12
          return out.concat([[Math.abs(a - b), 'wrong_op'], [(a + b) * 10, 'dec_place']]);
        }
      },
      dec_sub: {
        kind: 'dec', grades: [4], name: { tr: 'Ondalık çıkarma', en: 'Subtracting decimals' },
        make(r, g, d) { const nums = r.until(() => [amount(r, d), amount(r, d)], ([a, b]) => a > b); return { op: '-', nums, dec: true, answer: nums[0] - nums[1], step: d === 3 ? 1 : 10 }; },
        mistakes({ nums: [a, b] }) {
          const flip = Number(String(a).padStart(3, '0').split('').map((c, i) => Math.abs(c - String(b).padStart(3, '0')[i])).join(''));
          return [[flip, 'borrow_flip'], [a - b + 100, 'borrow_keep'], [a + b, 'wrong_op'], [(a - b) * 10, 'dec_place']];
        }
      }
    }
  });
});

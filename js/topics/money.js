/* Money. The value is a whole number of cents: $12.50 → 1250.
 * To add a currency: append it to Engine.CURRENCIES, to SETS below and to SYMBOL and COIN in js/view.js. */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const SETS = {
    TRY: { low: [100, 500, 1000, 2000], whole: [100, 500, 1000, 2000, 5000, 10000], small: [25, 50], notes: [1000, 2000, 5000, 10000, 20000] },
    USD: { low: [100, 500, 1000, 2000], whole: [100, 500, 1000, 2000, 5000], small: [5, 10, 25], notes: [500, 1000, 2000, 5000, 10000] },
    EUR: { low: [100, 200, 500, 1000], whole: [100, 200, 500, 1000, 2000, 5000], small: [10, 20, 50], notes: [500, 1000, 2000, 5000, 10000] },
    GBP: { low: [100, 200, 500, 1000], whole: [100, 200, 500, 1000, 2000], small: [10, 20, 50], notes: [500, 1000, 2000, 5000] }
  };
  E.register({
    id: 'mon', name: { tr: 'Paralar', en: 'Money' },
    skills: {
      mon_count: {
        kind: 'money', grades: [1, 2, 3, 4], name: { tr: 'Para sayma', en: 'Counting money' },
        make(r, g, d, cur) {
          const s = SETS[cur], cents = g >= 3 && d >= 2, k = r.int(2, g === 1 ? 2 + d : 3 + d), items = [];
          for (let i = 0; i < k; i++) items.push(r.pick(cents && i < 2 ? s.small : g === 1 ? s.low : s.whole));
          items.sort((a, b) => b - a);
          const answer = items.reduce((a, b) => a + b);
          return { answer, key: 'c' + items, prompt: 'money_count', figure: { type: 'money', items, cur }, cur, step: cents ? s.small[0] : 100 };
        },
        mistakes({ answer, figure: { items } }) {
          const last = items[items.length - 1], small = items.filter((x) => x < 100).reduce((a, b) => a + b, 0), out = [[answer - last, 'coin_missed']];
          if (small) out.push([answer - small, 'coin_missed'], [answer - small + small * 100, 'coin_as_whole']);
          return out.concat([[answer - items[0], 'coin_missed'], [answer + last, 'coin_twice']]);
        }
      },
      mon_change: {
        kind: 'money', grades: [2, 3, 4], name: { tr: 'Para üstü bulma', en: 'Making change' },
        make(r, g, d, cur) {
          const s = SETS[cur], paid = r.pick(s.notes.slice(0, d + 2)), unit = g >= 3 && d >= 2 ? s.small[s.small.length - 1] : 100;
          const price = unit * r.until(() => r.int(1, paid / unit - 1), (x) => (x * unit) % 1000 !== 0);
          return { answer: paid - price, key: `ch${paid}-${price}`, prompt: 'money_change', expr: 'money_change', price, paid, cur, step: unit };
        },
        mistakes({ price, paid, answer }) { return [[answer + 1000, 'borrow_keep'], [paid + price, 'wrong_op'], [price, 'price_copied'], [answer + 100, 'count_slip']]; }
      }
    }
  });
});

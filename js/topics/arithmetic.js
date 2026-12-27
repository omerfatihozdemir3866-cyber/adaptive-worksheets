/* The four operations: addition, subtraction, multiplication, division */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  // [aMin, aMax, bMin, bMax] by grade and level
  const RANGE = {
    1: [[1, 9, 1, 9], [10, 19, 1, 9], [10, 49, 1, 9]],
    2: [[10, 49, 2, 19], [10, 69, 10, 39], [10, 99, 10, 99]],
    3: [[10, 99, 10, 99], [100, 499, 10, 99], [100, 899, 100, 899]],
    4: [[100, 499, 100, 499], [100, 999, 100, 999], [1000, 8999, 100, 8999]]
  };
  const digits = (n) => String(n).split('').reverse().map(Number); // ones first
  const fromDigits = (d) => Number(d.slice().reverse().join(''));
  function carries(nums) {
    const ds = nums.map(digits), len = Math.max(...ds.map((d) => d.length));
    let c = 0;
    for (let i = 0; i < len; i++) { c = Math.floor((ds.reduce((t, d) => t + (d[i] || 0), 0) + c) / 10); if (c) return true; }
    return false;
  }
  function borrows(a, b) { const y = digits(b); return digits(a).some((d, i) => d < (y[i] || 0)); }
  const pair = (r, g, d, ok) => { const [a0, a1, b0, b1] = RANGE[g][d - 1]; return r.until(() => [r.int(a0, a1), r.int(b0, b1)], ok); };
  const plus = (nums) => ({ op: '+', nums, answer: nums.reduce((a, b) => a + b) });
  const minus = (nums) => ({ op: '-', nums, answer: nums[0] - nums[1] });
  const times = (nums) => ({ op: '×', nums, answer: nums[0] * nums[1] });
  const over = (b, q) => ({ op: '÷', nums: [b * q, b], answer: q });

  /* Common mistakes */
  const columns = (nums) => { const ds = nums.map(digits), len = Math.max(...ds.map((d) => d.length)); return Array.from({ length: len }, (_, i) => ds.reduce((t, d) => t + (d[i] || 0), 0)); };
  const addMistakes = ({ nums: n }) => {
    const c = columns(n), out = [[fromDigits(c.map((s) => s % 10)), 'carry_forgot']];
    if (n.length === 3) out.push([n[0] + n[1], 'addend_missed'], [n[1] + n[2], 'addend_missed']);
    out.push([Number(c.slice().reverse().join('')), 'carry_written']); // 27 + 15 → 312
    if (n.length === 2) out.push([Math.abs(n[0] - n[1]), 'wrong_op']);
    return out;
  };
  const byColumn = (a, b, f) => { const y = digits(b); return fromDigits(digits(a).map((d, i) => f(d - (y[i] || 0)))); };
  const subMistakes = ({ nums: [a, b], skill }) => {
    const out = [
      [byColumn(a, b, Math.abs), 'borrow_flip'],               // 42 − 19 → 37
      [byColumn(a, b, (x) => (x + 10) % 10), 'borrow_keep']    // 42 − 19 → 33
    ];
    if (skill === 'sub_0') out.push([byColumn(a, b, (x) => Math.max(0, x)), 'zero_stays']); // 400 − 128 → 300
    out.push([a + b, 'wrong_op']);
    return out;
  };
  const tableMistakes = ({ nums: [a, b] }) => [[a * (b + 1), 'table_neighbor'], [a * (b - 1), 'table_neighbor'], [(a + 1) * b, 'table_neighbor'], [(a - 1) * b, 'table_neighbor'], [a + b, 'wrong_op']];
  const mul2Mistakes = ({ nums: [a, b] }) => {
    const a0 = a % 10, a1 = Math.floor(a / 10), b0 = b % 10, b1 = Math.floor(b / 10);
    const out = b < 10
      ? [[a1 * b * 10 + (a0 * b) % 10, 'carry_forgot'], [Number('' + a1 * b + a0 * b), 'carry_written']]
      : [[a * b0 + a * b1, 'shift_forgot'], [a1 * b1 * 100 + a0 * b0, 'partial_missed']];
    return out.concat([[a * (b - 1), 'table_neighbor'], [a * (b + 1), 'table_neighbor']]);
  };
  const divMistakes = ({ nums: [a, b], answer: q, skill }) => {
    const out = [[q + 1, 'table_neighbor'], [q - 1, 'table_neighbor']].filter(([v]) => v > 0);
    if (skill === 'div_e') out.push([q + 10, 'place_slip'], [q - 10, 'place_slip']);
    return out.filter(([v]) => v > 0).concat([[a - b, 'wrong_op']]);
  };

  const all = [1, 2, 3, 4], mid = [2, 3, 4], up = [3, 4];
  E.register({
    id: 'add', name: { tr: 'Toplama', en: 'Addition' },
    skills: {
      add_nc: { kind: 'int', grades: [1, 2, 3], name: { tr: 'Eldesiz toplama', en: 'Addition without regrouping' }, make: (r, g, d) => plus(pair(r, g, d, (n) => !carries(n))), mistakes: addMistakes },
      add_c: { kind: 'int', grades: all, name: { tr: 'Eldeli toplama', en: 'Addition with regrouping' }, make: (r, g, d) => plus(pair(r, g, d, carries)), mistakes: addMistakes },
      add_3: {
        kind: 'int', grades: mid, name: { tr: 'Üç sayıyı toplama', en: 'Adding three numbers' }, mistakes: addMistakes,
        make(r, g, d) {
          const hi = { 1: [5, 7, 9], 2: [20, 35, 60], 3: [60, 99, 250], 4: [250, 500, 999] }[g][d - 1], lo = { 1: 1, 2: 3, 3: 10, 4: 100 }[g];
          return plus([r.int(lo, hi), r.int(lo, hi), r.int(lo, hi)]);
        }
      }
    }
  });
  E.register({
    id: 'sub', name: { tr: 'Çıkarma', en: 'Subtraction' },
    skills: {
      sub_nb: { kind: 'int', grades: [1, 2, 3], name: { tr: 'Onluk bozmadan çıkarma', en: 'Subtraction without regrouping' }, make: (r, g, d) => minus(pair(r, g, d, ([a, b]) => a > b && !borrows(a, b))), mistakes: subMistakes },
      sub_b: {
        kind: 'int', grades: all, name: { tr: 'Onluk bozarak çıkarma', en: 'Subtraction with regrouping' }, mistakes: subMistakes,
        make(r, g, d) {
          const ok = ([a, b]) => a > b && a % 10 !== 0 && borrows(a, b);
          return minus(g === 1 && d === 1 ? r.until(() => [r.int(11, 18), r.int(2, 9)], ok) : pair(r, g, d, ok));
        }
      },
      sub_0: {
        kind: 'int', grades: mid, name: { tr: 'Sıfırlı sayılardan çıkarma', en: 'Subtracting across zeros' }, mistakes: subMistakes,
        make(r, g, d) {
          let a, lo;
          if (g === 1) { a = 10 * r.int(1, d); lo = 1; }
          else if (g === 2) { a = 10 * r.int(d === 1 ? 2 : 3, d === 3 ? 10 : 9); lo = d === 1 ? 2 : 11; }
          else if (g === 3) { a = d === 1 ? 10 * r.int(11, 40) : d === 2 ? 100 * r.int(2, 9) : 100 * r.int(3, 9) + r.pick([0, r.int(1, 8)]); lo = 12; }
          else { a = d === 1 ? 100 * r.int(2, 9) : d === 2 ? 1000 * r.int(1, 5) : 1000 * r.int(2, 9) + r.pick([0, 10, 100]) * r.int(1, 9); lo = 102; }
          const hi = g === 1 ? Math.min(9, a - 1) : g === 2 && d === 1 ? Math.min(19, a - 1) : a - 1;
          return minus([a, r.until(() => r.int(lo, hi), (b) => b % 10 !== 0 && borrows(a, b))]);
        }
      }
    }
  });
  E.register({
    id: 'mul', name: { tr: 'Çarpma', en: 'Multiplication' },
    skills: {
      mul_t: {
        kind: 'int', grades: mid, name: { tr: 'Çarpım tablosu', en: 'Times tables' }, mistakes: tableMistakes,
        make(r, g, d) {
          const a = d === 1 ? r.pick([1, 2, 3, 4, 5, 10]) : d === 2 ? r.int(2, 9) : r.pick([3, 4, 6, 6, 7, 7, 8, 8, 9, 9]), b = d === 3 ? r.int(3, 10) : r.int(1, 10);
          return times(r.next() < 0.5 ? [a, b] : [b, a]);
        }
      },
      mul_2: { kind: 'int', grades: up, name: { tr: 'İki basamaklı sayılarla çarpma', en: 'Multiplying two-digit numbers' }, mistakes: mul2Mistakes, make: (r, g, d) => times(d === 1 ? [r.int(11, 34), r.int(2, 5)] : [r.int(12, 99), d === 2 ? r.int(3, 9) : r.int(11, 49)]) }
    }
  });
  E.register({
    id: 'div', name: { tr: 'Bölme', en: 'Division' },
    skills: {
      div_t: { kind: 'int', grades: mid, name: { tr: 'Çarpım tablosunun tersi', en: 'Times tables in reverse' }, mistakes: divMistakes, make: (r, g, d) => over(d === 1 ? r.pick([2, 3, 4, 5, 10]) : d === 2 ? r.int(2, 9) : r.pick([4, 6, 6, 7, 7, 8, 8, 9, 9]), d === 3 ? r.int(3, 10) : r.int(1, 10)) },
      div_e: { kind: 'int', grades: up, name: { tr: 'Kalansız bölme', en: 'Dividing with no remainder' }, mistakes: divMistakes, make: (r, g, d) => over(d === 1 ? r.int(2, 5) : r.int(2, 9), d === 1 ? r.int(11, 20) : d === 2 ? r.int(11, 49) : r.int(25, 199)) }
    }
  });
});

/* Perimeter and area */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const MAX = [6, 10, 15];
  const rect = (r, d) => { const w = r.int(3, MAX[d - 1]), h = r.next() < 0.3 ? w : r.int(2, w); return [w, h]; };
  E.register({
    id: 'geo', name: { tr: 'Çevre ve alan', en: 'Perimeter and area' },
    skills: {
      geo_per: {
        kind: 'int', grades: [3, 4], name: { tr: 'Çevre hesaplama', en: 'Perimeter' },
        make(r, g, d) {
          if (r.next() < 0.3) {
            const s = r.until(() => [r.int(3, MAX[d - 1]), r.int(3, MAX[d - 1]), r.int(3, MAX[d - 1])], ([a, b, c]) => a + b > c + 1 && a + c > b + 1 && b + c > a + 1);
            return { answer: s[0] + s[1] + s[2], key: 'tri' + s, prompt: 'perimeter', unit: 'cm', figure: { type: 'tri', sides: s } };
          }
          const [w, h] = rect(r, d);
          return { answer: 2 * (w + h), key: `per${w}x${h}`, prompt: 'perimeter', unit: 'cm', figure: { type: 'rect', w, h } };
        },
        mistakes({ figure: f }) {
          if (f.type === 'tri') { const [a, b, c] = f.sides; return [[a + b, 'side_missed'], [b + c, 'side_missed'], [a + c, 'side_missed']]; }
          return [[f.w + f.h, 'side_missed'], [f.w * f.h, 'area_for_perimeter'], [2 * f.w + f.h, 'side_missed']];
        }
      },
      geo_area: {
        kind: 'int', grades: [4], name: { tr: 'Alan hesaplama', en: 'Area' },
        make(r, g, d) { const [w, h] = rect(r, d); return { answer: w * h, key: `area${w}x${h}`, prompt: 'area', unit: 'cm²', figure: { type: 'rect', w, h, grid: d === 1 } }; },
        mistakes({ figure: { w, h } }) { return [[2 * (w + h), 'perimeter_for_area'], [w + h, 'wrong_op'], [w * (h + 1), 'table_neighbor'], [(w - 1) * h, 'table_neighbor']]; }
      }
    }
  });
});

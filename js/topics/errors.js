/* Find the mistake: a wrongly solved question is shown; first pick the reason, then give the right answer. */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const POOL = {
    '+': ['carry_forgot', 'carry_written', 'wrong_op', 'count_slip'],
    '-': ['borrow_flip', 'borrow_keep', 'wrong_op', 'count_slip', 'carry_written'],
    '×': ['carry_forgot', 'carry_written', 'table_neighbor', 'wrong_op', 'shift_forgot'],
    clock: ['hands_swapped', 'hour_near', 'minute_literal', 'quarter_mix']
  };
  const from = (skills) => (r, g, d, cur) => {
    for (let t = 0; t < 500; t++) {
      const id = r.pick(skills.filter((s) => E.SKILL[s].grades.includes(g))), base = E.SKILL[id].make(r, g, d, cur);
      base.skill = id; base.kind = E.SKILL[id].kind;
      const op = base.op || 'clock', all = E.mistakesOf(base).filter(([v]) => E.validValue(base.kind, v) && v !== base.answer);
      const near = (v) => Math.abs(v - base.answer) <= 2;
      // The wrong answer must be explained by exactly one reason.
      const good = all.filter(([v, w]) => POOL[op].includes(w) && w !== 'count_slip' && all.every(([v2, w2]) => v2 !== v || w2 === w) && !(op !== 'clock' && near(v)));
      if (!good.length) continue;
      const [shown, why] = r.pick(good);
      const others = r.shuffle(POOL[op].filter((w) => w !== why && !all.some(([v, x]) => x === w && v === shown)));
      if (others.length < 3) continue;
      return { answer: why, base, shown, pool: others, prompt: 'find_error', key: 'err' + id + (base.nums || base.answer) + shown, second: { kind: base.kind, answer: base.answer } };
    }
    throw new Error('Hata sorusu üretilemedi');
  };
  const skill = (grades, tr, en, skills) => ({ kind: 'choice', optionText: 'why', grades, name: { tr, en }, make: from(skills) });
  E.register({
    id: 'err', name: { tr: 'Hatayı bul', en: 'Find the mistake' },
    skills: {
      err_op: skill([2, 3, 4], 'İşlemdeki hatayı bulma', 'Mistakes in calculations', ['add_c', 'sub_b', 'mul_2']),
      err_clk: skill([2, 3, 4], 'Saatteki hatayı bulma', 'Mistakes in reading clocks', ['clk_h', 'clk_half', 'clk_qp', 'clk_qt', 'clk_5'])
    }
  });
});

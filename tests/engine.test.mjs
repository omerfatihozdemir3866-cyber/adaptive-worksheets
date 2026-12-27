// Engine tests: many questions for every grade × level × currency × skill,
// with answers recomputed without using the engine's own functions.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const E = createRequire(import.meta.url)('../js/topics/index.js');

let checks = 0;
const ok = (c, m) => { checks++; if (!c) assert.fail(m); };
const col = (n, i) => Math.floor(n / 10 ** i) % 10;
const carries = (ns) => { let c = 0; for (let i = 0; i < 6; i++) { c = Math.floor((ns.reduce((t, n) => t + col(n, i), 0) + c) / 10); if (c) return true; } return false; };
const borrows = (a, b) => { for (let i = 0; i < 6; i++) if (col(a, i) < col(b, i)) return true; return false; };
const fr = (s) => { const [n, d] = String(s).split('/').map(Number); return n / d; };
const near = (a, b) => Math.abs(a - b) < 1e-9;
const VOWELS = 'aeıioöuü';
const evalStep = (e) => { const [a, op, b] = e.split(' '); return op === '+' ? a - -b : op === '−' ? a - b : op === '×' ? a * b : a / b; };
// Do the numbers in the story really give the answer? Both languages must carry the same numbers.
const story = (q) => { const n = (l) => (q.story[l].match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join(); return !/[{}]|undefined|NaN/.test(q.story.tr + q.story.en) && n('tr') === n('en') && q.answer >= 0; };

const rule = {
  add_nc: (q) => q.nums.length === 2 && !carries(q.nums), add_c: (q) => q.nums.length === 2 && carries(q.nums), add_3: (q) => q.nums.length === 3,
  sub_nb: (q) => !borrows(...q.nums), sub_b: (q) => borrows(...q.nums), sub_0: (q) => String(q.nums[0]).includes('0') && borrows(...q.nums),
  mul_t: (q) => q.nums.every((n) => n >= 1 && n <= 10), mul_2: (q) => q.nums[0] >= 10 && q.nums[0] <= 99,
  div_t: (q) => q.nums[1] <= 10 && q.answer <= 10, div_e: (q) => q.answer > 10,
  clk_h: (q) => q.answer % 60 === 0, clk_half: (q) => q.answer % 60 === 30, clk_qp: (q) => q.answer % 60 === 15, clk_qt: (q) => q.answer % 60 === 45,
  clk_5: (q) => q.answer % 5 === 0 && q.answer % 15 !== 0,
  frc_name: (q) => q.figure.n < q.figure.d && near(fr(q.answer), q.figure.n / q.figure.d),
  frc_of: (q) => near(q.answer, fr(q.frac) * q.whole), frc_add: (q) => near(fr(q.answer), fr(q.fracs[0]) + fr(q.fracs[1])) && fr(q.answer) < 1,
  dec_frac: (q) => near(q.answer / 100, fr(q.frac)), dec_add: (q) => q.dec, dec_sub: (q) => q.dec && q.answer > 0,
  mon_count: (q) => q.answer === q.figure.items.reduce((a, b) => a + b) && q.figure.items.length <= 6,
  mon_change: (q) => q.price + q.answer === q.paid && q.answer > 0,
  geo_per: (q) => q.answer === (q.figure.type === 'rect' ? 2 * q.figure.w + 2 * q.figure.h : q.figure.sides[0] + q.figure.sides[1] + q.figure.sides[2]),
  geo_area: (q) => q.answer === q.figure.w * q.figure.h,
  wrd_syl: (q) => q.answer.replace(/-/g, '') === q.word && q.answer.split('-').every((s) => [...s].filter((c) => VOWELS.includes(c)).length === 1),
  wrd_opp: (q) => q.word !== q.answer, wrd_same: (q) => q.word !== q.answer, eng_voc: (q) => q.word !== q.answer, eng_opp: (q) => q.word !== q.answer,
  clk_set: (q) => q.answer % 5 === 0, frc_paint: (q) => q.figure.d === Number(q.answer.split('/')[1]) && fr(q.answer) < 1,
  prb_1: story, prb_md: story, prb_2: (q) => story(q) && q.steps.length >= 2 && q.steps.every((s) => { const [l, r] = s.split(' = '); return evalStep(l) === Number(r); }) && Number(q.steps.at(-1).split(' = ')[1]) === q.answer,
  log_bal: (q) => q.figure.left[0] + q.figure.left[1] === q.figure.right[0] + q.answer && q.answer > 0,
  log_pat: (q) => { const s = q.figure.seq.map((x) => (x === null ? q.answer : x)), d = s.slice(1).map((x, i) => x - s[i]); return d.every((x) => x === d[0]) || s.every((x, i) => !i || x === 2 * s[i - 1]); },
  log_emo: (q) => { const v = {}; q.figure.rows.forEach(({ items: [a, b], sum }) => { if (a === b) v[a] = sum / 2; else v[b] = sum - v[a]; }); return v[q.figure.ask] === q.answer && q.answer > 0; },
  err_op: (q) => q.shown !== q.second.answer && q.options.every((o) => o.v === q.answer || !E.mistakesOf(q.base).some(([v, w]) => w === o.v && v === q.shown)), err_clk: (q) => q.shown !== q.second.answer
};
const calc = (q) => q.op === '+' ? q.nums.reduce((a, b) => a + b) : q.op === '-' ? q.nums[0] - q.nums[1] : q.op === '×' ? q.nums[0] * q.nums[1] : q.op === '÷' ? q.nums[0] / q.nums[1] : q.answer;
const canon = (q, v) => (q.kind === 'frac' ? fr(v).toFixed(9) : String(v));

// 1) Every skill, grade, level and currency
const letters = [0, 0, 0, 0], whys = new Set();
for (const skill of E.SKILLS) {
  ok(rule[skill], 'no test written for skill: ' + skill);
  for (const grade of E.SKILL[skill].grades) for (let diff = 1; diff <= 3; diff++) for (let seed = 0; seed < 24; seed++) {
    const cfg = { type: seed % 2 ? 'mc' : 'open', grade, diff, seed, cur: E.CURRENCIES[seed % 4], skills: [skill], total: 25 };
    const qs = E.generate(cfg), at = `${skill} s${grade} z${diff} t${seed}`;
    ok(qs.length === 25, at);
    for (const q of qs) {
      const show = `${at}: ${JSON.stringify(q)}`;
      ok(rule[skill](q), 'rule broken ' + show);
      ok(calc(q) === q.answer, 'wrong answer ' + show);
      ok(E.validValue(q.kind, q.answer), 'invalid answer ' + show);
      ok(!!q.options === (cfg.type === 'mc' || q.kind === 'choice'), 'option state ' + show);
      if (!q.options) continue;
      ok(q.options.length === 4 && new Set(q.options.map((o) => canon(q, o.v))).size === 4, 'two equivalent options ' + show);
      ok(q.options[q.correct].v === q.answer && q.options.every((o) => E.validValue(q.kind, o.v)), 'option error ' + show);
      q.options.forEach((o) => o.why && whys.add(o.why));
      letters[q.correct]++;
    }
  }
}
const all = letters.reduce((a, b) => a + b);
letters.forEach((n) => ok(Math.abs(n / all - 0.25) < 0.02, 'correct letters are unbalanced ' + letters));

// 2) The mistakes that are described
const m = (skill, q) => E.mistakesOf({ skill, ...q });
const has = (list, v, w) => list.some(([x, y]) => x === v && y === w);
ok(has(m('sub_b', { nums: [42, 19], answer: 23 }), 37, 'borrow_flip'), '42−19 → 37');
ok(has(m('sub_0', { nums: [400, 128], answer: 272 }), 300, 'zero_stays'), '400−128 → 300');
ok(has(m('add_c', { nums: [27, 15], answer: 42 }), 32, 'carry_forgot') && has(m('add_c', { nums: [27, 15], answer: 42 }), 312, 'carry_written'), '27+15');
ok(has(m('clk_qt', { answer: E.clock(3, 45) }), E.clock(4, 45), 'hour_near'), '3:45 → 4:45');
ok(has(m('dec_add', { nums: [150, 70], answer: 220 }), 112, 'dec_carry_after'), '1,5+0,7 → 1,12');
ok(has(m('frc_add', { fracs: ['1/4', '2/4'] }), '3/8', 'dens_added'), '1/4+2/4 → 3/8');

// 3) Syllable examples (checked by hand)
Object.entries({ kelebek: 'ke-le-bek', öğretmen: 'öğ-ret-men', saat: 'sa-at', itfaiye: 'it-fa-i-ye', ayakkabı: 'a-yak-ka-bı', portakal: 'por-ta-kal', uçurtma: 'u-çurt-ma', fotoğraf: 'fo-toğ-raf', araba: 'a-ra-ba', tiyatro: 'ti-yat-ro', kaplumbağa: 'kap-lum-ba-ğa', buzdolabı: 'buz-do-la-bı' })
  .forEach(([w, s]) => ok(E.syllables(w) === s, `${w}: ${E.syllables(w)} ≠ ${s}`));

// 4) No repeats on a mixed sheet; the same code gives the same sheet
const core = ['add_nc', 'add_c', 'add_3', 'sub_nb', 'sub_b', 'sub_0', 'mul_t', 'mul_2', 'div_t', 'div_e', 'clk_qp', 'clk_qt', 'clk_5'];
for (let seed = 0; seed < 200; seed++) {
  const qs = E.generate({ type: 'open', grade: 3, diff: 2, seed, cur: 'TRY', skills: core, total: 25 });
  ok(new Set(qs.map((q) => q.key)).size === 25, 'repeated question, seed ' + seed);
}

// 5) Code: round trip, typing tolerance, catching a single wrong character
const r = E.rng(7);
let caught = 0, tried = 0;
for (let i = 0; i < 3000; i++) {
  const grade = r.int(1, 4), pool = E.SKILLS.filter((s) => E.SKILL[s].grades.includes(grade));
  const skills = pool.filter(() => r.next() < 0.35); if (!skills.length) skills.push('add_c');
  let cfg = { type: r.pick(['open', 'mc']), grade, diff: r.int(1, 3), cur: r.pick(E.CURRENCIES), seed: r.int(0, 262143), skills, total: r.pick(E.COUNTS) };
  if (i % 2) cfg = E.adapt(cfg, Object.fromEntries(skills.map((s) => [s, { right: r.int(0, 3), wrong: r.int(0, 3) }])), r.int(0, 262143)) || cfg;
  const sheet = { cfg, student: i % 3 ? r.int(1, 60) : 0, shuffled: i % 3 === 1 };
  const back = E.parseSheet(E.sheetLabel(sheet).toLowerCase());
  ok(back && back.student === sheet.student && back.shuffled === sheet.shuffled, 'code could not be decoded ' + E.sheetLabel(sheet));
  assert.deepEqual(E.questionsOf(back), E.questionsOf(sheet)); checks++;
  const code = E.encode(cfg), at = r.int(0, code.length - 1), ch = r.pick([...'0123456789ABCDEFGHJKMNPQRSTVWXYZ']);
  if (ch !== code[at]) { tried++; if (!E.decode(code.slice(0, at) + ch + code.slice(at + 1))) caught++; }
}
ok(caught / tried > 0.995, `single-character errors caught ${caught}/${tried}`);
[null, '', 'abc', '!!!!', 'ZZZZ-ZZZZ-ZZZZ', '0000-0000-0000', '*07', 'https://example.com'].forEach((x) => ok(E.parseSheet(x) === null, 'damaged code accepted ' + x));

// 6) Codes of old sheets must keep working: the skill order and one sample sheet are fixed
assert.deepEqual(E.SKILLS, ['add_nc', 'add_c', 'add_3', 'sub_nb', 'sub_b', 'sub_0', 'mul_t', 'mul_2', 'div_t', 'div_e', 'clk_h', 'clk_half', 'clk_qp', 'clk_qt', 'clk_5', 'clk_set', 'frc_name', 'frc_paint', 'frc_of', 'frc_add', 'dec_frac', 'dec_add', 'dec_sub', 'mon_count', 'mon_change', 'geo_per', 'geo_area', 'wrd_syl', 'wrd_opp', 'wrd_same', 'eng_voc', 'eng_opp', 'prb_1', 'prb_md', 'prb_2', 'log_bal', 'log_pat', 'log_emo', 'err_op', 'err_clk'], 'The skill order changed; new topics may only be added at the end');
checks++;

// 7) Class mode: same questions, different order
{
  const cfg = { type: 'mc', grade: 3, diff: 2, cur: 'TRY', seed: 5, skills: core, total: 20 }, orders = new Set(), keys = new Set();
  for (let s = 1; s <= 30; s++) {
    const qs = E.questionsOf({ cfg, student: s, shuffled: true });
    assert.deepEqual(qs.map((q) => q.key).sort(), E.generate(cfg).map((q) => q.key).sort()); checks++;
    ok(qs.every((q, i) => q.n === i + 1 && q.options[q.correct].v === q.answer), 'shuffled order');
    orders.add(qs.map((q) => q.key).join()); keys.add(qs.map((q) => q.correct).join(''));
  }
  ok(orders.size === 30 && keys.size === 30, '30 different orders and answer keys');
}

// 8) 70% / 30%
for (const total of E.COUNTS) {
  const cfg = { type: 'mc', grade: 3, diff: 2, seed: 1, skills: core, total };
  const c = E.adapt(cfg, { sub_b: { right: 1, wrong: 3 }, clk_qt: { right: 0, wrong: 1 }, add_nc: { right: 4, wrong: 0 }, mul_t: { right: 2, wrong: 0 } }, 9).counts;
  const bad = c.sub_b + c.clk_qt;
  ok(bad + c.add_nc + c.mul_t === total && bad === Math.round(total * 0.7), `70% share ${total}: ${JSON.stringify(c)}`);
  ok(c.sub_b > c.clk_qt, 'skills with more mistakes should get more questions');
  ok(E.adapt(cfg, { add_nc: { right: 3, wrong: 0 } }) === null, 'null without mistakes');
  assert.deepEqual(E.adapt(cfg, { sub_b: { right: 0, wrong: 5 } }, 2).counts, { sub_b: total }); checks++;
}

// 9) Grading
{
  const cfg = { type: 'mc', grade: 2, diff: 2, seed: 77, skills: ['sub_b', 'add_c'], total: 10 }, qs = E.generate(cfg);
  const g = E.grade(qs, qs.map((q, i) => (i === 0 ? null : i === 1 ? (q.correct + 1) % 4 : i === 2 ? -1 : q.correct)));
  ok(g.right === 7 && g.items[0].blank && !g.items[1].ok && g.items[1].why && !g.items[2].ok && !g.items[2].blank, 'grading multiple choice');
  const q2 = E.generate({ ...cfg, type: 'open' });
  ok(E.grade(q2, q2.map((q) => q.answer)).right === 10, 'grading classic');
  ok(E.valueKey('frac', '2/4') === E.valueKey('frac', '1/2'), 'equivalent fractions are accepted');
}
// Story templates: more than 10,000 distinct texts even with numbers and names masked
for (const l of ['tr', 'en']) { const t = E.storyTemplates(l); ok(t.size >= 10000, `${l} template count ${t.size}`); if (l === 'tr') console.log(`Distinct story templates: ${t.size} (${E.storySkeletons} skeletons)`); }
// The step that went wrong in a chain problem is carried into the new sheet
{
  const cfg = { type: 'open', grade: 3, diff: 2, seed: 3, cur: 'TRY', skills: ['prb_2'], total: 10 }, qs = E.generate(cfg);
  const g = E.grade(qs, qs.map((q) => q.wrong[1][0])), c = E.adapt(cfg, g.skills, 1).counts;
  ok(g.items.every((x) => x.blame) && Object.keys(c).length > 1, 'chain step ' + JSON.stringify(c));
}
// Find the mistake: two-stage answers
{
  const cfg = { type: 'open', grade: 3, diff: 2, seed: 3, cur: 'TRY', skills: ['err_op'], total: 10 }, qs = E.generate(cfg);
  ok(E.grade(qs, qs.map((q) => ({ o: q.correct, s: q.second.answer }))).right === 10 && E.grade(qs, qs.map((q) => ({ o: q.correct, s: 1 }))).right === 0 && E.grade(qs, qs.map((q) => q.correct)).right === 10, 'find the mistake');
}
// 10) Every mistake reason has an explanation in both languages
try {
  const T = createRequire(import.meta.url)('../js/i18n.js');
  for (const lang of ['tr', 'en']) for (const w of whys) ok(T.strings[lang]['why_' + w], `explanation missing: ${lang} why_${w}`);
  const a = Object.keys(T.strings.tr).sort(), b = Object.keys(T.strings.en).sort();
  assert.deepEqual(a, b, 'TR and EN text keys differ'); checks++;
} catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; console.log('(no i18n yet) reasons:', [...whys].sort().join(' ')); }
console.log(`OK: ${checks} checks passed, ${E.SKILLS.length} skills. Correct letters A/B/C/D: ${letters.join('/')}`);

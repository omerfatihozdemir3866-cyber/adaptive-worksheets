/*
 * Question engine (core). Topics are added from the files in js/topics/.
 *
 * The same settings + the same seed always produce the same sheet. That is why the sheet code does not
 * store any answers: decoding it regenerates the sheet with its answers and skill tags.
 * If you change how an existing topic generates questions, increase CODE_VERSION;
 * otherwise the codes on sheets that are already printed would point to different questions.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CODE_VERSION = 1;
  const COUNTS = [10, 15, 20, 25];
  const MAX_TOTAL = 25;
  const LETTERS = ['A', 'B', 'C', 'D'];
  const CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'];
  const SEED_BITS = 18;

  /* ---------- topic registry ---------- */
  const SKILLS = [];        // the registration order is part of the sheet code
  const SKILL = {};         // id → definition
  const SUBJECTS = {};      // topic id → list of skill ids
  const TOPIC = {};         // topic id → { name, why }
  function register(topic) {
    if (SUBJECTS[topic.id]) throw new Error('Topic already exists: ' + topic.id);
    TOPIC[topic.id] = topic;
    SUBJECTS[topic.id] = [];
    Object.keys(topic.skills).forEach((id) => {
      if (SKILL[id]) throw new Error('Skill already exists: ' + id);
      SKILL[id] = Object.assign({ id, subject: topic.id }, topic.skills[id]);
      SUBJECTS[topic.id].push(id);
      SKILLS.push(id);
    });
  }
  /** Shortcut for a simple topic with a single skill (see docs/ADD-A-TOPIC.md). */
  function registerTopic({ id, name, grades, kind, generate: make, mistakes, check, prompt }) {
    register({ id, name, skills: { [id + '_1']: { name, grades: grades || [1, 2, 3, 4], kind: kind || 'int', make, mistakes, check, prompt } } });
  }
  const subjectOf = (skill) => SKILL[skill].subject;
  const skillsFor = (subject, grade) => SUBJECTS[subject].filter((s) => SKILL[s].grades.includes(grade));

  /* ---------- randomness ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    const pick = (arr) => arr[int(0, arr.length - 1)];
    const shuffle = (arr) => {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) { const j = int(0, i); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    };
    const until = (make, ok) => {
      for (let i = 0; i < 4000; i++) { const v = make(); if (ok(v)) return v; }
      throw new Error('No suitable question found');
    };
    return { next, int, pick, shuffle, until };
  }
  const newSeed = () => Math.floor(Math.random() * (1 << SEED_BITS));

  /* ---------- values ----------
   * int: whole number · clock: minutes 0–719 · frac: "3/8" · dec and money: hundredths (1.25 → 125)
   * text: typed text · choice: text that can only be picked from options */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const fracParts = (v) => String(v).split('/').map(Number);
  function valueKey(kind, v) {
    if (kind === 'frac') { const [n, d] = fracParts(v), g = gcd(n, d) || 1; return n / g + '/' + d / g; }
    return String(v);
  }
  function validValue(kind, v) {
    if (kind === 'text' || kind === 'choice') return typeof v === 'string' && v.length > 0;
    if (kind === 'frac') { const [n, d] = fracParts(v); return Number.isInteger(n) && Number.isInteger(d) && n > 0 && d > 0; }
    return Number.isInteger(v) && v >= 0 && (kind !== 'clock' || v < 720);
  }
  const clock = (h, m) => (((h % 12) * 60 + m) % 720 + 720) % 720;
  const clockParts = (t) => ({ h: Math.floor(t / 60) || 12, m: t % 60 });

  /* ---------- options ---------- */
  function filler(q, r) {
    const a = q.answer, slip = (v, why) => ({ v, why: why || 'count_slip' });
    if (q.kind === 'int') {
      const near = a >= 20 ? r.shuffle([10, -10, 1, -1]) : r.shuffle([1, -1, 2, -2]);
      return near.concat([3, 4, 5, 6, 7]).map((x) => slip(a + x, Math.abs(x) === 10 ? 'place_slip' : 'count_slip'));
    }
    if (q.kind === 'clock') return [65, 125, 185, 245].map((x) => slip((a + x) % 720));
    if (q.kind === 'dec' || q.kind === 'money') {
      const s = q.step || 100;
      return r.shuffle([s, -s, 2 * s, -2 * s]).concat([3 * s, 4 * s, 5 * s, 6 * s]).map((x) => slip(a + x));
    }
    if (q.kind === 'frac') {
      const [n, d] = fracParts(a);
      return [`${n + 1}/${d}`, `${n - 1}/${d}`, `${n}/${d + 1}`, `${n + 2}/${d}`, `${n + 1}/${d + 1}`, `${n}/${d + 2}`, `${n + 3}/${d}`, `${n}/${d + 3}`].map((v) => slip(v));
    }
    return (q.pool || []).map((v) => slip(v, 'word_mix'));
  }
  const mistakesOf = (q) => (SKILL[q.skill].mistakes ? SKILL[q.skill].mistakes(q) : []);
  function options(q, r) {
    const seen = new Set([valueKey(q.kind, q.answer)]), wrong = [];
    const take = (v, why) => {
      if (wrong.length === 3 || !validValue(q.kind, v) || (SKILL[q.skill].validOption && !SKILL[q.skill].validOption(v, q))) return;
      const k = valueKey(q.kind, v);
      if (!seen.has(k)) { seen.add(k); wrong.push({ v, why }); }
    };
    mistakesOf(q).forEach(([v, why]) => take(v, why));
    filler(q, r).forEach((o) => take(o.v, o.why));
    if (wrong.length < 3) throw new Error('Not enough options: ' + q.skill);
    return withOptions(q, r.shuffle([{ v: q.answer, why: null }].concat(wrong)));
  }
  function withOptions(q, list) { q.options = list; q.correct = list.findIndex((o) => o.why === null); return q; }
  /** Is this question answered by picking an option? (Vocabulary questions have options even on classic sheets.) */
  const usesOptions = (q) => !!q.options;

  /* ---------- sheets ---------- */
  // Spreads questions evenly over subjects first, then over skills.
  function evenCounts(skills, total, seed) {
    const r = rng(seed ^ 0x5bd1e995), counts = {};
    const active = Object.keys(SUBJECTS).filter((s) => SUBJECTS[s].some((k) => skills.includes(k)));
    const share = (keys, n) => {
      const res = {};
      r.shuffle(keys).forEach((k, i) => { res[k] = Math.floor(n / keys.length) + (i < n % keys.length ? 1 : 0); });
      return res;
    };
    const per = share(active, total);
    active.forEach((s) => Object.assign(counts, share(SUBJECTS[s].filter((k) => skills.includes(k)), per[s])));
    return counts;
  }
  const countsOf = (cfg) => cfg.counts || evenCounts(cfg.skills, cfg.total, cfg.seed);
  const totalOf = (cfg) => (cfg.counts ? Object.values(cfg.counts).reduce((a, b) => a + b, 0) : cfg.total);

  /**
   * cfg: { type:'open'|'mc', grade:1-4, diff:1-3, cur: one of CURRENCIES, seed, skills:[..], total }  → even spread
   *      { ..., counts:{skill:n} }                                                                   → exact spread
   * variant > 0: the same questions with a question and option order unique to that student.
   */
  function generate(cfg, variant) {
    const r = rng(cfg.seed), counts = countsOf(cfg), bag = [];
    SKILLS.forEach((s) => { for (let i = 0; i < (counts[s] || 0); i++) bag.push(s); });
    const used = new Map();
    let list = r.shuffle(bag).map((id) => {
      const def = SKILL[id];
      let best = null, bestUse = Infinity;
      for (let t = 0; t < 60 && bestUse; t++) {
        const q = def.make(r, cfg.grade, cfg.diff, cfg.cur || 'TRY');
        q.key = id.split('_')[0] + ':' + (q.key || (q.op === '+' || q.op === '×' ? q.op + q.nums.slice().sort((x, y) => x - y) : q.op ? q.op + q.nums : valueKey(def.kind, q.answer)));
        const u = used.get(q.key) || 0;
        if (u < bestUse) { best = q; bestUse = u; }
      }
      const q = best;
      used.set(q.key, bestUse + 1);
      q.skill = id; q.subject = def.subject; q.kind = def.kind;
      if (cfg.type === 'mc' || q.kind === 'choice') options(q, r);
      return q;
    });
    if (variant) {
      const v = rng((cfg.seed * 131 + variant * 7919) >>> 0);
      list = v.shuffle(list);
      list.forEach((q) => { if (q.options) withOptions(q, v.shuffle(q.options)); });
    }
    list.forEach((q, i) => { q.n = i + 1; });
    return list;
  }

  /* ---------- grading ---------- */
  const sameValue = (q, v) => (SKILL[q.skill].check ? SKILL[q.skill].check(q, v) : valueKey(q.kind, v) === valueKey(q.kind, q.answer));
  /* responses[i]: the option index for questions with options, otherwise the value; blank → null.
   * Two-stage questions (q.second) use { o: option, s: second answer }; paper only gives the option, and that is enough. */
  function grade(questions, responses) {
    const skills = {}, add = (id, k) => { const s = skills[id] || (skills[id] = { right: 0, wrong: 0 }); s[k]++; };
    const items = questions.map((q, i) => {
      let resp = responses[i] === undefined ? null : responses[i], second;
      if (resp && typeof resp === 'object') { second = resp.s === undefined ? null : resp.s; resp = resp.o === undefined ? null : resp.o; }
      const opt = usesOptions(q), firstOk = resp !== null && (opt ? resp === q.correct : sameValue(q, resp));
      const ok = firstOk && (second === undefined || second === q.second.answer);
      let why = null, blame = null;
      if (!ok && resp !== null && !(opt && firstOk)) {
        const v = opt ? (q.options[resp] || {}).v : resp, k = v === undefined ? null : valueKey(q.kind, v);
        const m = mistakesOf(q).find(([x]) => validValue(q.kind, x) && valueKey(q.kind, x) === k);
        why = opt && q.options[resp] ? q.options[resp].why : m ? m[1] : null;
        blame = m && m[2] ? m[2] : null;
      }
      add(q.skill, ok ? 'right' : 'wrong');
      if (blame && SKILL[blame]) add(blame, 'wrong'); // the step of a chain problem that went wrong
      return { q, resp, second, firstOk, ok, blank: resp === null, why, blame };
    });
    return { items, skills, right: items.filter((x) => x.ok).length, total: items.length };
  }

  // Splits n questions by weight; every skill gets at least one if there is room.
  function apportion(weights, n) {
    const ord = (a, b) => SKILLS.indexOf(a) - SKILLS.indexOf(b);
    const keys = Object.keys(weights).sort((a, b) => weights[b] - weights[a] || ord(a, b)), out = {};
    if (!keys.length || n <= 0) return out;
    const use = keys.slice(0, n), rest = n - use.length, sum = use.reduce((t, k) => t + weights[k], 0);
    const exact = use.map((k) => [k, (rest * weights[k]) / sum]);
    let given = 0;
    exact.forEach(([k, x]) => { out[k] = 1 + Math.floor(x); given += Math.floor(x); });
    exact.sort((a, b) => (b[1] % 1) - (a[1] % 1) || ord(a[0], b[0]));
    for (let i = 0; i < rest - given; i++) out[exact[i][0]]++;
    return out;
  }

  /** 70% of the new test comes from skills with mistakes, 30% from skills without. Returns null if there were no mistakes. */
  function adapt(cfg, stats, seed) {
    const wrong = {}, right = {};
    Object.keys(stats).forEach((k) => {
      if (!SKILL[k] || !SKILL[k].grades.includes(cfg.grade)) return;
      if (stats[k].wrong > 0) wrong[k] = stats[k].wrong; else if (stats[k].right > 0) right[k] = stats[k].right;
    });
    if (!Object.keys(wrong).length) return null;
    const total = totalOf(cfg), nWrong = Object.keys(right).length ? Math.round(total * 0.7) : total;
    return {
      type: cfg.type, grade: cfg.grade, diff: cfg.diff, cur: cfg.cur || 'TRY', seed: seed === undefined ? newSeed() : seed,
      counts: Object.assign({}, apportion(wrong, nWrong), apportion(right, total - nWrong))
    };
  }

  /* ---------- sheet code ---------- */
  const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O or U, so codes are easy to type
  function checksum(body) {
    let h = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) h = Math.imul(h ^ body.charCodeAt(i), 0x01000193) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    return B32[h & 31] + B32[(h >>> 5) & 31];
  }
  function encode(cfg) {
    let bits = '';
    const put = (v, n) => { bits += (v >>> 0).toString(2).padStart(n, '0'); };
    const on = SKILLS.map((s) => (cfg.counts ? cfg.counts[s] > 0 : cfg.skills.includes(s)));
    put(CODE_VERSION, 2); put(cfg.type === 'mc' ? 1 : 0, 1); put(cfg.grade - 1, 2); put(cfg.diff - 1, 2);
    put(Math.max(0, CURRENCIES.indexOf(cfg.cur)), 2); put(cfg.counts ? 1 : 0, 1);
    put(cfg.counts ? 0 : COUNTS.indexOf(cfg.total), 2); put(cfg.seed, SEED_BITS);
    // Skills are stored in groups of four; the first bit of a group means "more follows".
    // This way appending a new topic never breaks old codes.
    const groups = Math.ceil((on.lastIndexOf(true) + 1) / 4);
    for (let g = 0; g < groups; g++) {
      put(g < groups - 1 ? 1 : 0, 1);
      for (let i = 0; i < 4; i++) put(on[g * 4 + i] ? 1 : 0, 1);
    }
    if (cfg.counts) SKILLS.forEach((s, i) => { if (on[i]) put(cfg.counts[s] - 1, 5); });
    while (bits.length % 5) bits += '0';
    let body = '';
    for (let i = 0; i < bits.length; i += 5) body += B32[parseInt(bits.slice(i, i + 5), 2)];
    return body + checksum(body);
  }
  const normalizeCode = (s) => String(s || '').toUpperCase().replace(/[İIL]/g, '1').replace(/O/g, '0').replace(/[^0-9A-Z]/g, '');
  const prettyCode = (c) => c.match(/.{1,4}/g).join('-');
  function decode(text) {
    const code = normalizeCode(text);
    if (code.length < 9 || code.length > 60 || [...code].some((c) => !B32.includes(c))) return null;
    const body = code.slice(0, -2);
    if (checksum(body) !== code.slice(-2)) return null;
    const bits = [...body].map((c) => B32.indexOf(c).toString(2).padStart(5, '0')).join('');
    let p = 0;
    const get = (n) => { const v = parseInt(bits.slice(p, p + n) || '0', 2); p += n; return v; };
    if (get(2) !== CODE_VERSION) return null;
    const cfg = { type: get(1) ? 'mc' : 'open', grade: get(2) + 1, diff: get(2) + 1, cur: CURRENCIES[get(2)] };
    const explicit = get(1), total = COUNTS[get(2)];
    cfg.seed = get(SEED_BITS);
    if (!cfg.cur || cfg.diff > 3) return null;
    const active = [];
    for (let g = 0, more = 1; more; g++) {
      if (p >= bits.length) return null;
      more = get(1);
      for (let i = 0; i < 4; i++) if (get(1)) { if (!SKILLS[g * 4 + i]) return null; active.push(SKILLS[g * 4 + i]); }
    }
    if (!active.length || active.some((s) => !SKILL[s].grades.includes(cfg.grade))) return null;
    if (explicit) { cfg.counts = {}; active.forEach((s) => { cfg.counts[s] = get(5) + 1; }); }
    else { cfg.skills = active; cfg.total = total; }
    if (totalOf(cfg) > MAX_TOTAL || encode(cfg) !== code) return null;
    return cfg;
  }

  /* Sheet = code + optional student number.
   * "CODE*07": student 7, same questions in a different order · "CODE+07": student 7, with their own questions */
  function sheetPayload(sheet) {
    const c = encode(sheet.cfg);
    return sheet.student ? c + (sheet.shuffled ? '*' : '+') + String(sheet.student).padStart(2, '0') : c;
  }
  function sheetLabel(sheet) {
    const [c, tail] = sheetPayload(sheet).split(/(?=[*+])/);
    return prettyCode(c) + (tail || '');
  }
  function parseSheet(text) {
    const m = /^([^*+]*)(?:\s*([*+])\s*(\d{1,2}))?\s*$/.exec(String(text || '').trim());
    const cfg = m && decode(m[1]);
    if (!cfg) return null;
    const student = m[3] ? Number(m[3]) : 0;
    return { cfg, student, shuffled: student > 0 && m[2] === '*' };
  }
  const questionsOf = (sheet) => generate(sheet.cfg, sheet.shuffled ? sheet.student : 0);

  return {
    CODE_VERSION, COUNTS, LETTERS, CURRENCIES, SKILLS, SKILL, SUBJECTS, TOPIC,
    register, registerTopic, subjectOf, skillsFor, rng, newSeed, clock, clockParts, fracParts, valueKey, validValue,
    usesOptions, sameValue, mistakesOf, countsOf, totalOf, generate, grade, adapt,
    encode, decode, prettyCode, sheetPayload, sheetLabel, parseSheet, questionsOf
  };
});

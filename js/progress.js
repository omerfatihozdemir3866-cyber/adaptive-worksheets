/* Local progress: skill statistics, daily streak, badges, records */
(function (root) {
  'use strict';
  const E = root.Engine, S = root.Store, { today } = root.U;
  const D = () => S.data;
  const accuracy = (id) => { const s = D().stats[id]; if (!s || !s.last.length) return null; return s.last.reduce((a, b) => a + b, 0) / s.last.length; };
  const seen = (id) => { const s = D().stats[id]; return s ? s.right + s.wrong : 0; };
  /** Skills below 70% in recent answers, weakest first */
  const weak = () => Object.keys(D().stats).filter((id) => E.SKILL[id] && seen(id) >= 2 && accuracy(id) < 0.7).sort((a, b) => accuracy(a) - accuracy(b));
  const strong = () => Object.keys(D().stats).filter((id) => E.SKILL[id] && seen(id) >= 2 && accuracy(id) >= 0.8);
  /** Settings for a new test based on everything in the report card */
  function adaptAll(base) {
    const st = {};
    weak().filter((id) => E.SKILL[id].grades.includes(base.grade)).slice(0, 6).forEach((id) => { st[id] = { right: 0, wrong: Math.max(1, Math.round((1 - accuracy(id)) * 10)) }; });
    strong().filter((id) => E.SKILL[id].grades.includes(base.grade)).slice(0, 5).forEach((id) => { st[id] = { right: 1, wrong: 0 }; });
    return E.adapt(base, st);
  }
  const shift = (day, n) => { const [y, m, d] = day.split('-').map(Number); return today(new Date(y, m - 1, d + n)); };
  function streak(now) {
    let d = now || today(), n = 0;
    if (!D().days[d]) d = shift(d, -1); // the streak is not broken just because there was no practice yet today
    while (D().days[d]) { n++; d = shift(d, -1); }
    return n;
  }
  const solved = () => Object.values(D().stats).reduce((t, s) => t + s.right + s.wrong, 0);
  const master = (ids, min) => ids.reduce((t, id) => t + (D().stats[id] ? D().stats[id].right : 0), 0) >= min && ids.every((id) => accuracy(id) === null || accuracy(id) >= 0.8);
  const goodDays = () => { // 90% or more on consecutive days
    const best = {}; D().log.forEach((l) => { if (l.total >= 10) best[l.d] = Math.max(best[l.d] || 0, l.right / l.total); });
    let run = 0, top = 0, prev = null;
    Object.keys(best).sort().forEach((d) => { run = best[d] >= 0.9 ? (prev && shift(prev, 1) === d ? run + 1 : 1) : 0; prev = d; top = Math.max(top, run); });
    return top;
  };
  /* Badges: [id, symbol, condition(last result)] */
  const BADGES = [
    ['first', '✏️', () => D().log.length >= 1],
    ['streak3', '🔥', () => streak() >= 3],
    ['streak5', '🌟', () => streak() >= 5],
    ['perfect', '💯', (r) => r && r.total >= 10 && r.right === r.total],
    ['sub', '🧊', (r) => r && Object.keys(r.skills).some((k) => E.subjectOf(k) === 'sub') && D().log.length > 0 && (() => { let n = 0; const ok = r.items.every((x) => { if (E.subjectOf(x.q.skill) !== 'sub') return true; n++; return x.ok; }); return ok && n >= 5; })()],
    ['clock', '🕒', () => master(E.SUBJECTS.clk, 20)],
    ['table', '✖️', () => master(['mul_t', 'div_t'], 30)],
    ['detective', '🔎', () => master(E.SUBJECTS.log.concat(E.SUBJECTS.err), 15)],
    ['hundred', '🏅', () => solved() >= 100],
    ['fivehundred', '🏆', () => solved() >= 500],
    ['good3', '🎓', () => goodDays() >= 3],
    ['record', '⚡', (r) => r && r.record]
  ];
  const recordKey = (cfg) => [cfg.type, cfg.grade, cfg.diff, E.totalOf(cfg), (cfg.skills || Object.keys(cfg.counts)).slice().sort().join('.')].join('|');
  const best = (cfg) => D().best[recordKey(cfg)] || null;
  /** Saves a finished test and returns the badges that were just earned. */
  function add(cfg, result, sec, timed) {
    const d = today(), at = Date.now(), sk = {};
    result.items.forEach((x) => {
      sk[x.q.skill] = (sk[x.q.skill] || '') + (x.ok ? 1 : 0);
      const s = D().stats[x.q.skill] || (D().stats[x.q.skill] = { right: 0, wrong: 0, last: [] });
      s[x.ok ? 'right' : 'wrong']++; s.last = s.last.concat(x.ok ? 1 : 0).slice(-20);
    });
    D().days[d] = (D().days[d] || 0) + result.total;
    D().log = D().log.concat({ id: at.toString(36) + Math.random().toString(36).slice(2, 8), d, at, sk, code: E.encode(cfg), right: result.right, total: result.total, sec: Math.round(sec) || 0 }).slice(-3000);
    if (timed && result.right >= result.total * 0.7) {
      const old = best(cfg);
      if (!old || sec < old.sec) { result.record = Boolean(old); D().best[recordKey(cfg)] = { sec: Math.round(sec), right: result.right, d }; }
    }
    const fresh = BADGES.filter(([id, , ok]) => !D().badges[id] && ok(result)).map(([id]) => id);
    fresh.forEach((id) => { D().badges[id] = d; });
    S.save();
    return fresh;
  }
  root.Progress = { accuracy, seen, weak, strong, adaptAll, streak, solved, goodDays, BADGES, best, add, shift };
})(self);

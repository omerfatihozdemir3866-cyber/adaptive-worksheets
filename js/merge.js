/*
 * Joins the data of two devices without losing anything. Finished tests are an append-only log with unique ids,
 * and all statistics are recomputed from that log, so merging twice or in any order gives the same result.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Merge = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LOG_MAX = 3000, ID = /^[\w-]{1,40}$/, DAY = /^\d{4}-\d\d-\d\d$/, CODE = /^[0-9A-Z-]{9,80}$/;
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), list = (a, n) => (Array.isArray(a) ? a.slice(0, n) : []);
  const num = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max || 1e14) : 0), str = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
  const entries = (o, key, fn) => { const out = {}; Object.entries(obj(o)).slice(0, 5000).forEach(([k, v]) => { if (key.test(k) && k !== '__proto__') { const x = fn(v); if (x !== null) out[k] = x; } }); return out; };
  const code = (c) => (typeof c === 'string' && CODE.test(c) ? c : undefined);

  /** Keeps only known, well-formed fields: backup files and cloud files come from outside. */
  function clean(d) {
    d = obj(d);
    return {
      log: list(d.log, LOG_MAX).filter((l) => l && ID.test(l.id) && DAY.test(l.d)).map((l) => ({ id: l.id, at: num(l.at), d: l.d, code: code(l.code) || '', right: num(l.right, 25), total: num(l.total, 25), sec: num(l.sec, 1e6), sk: entries(l.sk, /^[a-z0-9_]{1,30}$/, (s) => (/^[01]{1,25}$/.test(s) ? s : null)) })),
      badges: entries(d.badges, /^[a-z0-9]{1,20}$/, (v) => (DAY.test(v) ? v : null)),
      best: entries(d.best, /^[\w|.]{1,600}$/, (b) => (b && DAY.test(b.d) && b.sec > 0 ? { sec: num(b.sec, 1e6), right: num(b.right, 25), d: b.d } : null)),
      gone: entries(d.gone, ID, (v) => num(v) || null),
      classes: list(d.classes, 60).filter((c) => c && ID.test(c.id)).map((c) => ({ id: c.id, mod: num(c.mod), name: str(c.name, 30), students: list(c.students, 60).map((s) => str(s, 40)),
        tests: list(c.tests, 40).filter((t) => t && ID.test(t.id) && (Array.isArray(t.codes) || code(t.codes))).map((t) => Object.assign({ id: t.id, at: num(t.at), shuffled: t.shuffled === true, codes: Array.isArray(t.codes) ? Array.from({ length: Math.min(60, t.codes.length) }, (_, i) => code(t.codes[i])) : t.codes,
          results: entries(t.results, /^\d{1,2}$/, (r) => (r && r.total > 0 ? { at: num(r.at), right: num(r.right, 25), blank: num(r.blank, 25), total: num(r.total, 25), skills: entries(r.skills, /^[a-z0-9_]{1,30}$/, (s) => (s ? Object.assign({ right: num(s.right, 25), wrong: num(s.wrong, 25) }, s.blank ? { blank: num(s.blank, 25) } : {}) : null)), picks: Array.isArray(r.picks) ? r.picks.slice(0, 25).map((p) => (Number.isInteger(p) && p >= -1 && p < 4 ? p : null)) : null } : null)) }, t.foreign ? { foreign: true } : {})) })),
      designs: list(d.designs, 50).filter((x) => x && num(x.at) && Array.isArray(x.blocks)), // checked again by Studio.clean when opened
      name: str(d.name, 40)
    };
  }
  /** Recomputes the statistics and practice days from the log */
  function rebuild(log) {
    const stats = {}, days = {};
    log.forEach((l) => {
      days[l.d] = (days[l.d] || 0) + l.total;
      Object.entries(l.sk).forEach(([k, s]) => { const x = stats[k] || (stats[k] = { right: 0, wrong: 0, last: [] }); [...s].forEach((c) => { x[c === '1' ? 'right' : 'wrong']++; x.last.push(Number(c)); }); x.last = x.last.slice(-20); });
    });
    return { stats, days };
  }
  const both = (a, b, pick) => { const out = Object.assign({}, a); Object.keys(b).forEach((k) => { out[k] = k in out ? pick(out[k], b[k]) : b[k]; }); return out; };
  const byId = (a, b, pick) => { const m = new Map(a.map((x) => [x.id, x])); b.forEach((x) => m.set(x.id, m.has(x.id) ? pick(m.get(x.id), x) : x)); return [...m.values()]; };
  const mergeTest = (a, b) => Object.assign({}, a, { codes: Array.isArray(a.codes) && Array.isArray(b.codes) ? Array.from({ length: Math.max(a.codes.length, b.codes.length) }, (_, i) => a.codes[i] || b.codes[i]) : a.codes, results: both(a.results, b.results, (x, y) => ((y.at || 0) > (x.at || 0) ? y : x)) });
  const mergeClass = (a, b) => { const top = (b.mod || 0) > (a.mod || 0) ? b : a; return Object.assign({}, a, { mod: top.mod, name: top.name, students: top.students, tests: byId(a.tests, b.tests, mergeTest).sort((x, y) => y.at - x.at).slice(0, 40) }); };
  /** Returns the shared part of both data sets joined together. Settings such as language stay with each device. */
  function merge(mine, theirs) {
    const a = clean(mine), b = clean(theirs), gone = both(a.gone, b.gone, Math.max), alive = (x) => !(gone[x.id] >= (x.mod || 1)); // edited or restored after the deletion: keep
    const log = byId(a.log, b.log, (x) => x).sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)).slice(-LOG_MAX);
    const designs = [...new Map(a.designs.concat(b.designs).map((x) => ['d' + x.at, x])).entries()].filter(([k]) => !gone[k]).map(([, x]) => x).sort((x, y) => y.at - x.at).slice(0, 50);
    return Object.assign({ log, gone, designs, classes: byId(a.classes, b.classes, mergeClass).filter(alive), badges: both(a.badges, b.badges, (x, y) => (x < y ? x : y)), best: both(a.best, b.best, (x, y) => (y.sec < x.sec ? y : x)), name: a.name || b.name }, rebuild(log));
  }
  return { merge, clean, rebuild, LOG_MAX };
});

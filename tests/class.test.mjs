// Version 3: class list → 30 named sheets → continuous scan → report → CSV; report card, badges, records
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { run, cfg, OUT } from './kit.mjs';
const NAMES = Array.from({ length: 30 }, (_, i) => ['Ali', 'Ayşe', 'Işıl', 'Çağrı', 'Öykü', 'Şule'][i % 6] + ' ' + ['Yılmaz', 'Kaya', 'Gül', 'Ünal', 'Ağca'][i % 5]);
const makeClass = async (p) => { await p.evaluate(() => App.go('class')); await p.locator('.empty .primary').click(); await p.locator('dialog input').fill('3-A'); await p.locator('dialog textarea').fill(NAMES.map((n, i) => `${i + 1}. ${n}`).join('\n')); await p.locator('dialog .primary').click(); };
const tests = {
  async 'paste a list: 30 named sheets in one print job, each in a different order'({ open }) {
    const p = await open(); await makeClass(p); assert.match(await p.locator('.card').first().innerText(), /30 öğrenci/);
    await p.locator('.open-form>.huge').click(); await p.waitForSelector('.paper');
    const r = await p.evaluate(() => ({ names: [...document.querySelectorAll('.page:not(.keys) .nm i')].map((x) => x.textContent), first: App.page.params.sheets.map((s) => Engine.questionsOf(s).map((q) => q.key + q.correct).join()), codes: new Set(App.page.params.sheets.map((s) => Engine.encode(s.cfg))).size, pages: document.querySelectorAll('.page').length }));
    assert.deepEqual(r.names, NAMES); assert.equal(new Set(r.first).size, 30); assert.equal(r.codes, 1);
    const pdf = (await p.pdf({ preferCSSPageSize: true })).toString('latin1'); assert.equal((pdf.match(/\/Type\s*\/Page\b/g) || []).length, r.pages); assert.ok(r.pages >= 31 && r.pages <= 34);
    await p.evaluate(() => App.go('class')); await p.locator('.open-form summary').first().click(); await p.locator('.open-form .seg.wide button').last().click(); await p.locator('.open-form>.huge').click();
    assert.equal(await p.evaluate(() => new Set(App.page.params.sheets.map((s) => Engine.encode(s.cfg))).size), 30);
  },
  async 'scanned sheets reach the class report, missing ones listed; CSV is safe for Excel'({ open }) {
    const p = await open(); await makeClass(p);
    await p.evaluate((c) => { const k = ClassStore.active(); k.students[1] = '=HYPERLINK("x")'; const t = ClassTools.createTest(k, c, true); ClassTools.sheetsFor(k, t).slice(0, 20).forEach((s, i) => { const qs = Engine.questionsOf(s); ClassStore.record(s, Engine.grade(qs, qs.map((q) => (q.skill === 'sub_b' && i < 13 ? (q.correct + 1) % 4 : q.correct)))); }); App.go('classreport', { c: k, t }); }, cfg({ type: 'mc', total: 20, skills: ['sub_b', 'add_c', 'clk_qp'] }));
    const txt = await p.locator('main').innerText(); assert.match(txt, /%65 kadarı şu konuda zorlanıyor: Onluk bozarak çıkarma/); assert.match(txt, /20 \/ 30 kâğıt okundu/); assert.match(txt, /Kâğıdı okunmayanlar/);
    await p.screenshot({ path: OUT + 'class-report.png', fullPage: true });
    const [d] = await Promise.all([p.waitForEvent('download'), p.locator('text=Excel’e aktar').click()]), csv = readFileSync(await d.path(), 'utf8'), lines = csv.trim().split('\r\n');
    assert.ok(csv.startsWith('\ufeff')); assert.equal(lines.length, 31); assert.ok(lines[2].includes(`"'=HYPERLINK(""x"")"`)); assert.ok(lines.every((l) => l.replace(/"[^"]*("")*[^"]*"/g, '').split(';').length === lines[0].split(';').length || l.includes('HYPERLINK')));
    await p.locator('text=Sınıfın yanlışlarına göre').click(); assert.ok(await p.evaluate(() => App.page.params.sheets[0].cfg.counts.sub_b === 14));
  },
  async 'cleaning names: numbers, tabs, blank lines, limit of 60'({ open }) {
    const p = await open(); assert.deepEqual(await p.evaluate(() => ClassTools.parseNames('1. Ali Veli\n2) Ayşe\t\n\n 3 - Can ; Ece')), ['Ali Veli', 'Ayşe', 'Can', 'Ece']);
    assert.equal(await p.evaluate(() => ClassTools.parseNames(Array(99).fill('a').join('\n')).length), 60);
  },
  async 'streak and badges day by day, record and ghost bar'({ open }) {
    const p = await open({ ctx: { timezoneId: 'Europe/Istanbul' } });
    const s = await p.evaluate(() => { const d = Store.data.days, t = U.today(), S = Progress.shift; [0, 1, 2, 4].forEach((n) => { d[S(t, -n)] = 10; }); const a = Progress.streak(); delete d[t]; const b = Progress.streak(); d[S(t, -3)] = 5; return [a, b, Progress.streak(), S('2026-03-01', -1), S('2026-12-31', 1)]; });
    assert.deepEqual(s, [3, 2, 4, '2026-02-28', '2027-01-01']);
    const r = await p.evaluate((c) => { const play = (sec) => { const qs = Engine.generate(c); App.finish({ cfg: c, questions: qs, responses: qs.map((q) => q.answer), elapsed: sec, timed: true }); return App.page.params; }; const a = play(180), b = play(120), d = play(150); return { a: [a.result.record, a.fresh], b: [b.result.record, b.fresh], d: d.result.record, best: Progress.best(c).sec }; }, cfg({ skills: ['sub_b'] }));
    assert.ok(!r.a[0] && r.a[1].includes('perfect') && r.a[1].includes('sub')); assert.ok(r.b[0] && r.b[1].includes('record')); assert.ok(!r.d); assert.equal(r.best, 120);
    await p.evaluate((c) => App.solve(c, { timed: true }), cfg({ skills: ['sub_b'] })); await p.waitForTimeout(1300); assert.ok(parseFloat(await p.locator('.ghost').evaluate((e) => e.style.width)) > 0.5);
  },
  async 'report card: map, PNG download, landscape certificate'({ open }) {
    const p = await open(); await p.evaluate(() => App.go('report')); assert.match(await p.locator('.hero').innerText(), /Bir test çözünce/);
    await p.evaluate(() => { const sk = Engine.SKILLS.filter((s) => Engine.SKILL[s].grades.includes(3)); for (let i = 0; i < 6; i++) { const c = { type: 'open', grade: 3, diff: 1, cur: 'TRY', seed: i, skills: sk, total: 25 }, qs = Engine.generate(c); Progress.add(c, Engine.grade(qs, qs.map((q) => (q.skill === 'sub_b' || (q.skill === 'clk_qt' && i % 2) ? null : q.options ? q.correct : q.answer))), 60, false); } for (let i = 1; i < 60; i += 2) Store.data.days[Progress.shift(U.today(), -i)] = i; App.go('report'); });
    assert.match(await p.locator('.heat').innerText(), /Onluk bozarak çıkarma\s+%0\s+Geliştirilmeli/); await p.screenshot({ path: OUT + 'card.png', fullPage: true });
    await p.locator('main input').fill('Işıl Çağrı Öğüt');
    await p.locator('text=Karneyi resim').click(); await p.waitForSelector('.poster img'); const [d] = await Promise.all([p.waitForEvent('download'), p.locator('text=Resim olarak indir').click()]); writeFileSync(OUT + 'karne.png', readFileSync(await d.path()));
    await p.evaluate(() => App.go('report')); await p.locator('text=/^Sertifika: 100/').click(); await p.waitForSelector('.poster .land');
    const pdf = await p.pdf({ path: OUT + 'sertifika.pdf', preferCSSPageSize: true }); assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 1); assert.match(pdf.toString('latin1'), /MediaBox\s*\[0 0 84[12]\.?\d* 59[45]/);
  },
  async 'narrow screen: class, report and check pages do not overflow'({ open }) {
    const p = await open({ ctx: { viewport: { width: 360, height: 700 } } });
    for (const l of ['tr', 'en']) { await p.evaluate((l) => { I18n.lang = l; }, l); for (const pg of ['class', 'report', 'check', 'home']) { await p.evaluate((n) => App.go(n), pg); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l + ' ' + pg); } }
    await makeClass(p).catch(() => {}); await p.evaluate(() => App.go('class')); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'full class');
  }
};
await run('Class and report card', tests);

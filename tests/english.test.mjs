// English mode end to end: no Turkish left anywhere, US Letter printing, region defaults
import assert from 'node:assert/strict';
import { run, cfg, OUT } from './kit.mjs';
const US = { ctx: { locale: 'en-US', viewport: { width: 1100, height: 900 } } };
/** Everything a person or a screen reader meets on the page, checked for Turkish letters and words */
const leftovers = () => {
  const seen = [document.title, document.documentElement.lang === 'en' ? '' : 'lang=' + document.documentElement.lang], skip = (e) => e.closest('[lang=tr],script,style,noscript');
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if (!skip(walk.currentNode.parentElement)) seen.push(walk.currentNode.data);
  document.querySelectorAll('[aria-label],[placeholder],[title],[alt]').forEach((e) => { if (!skip(e)) ['aria-label', 'placeholder', 'title', 'alt'].forEach((a) => seen.push(e.getAttribute(a) || '')); });
  const words = /[ğışçöüĞİŞÇÖÜâ]|\b(ve|bir|soru|cevap|konu|saat|kolay|orta|zor|sonraki|tarih|puan|toplam|kalan|dinle|yanlış|sil|kapat|geri|ileri|kuruş|lira|TL)\b/;
  return [...new Set(seen)].filter((s) => words.test(s.replace(/Türkçe|Turkish lira/g, ''))).slice(0, 8);
};
const tests = {
  async 'first visit is in English everywhere; currency and paper follow the browser'({ open }) {
    for (const [locale, lang, cur, paper] of [['en-US', 'en', 'USD', 'Letter'], ['en-GB', 'en', 'GBP', 'A4'], ['de-DE', 'en', 'EUR', 'A4'], ['tr-TR', 'en', 'TRY', 'A4']]) {
      const p = await open({ ctx: { locale }, plain: true }); assert.deepEqual(await p.evaluate(() => [document.documentElement.lang, Setup.defaultCur(), Setup.paper()]), [lang, cur, paper], locale);
    }
    const p = await open(US); await p.locator('.lang').click(); assert.equal(await p.evaluate(() => document.documentElement.lang), 'tr'); await p.reload(); await p.waitForSelector('#main > *'); assert.equal(await p.evaluate(() => document.documentElement.lang), 'tr', 'the choice is remembered');
  },
  async 'links keep the language they were made in, and the visitor can still switch'({ open, site }) {
    const t = await open(); const link = await t.evaluate(() => Setup.siteUrl()); assert.equal(link, site.url + '?lang=tr'); await t.locator('.lang').click(); assert.equal(await t.evaluate(() => Setup.siteUrl()), site.url);
    await t.reload(); await t.waitForSelector('#main > *'); assert.equal(await t.evaluate(() => document.documentElement.lang), 'en', 'switching wins over the link after a reload');
    const k = await open({ ...US, url: link }, '#t=' + (await t.evaluate(() => Engine.encode({ type: 'mc', grade: 2, diff: 1, cur: 'TRY', seed: 3, total: 10, skills: ['add_c'] })))); assert.equal(await k.evaluate(() => document.documentElement.lang), 'tr'); await k.waitForSelector('.homework');
    const bad = await open({ ...US, url: site.url + '?lang=__proto__' }); assert.equal(await bad.evaluate(() => document.documentElement.lang), 'en');
  },
  async 'no Turkish on any page, dialog, sheet or spoken text'({ open }) {
    const p = await open(US), look = async (where) => assert.deepEqual(await p.evaluate(leftovers), [], where); await look('home');
    assert.equal(await p.locator('.chip', { hasText: 'Turkish' }).count(), 0); await p.locator('#bar .icon:not(.cloud-btn)').click(); await look('settings'); await p.keyboard.press('Escape');
    const skills = await p.evaluate(() => Engine.SKILLS.filter((s) => Setup.offered(s)));
    for (const type of ['open', 'mc']) for (const s of skills) {
      const c = await p.evaluate(([s, type]) => { const c = { type, grade: Math.max(...Engine.SKILL[s].grades), diff: 2, cur: 'USD', seed: 9, skills: [s], total: 10 }; App.solve(c, {}); return c; }, [s, type]); await look('solve ' + s);
      const bad = await p.evaluate((c) => Engine.generate(c).flatMap((q) => [View.speech(q), ...(Tutor.can(q) ? Tutor.steps(q).map((x) => x[0]) : []), ...(q.options || []).filter((o) => o.why).map((o) => I18n.t('why_' + o.why))]).filter((x) => /[ğışçöüĞİŞÇÖÜ]|undefined|\bTL\b/.test(x)).slice(0, 3), c); assert.deepEqual(bad, [], s);
      await p.evaluate(() => { const t = App.page.params; t.responses = t.questions.map((q) => (q.options ? (q.second ? { o: (q.correct + 1) % 4, s: null } : (q.correct + 1) % 4) : ((Engine.mistakesOf(q)[0] || [null])[0]))); App.finish(t); }); await look('results ' + s);
      if (type === 'mc' || !/log|eng/.test(s)) { await p.evaluate((c) => App.print([{ cfg: c }]), c); await look('print ' + s); }
    }
    for (const page of ['check', 'class', 'studio', 'report']) { await p.evaluate((n) => App.go(n), page); await look(page); }
    for (const i of [0, 1, 2, 3, 4]) { await p.evaluate(() => App.go('studio')); await p.locator('.palette button').nth(i).click(); await look('studio block ' + i); }
    await p.evaluate((c) => App.go('live', { cfg: c }), cfg({})); await look('live'); await p.evaluate((c) => App.go('poster', { kind: 'card', name: 'Emma' }), 0).catch(() => {}); await look('poster');
    await p.evaluate(() => { Store.data.classes = [{ id: 'x', name: '3-A', students: ['Emma', 'Liam'], tests: [] }]; App.go('class'); }); await look('class list');
  },
  async 'story grammar: plurals, articles and names'({ open }) {
    const p = await open(US), bad = await p.evaluate(() => { const E = Engine, out = [], n = {}; for (const s of ['prb_1', 'prb_md', 'prb_2']) for (const g of E.SKILL[s].grades) for (let seed = 0; seed < 60; seed++) for (const q of E.generate({ type: 'open', grade: g, diff: 1 + (seed % 3), cur: E.CURRENCIES[seed % 4], seed: seed * 91 + g, skills: [s], total: 25 })) { const t = q.story ? View.prompt(q).replace(/<[^>]+>/g, '') : ''; n[s] = (n[s] || 0) + 1; if (!t || /\ba [aeio]\w|\ban [^aeiouh\W]\w|\b1 (?!more\b|km\b|left\b|walked\b|got\b|were\b|in\b|is\b|are\b|of\b|on\b|at\b)[a-z]+s\b|[ğışçöü]|  |undefined/i.test(t)) out.push(t); } return [...new Set(out)].slice(0, 10); });
    assert.deepEqual(bad, []);
  },
  async 'US Letter: same page count, right size, nothing cut off'({ open }) {
    const p = await open(US); for (const [type, total, pages] of [['open', 10, 2], ['open', 25, 3], ['mc', 25, 3]]) {
      await p.evaluate((c) => App.print([{ cfg: c }]), cfg({ type, total, cur: 'USD', skills: ['add_c', 'clk_qp', 'prb_1'] })); const txt = (await p.pdf({ path: `${OUT}letter-${type}${total}.pdf`, preferCSSPageSize: true })).toString('latin1');
      assert.equal((txt.match(/\/Type\s*\/Page\b/g) || []).length, pages, `${type} ${total}`); assert.match(txt, /MediaBox\s*\[0 0 61[12]\.?\d* 79[12]/);
    }
    assert.match(await p.locator('.print-bar').innerText(), /US Letter/);
  }
};
await run('English mode', tests);

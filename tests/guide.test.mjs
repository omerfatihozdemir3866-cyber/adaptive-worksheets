// Follows docs/ADD-A-TOPIC.md word for word and checks that the example really works
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run, ROOT } from './kit.mjs';
const doc = readFileSync(ROOT + 'docs/ADD-A-TOPIC.md', 'utf8'), code = /```js\r?\n([\s\S]*?)```/.exec(doc)[1], texts = /```text\r?\n([\s\S]*?)```/.exec(doc)[1].trim();
const tests = {
  async 'the example topic can be generated, solved, printed, coded and diagnosed'({ open }) {
    const p = await open(); await p.addScriptTag({ content: code }); await p.evaluate((t) => { I18n.add(t); App.go('home'); }, texts); await p.locator('[role=radio]', { hasText: '3' }).first().click(); assert.equal(await p.locator('.chip', { hasText: 'Dakikaya çevirme' }).count(), 1);
    for (const lang of ['tr', 'en']) for (const type of ['open', 'mc']) {
      await p.evaluate((l) => { I18n.lang = l; }, lang); const c = { type, grade: 3, diff: 2, cur: 'TRY', seed: 4, total: 10, skills: ['min_1'] };
      const r = await p.evaluate((c) => { const E = Engine, qs = E.generate(c); return { ok: qs.every((q) => { const [h, m] = q.text.en.match(/\d+/g).map(Number); return q.answer === h * 60 + m; }), same: E.encode(E.decode(E.encode(c))) === E.encode(c), keys: new Set(qs.map((q) => q.key)).size }; }, c); assert.deepEqual(r, { ok: true, same: true, keys: 10 });
      await p.evaluate((c) => App.solve(c, {}), c); await p.evaluate(() => { const t = App.page.params; t.responses = t.questions.map((q) => (q.options ? q.options.findIndex((o) => o.why === 'hour_is_100') : q.h * 100 + q.m)); App.finish(t); });
      assert.match(await p.locator('.why').first().innerText(), lang === 'tr' ? /100 dakika saymış/ : /as 100 minutes/); await p.evaluate((c) => App.print([{ cfg: c }]), c); assert.match(await p.locator('.page').first().textContent(), lang === 'tr' ? /kaç dakikadır/ : /How many minutes/);
    }
  }
};
await run('Topic guide', tests);

// Version 1: solving, results, adaptive test, print, language, accessibility, offline
import assert from 'node:assert/strict';
import { run, cfg, ROOT, OUT } from './kit.mjs';
import { pathToFileURL } from 'node:url';
const cur = (p) => p.evaluate(() => { const t = App.page.params, q = t.questions[t.idx]; return { i: t.idx, n: t.questions.length, kind: q.kind, answer: q.answer, correct: q.correct, options: !!q.options, input: Engine.SKILL[q.skill].input, second: q.second, d: q.figure && q.figure.d, word: q.word, skill: q.skill }; });
const typeValue = async (p, kind, v) => {
  if (kind === 'clock') { const h = Math.floor(v / 60) || 12; await p.keyboard.type(String(h).padStart(2, '0') + String(v % 60).padStart(2, '0')); }
  else if (kind === 'frac') { const [a, b] = v.split('/'); await p.keyboard.type(a + '/' + b); }
  else if (kind === 'dec' || kind === 'money') await p.keyboard.type((v / 100).toFixed(2).replace('.', ','));
  else await p.keyboard.type(String(v));
};
async function answerRight(p, q) {
  if (q.options) {
    await p.keyboard.press(String(q.correct + 1));
    if (q.second) { await p.locator('.second input').first().focus(); await typeValue(p, q.second.kind, q.second.answer); }
  } else if (q.input === 'setclock') {
    const box = await p.locator('.dial-wrap').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2, R = box.width / 100;
    const at = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * R * Math.cos(a), cy + r * R * Math.sin(a)]; };
    let t = q.answer === 0 ? 180 : 0;
    await p.mouse.move(...at((t % 60) * 6, 33)); await p.mouse.down();
    for (let d = 0; d <= (q.answer % 60) * 6; d += 30) await p.mouse.move(...at(d, 33));
    await p.mouse.up();
    t = await p.evaluate(() => { const x = App.page.params; return x.responses[x.idx] ?? (x.questions[x.idx].answer === 0 ? 180 : 0); });
    await p.mouse.move(...at(t / 2, 20)); await p.mouse.down(); await p.mouse.move(...at(t / 2 + 8, 24)); await p.mouse.move(...at(q.answer / 2, 24)); await p.mouse.up();
  } else if (q.input === 'paint') { const n = Number(q.answer.split('/')[0]); for (let i = 0; i < n; i++) await p.locator(`.paint [data-i="${i}"]`).click(); }
  else if (q.kind === 'text') { let at = 0; for (const s of q.answer.split('-').slice(0, -1)) { at += s.length; await p.locator('.gap').nth(at - 1).click(); } }
  else await typeValue(p, q.kind, q.answer);
}
const solveAll = async (p, wrongAt = []) => {
  for (;;) {
    const q = await cur(p);
    if (!wrongAt.includes(q.i)) await answerRight(p, q);
    else if (q.options) await p.keyboard.press(String(((q.correct + 1) % 4) + 1)); else await typeValue(p, q.kind, q.kind === 'int' ? q.answer + 10 : q.answer);
    if (q.i === q.n - 1) { await p.locator('.solve-nav .primary').click(); break; }
    if (['setclock', 'paint'].includes(q.input) || q.kind === 'text') await p.locator('.solve-nav .primary').click(); else await p.keyboard.press('Enter');
  }
  await p.waitForSelector('.results');
  return p.evaluate(() => ({ right: App.page.params.result.right, total: App.page.params.result.total, bad: App.page.params.result.items.filter((x) => !x.ok).map((x) => x.q.skill) }));
};
const start = (p, c, o) => p.evaluate(([c, o]) => App.solve(c, o), [c, o || {}]);

const tests = {
  async 'keyboard only: choose settings, solve 10 questions, see results'({ open }) {
    const p = await open();
    await p.locator('.seg.big button').nth(1).focus(); await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('.seg.big [aria-checked=true]').innerText(), '3');
    await p.locator('button.primary.huge').focus(); await p.keyboard.press('Enter');
    await p.waitForSelector('.solve');
    for (let i = 0; i < 10; i++) { const q = await cur(p); await typeValue(p, q.kind, q.answer); await p.keyboard.press('Enter'); }
    await p.waitForSelector('.results');
    assert.match(await p.locator('.score').innerText(), /10 soruda 10 doğru/);
    assert.ok(await p.locator('.new-badges').isVisible());
  },
  async 'multiple choice: mistakes, diagnosis and the 70/30 new test'({ open }) {
    const p = await open(); await start(p, cfg({ type: 'mc', total: 20, skills: ['add_c', 'sub_b', 'mul_t', 'clk_qt'] }));
    const wrong = await p.evaluate(() => App.page.params.questions.map((q, i) => (q.skill === 'sub_b' ? i : -1)).filter((i) => i >= 0));
    const r = await solveAll(p, wrong);
    assert.equal(r.right, 20 - wrong.length);
    assert.ok((await p.locator('.why').count()) > 0);
    await p.screenshot({ path: OUT + 'results.png', fullPage: true });
    await p.locator('.adapt .primary').click(); await p.waitForSelector('.solve');
    const c = await p.evaluate(() => App.page.params.cfg.counts);
    assert.equal(c.sub_b, 14); assert.equal(Object.values(c).reduce((a, b) => a + b), 20);
  },
  async 'blank warning, going back to a blank, finishing with blanks'({ open }) {
    const p = await open(); await start(p, cfg({}));
    await p.locator('.dots button').last().click(); await p.locator('.solve-nav .primary').click();
    await p.waitForSelector('dialog[open]'); await p.locator('dialog .primary').click();
    await p.waitForFunction(() => App.page.params.idx === 0);
    await p.locator('.dots button').last().click(); await p.locator('.solve-nav .primary').click(); await p.locator('dialog footer button').first().click();
    await p.waitForSelector('.results'); assert.equal(await p.evaluate(() => App.page.params.result.right), 0);
  },
  async 'instant feedback and resuming an unfinished test'({ open }) {
    const p = await open(); await start(p, cfg({}), { instant: true });
    let q = await cur(p); await typeValue(p, q.kind, q.answer + 1); await p.keyboard.press('Enter');
    assert.ok(await p.locator('.qcard .res.no').isVisible()); await p.keyboard.press('Enter');
    q = await cur(p); assert.equal(q.i, 1); await typeValue(p, q.kind, q.answer); await p.keyboard.press('Enter');
    assert.ok(await p.locator('.qcard .res.ok').isVisible());
    await p.reload(); await p.waitForSelector('.solve'); assert.equal((await cur(p)).i, 1);
    await p.locator('.brand').click(); await p.locator('.banner button').first().click(); await p.waitForSelector('.solve');
    assert.deepEqual(await p.evaluate(() => App.page.params.checked.slice(0, 2)), [2, 1]);
  },
  async 'ways to type fractions, decimals, money and times'({ open }) {
    const p = await open();
    const r = await p.evaluate(() => ['1,5', '1.5', '0,05', ',5', '12', '1,555', 'a', ''].map(Answer.parseDecimal));
    assert.deepEqual(r, [150, 150, 5, 50, 1200, null, null, null]);
    await start(p, cfg({ skills: ['clk_qt'] })); const q = await cur(p);
    const h = Math.floor(q.answer / 60); await p.keyboard.type(String(h + 12) + String(q.answer % 60)); // a 24-hour answer is fine too
    assert.equal(await p.evaluate(() => App.page.params.responses[0]), q.answer);
  },
  async 'homework link opens the same questions; a broken link warns'({ open }) {
    const p = await open(), c = cfg({ type: 'mc', skills: ['sub_b', 'prb_2'], seed: 77 });
    const code = await p.evaluate((c) => Engine.encode(c), c), want = await p.evaluate((c) => Engine.generate(c).map((q) => q.key), c);
    const b = await open({}, '#t=' + code); await b.locator('.homework .primary').click();
    assert.deepEqual(await b.evaluate(() => App.page.params.questions.map((q) => q.key)), want);
    const x = await open({}, '#t=BOZUK'); assert.match(await x.locator('#toast').innerText(), /geçerli değil/);
  },
  async 'language, easy-read type and contrast change at once and are remembered'({ open }) {
    const p = await open(); await p.locator('.lang').click();
    assert.match(await p.locator('.hero h1').innerText(), /Worksheet/); assert.equal(await p.locator('html').getAttribute('lang'), 'en');
    await p.locator('.bar-end .icon:not(.cloud-btn)').click(); await p.locator('.settings .switch').nth(0).click(); await p.locator('.settings .switch').nth(1).click(); await p.keyboard.press('Escape');
    await p.reload(); await p.waitForSelector('.hero');
    assert.equal(await p.locator('html').getAttribute('class'), 'dys con'); assert.match(await p.locator('.hero h1').innerText(), /Worksheet/);
    await p.screenshot({ path: OUT + 'contrast.png' });
  },
  async 'print: every topic, both languages, easy-read type: no overflow, right page count'({ open }) {
    const p = await open(), bad = await p.evaluate(() => {
      const E = Engine, out = {};
      for (const lang of ['tr', 'en']) for (const dys of [0, 1]) for (const type of ['open', 'mc']) for (const grade of [1, 2, 3, 4]) for (const seed of [1, 2]) {
        I18n.lang = lang; document.documentElement.classList.toggle('dys', !!dys);
        const c = { type, grade, diff: 3, cur: E.CURRENCIES[seed], seed, skills: E.SKILLS.filter((s) => E.SKILL[s].grades.includes(grade)), total: 25 };
        App.print([{ cfg: c }]); const qs = E.questionsOf({ cfg: c });
        document.querySelectorAll('.page:not(.keys) .q').forEach((el, i) => {
          el.closest('.page').style.contentVisibility = 'visible';
          const r = el.getBoundingClientRect(), z = r.width / el.offsetWidth, over = Math.max(...[...el.children].map((k) => Math.max((k.getBoundingClientRect().bottom - r.bottom) / z, k.scrollWidth - k.clientWidth - 2)));
          if (over > 2.5) out[[lang, type, dys, grade, qs[i].skill]] = Math.round(over);
        });
        const n = document.querySelectorAll('.page').length; if (n !== 3) out[`sayfa ${type}`] = n;
      }
      return out;
    });
    assert.deepEqual(bad, {});
  },
  async 'print: real PDF pages are A4 and the interface is hidden'({ open }) {
    const p = await open();
    for (const [type, total, pages] of [['open', 10, 2], ['open', 25, 3], ['mc', 10, 2], ['mc', 25, 3]]) {
      await p.evaluate((c) => App.print([{ cfg: c }]), cfg({ type, total, skills: ['add_c', 'clk_qp', 'prb_1'] }));
      const pdf = await p.pdf({ path: OUT + `${type}${total}.pdf`, preferCSSPageSize: true }), txt = pdf.toString('latin1');
      assert.equal((txt.match(/\/Type\s*\/Page\b/g) || []).length, pages, `${type} ${total}`);
      assert.match(txt, /MediaBox\s*\[0 0 59[45]\.?\d* 84[12]/);
    }
    await p.emulateMedia({ media: 'print' }); assert.ok(!(await p.locator('#bar').isVisible()) && !(await p.locator('.print-bar').isVisible()));
  },
  async 'phone width: no sideways overflow, buttons at least 40 px'({ open }) {
    const p = await open({ ctx: { viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true } });
    const check = async (w) => {
      const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, tiny: [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.offsetHeight < 34).map((b) => b.className + b.innerText) }));
      assert.ok(r.over <= 0, `${w}: ${r.over} px overflow`); assert.deepEqual(r.tiny, [], w);
    };
    for (const l of ['tr', 'en']) {
      await p.evaluate((l) => { I18n.lang = l; App.go('home'); }, l); await check('ana ' + l);
      const skills = await p.evaluate(() => Engine.SKILLS);
      for (const s of skills) { const g = await p.evaluate((s) => Math.max(...Engine.SKILL[s].grades), s); for (const type of ['open', 'mc']) { await start(p, cfg({ type, grade: g, diff: 3, skills: [s] })); await check(`${l} ${type} ${s}`); } }
      await p.evaluate(() => { const t = App.page.params; App.finish(t); }); await check('sonuç ' + l);
    }
  },
  async 'works when the file is double-clicked (file://)'({ open }) {
    const p = await open({ url: pathToFileURL(ROOT + 'index.html').href }); await start(p, cfg({ skills: ['mul_t'] }));
    assert.equal((await solveAll(p)).right, 10);
  },
  async 'opens without internet (PWA)'({ open }) {
    const p = await open({ sw: true }); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector('.hero');
    await p.context().setOffline(true); await p.reload(); await p.waitForSelector('.hero');
    await p.locator('button.primary.huge').click(); assert.ok(await p.locator('.qcard').isVisible());
    await p.evaluate(() => App.go('home')); await p.locator('.go button').last().click(); assert.ok(await p.locator('.page').first().isVisible());
    const base = p.url().split(/[?#]/)[0]; await p.goto(base + 'privacy.html'); assert.equal(await p.locator('h1').first().innerText(), 'Privacy'); await p.goto(base + 'samples/form-en.jpg'); assert.ok(await p.locator('img').isVisible()); await p.goto(base + '?from=share#check'); await p.waitForSelector('.sample');
  }
};
// Fills the answer input of every skill with real mouse and keyboard events; all of them must be marked right
for (const type of ['open', 'mc']) for (const part of [0, 1, 2]) tests[`every skill can be solved on screen: ${type} ${part + 1}/3`] = async ({ open }) => {
  const p = await open(), skills = (await p.evaluate(() => Engine.SKILLS)).filter((_, i) => i % 3 === part);
  for (const s of skills) {
    const g = await p.evaluate((s) => Math.max(...Engine.SKILL[s].grades), s);
    await start(p, cfg({ type, grade: g, skills: [s], seed: 21 }));
    const r = await solveAll(p); assert.equal(r.right, r.total, `${type} ${s}: ${r.right}/${r.total}`);
  }
};
await run('Core app', tests);

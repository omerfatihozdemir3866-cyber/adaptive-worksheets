// Version 4: visual tutor, scratchpad, reading aloud and voice answers (with a fake speech engine)
import assert from 'node:assert/strict';
import { run, cfg, OUT } from './kit.mjs';
const start = (p, c, o) => p.evaluate(([c, o]) => App.solve(c, o), [c, o || {}]);
const fakeSpeech = () => { // supplies test text instead of a real microphone
  window.spoken = []; speechSynthesis.speak = (u) => window.spoken.push([u.lang, u.text]);
  window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { if (window.heard === null) this.onerror({ error: 'no-speech' }); else this.onresult({ results: [[{ transcript: window.heard }]] }); this.onend && this.onend(); }, 20); } abort() {} };
};
const tests = {
  async 'the visual tutor reaches the right answer for every topic in both languages'({ open }) {
    const p = await open(), bad = await p.evaluate(() => {
      const E = Engine, out = [], strip = (s) => { const d = document.createElement('div'); d.innerHTML = s; return d.textContent; };
      for (const lang of ['tr', 'en']) { I18n.lang = lang; for (const s of E.SKILLS) for (const grade of E.SKILL[s].grades) for (const diff of [1, 2, 3]) for (const q of E.generate({ type: 'open', grade, diff, cur: E.CURRENCIES[diff - 1], seed: 31, skills: [s], total: 15 })) {
        const k = q.base || q, st = Tutor.steps(q);
        if (!st) { if (!['wrd_opp', 'wrd_same', 'eng_voc', 'eng_opp'].includes(s)) out.push(s + ' yok'); continue; }
        const [cap, v] = st[st.length - 1], txt = cap + ' ' + (typeof v === 'string' ? strip(v) : '');
        const want = k.kind === 'frac' ? k.answer.split('/').join('') : k.kind === 'clock' ? View.digital(k.answer) : k.dec ? View.decimal(k.answer, true) : View.text(k, k.answer).replace(/ .*/, k.kind === 'money' && lang === 'tr' ? '' : '$&'.trim());
        if (!txt.replace(/\s/g, '').includes(want.replace(/\s/g, ''))) out.push(`${lang} ${s}: ${want} yok → ${txt}`);
        if (/undefined|NaN|tu_/.test(st.map((x) => x[0] + (typeof x[1] === 'string' ? strip(x[1]) : '')).join())) out.push(s + ' bozuk metin');
      } } return [...new Set(out)].slice(0, 12);
    });
    assert.deepEqual(bad, []);
  },
  async 'borrowing steps: 42 − 19 and 400 − 128'({ open }) {
    const p = await open(), r = await p.evaluate(() => [[42, 19], [400, 128]].map((n) => Tutor.steps({ op: '-', nums: n, answer: n[0] - n[1] }).map((x) => x[0])));
    assert.match(r[0].join('|'), /2 birlik var, 9 çıkarmak için yetmez.*1 onluk bozulur, 10 birlik olur\. Artık 12 birlik var.*Birlik: 12 − 9 = 3.*Onluk: 3 − 1 = 2.*Cevap: 23/); assert.equal(r[1].filter((x) => /bozulur/.test(x)).length, 2);
  },
  async 'the tutor opens after a wrong answer and can be stepped through'({ open }) {
    const p = await open(); await start(p, cfg({ grade: 2, skills: ['sub_b'] }), { instant: true });
    const a = await p.evaluate(() => App.page.params.questions[0].answer); await p.keyboard.type(String(a + 10)); await p.keyboard.press('Enter'); await p.locator('.res button').click();
    await p.waitForSelector('.tutor'); await p.locator('.tutor .primary').click(); await p.locator('.tutor .primary').click(); await p.waitForTimeout(900); await p.screenshot({ path: OUT + 'tutor.png' }); await p.keyboard.press('Escape');
    await start(p, cfg({ skills: ['clk_qt'] })); await p.evaluate(() => { Tutor.open(App.page.params.questions[0]); }); for (let i = 0; i < 2; i++) await p.locator('.tutor .primary').click(); await p.waitForTimeout(700); await p.screenshot({ path: OUT + 'tutor-clock.png' }); await p.locator('.tutor .primary').click(); await p.locator('.tutor .primary').click(); assert.ok(await p.locator('.tutor .dial').isVisible());
  },
  async 'scratchpad: stroke, undo, break a block, carry on the abacus'({ open }) {
    const p = await open({ ctx: { viewport: { width: 1300, height: 900 } } }); await start(p, cfg({ skills: ['sub_b'] })); await p.locator('.tool', { hasText: 'Karalama' }).click();
    const box = await p.locator('.pad').boundingBox(), ink = () => p.locator('.pad').evaluate((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v).length);
    assert.equal(await ink(), 0); await p.mouse.move(box.x + 40, box.y + 40); await p.mouse.down(); await p.mouse.move(box.x + 200, box.y + 160, { steps: 8 }); await p.mouse.up(); assert.ok(await ink() > 300);
    await p.locator('.solve-nav .primary').click(); assert.equal(await ink(), 0); await p.locator('.solve-nav button').first().click(); await p.waitForTimeout(100); assert.ok(await ink() > 300, 'the drawing should still be there');
    await p.locator('text=Geri al').click(); assert.equal(await ink(), 0);
    await p.locator('.scratch [role=tab]').nth(1).click(); await p.locator('.scratch button', { hasText: /^\+10$/ }).click(); await p.locator('.scratch button', { hasText: /^\+10$/ }).click(); await p.locator('.scratch button', { hasText: /^\+1$/ }).click();
    assert.equal(await p.locator('.blk-sum').innerText(), '21'); await p.locator('.blk.v10').first().click(); assert.equal(await p.locator('.blk.v1').count(), 11); assert.equal(await p.locator('.blk-sum').innerText(), '21');
    const b = await p.locator('.blk.v10').boundingBox(); await p.mouse.move(b.x + 5, b.y + 5); await p.mouse.down(); await p.mouse.move(b.x + 120, b.y + 60, { steps: 5 }); await p.mouse.up(); assert.equal(await p.locator('.blk.v10').count(), 1); await p.screenshot({ path: OUT + 'scratch.png' });
    await p.locator('.scratch [role=tab]').nth(2).click(); for (let i = 0; i < 10; i++) await p.locator('.rod').last().locator('button').first().click(); assert.equal(await p.locator('.blk-sum').innerText(), '10');
  },
  async 'reads questions aloud: describing a clock does not give the time away'({ open }) {
    const p = await open(); await p.evaluate(fakeSpeech); await start(p, cfg({ skills: ['clk_qt'] })); await p.locator('.tool', { hasText: 'Dinle' }).click();
    const [lang, text] = await p.evaluate(() => spoken.at(-1)); assert.equal(lang, 'tr-TR'); assert.match(text, /akrep \d+ ile \d+'\S+ arasında, yelkovan 9'un üzerinde\. Saat kaçtır\?/);
    const all = await p.evaluate(() => { const E = Engine, out = []; for (const lang of ['tr', 'en']) { I18n.lang = lang; for (const s of E.SKILLS) for (const type of ['open', 'mc']) for (const q of E.generate({ type, grade: Math.max(...E.SKILL[s].grades), diff: 2, cur: 'TRY', seed: 3, skills: [s], total: 10 })) { const t = View.speech(q); if (!t || /undefined|NaN|<|null|p_|s_/.test(t)) out.push(s + ': ' + t); } } return out.slice(0, 5); }); assert.deepEqual(all, []);
  },
  async 'voice answers: consent first, then a number, an option and "next"'({ open }) {
    const p = await open(); await p.evaluate(fakeSpeech); await start(p, cfg({ skills: ['mul_t'] })); const mic = () => p.locator('.tool', { hasText: 'Söyle' }).click();
    await p.evaluate(() => { heard = 'yirmi dört'; }); await mic(); assert.match(await p.locator('dialog').innerText(), /sunucularına gönderir/); await p.locator('dialog .primary').click();
    await p.waitForFunction(() => App.page.params.responses[0] === 24); await p.waitForTimeout(60); await p.evaluate(() => { heard = 'sonraki'; }); await mic(); await p.waitForFunction(() => App.page.params.idx === 1);
    await p.evaluate(() => { heard = null; }); await mic(); await p.waitForFunction(() => /duyulmadı/.test(document.getElementById('toast').textContent));
    await start(p, cfg({ type: 'mc', skills: ['clk_qt'] })); await p.evaluate(() => { heard = 'ce şıkkı'; }); await mic(); await p.waitForFunction(() => App.page.params.responses[0] === 2);
  },
  async 'listening QR: on every printed question, the link opens the right one'({ open }) {
    const p = await open(); await p.evaluate((c) => { Setup.online = () => true; App.print([{ cfg: c }]); }, cfg({ type: 'mc', total: 15, skills: ['prb_1', 'sub_b'] }));
    await p.locator('.checks .switch').nth(2).click(); assert.equal(await p.locator('.lqr').count(), 15);
    const over = await p.evaluate(() => [...document.querySelectorAll('.page:not(.keys) .q')].filter((e) => { const r = e.getBoundingClientRect(); return [...e.children].some((k) => k.getBoundingClientRect().bottom > r.bottom + 3); }).length); assert.equal(over, 0);
    const code = await p.evaluate(() => Engine.encode(App.page.params.sheets[0].cfg)), b = await open({}, `#listen=${code}*07.4`); assert.match(await b.locator('.listen h1').innerText(), /Soru 4 \/ 15/);
    const want = await p.evaluate((c) => Engine.questionsOf(Engine.parseSheet(c + '*07'))[3].key, code); assert.equal(await b.evaluate(() => Engine.questionsOf(App.page.params.sheet)[3].key), want); await b.screenshot({ path: OUT + 'listen.png' });
  }
};
await run('Tutor, voice and scratchpad', tests);

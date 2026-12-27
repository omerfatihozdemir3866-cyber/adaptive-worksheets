// Version 5: design studio and serverless live class
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run, cfg, OUT } from './kit.mjs';
const blocks = (p) => p.evaluate(() => Studio.clean(Store.data.draft).blocks);
const tests = {
  async 'drag and drop: 10 additions top left, 4 clocks top right, own problem below'({ open }) {
    const p = await open({ ctx: { viewport: { width: 1280, height: 1000 } } }); await p.evaluate(() => App.go('studio'));
    const page = await p.locator('.page.edit').boundingBox(), mm = page.width / 210, drag = async (from, x, y) => { const b = await from.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(page.x + x * mm, page.y + y * mm, { steps: 8 }); await p.mouse.up(); };
    await drag(p.locator('.palette button').nth(0), 14, 36); await p.locator('.props input[type=number]').fill('10'); await p.keyboard.press('Tab');
    await drag(p.locator('.palette button').nth(0), 107, 36); await p.locator('.props select').first().selectOption('clk_qt'); await p.locator('.props input[type=number]').fill('4'); await p.keyboard.press('Tab');
    await drag(p.locator('.palette button').nth(1), 14, 150); await p.locator('.props textarea').fill('Ali’nin 12 <b>bilyesi</b> vardı, 5 tane daha aldı. Kaç oldu?'); await p.locator('.props input').fill('17');
    const b = await blocks(p); assert.deepEqual(b.map((x) => [x.type, x.x, x.n]), [['questions', 0, 10], ['questions', 6, 4], ['own', 0, undefined]]);
    assert.equal(await p.locator('.bad-hit,.bad-size').count(), 0); assert.equal(await p.locator('.page.edit .fig.clock').count(), 4); assert.equal(await p.locator('.sb-own b').count(), 1, 'text must not be parsed as HTML'); await p.screenshot({ path: OUT + 'studio.png' });
    await p.locator('.go .primary').click(); const pdf = await p.pdf({ path: OUT + 'studio.pdf', preferCSSPageSize: true }); assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 2); assert.match(await p.locator('.keys').innerText(), /15\.\s+17/);
  },
  async 'keyboard: move, resize, delete; overlap and overflow warnings'({ open }) {
    const p = await open(); await p.evaluate(() => App.go('studio')); await p.locator('.palette button').nth(0).click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Shift+ArrowRight');
    let [b] = await blocks(p); assert.deepEqual([b.x, b.y, b.w], [1, 1, 7]); for (let i = 0; i < 6; i++) await p.keyboard.press('Shift+ArrowUp'); assert.equal(await p.locator('.bad-size').count(), 1); assert.match(await p.locator('.warn').innerText(), /sığmıyor/);
    await p.locator('.palette button').nth(3).click(); for (let i = 0; i < 9; i++) await p.keyboard.press('ArrowUp'); assert.ok(await p.locator('.bad-hit').count() >= 2); await p.keyboard.press('Delete'); assert.equal((await blocks(p)).length, 1);
  },
  async 'every topic fits its default box'({ open }) {
    const p = await open({ ctx: { viewport: { width: 1280, height: 900 } } }), bad = await p.evaluate(async () => { const out = []; for (const mc of [false, true]) for (const s of Engine.SKILLS) { const b = { type: 'questions', x: 0, y: 0, w: 12, h: 5, skill: s, n: 4, grade: Math.max(...Engine.SKILL[s].grades), diff: 2, mc, cur: 'TRY', seed: 5 }; Studio.fitHeight(b); App.go('studio', { d: { v: 1, title: '', blocks: [b] } }); if (document.querySelector('.bad-size')) out.push(s + (mc ? ' şıklı' : '')); } return out; }); assert.deepEqual(bad, []);
  },
  async 'share by link and JSON file; damaged and hostile files do no harm'({ open }) {
    const p = await open(); const d = { v: 1, title: 'Işıl’ın kâğıdı', blocks: [{ type: 'questions', x: 0, y: 0, w: 6, h: 5, skill: 'sub_b', n: 6, grade: 2, diff: 1, mc: false, cur: 'TRY', seed: 77 }, { type: 'text', x: 6, y: 0, w: 6, h: 2, text: 'Merhaba 🎈' }] };
    const url = await p.evaluate(async (d) => '#s=' + (await Pack.pack(Studio.clean(d))), d); assert.ok(url.length < 400, 'link too long: ' + url.length); const b = await open({}, url); await b.waitForSelector('.studio'); assert.deepEqual(await blocks(b), d.blocks); assert.equal(await b.locator('.stu-side input').first().inputValue(), d.title);
    const [dl] = await Promise.all([b.waitForEvent('download'), b.locator('text=Dosya olarak indir').click()]), json = readFileSync(await dl.path(), 'utf8'); assert.deepEqual(JSON.parse(json).blocks, d.blocks);
    const evil = { title: '<img src=x onerror=window.hacked=1>', blocks: [{ type: 'text', text: '<img src=x onerror=window.hacked=1>', x: -5, y: 999, w: 1e9, h: 'a' }, { type: 'questions', skill: '__proto__', n: 5 }, { type: 'questions', skill: 'constructor' }, { type: 'questions', skill: 'add_c', n: 1e9, seed: -1, grade: 99 }, { type: 'script' }, null] };
    await b.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(evil)) }); await b.waitForFunction(() => document.querySelectorAll('.page.edit .sb').length === 2); assert.equal(await b.evaluate(() => window.hacked), undefined);
    await b.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{bozuk') }); assert.match(await b.locator('#toast').innerText(), /tasarım dosyası değil/); await open({}, '#s=zAAAA').then((x) => x.waitForFunction(() => /geçerli değil/.test(document.getElementById('toast').textContent)));
    const bomb = await p.evaluate(async () => Pack.unpack(await Pack.pack('a'.repeat(5e6)).catch(() => 'z')));
    assert.equal(bomb, null);
  },
  async 'live class: two students connect, start together, progress and scores show'({ open }) {
    const [t, a, b] = await Promise.all([open(), open(), open()]), c = cfg({ total: 10, skills: ['add_c'] }); await t.evaluate((c) => App.go('live', { cfg: c }), c);
    for (const [s, name] of [[a, 'Ayşe'], [b, 'Can']]) {
      await t.locator('text=Öğrenci ekle').first().click(); await t.waitForSelector('.big-qr svg'); await t.evaluate(() => { navigator.clipboard.writeText = async (x) => { window.clip = x; }; }); await t.locator('dialog .small').click(); const link = await t.evaluate(() => clip); if (s === a) await t.screenshot({ path: OUT + 'live.png' });
      await s.goto(link); await s.waitForSelector('.homework input'); await s.locator('.homework input').fill(name); await s.keyboard.press('Enter'); await s.waitForSelector('.big-qr svg'); await s.evaluate(() => { navigator.clipboard.writeText = async (x) => { window.clip = x; }; }); await s.locator('text=Kodu kopyala').click();
      if (s === b) { await t.locator('dialog .wide').fill('zbozuk'); await t.locator('dialog button', { hasText: 'Katıl' }).click(); assert.ok(await t.locator('dialog').isVisible()); }
      if (s === b) { // an image of the student's screen is fed to the teacher's camera
        const png = (await s.screenshot()).toString('base64'); await t.evaluate(async (png) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const x = c.getContext('2d'), k = Math.min(1180 / im.width, 900 / im.height); setInterval(() => { x.fillStyle = '#776'; x.fillRect(0, 0, 1280, 960); x.save(); x.translate(640, 480); x.rotate(0.05); x.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); x.restore(); }, 60); navigator.mediaDevices.getUserMedia = async () => c.captureStream(15); }, png);
        await t.locator('dialog .primary').click();
      } else { await t.locator('dialog .wide').fill(await s.evaluate(() => clip)); await t.locator('dialog button', { hasText: 'Katıl' }).click(); } await s.locator('text=Bağlandın!').waitFor(); await t.locator('.kid', { hasText: name }).waitFor();
    }
    await t.locator('.go .primary').click(); await Promise.all([a.waitForSelector('.solve'), b.waitForSelector('.solve')]);
    const keys = await Promise.all([a, b].map((s) => s.evaluate(() => App.page.params.questions.map((q) => q.answer)))); assert.deepEqual(keys[0], keys[1]);
    for (let i = 0; i < 10; i++) { await a.keyboard.type(String(keys[0][i] + (i < 2 ? 1 : 0))); await a.keyboard.press('Enter'); } for (let i = 0; i < 3; i++) { await b.keyboard.type(String(keys[1][i])); await b.keyboard.press('Enter'); }
    await t.locator('.kid', { hasText: 'Ayşe' }).locator('text=10 soruda 8 doğru').waitFor(); await t.locator('.kid', { hasText: 'Can' }).locator('text=3/10').waitFor(); await b.close(); await t.locator('.kid.off', { hasText: 'Can' }).waitFor({ timeout: 25000 });
  },
  async 'narrow screen: studio and live class do not overflow'({ open }) {
    const p = await open({ ctx: { viewport: { width: 360, height: 700 } } }); for (const l of ['tr', 'en']) { await p.evaluate((l) => { I18n.lang = l; }, l); await p.evaluate(() => App.go('studio')); await p.locator('.palette button').first().click(); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'stüdyo ' + l); await p.evaluate((c) => App.go('live', { cfg: c }), cfg({})); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'canlı ' + l); }
  }
};
// Build servers have no multicast, so the temporary .local names cannot be looked up there; everywhere else the default is tested.
await run('Studio and live class', tests, process.env.CI ? { args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] } : {});

// Makes the sample forms (samples/) and the frames of the README animation (docs/demo.gif).
// The "photos" are computer-made: a rendered sheet with drawn pencil marks. Run: node tools/demo.mjs, then python tools/gif.py
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from '../tests/serve.mjs';
import { ROOT, OUT, CHROME } from '../tests/kit.mjs';
import { DPI, sheetPng, inPage, base } from '../tests/photo.mjs';
const site = await serve(), b = await chromium.launch({ executablePath: CHROME }), bin = (j) => Buffer.from(j.split(',')[1], 'base64');
const page = async (locale, viewport, scale = 1) => { const p = await (await b.newContext({ locale, viewport, deviceScaleFactor: scale, serviceWorkers: 'block' })).newPage(); await p.goto(site.url); await p.waitForSelector('#main > *'); return p; };
const CFG = { type: 'mc', grade: 2, diff: 2, seed: 2027, total: 10, skills: ['add_c', 'sub_b', 'clk_qt'] };
/** Every answer right except the last three subtraction or addition questions, which show a typical mistake */
const marksFor = (p, cfg) => p.evaluate((c) => { const qs = Engine.generate(c); let left = 3; return qs.map((q) => { const typical = q.options.findIndex((o) => ['borrow_flip', 'carry_written'].includes(o.why)); return { pick: left && typical >= 0 ? (left--, typical) : q.correct }; }); }, cfg);
mkdirSync(ROOT + 'samples', { recursive: true }); mkdirSync(ROOT + 'docs', { recursive: true });
const shots = {};
for (const lang of ['tr', 'en']) {
  const cfg = { ...CFG, cur: lang === 'tr' ? 'TRY' : 'USD' }, p = await page(lang === 'tr' ? 'tr-TR' : 'en-GB', { width: 900, height: 1200 }, DPI / 96), png = await sheetPng(p, { cfg }), marks = await marksFor(p, cfg);
  writeFileSync(`${ROOT}samples/form-${lang}.jpg`, bin((await p.evaluate(inPage, { png, marks, d: { ...base, rot: 3, fill: 0.95, noise: 6, seed: 77 }, video: true })).jpg));
  if (lang === 'en') { shots.cfg = cfg; shots.photos = []; for (let k = 0; k <= 10; k += 2) shots.photos.push((await p.evaluate(inPage, { png, marks: marks.map((m, i) => (i < k ? m : { pick: null })), d: { ...base, w: 1280, h: 800, rot: 4, fill: 0.97, noise: 6, seed: 77 }, video: true })).jpg); }
}
const F = OUT + 'demo/'; rmSync(F, { recursive: true, force: true }); mkdirSync(F, { recursive: true });
const p = await page('en-GB', { width: 800, height: 520 }), list = [];
const cap = (t) => p.evaluate((t) => { let e = document.getElementById('cap'); if (!e) { e = document.createElement('div'); e.id = 'cap'; e.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#ffd84d;color:#1d2540;font:700 22px Andika;padding:9px 18px;text-align:center'; document.body.append(e); } e.textContent = t; }, t);
const shot = async (ms) => { const f = `${String(list.length).padStart(3, '0')}.png`; await p.screenshot({ path: F + f }); list.push([f, ms]); };
await cap('1. Pick a grade and topics'); await shot(700);
for (const s of ['add', 'clk']) { const c = p.locator(`.chip[data-s=${s}]`); if ((await c.getAttribute('aria-checked')) !== 'true') await c.click(); await shot(500); }
await p.evaluate((c) => { App.print([{ cfg: c }]); }, shots.cfg); await cap('2. Print it. The QR code carries the whole sheet'); await shot(900);
for (const y of [160, 320, 480, 640]) { await p.evaluate((y) => scrollTo(0, y), y); await shot(y === 640 ? 900 : 160); }
await p.evaluate(() => { const i = document.createElement('img'); i.id = 'photo'; i.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:90'; document.body.append(i); });
await cap('3. The child fills in the answers with a pencil');
for (const j of shots.photos) { await p.evaluate(async (j) => { const i = document.getElementById('photo'); i.src = j; await i.decode(); }, j); await shot(420); }
await p.evaluate((j) => { document.getElementById('photo').remove(); const im = new Image(); im.src = j; const c = document.createElement('canvas'); c.width = 1280; c.height = 800; setInterval(() => c.getContext('2d').drawImage(im, 0, 0), 50); navigator.mediaDevices.getUserMedia = async () => c.captureStream(20); }, shots.photos.at(-1));
await p.evaluate(() => App.go('check')); await cap('4. Scan with the camera. Images never leave the device'); await shot(800); await p.locator('.go .primary').click();
await p.waitForFunction(() => { const v = document.querySelector('video'); return v && v.videoWidth; }); await p.waitForTimeout(150); await shot(1100); await p.waitForSelector('.omr-rows', { timeout: 20000 }); await shot(1000);
await p.locator('.go .primary').click(); await p.waitForSelector('.score'); await p.waitForTimeout(400); await cap('5. Graded, with the reason for each mistake'); await shot(1300); await p.locator('.why').first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 260)); await shot(2000);
await p.evaluate(() => scrollTo(0, 0)); const again = p.locator('button', { hasText: 'New sheet from my mistakes' }); await cap('6. A new sheet: 70% from the mistakes'); await again.scrollIntoViewIfNeeded(); await shot(1300); await again.click(); await p.waitForTimeout(300); await shot(2000);
writeFileSync(F + 'list.json', JSON.stringify(list)); await b.close(); site.close(); console.log(`${list.length} frames, ${list.reduce((t, x) => t + x[1], 0) / 1000} s`);

// Version 2: renders the printed form, marks it with a "pencil", distorts it like a phone photo and reads it.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { run, cfg, OUT, CHROME } from './kit.mjs';
import { DPI, sheetPng, inPage, base } from './photo.mjs';
const answers = (n, seed) => { let s = seed + 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return Array.from({ length: n }, () => { const z = R(); return z < 0.08 ? { pick: null, smudge: R() < 0.5 ? 1 : undefined } : z < 0.13 ? { pick: -1 } : { pick: Math.floor(R() * 4), erased: R() < 0.12 ? Math.floor(R() * 4) : undefined }; }); };
const kinds = {
  'flat and bright': {}, 'tilted': { rot: 14, fill: 0.92, persp: 0.05 }, 'upside down': { rot: 183 }, 'on its side, landscape camera': { rot: 88, w: 1600, h: 1200 },
  'strong perspective': { persp: 0.14, fill: 0.86 }, 'dim light and noise': { light: 0.42, noise: 26 }, 'half in shadow': { shadow: 0.42 }, 'slightly blurred': { blur: 1.5 },
  'landscape camera, small sheet (1080p)': { w: 1920, h: 1080, fill: 0.96 }, 'light desk': { desk: 225, rot: -9, fill: 0.93 }, 'dark desk': { desk: 25, rot: 5, fill: 0.93 }
};
const tests = {};
for (const [name, d] of Object.entries(kinds)) tests[name] = async ({ open }) => {
  const p = await open({ ctx: { deviceScaleFactor: DPI / 96, viewport: { width: 900, height: 1200 } } });
  let rows = 0, ms = 0;
  for (let i = 0; i < 4; i++) {
    const total = [25, 20, 10, 15][i], c = cfg({ type: 'mc', total, seed: 40 + i, skills: i % 2 ? ['add_c', 'clk_qt'] : ['sub_b', 'mul_t', 'prb_1', 'frc_name', 'log_pat'] }), sheet = { cfg: c, student: i === 1 ? 7 : 0, shuffled: i === 1 };
    const png = await sheetPng(p, sheet), payload = await p.evaluate((s) => Engine.sheetPayload(s), sheet), marks = answers(total, i * 31 + name.length);
    const r = await p.evaluate(inPage, { png, marks, d: { ...base, ...d, seed: 100 * i + 7 + name.length, keep: i === 0 }, payload });
    if (r.jpg) writeFileSync(OUT + `omr-${name.replace(/\W+/g, '_')}.jpg`, Buffer.from(r.jpg.split(',')[1], 'base64'));
    assert.ok(!r.error && r.payload, `${name} #${i}: could not be read (${r.error})`);
    const silent = r.wrong.filter((w) => w.got.sure); // being sure and wrong is the worst kind of error
    assert.deepEqual(silent, [], `${name} #${i}: read wrongly while sure`); assert.ok(r.wrong.length <= 1, `${name} #${i}: ${JSON.stringify(r.wrong)}`);
    rows += total; ms += r.ms;
  }
  assert.ok(ms / 4 < 1000, 'reading took more than 1 second');
};
tests['a blank page and an image without a sheet are rejected'] = async ({ open }) => {
  const p = await open(); const r = await p.evaluate(async () => { await Omr.ready(); const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, 1200, 900); const a = Omr.read(c).error; x.fillStyle = '#000'; [[100, 100], [1000, 120], [980, 800], [110, 780], [500, 400]].forEach(([u, v]) => x.fillRect(u, v, 34, 34)); return [a, Omr.read(c).error]; });
  assert.deepEqual(r, ['marks', r[1]]); assert.ok(r[1]);
};
tests['choose photo → confirm → correct → result; classic sheet by code'] = async ({ open }) => {
  const p = await open({ ctx: { deviceScaleFactor: DPI / 96, viewport: { width: 900, height: 1200 } } }), c = cfg({ type: 'mc', total: 10, seed: 3, skills: ['sub_b', 'clk_qp'] });
  const key = await p.evaluate((c) => Engine.generate(c).map((q) => q.correct), c), marks = key.map((k, i) => ({ pick: i === 2 ? null : i === 4 ? (k + 1) % 4 : k }));
  const { jpg } = await p.evaluate(inPage, { png: await sheetPng(p, { cfg: c }), marks, d: { ...base, rot: 6, fill: 0.92 }, video: true });
  await p.evaluate(() => App.go('check')); await p.setInputFiles('input[type=file]', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg.split(',')[1], 'base64') });
  await p.waitForSelector('.omr-rows', { timeout: 20000 }); await p.screenshot({ path: OUT + 'confirm.png' });
  await p.locator('.omr-row').nth(2).locator('button').nth(key[2]).click(); await p.locator('.go .primary').click();
  assert.match(await p.locator('.score').innerText(), /10 soruda 9 doğru/);
  const o = cfg({ skills: ['sub_b'], seed: 8 }), code = await p.evaluate((c) => Engine.sheetLabel({ cfg: c }), o);
  await p.evaluate(() => App.go('check')); await p.locator('.card input').first().fill(code.toLowerCase()); await p.keyboard.press('Enter');
  await p.locator('.verdict').nth(1).click(); const bad = await p.evaluate((c) => Engine.mistakesOf(Engine.generate(c)[1]).find((m) => m[1] === 'borrow_flip')[0], o);
  await p.locator('.given input').fill(String(bad)); await p.locator('.go .primary').click();
  assert.match(await p.locator('.score').innerText(), /10 soruda 9 doğru/); assert.match(await p.locator('.why').first().innerText(), /Onluk bozmamış/);
};
tests['the bundled sample forms can be tried without paper'] = async ({ open }) => {
  for (const locale of ['tr-TR', 'en-US']) { const p = await open({ ctx: { locale } }, '#check'); await p.locator('.sample button').click(); await p.waitForSelector('.omr-rows', { timeout: 20000 }); assert.equal(await p.locator('.omr-row.unsure').count(), 0); await p.locator('.go .primary').click(); assert.match(await p.locator('.score').innerText(), locale === 'tr-TR' ? /10 soruda 7 doğru/ : /7 out of 10/); }
};
await run('Reading answer sheets', tests);

// Live camera: Chrome's fake camera shows an image of the same sheet
{
  const { serve } = await import('./serve.mjs'), site = await serve(), c = cfg({ type: 'mc', total: 20, seed: 12, skills: ['add_c', 'sub_b'] });
  const exe = CHROME;
  let b = await chromium.launch({ executablePath: exe }), p = await (await b.newContext({ deviceScaleFactor: DPI / 96, viewport: { width: 900, height: 1200 } })).newPage(); await p.goto(site.url);
  const key = await p.evaluate((c) => Engine.generate(c).map((q) => q.correct), c), { jpg } = await p.evaluate(inPage, { png: await sheetPng(p, { cfg: c }), marks: key.map((k, i) => ({ pick: i < 5 ? (k + 2) % 4 : k })), d: { ...base, w: 1920, h: 1080, rot: 3, fill: 0.93 }, video: true });
  // Four students' sheets one after another for continuous scanning
  const NAMES = ['Ali', 'Ayşe', 'Can', 'Ece'], serial = [];
  for (let n = 1; n <= 4; n++) {
    const sheet = { cfg: c, student: n, shuffled: true, name: NAMES[n - 1] }, k = await p.evaluate((s) => Engine.questionsOf(s).map((q) => q.correct), sheet);
    serial.push((await p.evaluate(inPage, { png: await sheetPng(p, sheet), marks: k.map((v, i) => ({ pick: i < n ? (v + 1) % 4 : v })), d: { ...base, w: 1920, h: 1080, rot: n * 2 - 4, fill: 0.93, seed: 900 + n }, video: true })).jpg);
  }
  await b.close(); const bin = (j) => Buffer.from(j.split(',')[1], 'base64');
  writeFileSync(OUT + 'cam.mjpeg', Buffer.concat(Array(30).fill(bin(jpg)))); writeFileSync(OUT + 'serial.mjpeg', Buffer.concat(serial.flatMap((j) => Array(60).fill(bin(j)))));
  const live = async (file, title, fn) => {
    const b = await chromium.launch({ executablePath: exe, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${OUT}${file}`] });
    const p = await (await b.newContext({ locale: 'tr-TR', permissions: ['camera'], viewport: { width: 900, height: 900 } })).newPage(); p.setDefaultTimeout(30000); await p.goto(site.url + '?lang=tr#check');
    try { await fn(p); console.log('  ✓ ' + title); }
    catch (e) { process.exitCode = 1; await p.screenshot({ path: OUT + 'cam-error.png' }); console.log(`  ✗ ${title}`, String(e).slice(0, 300), await p.locator('.cam-status').innerText({ timeout: 500 }).catch(() => '')); }
    await b.close();
  };
  await Promise.all([
    live('cam.mjpeg', 'live camera (with a fake camera feed)', async (p) => { await p.locator('.go .primary').click(); await p.waitForSelector('.omr-rows'); await p.locator('.go .primary').click(); assert.match(await p.locator('.score').innerText(), /20 soruda 15 doğru/); }),
    live('serial.mjpeg', 'continuous scan: four sheets reach the report with the right name and score', async (p) => {
      await p.evaluate(([names, c]) => { Store.data.classes = [{ id: 'x', name: '3-A', students: names, tests: [] }]; ClassTools.createTest(Store.data.classes[0], c, true); App.go('serial'); }, [NAMES, c]);
      await p.waitForFunction(() => document.querySelectorAll('.scan-item').length === 4); await p.screenshot({ path: OUT + 'serial.png' });
      const got = await p.locator('.scan-item').allInnerTexts(); NAMES.forEach((n, i) => assert.ok(got.some((g) => g.replace(/\s+/g, ' ').startsWith(`${n} ${20 - i - 1}/20`)), n + ': ' + got.join(' | ')));
      await p.locator('.serial .go button').click(); assert.match(await p.locator('main').innerText(), /4 \/ 4 kâğıt okundu/);
    })
  ]);
  site.close();
}

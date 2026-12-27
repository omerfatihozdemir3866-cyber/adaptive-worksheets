// Backup file, merging two devices, Google Drive sync and Sheets export (against a fake Google)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { run, cfg, OUT } from './kit.mjs';
const M = createRequire(import.meta.url)('../js/merge.js');
/** An in-memory Google: sign-in script, Drive files and one spreadsheet */
const fakeGoogle = () => {
  const g = { files: [], n: 0, calls: [], scopes: [], fail: 0, sheets: {} };
  g.attach = async (ctx) => {
    await ctx.addInitScript(() => { Object.defineProperty(window, 'CONFIG', { get: () => ({ googleClientId: 'test-id', supportUrl: '' }), set() {} }); });
    await ctx.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken(){window.asked=c;setTimeout(()=>window.deny?c.error_callback({type:'popup_closed'}):c.callback({access_token:'tok',expires_in:3600,scope:c.scope}),10)}}),hasGrantedAllScopes:(r,s)=>r.scope===s,revoke:(t,cb)=>{window.revoked=t;cb()}}}}` }));
    await ctx.route(/googleapis\.com/, async (r) => {
      const q = r.request(), u = new URL(q.url()), m = q.method(); g.calls.push(m + ' ' + u.pathname); const json = (o, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
      if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (q.headers().authorization !== 'Bearer tok' || g.fail) return json({}, g.fail || 401);
      const id = u.pathname.split('/').pop();
      if (u.host === 'sheets.googleapis.com') {
        if (m === 'POST' && id === 'spreadsheets') { const b = JSON.parse(q.postData()); g.files.push({ id: 'book1', name: b.properties.title, mimeType: 'application/vnd.google-apps.spreadsheet' }); g.book = b.sheets.map((s) => ({ properties: s.properties, rows: s.data[0].rowData.map((x) => x.values) })); return json({ spreadsheetId: 'book1', sheets: g.book }); }
        if (m === 'POST') { for (const x of JSON.parse(q.postData()).requests) { const at = (n) => g.book.find((s) => s.properties.sheetId === n); if (x.addSheet) { assert.ok(!at(x.addSheet.properties.sheetId)); g.book.push({ properties: x.addSheet.properties, rows: [] }); } if (x.updateCells) { const s = at((x.updateCells.start || x.updateCells.range).sheetId); s.rows = x.updateCells.rows ? x.updateCells.rows.map((v) => v.values) : []; } if (x.appendCells) at(x.appendCells.sheetId).rows.push(...x.appendCells.rows.map((v) => v.values)); } return json({}); }
        return json({ spreadsheetId: 'book1', sheets: g.book.map((s) => ({ properties: s.properties })) });
      }
      if (u.pathname === '/drive/v3/files') { const [, name, type] = /name='(.*)' and mimeType='(.*)' and trashed/.exec(u.searchParams.get('q')); return json({ files: g.files.filter((f) => f.name === name && f.mimeType === type).map((f) => ({ id: f.id })) }); }
      if (m === 'GET') return json(JSON.parse(g.files.find((f) => f.id === id).body));
      if (m === 'PATCH') { g.files.find((f) => f.id === id).body = q.postData(); return json({ id }); }
      const parts = q.postData().split('--ck'), part = (i) => parts[i].split('\r\n\r\n')[1].trim(), meta = JSON.parse(part(1)); g.files.push({ ...meta, id: 'f' + ++g.n, body: part(2) }); return json({ id: 'f' + g.n });
    });
  };
  return g;
};
const device = async (browser, site, g) => { const off = () => { Object.defineProperty(window, 'CONFIG', { get: () => ({ googleClientId: '', supportUrl: '' }), set() {} }); }; const c = await browser.newContext({ locale: 'en-US', viewport: { width: 1000, height: 900 }, serviceWorkers: 'block' }); if (g) await g.attach(c); else await c.addInitScript(off); const p = await c.newPage(); p.setDefaultTimeout(8000); await p.goto(site.url); await p.waitForSelector('#main > *'); return p; };
const solve = (p, seed, skill, wrong) => p.evaluate(([c, w]) => { const qs = Engine.generate(c), t = { cfg: c, questions: qs, responses: qs.map((q, i) => (i < w ? q.answer + 1 : q.answer)), idx: 0, elapsed: 9, checked: [] }; App.finish(t); }, [cfg({ seed, skills: [skill], cur: 'USD' }), wrong]);
const summary = (p) => p.evaluate(() => ({ log: Store.data.log.length, solved: Progress.solved(), stats: Store.data.stats, classes: Store.data.classes.map((c) => [c.name, c.students.length, Object.keys((c.tests[0] || { results: {} }).results).length]) }));
const connect = async (p) => { await p.locator('.cloud-btn').click(); await p.locator('dialog .primary').click(); await p.waitForSelector('.cloud-btn[data-state=ok]'); };
const tests = {
  async 'merging: same result in any order, twice changes nothing, hostile input is dropped'() {
    const entry = (id, at, sk) => ({ id, at, d: '2026-12-0' + at, code: '', right: 1, total: 2, sec: 5, sk }), A = { log: [entry('a', 1, { add_c: '10' }), entry('c', 3, { sub_b: '01' })], badges: { first: '2026-12-01' }, best: { k: { sec: 50, right: 9, d: '2026-12-01' } }, classes: [{ id: 'k', mod: 1, name: 'Old', students: ['A'], tests: [{ id: 't', at: 1, shuffled: true, codes: 'ABCDEFGHJ', results: { 1: { at: 1, right: 5, total: 10 } } }] }] };
    const B = { log: [entry('b', 2, { add_c: '11' }), entry('c', 3, { sub_b: '01' })], badges: { first: '2026-12-02', perfect: '2026-12-02' }, best: { k: { sec: 40, right: 9, d: '2026-12-02' } }, classes: [{ id: 'k', mod: 2, name: 'New', students: ['A', 'B'], tests: [{ id: 't', at: 1, shuffled: true, codes: 'ABCDEFGHJ', results: { 1: { at: 2, right: 6, total: 10 }, 2: { at: 1, right: 7, total: 10 } } }] }] };
    const x = M.merge(A, B), y = M.merge(B, A); assert.deepEqual(x, y); assert.deepEqual(M.merge(x, B), x); assert.equal(x.log.length, 3); assert.deepEqual(x.stats.add_c, { right: 3, wrong: 1, last: [1, 0, 1, 1] }); assert.equal(x.best.k.sec, 40); assert.equal(x.badges.first, '2026-12-01');
    assert.deepEqual([x.classes[0].name, x.classes[0].tests[0].results[1].right, x.classes[0].tests[0].results[2].right], ['New', 6, 7]); assert.equal(M.merge(x, { gone: { k: 9 } }).classes.length, 0); assert.equal(M.merge({ classes: A.classes, gone: { k: 9 } }, { classes: [{ ...B.classes[0], mod: 10 }] }).classes.length, 1);
    const evil = M.clean(JSON.parse('{"log":[{"id":"<b>","d":"2026-12-01"},{"id":"ok","d":"2026-12-01","right":"x","sk":{"__proto__":"1","add_c":"9"}},null],"best":{"__proto__":{"sec":1,"d":"2026-12-01"}},"classes":[{"id":"k","name":{"a":1},"students":[1,"B"],"tests":[{"id":"t","codes":"<script>"}]}],"photo":"data:image/png;base64,AAAA"}'));
    assert.deepEqual([evil.log.length, evil.log[0].sk, evil.best, evil.classes[0].name, evil.classes[0].tests, evil.photo], [1, {}, {}, '', [], undefined]); assert.equal({}.sec, undefined);
  },
  async 'backup file: export, restore on another device, bring back a deleted class'({ browser, site }) {
    const [a, b] = await Promise.all([device(browser, site), device(browser, site)]); await solve(a, 1, 'add_c', 3); await a.evaluate(() => { Store.data.classes = [{ id: 'k1', mod: Date.now(), name: '3-A', students: ['Emma', 'Liam'], tests: [] }]; Store.save(); }); assert.equal(await a.locator('.cloud-btn').count(), 0, 'no Google button without a client ID');
    await a.locator('#bar .icon:not(.cloud-btn)').last().click(); const [dl] = await Promise.all([a.waitForEvent('download'), a.locator('text=Download backup').click()]), file = await dl.path(), raw = readFileSync(file, 'utf8'); assert.ok(!/base64|"cfg"/.test(raw));
    const load = async (p, name, body) => { await p.evaluate(() => App.go('home')); await p.locator('#bar .icon:not(.cloud-btn)').last().click(); await p.setInputFiles('dialog input[type=file]', { name, mimeType: 'application/json', buffer: Buffer.from(body) }); };
    await solve(b, 2, 'sub_b', 0); await load(b, 'x.json', raw); await b.waitForFunction(() => Store.data.classes.length === 1); await load(b, 'x.json', raw).catch(() => {}); const s = await summary(b); assert.deepEqual([s.log, s.solved, s.stats.add_c.wrong, s.classes], [2, 20, 3, [['3-A', 2, 0]]]);
    await b.keyboard.press('Escape'); await b.evaluate(() => { Store.data.gone.k1 = Date.now(); Store.data.classes = []; Store.save(); }); await load(b, 'x.json', raw); await b.waitForFunction(() => Store.data.classes.length === 1);
    await load(b, 'x.json', '{"app":"other"}'); await b.waitForFunction(() => /not a backup/.test(document.getElementById('toast').textContent)); await a.context().close(); await b.context().close();
  },
  async 'Drive: two devices solve offline and merge; expired token and cancel are safe'({ browser, site }) {
    const g = fakeGoogle(), [a, b] = await Promise.all([device(browser, site, g), device(browser, site, g)]); assert.equal(await a.evaluate(() => typeof google), 'undefined', 'Google is not contacted before consent');
    await solve(a, 1, 'add_c', 2); await solve(b, 2, 'add_c', 5); await a.evaluate(() => { window.deny = true; }); await a.locator('.cloud-btn').click(); await a.locator('dialog .primary').click(); await a.waitForFunction(() => /not completed/.test(document.getElementById('toast').textContent)); assert.equal(g.files.length, 0); await a.evaluate(() => { window.deny = false; });
    await connect(a); assert.equal(await a.evaluate(() => asked.scope), 'https://www.googleapis.com/auth/drive.file'); await connect(b); await a.locator('.cloud-btn').click(); await a.waitForFunction(() => Store.data.log.length === 2 && document.querySelector('.cloud-btn').dataset.state === 'ok');
    assert.equal(g.files.length, 1); const [x, y] = [await summary(a), await summary(b)]; assert.deepEqual(x, y); assert.deepEqual([x.solved, x.stats.add_c.wrong], [20, 7]);
    await solve(a, 3, 'mul_t', 0); await a.waitForFunction(() => document.querySelector('.cloud-btn').dataset.state === 'ok'); for (let i = 0; i < 40 && JSON.parse(g.files[0].body).log.length < 3; i++) await a.waitForTimeout(150); assert.equal(JSON.parse(g.files[0].body).log.length, 3, 'syncs by itself after a test');
    g.fail = 401; await solve(b, 4, 'mul_t', 0); await b.waitForSelector('.cloud-btn[data-state=wait]'); g.fail = 0; await b.locator('.cloud-btn').click(); await b.waitForSelector('.cloud-btn[data-state=ok]'); assert.equal((await summary(b)).log, 4);
    await b.locator('#bar .icon:not(.cloud-btn)').last().click(); await b.locator('text=Disconnect').click(); assert.equal(await b.evaluate(() => revoked), 'tok'); assert.ok(!(await b.evaluate(() => localStorage.getItem('ck.v1'))).includes('tok"')); await a.context().close(); await b.context().close();
  },
  async 'Sheets: a class test becomes one tab, exporting again updates it'({ browser, site }) {
    const g = fakeGoogle(), p = await device(browser, site, g); await connect(p);
    const open = () => p.evaluate(() => { const c = Store.data.classes[0]; App.go('classreport', { c, t: c.tests[0] }); });
    await p.evaluate((c) => { Store.data.classes = [{ id: 'x', mod: 1, name: "3/A 'Stars'", students: ['=HYPERLINK("http://x")', 'Liam', 'Mia'], tests: [] }]; ClassTools.createTest(Store.data.classes[0], c, true); window.scan = (n, w) => { const s = { cfg: c, student: n, shuffled: true }, qs = Engine.questionsOf(s); ClassStore.record(s, Engine.grade(qs, qs.map((q, i) => (i < w ? (q.correct + 1) % 4 : q.correct)))); }; scan(1, 2); scan(2, 5); }, cfg({ type: 'mc', cur: 'USD' }));
    await open(); await p.locator('text=Export to Google Sheets').click(); await p.waitForSelector('text=Open the spreadsheet'); assert.match(await p.locator('dialog a').getAttribute('href'), /^https:\/\/docs\.google\.com\/spreadsheets\/d\/book1\//); await p.keyboard.press('Escape');
    const v = (c) => c && c.userEnteredValue && Object.values(c.userEnteredValue)[0], tab = g.book[1]; assert.equal(g.book.length, 2); assert.equal(v(tab.rows[0][1]), '=IFERROR(AVERAGE(G4:G),"")'); assert.deepEqual(tab.rows[3].map(v).slice(0, 7), [1, '=HYPERLINK("http://x")', 8, 2, 0, 10, 0.8]); assert.ok(tab.rows[3][1].userEnteredValue.stringValue, 'names are never formulas'); assert.equal(v(tab.rows[5][2]), undefined);
    assert.equal(v(g.book[0].rows[1][2]), `='${tab.properties.title}'!B1`); assert.ok(!/['/]/.test(tab.properties.title));
    await p.evaluate(() => scan(3, 0)); await open(); await p.locator('text=Export to Google Sheets').click(); await p.waitForSelector('text=Open the spreadsheet'); assert.equal(g.book.length, 2); assert.equal(g.book[0].rows.length, 2); assert.equal(v(g.book[1].rows[5][2]), 10); await p.context().close();
  }
};
await run('Backup, Drive and Sheets', tests);

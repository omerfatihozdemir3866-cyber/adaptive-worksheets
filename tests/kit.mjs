// Shared parts of the browser tests
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
export const ROOT = fileURLToPath(new URL('..', import.meta.url)), OUT = ROOT + 'tests/out/';
mkdirSync(OUT, { recursive: true });
export const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && existsSync(p));
export async function run(name, tests, launch = {}) {
  const site = await serve(), browser = await chromium.launch({ executablePath: CHROME, ...launch });
  let bad = 0;
  const only = process.argv[2];
  const queue = Object.entries(tests).filter(([t]) => !only || t.includes(only)); // a few at a time, so a slow computer does not cause timeouts
  const one = async ([title, fn]) => {
    const errors = [], ctxs = [];
    const open = async (o = {}, hash = '') => {
      const c = await browser.newContext({ viewport: { width: 1000, height: 900 }, locale: 'tr-TR', serviceWorkers: o.sw ? 'allow' : 'block', ...o.ctx }); ctxs.push(c);
      const p = await c.newPage(); p.setDefaultTimeout(12000); p.setDefaultNavigationTimeout(30000);
      p.on('pageerror', (e) => errors.push('page error: ' + e.message));
      p.on('console', (m) => { if (m.type() === 'error' && !/service ?worker|ERR_INTERNET_DISCONNECTED/i.test(m.text()) && !/favicon\.ico$/.test(m.location().url)) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
      const tr = !(o.ctx && o.ctx.locale) || o.ctx.locale === 'tr-TR'; await p.goto((o.url || site.url + (tr && !o.plain ? '?lang=tr' : '')) + hash); await p.waitForSelector('#main > *'); return p;
    };
    const t0 = Date.now();
    try { await fn({ open, site, browser }); if (errors.length) throw new Error(errors.join('\n')); console.log(`  ✓ ${title} (${Date.now() - t0} ms)`); }
    catch (e) { bad++; console.log(`  ✗ ${title}\n    ${String(e.stack || e).split('\n').slice(0, 7).join('\n    ')}`); }
    await Promise.all(ctxs.map((c) => c.close().catch(() => {})));
  };
  await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) await one(queue.shift()); }));
  await browser.close(); site.close();
  console.log(bad ? `${name}: ${bad} tests FAILED` : `${name}: all passed`);
  process.exitCode = bad ? 1 : 0;
}
export const cfg = (o) => ({ type: 'open', grade: 3, diff: 2, cur: 'TRY', seed: 5, total: 10, skills: ['add_c'], ...o });

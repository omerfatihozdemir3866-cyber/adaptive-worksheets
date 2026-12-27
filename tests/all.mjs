// Runs every suite, two at a time, and reports all failures instead of stopping at the first one
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const queue = ['engine', 'omr', 'studio', 'browser', 'help', 'class', 'sync', 'english', 'guide', 'words']; let bad = 0;
const one = (name) => new Promise((ok) => { let out = ''; const p = spawn(process.execPath, [fileURLToPath(new URL(`${name}.test.mjs`, import.meta.url))]); p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => { if (code) bad++; console.log(`== ${name}${code ? ' FAILED' : ''}\n${out.trimEnd()}`); ok(); }); });
await Promise.all([0, 1].map(async () => { while (queue.length) await one(queue.shift()); }));
console.log(bad ? `\n${bad} suites FAILED` : '\nEverything passed'); process.exitCode = bad ? 1 : 0;

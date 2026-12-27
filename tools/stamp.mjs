// Writes the offline file list and version stamp into sw.js. Before publishing: npm run stamp
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = /vendor\/opencv\.js$|\.txt$|js\/topics\/index\.js$/; // opencv is only downloaded when the camera is opened
const walk = (d) => readdirSync(ROOT + d).flatMap((f) => (statSync(ROOT + d + f).isDirectory() ? walk(d + f + '/') : [d + f]));
export function stamp() {
  const files = ['index.html', 'privacy.html', 'manifest.webmanifest', ...['css/', 'js/', 'icons/', 'samples/', 'vendor/'].flatMap(walk)].filter((f) => !SKIP.test(f)).sort();
  const hash = createHash('sha256');
  files.forEach((f) => hash.update(f).update(readFileSync(ROOT + f)));
  return readFileSync(ROOT + 'sw.js', 'utf8').replace(/^const VERSION = .*$/m, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`).replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(['./', ...files])};`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(ROOT + 'sw.js', stamp()); console.log('sw.js updated'); }

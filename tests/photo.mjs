// Turns a printed sheet into a realistic phone photo (shared by the tests and tools/demo.mjs)
export const DPI = 170;
/** Image of the first page of a sheet (the real print layout) */
export async function sheetPng(p, sheet) {
  await p.evaluate((s) => App.print([s]), sheet);
  await p.addStyleTag({ content: '.page{content-visibility:visible!important;outline:0!important;box-shadow:none!important}' });
  return (await p.locator('.page').first().screenshot({ scale: 'device' })).toString('base64');
}
/** In the browser: mark, distort, read */
export const inPage = async ({ png, marks, d, payload, video }) => {
  await Omr.ready(); const cv = Omr.cv, img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
  let s = d.seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, G = Sheet.GEO;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'), k = img.width / 210; x.drawImage(img, 0, 0);
  const scribble = (row, col, tone, cover) => { // pencil scribble
    const cx = G.cols[col] * k, cy = (G.rows.y + row * G.rows.pitch) * k, r = G.r * k * cover; x.strokeStyle = `rgba(${tone},${tone},${tone + 6},.82)`; x.lineWidth = 0.55 * k; x.beginPath();
    for (let i = 0; i <= 26; i++) { const a = i * 2.4 + R(), q = r * (0.25 + 0.75 * R()); const X = cx + Math.cos(a) * q, Y = cy + Math.sin(a) * q; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke();
  };
  marks.forEach((m, i) => { if (m.pick === null) { if (m.smudge !== undefined) { scribble(i, m.smudge, 205, 0.8); } return; } (m.pick === -1 ? [0, 2] : [m.pick]).forEach((o) => scribble(i, o, 60 + R() * 60, 0.8 + R() * 0.25)); if (m.erased !== undefined && m.erased !== m.pick) scribble(i, m.erased, 210, 0.8); });
  // scene: desk background + perspective + rotation
  const W = d.w, H = d.h, src = cv.imread(c), out = new cv.Mat(), a = d.rot * Math.PI / 180, f = d.fill * Math.min(W / (Math.abs(210 * Math.cos(a)) + Math.abs(297 * Math.sin(a))), H / (Math.abs(297 * Math.cos(a)) + Math.abs(210 * Math.sin(a))));
  const cor = [[-105, -148.5], [105, -148.5], [105, 148.5], [-105, 148.5]].map(([u, v]) => { const X = (u * Math.cos(a) - v * Math.sin(a)) * f, Y = (u * Math.sin(a) + v * Math.cos(a)) * f, j = d.persp * Math.min(W, H); return [W / 2 + X + (R() - 0.5) * j, H / 2 + Y + (R() - 0.5) * j]; });
  const A = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, c.width, 0, c.width, c.height, 0, c.height]), B = cv.matFromArray(4, 1, cv.CV_32FC2, cor.flat()), M = cv.getPerspectiveTransform(A, B);
  cv.warpPerspective(src, out, M, new cv.Size(W, H), cv.INTER_AREA, cv.BORDER_CONSTANT, new cv.Scalar(d.desk, d.desk * 0.8, d.desk * 0.6, 255));
  if (d.blur) cv.GaussianBlur(out, out, new cv.Size(0, 0), d.blur);
  const o = document.createElement('canvas'); cv.imshow(o, out); [src, out, A, B, M].forEach((m) => m.delete());
  const y = o.getContext('2d'), im = y.getImageData(0, 0, W, H), p = im.data, gx = R() - 0.5, gy = R() - 0.5; // light gradient, shadow, noise
  for (let i = 0; i < W * H; i++) { const u = (i % W) / W - 0.5, v = Math.floor(i / W) / H - 0.5; let l = d.light * (1 + d.grad * (gx * u + gy * v) * 2); if (d.shadow && u + v * 0.6 > 0.12) l *= 1 - d.shadow; const n = (R() + R() - 1) * d.noise; for (let q = 0; q < 3; q++) p[i * 4 + q] = p[i * 4 + q] * l + n; }
  y.putImageData(im, 0, 0);
  const jpg = o.toDataURL('image/jpeg', 0.75); if (video) return { jpg };
  const j = new Image(); j.src = jpg; await j.decode(); const cc = Omr.toCanvas(j, W, H, 1600), t = performance.now(), r = Omr.read(cc);
  const res = { ms: performance.now() - t, error: r.error, payload: r.sheet && Engine.sheetPayload(r.sheet) === payload, picks: r.picks, jpg: d.keep ? jpg : null };
  if (r.rows) res.wrong = marks.flatMap((m, i) => (r.picks[i].pick === m.pick ? [] : [{ i, want: m.pick, got: r.picks[i], v: r.rows[i].map((z) => +z.v.toFixed(2)) }]));
  return res;
};
export const base = { w: 1200, h: 1600, rot: 0, persp: 0.02, fill: 0.95, desk: 120, blur: 0.6, light: 0.95, grad: 0.2, shadow: 0, noise: 14, seed: 5 };

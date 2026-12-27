/*
 * Answer sheet reader. The image never leaves the device; OpenCV.js and jsQR run in the browser.
 * Steps: four corner squares → orientation and code (QR) → perspective correction → bubble fill measurement
 */
(function (root) {
  'use strict';
  const E = root.Engine;
  let cv = null, loading = null;
  const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
  /** Loads the libraries on first use (OpenCV is about 8 MB). */
  function ready() {
    if (!loading) {
      loading = (async () => {
        await Promise.all([root.jsQR ? null : script('vendor/jsQR.js'), root.cv ? null : script('vendor/opencv.js')]);
        let m = root.cv;
        if (m instanceof Promise) m = await m;
        else if (!m.Mat) await new Promise((ok) => { m.onRuntimeInitialized = ok; });
        cv = m;
      })().catch((e) => { loading = null; throw e; });
    }
    return loading;
  }

  /* ---------- 1. corner squares ---------- */
  function findMarks(gray, W, H, div, C) {
    const bin = new cv.Mat(), contours = new cv.MatVector(), hier = new cv.Mat(), out = [];
    const block = Math.max(15, Math.round(Math.min(W, H) / div) | 1);
    cv.adaptiveThreshold(gray, bin, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY_INV, block, C);
    cv.findContours(bin, contours, hier, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    const min = (Math.min(W, H) * 0.012) ** 2, max = (Math.min(W, H) * 0.09) ** 2;
    for (let i = 0; i < contours.size(); i++) {
      const c = contours.get(i), area = cv.contourArea(c);
      if (area > min && area < max) {
        const r = cv.minAreaRect(c), a = r.size.width, b = r.size.height, ratio = Math.min(a, b) / Math.max(a, b);
        if (ratio > 0.55 && area / (a * b) > 0.8) {
          // is it really solid inside (QR finder patterns are rings)
          const k = 0.32, ang = (r.angle * Math.PI) / 180, ux = Math.cos(ang), uy = Math.sin(ang);
          let dark = 0, n = 0;
          for (let u = -k; u <= k; u += k / 3) for (let v = -k; v <= k; v += k / 3) {
            const x = Math.round(r.center.x + u * a * ux - v * b * uy), y = Math.round(r.center.y + u * a * uy + v * b * ux);
            if (x >= 0 && y >= 0 && x < W && y < H) { n++; if (bin.data[y * W + x]) dark++; }
          }
          if (dark / n > 0.9) out.push({ x: r.center.x, y: r.center.y, area });
        }
      }
      c.delete();
    }
    bin.delete(); contours.delete(); hier.delete();
    // merge the inner and outer outline of the same square
    return out.filter((m, i) => !out.some((o, j) => j < i && Math.hypot(o.x - m.x, o.y - m.y) < Math.sqrt(m.area) / 2)).sort((a, b) => b.area - a.area).slice(0, 14);
  }
  const cross = (a, b, c) => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  /** Quadrilaterals that could be the sheet corners, clockwise; most likely first */
  function quads(ms) {
    const out = [], n = ms.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) for (let l = k + 1; l < n; l++) {
      const q = [ms[i], ms[j], ms[k], ms[l]], areas = q.map((m) => m.area), spread = Math.max(...areas) / Math.min(...areas);
      if (spread > 4) continue;
      const cx = q.reduce((t, m) => t + m.x, 0) / 4, cy = q.reduce((t, m) => t + m.y, 0) / 4;
      q.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
      if (![0, 1, 2, 3].every((t) => cross(q[t], q[(t + 1) % 4], q[(t + 2) % 4]) > 0)) continue;
      const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), s = [d(q[0], q[1]), d(q[1], q[2]), d(q[2], q[3]), d(q[3], q[0])];
      const w = (s[0] + s[2]) / 2, h = (s[1] + s[3]) / 2, ratio = Math.min(w, h) / Math.max(w, h);
      if (ratio < 0.42 || Math.max(s[0], s[2]) / Math.min(s[0], s[2]) > 1.9 || Math.max(s[1], s[3]) / Math.min(s[1], s[3]) > 1.9) continue;
      // ratio of square side to sheet side: 7 mm / 187 mm
      const side = Math.sqrt(areas.reduce((a, b) => a + b) / 4), fit = Math.abs(Math.log((side / Math.sqrt(w * h)) / (7 / Math.sqrt(187 * 274))));
      if (fit > 0.5) continue;
      out.push({ q, score: fit + Math.abs(ratio - 187 / 274) + Math.log(spread) * 0.3, tall: h >= w });
    }
    return out.sort((a, b) => a.score - b.score).slice(0, 6);
  }

  /* ---------- 2–3. correction ---------- */
  /** Cuts a rectangle of the sheet (in mm) out flat, at S pixels per mm */
  function crop(gray, marks, x, y, w, h, S) {
    const G = root.Sheet.GEO.marks;
    const src = cv.matFromArray(4, 1, cv.CV_32FC2, marks.flatMap((m) => [m.x, m.y])), dst = cv.matFromArray(4, 1, cv.CV_32FC2, G.flatMap(([a, b]) => [(a - x) * S, (b - y) * S]));
    const M = cv.getPerspectiveTransform(src, dst), out = new cv.Mat();
    cv.warpPerspective(gray, out, M, new cv.Size(Math.round(w * S), Math.round(h * S)), cv.INTER_LINEAR, cv.BORDER_REPLICATE);
    const res = { data: new Uint8Array(out.data), w: out.cols, h: out.rows };
    [src, dst, M, out].forEach((m) => m.delete());
    return res;
  }
  function qrIn(img) {
    const rgba = new Uint8ClampedArray(img.w * img.h * 4);
    for (let i = 0; i < img.data.length; i++) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = img.data[i]; rgba[i * 4 + 3] = 255; }
    const r = root.jsQR(rgba, img.w, img.h, { inversionAttempts: 'dontInvert' });
    return r ? r.data : null;
  }

  /* ---------- 4. bubbles ---------- */
  function bubbles(gray, marks, n) {
    const G = root.Sheet.GEO, S = 6, X = 154, Y = G.rows.y - 8, img = crop(gray, marks, X, Y, 48, (n - 1) * G.rows.pitch + 16, S);
    const px = (x, y) => { const a = Math.round((x - X) * S), b = Math.round((y - Y) * S); return a < 0 || b < 0 || a >= img.w || b >= img.h ? 255 : img.data[b * img.w + a]; };
    const ring = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8) * G.r, Math.sin(i * Math.PI / 8) * G.r]);
    const disc = []; for (let u = -2; u <= 2; u += 0.25) for (let v = -2; v <= 2; v += 0.25) if (u * u + v * v <= 4) disc.push([u, v]);
    const patch = (x, y) => { let t = 0; for (let u = -0.4; u <= 0.4; u += 0.2) for (let v = -0.4; v <= 0.4; v += 0.2) t += px(x + u, y + v); return t / 25; };
    let ox = 0, oy = 0; // follow the curl of the paper row by row
    const rows = [];
    for (let i = 0; i < n; i++) {
      const y0 = G.rows.y + i * G.rows.pitch;
      let best = Infinity, bx = ox, by = oy;
      for (let dx = -1; dx <= 1; dx += 0.25) for (let dy = -1; dy <= 1; dy += 0.25) {
        let s = 0;
        G.cols.forEach((cx) => ring.forEach(([u, v]) => { s += px(cx + ox + dx + u, y0 + oy + dy + v); }));
        s = s / (ring.length * 4) + (dx * dx + dy * dy) * 3;
        if (s < best) { best = s; bx = ox + dx; by = oy + dy; }
      }
      ox = Math.max(-2, Math.min(2, bx)); oy = Math.max(-2, Math.min(2, by));
      rows.push(G.cols.map((cx, k) => {
        const x = cx + ox, y = y0 + oy;
        // brightness of the blank paper nearby; at a shadow edge both sides are tried separately
        const near = [[-4.15, 0], [4.15, 0], [-4.1, -3.4], [4.1, -3.4], [-4.1, 3.4], [4.1, 3.4]].map(([u, v]) => patch(x + u, y + v)).sort((a, b) => b - a);
        const ink = disc.reduce((t, [u, v]) => t + px(x + u, y + v), 0) / disc.length, fill = (bg) => 1 - Math.min(1, ink / Math.max(30, bg));
        return { v: fill(near[2]), low: fill(near[4]) };
      }));
    }
    return rows;
  }
  /** Turns fill ratios into options: 0–3 option, null blank, -1 more than one mark */
  function decide(cells) {
    const a = decideBy(cells.map((r) => r.map((c) => c.v))), b = decideBy(cells.map((r) => r.map((c) => c.low)));
    return a.map((x, i) => (x.pick === b[i].pick ? { pick: x.pick, sure: x.sure && b[i].sure } : { pick: b[i].sure ? b[i].pick : x.pick, sure: false }));
  }
  function decideBy(rows) {
    const low = rows.map((r) => r.slice().sort((a, b) => a - b)[1]).sort((a, b) => a - b), base = low[Math.floor(low.length / 2)];
    return rows.map((r) => {
      const v = r.map((x) => x - base), i = v.indexOf(Math.max(...v)), m1 = v[i], m2 = Math.max(...v.filter((_, k) => k !== i));
      if (m1 < 0.12) return { pick: null, sure: m1 < 0.07 };
      if (m2 > 0.12 && m2 > m1 * 0.6) return { pick: -1, sure: false };
      return { pick: i, sure: m1 > 0.17 && m2 < Math.max(0.08, m1 * 0.42) };
    });
  }

  /**
   * Reads the sheet in an image. source: canvas
   * Returns { sheet, picks:[{pick, sure}] } · { sheet, classic:true } · { error:'marks'|'code' }
   */
  function read(canvas, opt) {
    const W = canvas.width, H = canvas.height, rgba = cv.matFromImageData(canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H)), gray = new cv.Mat();
    cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY); rgba.delete();
    try {
      const Q = root.Sheet.GEO.qr;
      let found = 0;
      // Wide window first; if a hard shadow sticks to a square, a narrow window and a higher threshold
      for (const [div, C] of opt && opt.quick ? [[12, 14]] : [[12, 14], [26, 12], [18, 45], [12, 70]]) for (const { q, tall } of quads(findMarks(gray, W, H, div, C))) {
        found++;
        const turns = tall ? [0, 2, 1, 3] : [1, 3, 0, 2];
        for (const t of turns) {
          const marks = [0, 1, 2, 3].map((i) => q[(i + t) % 4]);
          let data = null;
          for (const S of [9, 6]) { data = qrIn(crop(gray, marks, Q.x - 3, Q.y - 2, Q.s + 6, Q.s + 4, S)); if (data) break; }
          const sheet = data && E.parseSheet(data);
          if (sheet && sheet.cfg.type === 'mc') { const rows = bubbles(gray, marks, E.totalOf(sheet.cfg)); return { sheet, picks: decide(rows), rows }; }
        }
      }
      if (opt && opt.quick) return { error: 'marks' };
      // Without corners, look for the code of a classic sheet
      const data = qrIn({ data: new Uint8Array(gray.data), w: W, h: H }), code = data && (/#listen=([^.]+)/.exec(data) || [0, data])[1], sheet = code && E.parseSheet(decodeURIComponent(code));
      if (sheet) return sheet.cfg.type === 'open' ? { sheet, classic: true } : { error: 'marks', sheet };
      return { error: found ? 'code' : 'marks' };
    } finally { gray.delete(); }
  }
  /** Draws the image on a canvas whose longer side is at most `max` pixels */
  function toCanvas(src, w, h, max, canvas) {
    const k = Math.min(1, max / Math.max(w, h)), c = canvas || document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  root.Omr = { ready, read, toCanvas, get cv() { return cv; } };
})(self);

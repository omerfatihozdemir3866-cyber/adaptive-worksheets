/* Fits small data into links and QR codes: JSON → deflate → base64url */
(function (root) {
  'use strict';
  const LIMIT = 200000; // unpacked size limit in bytes, so a hostile link cannot fill the memory
  const b64 = (u8) => btoa(Array.from(u8, (c) => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function pump(u8, stream) {
    const rd = new Blob([u8]).stream().pipeThrough(stream).getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > LIMIT) { rd.cancel(); throw new Error('too large'); } out.push(value); }
    const all = new Uint8Array(n); let at = 0; out.forEach((p) => { all.set(p, at); at += p.length; }); return all;
  }
  async function pack(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    return root.CompressionStream ? 'z' + b64(await pump(raw, new CompressionStream('deflate-raw'))) : 'j' + b64(raw);
  }
  async function unpack(s) {
    try { const u8 = un64(String(s).trim().slice(1)); return JSON.parse(new TextDecoder().decode(s.trim()[0] === 'z' ? await pump(u8, new DecompressionStream('deflate-raw')) : u8)); } catch (e) { return null; }
  }
  root.Pack = { pack, unpack };
})(self);

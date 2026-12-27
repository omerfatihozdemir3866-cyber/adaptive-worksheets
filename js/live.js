/*
 * Live class: devices on the same network connect to each other directly (WebRTC data channel). There is no
 * server; the connection details are carried between the two devices by QR code or copy and paste.
 */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, S = root.Store, { h, icon, copy, toast, dialog } = root.U, Pages = root.Pages;
  /* Only the needed fields travel instead of the whole SDP, so the QR code stays small */
  function shrink(sdp) {
    const g = (re) => (re.exec(sdp) || [])[1], c = [...sdp.matchAll(/a=candidate:\S+ 1 udp (\d+) (\S+) (\d+) typ host/gi)].map((m) => [m[2], +m[3], +m[1]]);
    return { u: g(/a=ice-ufrag:(\S+)/), p: g(/a=ice-pwd:(\S+)/), f: g(/a=fingerprint:sha-256 (\S+)/).replace(/:/g, ''), c: c.slice(0, 4) };
  }
  function expand(o, type) { // this comes from outside, so every field is validated
    if (!o || !/^[\w+/]{4,256}$/.test(o.u) || !/^[\w+/]{22,256}$/.test(o.p) || !/^[0-9A-F]{64}$/i.test(o.f) || !Array.isArray(o.c)) return null;
    const cand = o.c.slice(0, 6).filter((c) => Array.isArray(c) && /^[\w.:-]{3,80}$/.test(c[0]) && c[1] > 0 && c[1] < 65536).map((c, i) => `a=candidate:${i + 1} 1 udp ${Number(c[2]) >>> 0} ${c[0]} ${c[1] | 0} typ host\r\n`).join('');
    return { type, sdp: `v=0\r\no=- ${Date.now()} 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n${cand}a=ice-ufrag:${o.u}\r\na=ice-pwd:${o.p}\r\na=fingerprint:sha-256 ${o.f.match(/../g).join(':')}\r\na=setup:${type === 'offer' ? 'actpass' : 'active'}\r\na=mid:0\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n` };
  }
  const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  const peer = () => new RTCPeerConnection({ iceServers: [] });
  const send = (ch, o) => { if (ch && ch.readyState === 'open') ch.send(JSON.stringify(o)); };
  const parse = (s) => { try { return s.length < 20000 ? JSON.parse(s) : null; } catch (e) { return null; } };
  const id6 = () => Math.random().toString(36).slice(2, 8);

  /** A small camera that only reads QR codes */
  function qrCam(onread) {
    const v = h('video', { playsinline: true }), msg = h('p.cam-status', { role: 'status' }, T.t('cam_load')), el = h('div.cam', h('div.cam-view', v), msg), c = document.createElement('canvas'); v.muted = true; let on = true, st = null;
    const stop = () => { on = false; if (st) st.getTracks().forEach((t) => t.stop()); };
    (async () => { try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } }); if (!root.jsQR) await new Promise((ok, no) => { const s = h('script', { src: 'vendor/jsQR.js' }); s.onload = ok; s.onerror = no; document.head.append(s); }); if (!on) return stop(); v.srcObject = st; await v.play(); msg.textContent = T.t('live_aim');
      const loop = () => { if (!on) return; if (v.videoWidth) { root.Omr.toCanvas(v, v.videoWidth, v.videoHeight, 1000, c); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height), r = root.jsQR(d.data, c.width, c.height); if (r && r.data && onread(r.data) === true) return stop(); } setTimeout(loop, 120); }; loop();
    } catch (e) { stop(); msg.textContent = T.t('cam_fail'); } })();
    return { el, stop };
  }

  /* ---------- teacher ---------- */
  let room = null; // { cfg, kids:[{name, ch, pc, done, right, total, over}], started }
  function newRoom(cfg) { if (room) room.kids.forEach((k) => k.pc.close()); room = { cfg, kids: [], started: false, draw() {} }; return room; }
  async function invite(r) {
    const pc = peer(), ch = pc.createDataChannel('class'), kid = { id: id6(), name: '…', ch, pc, on: false, done: 0, right: 0, over: false };
    ch.onopen = () => { kid.on = true; r.draw(); };
    ch.onclose = () => { kid.on = false; r.draw(); };
    pc.onconnectionstatechange = () => { kid.on = pc.connectionState === 'connected' && ch.readyState === 'open'; r.draw(); };
    ch.onmessage = (e) => {
      const m = parse(e.data); if (!m) return;
      if (typeof m.hi === 'string') { kid.name = m.hi.slice(0, 40) || '?'; if (r.started) send(ch, { go: r.code }); }
      if (Array.isArray(m.r)) { // answers are graded on the teacher's device
        const qs = r.qs || (r.qs = E.generate(r.cfg)), res = qs.map((q, i) => { const v = m.r[i]; return v === undefined || (typeof v === 'object' && v !== null && !('o' in v)) ? null : v; }), g = E.grade(qs, res);
        kid.done = res.filter((v) => !root.Answer.isBlank(v)).length; kid.right = g.right; kid.over = m.end === true; kid.skills = g.skills;
      }
      r.draw();
    };
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
    kid.offer = await root.Pack.pack(Object.assign(shrink(pc.localDescription.sdp), { i: kid.id }));
    kid.accept = async (text) => { const o = await root.Pack.unpack((/#answer=(.+)$/.exec(text) || [0, text])[1]), sdp = expand(o, 'answer'); if (!sdp || o.i !== kid.id) return false; try { await pc.setRemoteDescription(sdp); } catch (e) { return false; } if (!r.kids.includes(kid)) r.kids.push(kid); r.draw(); return true; };
    return kid;
  }
  function start(r) { r.started = true; r.code = E.encode(r.cfg); r.qs = E.generate(r.cfg); r.kids.forEach((k) => { k.done = k.right = 0; k.over = false; send(k.ch, { go: r.code }); }); r.draw(); }
  /** Browsers hide the device's network address behind a temporary name until the camera is allowed, and some networks cannot
   * look that name up. The teacher needs the camera for step 2 anyway, so ask before the connection details are made. */
  let asked = false;
  async function cameraFirst() {
    if (asked) return; asked = true;
    try { (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop()); } catch (e) { /* no camera or not allowed: copy and paste still works */ }
  }
  async function addKid(r) {
    await cameraFirst();
    const kid = await invite(r); let cam = null, joined = false; const link = root.Setup.siteUrl() + '#live=' + kid.offer, inp = h('input.wide', { placeholder: T.t('live_paste'), 'aria-label': T.t('live_paste') }), slot = h('div');
    await dialog(T.t('live_add'), (close) => {
      let busy = false; const take = async (t) => { if (busy || joined) return; busy = true; const ok = await kid.accept(t); busy = false; if (ok) { joined = true; toast(T.t('live_ok')); close(true); } else if (!cam) toast(T.t('live_bad')); };
      return h('div.live-add', h('h3', T.t('live_s1')), h('div.big-qr', { html: root.Sheet.qrSvg(link) }), h('button.small', { type: 'button', html: icon('link') + T.t('copy'), onclick: () => copy(link) }), h('h3', T.t('live_s2')), slot, h('div.row', h('button.primary', { type: 'button', html: icon('camera') + T.t('live_scan'), onclick: () => { if (cam) cam.stop(); cam = qrCam((t) => { take(t); return joined; }); slot.replaceChildren(cam.el); } })), h('div.row', inp, h('button', { type: 'button', onclick: () => take(inp.value) }, T.t('live_join'))));
    }, null, 'wide');
    if (cam) cam.stop(); if (!joined) kid.pc.close();
  }
  Pages.live = function (p) {
    const App = root.App, r = p && p.cfg ? newRoom(p.cfg) : room; if (!r) return Pages.home();
    if (!root.RTCPeerConnection) return h('section.card', h('p', T.t('live_no')));
    const total = E.totalOf(r.cfg), rows = h('div.kids', { 'aria-live': 'polite' }), go = h('button.primary.huge', { type: 'button', html: icon('play') + T.t('live_start'), onclick: () => start(r) });
    r.draw = () => {
      rows.replaceChildren(...(r.kids.length ? r.kids.map((k) => h('div.kid' + (k.on ? '' : '.off'), h('b', k.name), h('div.meter', h('div.high', { style: `width:${(k.done / total) * 100}%` })), h('span', k.over ? T.t('score', { r: k.right, t: total }) : !k.on ? T.t('live_off') : r.started ? `${k.done}/${total}` : T.t('live_ready')))) : [h('p.hint', T.t('live_empty'))]));
      go.disabled = !r.kids.some((k) => k.on); go.lastChild.textContent = T.t(r.started ? 'live_again' : 'live_start');
    }; r.draw();
    return h('div', h('div.hero', h('h1', T.t('go_live')), h('p', T.t('live_h'))), h('section.card', h('div.row.spread', h('h2', T.t('live_kids')), h('button', { type: 'button', html: icon('plus') + T.t('live_add'), onclick: () => addKid(r) })), rows), h('div.go', go), h('p.hint', T.t('live_note')));
  };

  /* ---------- student ---------- */
  let me = null;
  Pages.join = function ({ offer }) {
    const App = root.App, name = h('input.wide', { value: S.data.name, maxlength: 40, placeholder: T.t('name'), 'aria-label': T.t('name') }), box = h('section.card.homework');
    const join = async () => {
      const nm = name.value.trim(); if (!nm) { name.focus(); return toast(T.t('need_name')); } S.data.name = nm; S.save();
      const pc = peer(); me = { pc, ch: null, name: nm }; const mine = me;
      pc.ondatachannel = (e) => { const ch = e.channel; mine.ch = ch; const hello = () => { send(ch, { hi: nm }); box.replaceChildren(h('h1', T.t('live_in')), h('p', T.t('live_wait'))); }; if (ch.readyState === 'open') hello(); else ch.onopen = hello;
        ch.onmessage = (m) => { const o = parse(m.data), sheet = o && typeof o.go === 'string' && E.parseSheet(o.go); if (!sheet) return; const qs = E.questionsOf(sheet); let last = '';
          const tell = (t, end) => { const s = JSON.stringify(t.responses) + !!end; if (s !== last) { last = s; send(ch, { r: t.responses, end: !!end }); } };
          App.start({ cfg: sheet.cfg, sheet, questions: qs, responses: qs.map(() => null), idx: 0, elapsed: 0, checked: [], live: tell }); };
        ch.onclose = () => toast(T.t('live_off')); };
      try { await pc.setRemoteDescription(offer.sdp); await pc.setLocalDescription(await pc.createAnswer()); } catch (e) { return toast(T.t('live_bad')); }
      await gathered(pc); const ans = await root.Pack.pack(Object.assign(shrink(pc.localDescription.sdp), { i: offer.id }));
      box.replaceChildren(h('h1', T.t('live_show')), h('div.big-qr', { html: root.Sheet.qrSvg('#answer=' + ans) }), h('button', { type: 'button', html: icon('link') + T.t('live_copy'), onclick: () => copy(ans) }), h('p.hint', T.t('live_keep')));
    };
    box.append(h('h1', T.t('live_join_t')), h('p', T.t('live_name')), name, h('button.primary.huge', { type: 'button', onclick: join }, T.t('live_join'))); name.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    return box;
  };
  root.LinkHandlers.live = async (val, open) => { const o = await root.Pack.unpack(val), sdp = expand(o, 'offer'); if (sdp && /^\w{1,12}$/.test(o.i) && root.RTCPeerConnection) open('join', { offer: { sdp, id: o.i } }); else { open('home'); toast(T.t('bad_code')); } };
  root.addEventListener('pagehide', () => { if (me) me.pc.close(); if (room) room.kids.forEach((k) => k.pc.close()); });
  root.Live = { shrink, expand };
})(self);

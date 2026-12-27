/* Small helpers: building DOM, dialogs, toasts, downloads, local storage */
(function (root) {
  'use strict';
  const T = root.I18n;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** h('button.big', { onclick, html }, children...) */
  function h(sel, attrs, ...kids) {
    const [tag, ...cls] = sel.split('.'), el = document.createElement(tag || 'div');
    if (cls.length) el.className = cls.join(' ');
    if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k.startsWith('aria-') && typeof v === 'boolean') v = String(v);
      if (v === undefined || v === null || v === false) return;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    kids.flat(Infinity).forEach((c) => { if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c)); });
    return el;
  }
  let toastTimer;
  function toast(msg) {
    const box = document.getElementById('toast');
    box.textContent = msg; box.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => box.classList.remove('on'), 3200);
  }
  /** Opens a dialog with content and buttons. Resolves with the value of the chosen button. */
  function dialog(title, body, buttons, cls) {
    return new Promise((done) => {
      const d = h('dialog.sheet' + (cls ? '.' + cls : ''), { 'aria-labelledby': 'dlg-t' });
      let val = null;
      let over = false;
      const end = () => { if (over) return; over = true; d.dispatchEvent(new Event('gone')); d.remove(); done(val); };
      const close = (v) => { val = v; d.close(); end(); };
      d.append(
        h('header', h('h2', { id: 'dlg-t' }, title), h('button.icon', { type: 'button', 'aria-label': T.t('close'), onclick: () => close(null), html: icon('x') })),
        h('div.dlg-body', typeof body === 'function' ? body(close) : body),
        buttons && buttons.length ? h('footer', buttons.map((b) => h('button' + (b.main ? '.primary' : ''), { type: 'button', autofocus: b.main, onclick: () => close(b.value) }, b.label))) : ''
      );
      d.addEventListener('click', (e) => { if (e.target === d) close(null); });
      d.addEventListener('close', end); // the Escape key
      document.body.append(d); d.showModal();
    });
  }
  const confirmBox = (title, text, yes) => dialog(title, h('p', text), [{ label: T.t('cancel'), value: false }, { label: yes, value: true, main: true }]);
  function save(blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const a = h('textarea', { value: text }); (document.querySelector('dialog[open]') || document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); }
    toast(T.t('copied'));
  }
  const clockTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  const today = (d) => { const x = d || new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const dateText = (d) => (d || new Date()).toLocaleDateString(T.lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  /* Line icons (24×24) */
  const P = {
    x: 'M6 6l12 12M18 6L6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', check: 'M5 13l4 4L19 7',
    pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', scan: 'M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16',
    people: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 2.5-5 6-5s6 2 6 5M16 5.5a3 3 0 010 5M17.500 14.200c2 .6 3.500 2.300 3.500 4.800', layout: 'M4 4h16v16H4zM4 10h16M12 10v10',
    chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 100-4 2 2 0 000 4zM8 19a2 2 0 100-4 2 2 0 000 4z',
    screen: 'M4 5h16v11H4zM9 20h6M12 16v4', printer: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z', link: 'M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1',
    sound: 'M4 10v4h4l5 4V6l-5 4zM16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11', mic: 'M12 4a2.500 2.500 0 00-2.500 2.500v5a2.500 2.500 0 005 0v-5A2.500 2.500 0 0012 4zM6 11a6 6 0 0012 0M12 17v4',
    camera: 'M4 8h4l1.500-2h5L16 8h4v11H4zM12 16a3 3 0 100-6 3 3 0 000 6z', bulb: 'M9 18h6M10 21h4M8 14a5 5 0 118 0c-.8.8-1 1.500-1 2H9c0-.5-.2-1.200-1-2z',
    refresh: 'M19 12a7 7 0 11-2-5l2 2M19 4v5h-5', star: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z', live: 'M12 13a1 1 0 100-2 1 1 0 000 2zM8 8a6 6 0 000 8M16 8a6 6 0 010 8M5 5a10 10 0 000 14M19 5a10 10 0 010 14',
    cloud: 'M7 18a4 4 0 01-.5-8A6 6 0 0118 9.500a4.300 4.300 0 01-.5 8.500z', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', eraser: 'M8 19h12M4 14l8-9 6 6-8 8H8z', play: 'M8 5l11 7-11 7z'
  };
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  /* Local storage. Falls back to memory if the browser refuses (private windows and so on). */
  const KEY = 'ck.v1', blankData = () => ({ lang: null, a11y: {}, cfg: null, stats: {}, log: [], days: {}, badges: {}, best: {}, classes: [], classId: null, designs: [], draft: null, paper: null, gone: {}, cloud: null, name: '', current: null });
  const Store = {
    data: blankData(),
    load() { try { Object.assign(Store.data, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* damaged or disabled storage: start fresh */ } },
    save() { try { localStorage.setItem(KEY, JSON.stringify(Store.data)); if (Store.onsave) Store.onsave(); return true; } catch (e) { return false; } },
    wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* storage is unavailable anyway */ } Store.data = blankData(); }
  };
  root.U = { h, esc, toast, dialog, confirmBox, save, copy, icon, clockTime, today, dateText };
  root.Store = Store;
})(self);

/*
 * Backup: a .json file for everyone and, if the site has a Google client ID (js/config.js), the user's own Google Drive
 * and Google Sheets. There is no server of ours: the browser talks to Google directly, with permission only for the
 * files this app creates (drive.file). Google's script is loaded only after the user asks to connect.
 */
(function (root) {
  'use strict';
  const T = root.I18n, S = root.Store, M = root.Merge, { h, icon, toast, dialog, save, today, dateText } = root.U;
  const SCOPE = 'https://www.googleapis.com/auth/drive.file', FILE = 'worksheet-maker-data.json', API = 'https://www.googleapis.com/';
  const id = () => root.CONFIG.googleClientId, available = () => Boolean(id()) && /^https?:$/.test(location.protocol);
  let token = null, until = 0, running = null, timer = 0, quiet = false, state = 'idle';
  const live = () => Boolean(token) && Date.now() < until;

  /* ---------- backup file ---------- */
  const shared = () => Object.assign({ app: 'worksheet-maker', version: 1, savedAt: new Date().toISOString() }, M.clean(S.data));
  function apply(data) { const was = JSON.stringify(M.merge(S.data, {})); Object.assign(S.data, M.merge(S.data, data)); quiet = true; S.save(); quiet = false; return JSON.stringify(M.merge(S.data, {})) !== was; }
  const refresh = () => { if (!['solve', 'serial', 'live', 'join'].includes(root.App.page.name)) root.App.render(true); };
  const exportFile = () => save(new Blob([JSON.stringify(shared(), null, 1)], { type: 'application/json' }), `worksheet-maker-${today()}.json`);
  async function importFile(file) {
    let d = null; try { if (file.size < 2e7) d = JSON.parse(await file.text()); } catch (e) { /* reported below */ }
    if (!d || d.app !== 'worksheet-maker') { toast(T.t('bak_bad')); return false; }
    const back = M.clean(d), gone = S.data.gone, now = Date.now(); // restoring a backup also brings back what was deleted since
    back.classes.forEach((c) => { if (gone[c.id]) c.mod = now; }); back.designs.forEach((x, i) => { if (gone['d' + x.at]) x.at = now + i; }); back.gone = {};
    apply(back); refresh(); toast(T.t('bak_ok')); return true;
  }

  /* ---------- Google ---------- */
  let script = null;
  const load = () => script || (script = new Promise((ok, no) => { const s = h('script', { src: 'https://accounts.google.com/gsi/client', async: true }); s.onload = ok; s.onerror = () => { script = null; no(new Error('offline')); }; document.head.append(s); }));
  const ask = () => new Promise((ok, no) => {
    const g = root.google.accounts.oauth2;
    g.initTokenClient({ client_id: id(), scope: SCOPE, prompt: S.data.cloud ? '' : 'select_account', error_callback: (e) => no(new Error(e.type || 'popup')), callback: (r) => {
      if (r.error || !g.hasGrantedAllScopes(r, SCOPE)) return no(new Error('denied'));
      token = r.access_token; until = Date.now() + (Number(r.expires_in) - 60) * 1000; ok();
    } }).requestAccessToken();
  });
  async function call(url, o) {
    const r = await fetch(url, Object.assign({}, o, { headers: Object.assign({ Authorization: 'Bearer ' + token }, o && o.headers) }));
    if (r.status === 401) { token = null; throw new Error('expired'); }
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  const send = (url, method, body, type) => call(url, { method, body, headers: { 'Content-Type': type || 'application/json; charset=UTF-8' } });
  const find = (name, type) => call(`${API}drive/v3/files?${new URLSearchParams({ q: `name='${name}' and mimeType='${type}' and trashed=false`, orderBy: 'createdTime', fields: 'files(id)', spaces: 'drive' })}`).then((r) => r.files || []);
  /** Pull → merge → push. If two devices created a file at the same time both are read and the oldest is kept up to date. */
  async function pullPush() {
    const files = await find(FILE, 'application/json');
    let changed = false;
    for (const f of files) changed = apply(await call(`${API}drive/v3/files/${f.id}?alt=media`).catch((e) => { if (e instanceof SyntaxError) return {}; throw e; })) || changed;
    const body = JSON.stringify(shared());
    if (files[0]) await send(`${API}upload/drive/v3/files/${files[0].id}?uploadType=media`, 'PATCH', body);
    else await send(`${API}upload/drive/v3/files?uploadType=multipart`, 'POST', `--ck\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, mimeType: 'application/json' })}\r\n--ck\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n--ck--`, 'multipart/related; boundary=ck');
    S.data.cloud = Object.assign({}, S.data.cloud, { at: Date.now() }); quiet = true; S.save(); quiet = false;
    if (changed) refresh();
  }
  const mark = (s) => { state = s; const b = document.querySelector('.cloud-btn'); if (b) { b.dataset.state = s; b.setAttribute('aria-label', T.t('cloud_' + s)); b.title = T.t('cloud_' + s); } };
  function sync() {
    if (running) return running;
    mark('busy');
    running = pullPush().then(() => mark('ok'), (e) => { mark('wait'); throw e; }).finally(() => { running = null; });
    return running;
  }
  const auto = () => { clearTimeout(timer); if (S.data.cloud && live() && navigator.onLine) timer = setTimeout(() => sync().catch(() => { /* tried again after the next change */ }), 2500); };
  S.onsave = () => { if (!quiet && S.data.cloud) { if (live()) auto(); else mark('wait'); } };
  addEventListener('online', auto);
  /** Must be called from a click, because Google opens a window. Explains first what will be stored. */
  async function connect() {
    if (live()) return true;
    const ready = load(); ready.catch(() => {});
    if (!S.data.cloud && !(await dialog(T.t('cloud_title'), h('div', h('p', T.t('cloud_ask')), h('p', h('a', { href: 'privacy.html', target: '_blank' }, T.t('cloud_privacy')))), [{ label: T.t('cancel'), value: false }, { label: T.t('cloud_go'), value: true, main: true }]))) return false;
    try { await ready; await ask(); S.data.cloud = S.data.cloud || {}; return true; } catch (e) { toast(T.t(e.message === 'offline' ? 'cloud_offline' : 'cloud_fail')); return false; }
  }
  async function syncNow() { if (!(await connect())) return; try { await sync(); toast(T.t('cloud_ok')); } catch (e) { toast(T.t('cloud_offline')); } }
  function disconnect() { if (token && root.google) root.google.accounts.oauth2.revoke(token, () => {}); token = null; S.data.cloud = null; S.save(); mark('idle'); }

  /* ---------- Google Sheets gradebook ---------- */
  const text = (v) => ({ userEnteredValue: { stringValue: String(v) } }), nr = (v) => ({ userEnteredValue: { numberValue: v } }), blank = {}; // stringValue is never run as a formula
  const fx = (f, pct) => ({ userEnteredValue: { formulaValue: f }, userEnteredFormat: pct ? { numberFormat: { type: 'PERCENT', pattern: '0%' }, textFormat: { bold: true } } : { textFormat: { bold: true } } });
  const bold = (v) => Object.assign(text(v), { userEnteredFormat: { textFormat: { bold: true } } });
  const tabId = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 2147483000; return x + 10; };
  /** The requests that write one class test: its own tab plus one line in the summary. Pure, so it can be tested. */
  function gradebook(c, t, tabs) {
    const a = root.ClassTools.analyse(c, t), V = root.View, sheetId = tabId(t.id), old = tabs.find((x) => x.sheetId === sheetId), day = today(new Date(t.at));
    let title = `${c.name.replace(/[[\]*?:/\\']/g, ' ').slice(0, 40)} ${day}`; if (old) title = old.title; else for (let n = 2, base = title; tabs.some((x) => x.title === title); n++) title = `${base} (${n})`;
    const rows = [{ values: [bold(T.t('gb_avg')), fx('=IFERROR(AVERAGE(G4:G),"")', true)] }, { values: [blank] }, { values: ['class_no', 'name', 'right', 'wrong', 'blank', 'csv_total', 'csv_pct', 'rep_weak'].map((k) => bold(T.t(k))) }]
      .concat(a.rows.map(({ n, name, r }) => ({ values: [nr(n), text(name)].concat(r ? [nr(r.right), nr(r.total - r.right - r.blank), nr(r.blank), nr(r.total), Object.assign(nr(r.right / r.total), { userEnteredFormat: { numberFormat: { type: 'PERCENT', pattern: '0%' } } }), text(Object.entries(r.skills).filter(([, s]) => s.wrong && s.wrong >= s.right).map(([k]) => V.skillName(k)).join(', '))] : Array(6).fill(blank)) })));
    const out = [];
    if (!old) out.push({ addSheet: { properties: { sheetId, title, gridProperties: { rowCount: 100, columnCount: 10, frozenRowCount: 3 } } } });
    out.push({ updateCells: { range: { sheetId }, fields: 'userEnteredValue,userEnteredFormat' } }, { updateCells: { start: { sheetId, rowIndex: 0, columnIndex: 0 }, rows, fields: 'userEnteredValue,userEnteredFormat' } });
    if (!old) out.push({ appendCells: { sheetId: 0, rows: [{ values: [text(day), text(c.name), fx(`='${title}'!B1`, true)] }], fields: 'userEnteredValue,userEnteredFormat' } });
    return out;
  }
  async function toSheets(c, t) {
    if (!(await connect())) return null;
    const base = 'https://sheets.googleapis.com/v4/spreadsheets', name = 'Worksheet Maker - Class Gradebook';
    try {
      const f = (await find(name, 'application/vnd.google-apps.spreadsheet'))[0];
      const book = f ? await call(`${base}/${f.id}?fields=spreadsheetId,sheets.properties(sheetId,title)`) : await send(base, 'POST', JSON.stringify({ properties: { title: name, locale: 'en_US' }, sheets: [{ properties: { sheetId: 0, title: 'Summary', gridProperties: { frozenRowCount: 1 } }, data: [{ startRow: 0, startColumn: 0, rowData: [{ values: [bold(T.t('date')), bold(T.t('nav_class')), bold(T.t('gb_avg'))] }] }] }] }));
      const bid = String(book.spreadsheetId); if (!/^[\w-]+$/.test(bid)) throw new Error('id');
      await send(`${base}/${bid}:batchUpdate`, 'POST', JSON.stringify({ requests: gradebook(c, t, book.sheets.map((s) => s.properties)) }));
      const url = `https://docs.google.com/spreadsheets/d/${bid}/edit#gid=${tabId(t.id)}`;
      dialog(T.t('gb_done'), h('div', h('p', T.t('gb_h')), h('p', h('a', { href: url, target: '_blank', rel: 'noopener' }, T.t('gb_open'))))); return url;
    } catch (e) { toast(T.t('cloud_offline')); return null; }
  }

  /* ---------- interface ---------- */
  function panel(close) {
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; if (f && (await importFile(f))) close(); } }), on = S.data.cloud;
    return h('div.field', h('h3', T.t('bak_title')), h('p.hint', T.t('bak_h')), h('div.row', h('button.small', { type: 'button', onclick: exportFile }, T.t('bak_save')), h('button.small', { type: 'button', onclick: () => file.click() }, T.t('bak_load')), file),
      available() ? h('div', h('p.hint', on && on.at ? T.t('cloud_last', { d: dateText(new Date(on.at)) }) : T.t('cloud_h')), h('div.row', h('button.small', { type: 'button', html: icon('cloud') + T.t(on ? 'cloud_sync' : 'cloud_connect'), onclick: () => { close(); syncNow(); } }), on ? h('button.small', { type: 'button', onclick: () => { disconnect(); close(); toast(T.t('cloud_off')); } }, T.t('cloud_disconnect')) : null)) : null);
  }
  const button = () => { if (!available()) return null; if (S.data.cloud && state === 'idle') state = 'wait'; return h('button.icon.cloud-btn', { type: 'button', 'data-state': state, title: T.t('cloud_' + state), 'aria-label': T.t('cloud_' + state), html: icon('cloud'), onclick: syncNow }); };
  root.Cloud = { available, panel, button, sync, syncNow, toSheets, gradebook, exportFile, importFile, disconnect };
})(self);

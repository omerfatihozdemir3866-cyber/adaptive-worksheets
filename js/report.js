/* Report card: streak, badges, skill map; the card and certificate as image and print */
(function (root) {
  'use strict';
  const E = root.Engine, T = root.I18n, V = root.View, S = root.Store, P = root.Progress, { h, icon, save, today, dateText } = root.U, Pages = root.Pages;
  const level = (a) => (a >= 0.85 ? 'high' : a >= 0.6 ? 'mid' : 'low');
  const known = () => E.SKILLS.filter((id) => P.seen(id)).sort((a, b) => P.accuracy(a) - P.accuracy(b));

  function calendar(weeks) {
    const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - (weeks - 1) * 7), cells = [];
    for (let i = 0; i < weeks * 7; i++) { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); if (d > now) break; cells.push({ d, n: S.data.days[today(d)] || 0 }); }
    return cells;
  }
  const heat = (n) => (n === 0 ? 0 : n < 11 ? 1 : n < 26 ? 2 : n < 51 ? 3 : 4);

  /* ---------- report card and certificate as images ---------- */
  const COLORS = { ink: '#1d2540', soft: '#58617e', blue: '#21409a', red: '#c62f36', green: '#1f7a45', mid: '#c98a00', yellow: '#ffd84a', grid: '#dfe7f7' };
  async function canvas(w, hh) {
    await Promise.all(['400 30px Andika', '700 30px Andika'].map((f) => document.fonts.load(f, 'AğışŞİ')));
    const c = h('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.textBaseline = 'alphabetic';
    x.txt = (s, X, Y, size, o) => { const p = Object.assign({ w: 400, c: COLORS.ink, a: 'left', max: 0 }, o); x.fillStyle = p.c; x.textAlign = p.a; let z = size; do { x.font = `${p.w} ${z}px Andika, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`; z -= 2; } while (p.max && x.measureText(s).width > p.max && z > 12); x.fillText(s, X, Y); };
    x.squares = () => { x.strokeStyle = COLORS.grid; x.lineWidth = 1; for (let i = 0; i < w; i += 40) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, hh); x.stroke(); } for (let i = 0; i < hh; i += 40) { x.beginPath(); x.moveTo(0, i + 0.5); x.lineTo(w, i + 0.5); x.stroke(); } };
    return { c, x };
  }
  async function reportImage(name) {
    const { c, x } = await canvas(1240, 1754), ids = known();
    x.squares(); x.fillStyle = '#fff'; x.fillRect(60, 60, 1120, 1634); x.strokeStyle = COLORS.blue; x.lineWidth = 4; x.strokeRect(60, 60, 1120, 1634);
    x.txt(T.t('card_title'), 110, 150, 54, { w: 700, c: COLORS.blue }); if (name) x.txt(name, 110, 210, 38, { w: 700, max: 700 }); x.txt(dateText(), 1130, 145, 28, { a: 'right', c: COLORS.soft });
    [[P.solved(), T.t('stat_solved')], [P.streak(), T.t('stat_streak')], [Object.keys(S.data.badges).length, T.t('stat_badges')]].forEach(([n, l], i) => { x.txt(String(n), 110 + i * 350, 310, 64, { w: 700 }); x.txt(l, 110 + i * 350, 350, 26, { c: COLORS.soft }); });
    calendar(26).forEach(({ n }, i) => { x.fillStyle = ['#eef1f8', '#bfe3cc', '#7fc79a', '#3f9f68', '#1f7a45'][heat(n)]; x.beginPath(); x.roundRect(110 + Math.floor(i / 7) * 39, 395 + (i % 7) * 25, 34, 20, 5); x.fill(); });
    const rowH = Math.min(52, 1005 / Math.max(1, ids.length));
    ids.forEach((id, i) => {
      const a = P.accuracy(id), y = 625 + i * rowH, col = { high: COLORS.green, mid: COLORS.mid, low: COLORS.red }[level(a)], z = Math.min(26, rowH * 0.62);
      x.txt(V.skillName(id), 110, y + z * 0.9, z, { max: 430 }); x.fillStyle = '#e8edfb'; x.fillRect(560, y, 330, rowH * 0.5); x.fillStyle = col; x.fillRect(560, y, 330 * a, rowH * 0.5);
      x.txt(`%${Math.round(a * 100)} · ${T.t('lvl_' + level(a))}`.replace(/^%(\d+)/, T.lang === 'tr' ? '%$1' : '$1%'), 910, y + z * 0.9, z, { w: 700, c: col, max: 240 });
    });
    x.txt(T.t('app'), 620, 1678, 22, { a: 'center', c: COLORS.soft });
    return c;
  }
  async function certificateImage(name, badge) {
    const { c, x } = await canvas(1754, 1240), b = P.BADGES.find((k) => k[0] === badge);
    x.squares(); x.fillStyle = '#fff'; x.fillRect(80, 80, 1594, 1080); x.lineWidth = 10; x.strokeStyle = COLORS.blue; x.strokeRect(80, 80, 1594, 1080); x.lineWidth = 3; x.strokeStyle = COLORS.red; x.strokeRect(104, 104, 1546, 1032);
    x.txt(T.t('cert_title'), 877, 300, 104, { w: 700, a: 'center', c: COLORS.blue }); x.txt(T.t('cert_to'), 877, 400, 36, { a: 'center', c: COLORS.soft });
    x.txt(name, 877, 530, 104, { w: 700, a: 'center', max: 1360 }); x.strokeStyle = COLORS.ink; x.lineWidth = 3; x.beginPath(); x.moveTo(420, 568); x.lineTo(1334, 568); x.stroke();
    x.fillStyle = COLORS.yellow; x.beginPath(); x.arc(877, 735, 104, 0, 7); x.fill(); x.txt(b[1], 877, 778, 110, { a: 'center' });
    x.txt(T.t('bdg_' + badge), 877, 920, 60, { w: 700, a: 'center' }); x.txt(T.t('cert_text', { n: P.solved() }), 877, 985, 34, { a: 'center', max: 1360 });
    x.txt(dateText(), 240, 1080, 32, {}); x.txt(T.t('app'), 1514, 1080, 32, { a: 'right', c: COLORS.soft });
    return c;
  }
  Pages.poster = function ({ canvas: c, file, land }) {
    return h('div.print-view', h('div.print-bar', h('h1', T.t('print_title')), h('div.row', h('button.primary.huge', { type: 'button', html: icon('printer') + T.t('print_pdf'), onclick: () => window.print() }), h('button.huge', { type: 'button', html: icon('layout') + T.t('get_png'), onclick: () => c.toBlob((b) => save(b, file + '.png'), 'image/png') }))), h('div.paper.poster', h('div.page' + (land ? '.land' : ''), h('img', { src: c.toDataURL('image/png'), alt: T.t(land ? 'cert_title' : 'card_title') }))));
  };

  Pages.report = function () {
    const App = root.App, ids = known(), won = S.data.badges, name = h('input', { value: S.data.name, placeholder: T.t('name'), maxlength: 40, 'aria-label': T.t('name'), oninput: () => { S.data.name = name.value; S.save(); } });
    const weak = P.weak(), cells = calendar(18), earned = P.BADGES.filter(([id]) => won[id]), certs = ['good3', 'hundred', 'fivehundred', 'clock', 'table', 'streak5'].filter((id) => won[id]);
    const need = () => { if (name.value.trim()) return true; name.focus(); root.U.toast(T.t('need_name')); return false; };
    if (!ids.length) return h('div', h('div.hero', h('h1', T.t('card_title')), h('p', T.t('card_empty'))), h('button.primary.huge', { type: 'button', html: icon('pencil') + T.t('card_start'), onclick: () => App.go('home') }));
    return h('div', h('div.row.spread', h('h1', T.t('card_title')), name),
      h('section.card.stats', [[P.solved(), 'stat_solved'], [P.streak(), 'stat_streak'], [earned.length, 'stat_badges']].map(([n, k]) => h('div', h('b', String(n)), h('span', T.t(k)))), h('div.cal', { role: 'img', 'aria-label': T.t('cal_label') }, cells.map(({ d, n }) => h('i.h' + heat(n), { title: `${dateText(d)}: ${n}` })))),
      h('section.card', h('h2', T.t('map_title')), h('div.heat', ids.map((id) => { const a = P.accuracy(id); return h('div.tile.' + level(a), h('span', V.skillName(id)), h('b', T.lang === 'tr' ? '%' + Math.round(a * 100) : Math.round(a * 100) + '%'), h('small', T.t('lvl_' + level(a)))); })), h('p.hint', T.t('map_h')),
        weak.length ? h('button.primary', { type: 'button', html: icon('screen') + T.t('weak_go'), onclick: () => { const o = root.Setup.cleanCfg(S.data.cfg); if (!weak.some((k) => E.SKILL[k].grades.includes(o.grade))) o.grade = Math.max(...E.SKILL[weak[0]].grades); App.solve(P.adaptAll(root.Setup.newCfg(o))); } }) : null),
      h('section.card', h('h2', T.t('badges')), h('div.badges', P.BADGES.map(([id, em]) => h('div.bdg' + (won[id] ? '.won' : ''), h('span', { 'aria-hidden': 'true' }, em), h('b', T.t('bdg_' + id)), h('small', won[id] ? dateText(new Date(won[id] + 'T12:00')) : T.t('bdh_' + id)))))),
      h('section.card', h('h2', T.t('share_title')), h('div.row', h('button', { type: 'button', html: icon('chart') + T.t('card_make'), onclick: async () => App.go('poster', { canvas: await reportImage(name.value.trim()), file: 'karne-' + today() }) }),
        certs.length ? certs.map((id) => h('button', { type: 'button', html: icon('star') + T.t('cert_make', { b: T.t('bdg_' + id) }), onclick: async () => { if (need()) App.go('poster', { canvas: await certificateImage(name.value.trim(), id), file: 'sertifika-' + today(), land: true }); } })) : null),
        certs.length ? null : h('p.hint', T.t('cert_need', { n: Math.max(0, 100 - P.solved()) }))));
  };
  root.Report = { reportImage, certificateImage };
})(self);

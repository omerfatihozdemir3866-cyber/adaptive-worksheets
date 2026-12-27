/* Turns a spoken answer into a value: "twenty four" → 24, "quarter to four" → 03:45, "three quarters" → 3/4 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Words = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TR = { sıfır: 0, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90 };
  const EN = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  // Turkish numbers with suffixes: üçü, dörde, altıya, onda...
  const BASE = { biri: 'bir', bire: 'bir', ikiyi: 'iki', ikiye: 'iki', üçü: 'üç', üçe: 'üç', dördü: 'dört', dörde: 'dört', beşi: 'beş', beşe: 'beş', altıyı: 'altı', altıya: 'altı', yediyi: 'yedi', yediye: 'yedi', sekizi: 'sekiz', sekize: 'sekiz', dokuzu: 'dokuz', dokuza: 'dokuz', onu: 'on', ona: 'on' };
  const LOC = { ikide: 2, üçte: 3, dörtte: 4, beşte: 5, altıda: 6, yedide: 7, sekizde: 8, dokuzda: 9, onda: 10, yüzde: 100 };
  const PARTS = { half: 2, halves: 2, third: 3, thirds: 3, quarter: 4, quarters: 4, fourth: 4, fourths: 4, fifth: 5, fifths: 5, sixth: 6, sixths: 6, seventh: 7, sevenths: 7, eighth: 8, eighths: 8, ninth: 9, ninths: 9, tenth: 10, tenths: 10 };
  const clean = (s, lang) => s.toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en').replace(/[’'`]/g, "'").replace(/[!?;"“”]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  /** List of words → whole number (null if it is not one) */
  function number(words, lang) {
    const D = lang === 'tr' ? TR : EN, hundred = lang === 'tr' ? 'yüz' : 'hundred', thousand = lang === 'tr' ? 'bin' : 'thousand';
    let total = 0, part = 0, any = false;
    for (let w of words) {
      if (w === 'and' || w === '') continue;
      w = w.replace(/'.*$/, '');
      if (/^\d{1,3}(\.\d{3})+$/.test(w)) w = w.replace(/\./g, '');
      if (/^\d+$/.test(w)) part += Number(w);
      else if (w === hundred) part = (part || 1) * 100;
      else if (w === thousand) { total += (part || 1) * 1000; part = 0; }
      else { const k = D[w] !== undefined ? w : BASE[w]; if (k === undefined || D[k] === undefined) return null; part += D[k]; }
      any = true;
    }
    return any ? total + part : null;
  }
  const drop = (s, re) => s.replace(re, ' ').replace(/\s+/g, ' ').trim();
  const num = (s, lang) => number(s.split(' '), lang);
  function clock(s, lang) {
    const at = (h, m) => (h === null || m === null || h < 0 || h > 24 || m < 0 || m > 59 ? null : (((h % 12) * 60 + m) % 720 + 720) % 720);
    let m = /^(?:saat )?(\d{1,2})[:. ](\d{2})$/.exec(s); if (m) return at(+m[1], +m[2]);
    if (lang === 'tr') {
      s = drop(s, /(^| )saat( |$)/); if (s === 'yarım') return 30;
      m = /^(.+) buçuk$/.exec(s); if (m) return at(num(m[1], lang), 30);
      m = /^(on (?:biri|bire|ikiyi|ikiye)|\S+) (çeyrek|.+) (geçe|geçiyor|kala|var)$/.exec(s);
      if (m) { const h = num(m[1], lang), q = m[2] === 'çeyrek' ? 15 : num(m[2], lang); if (h === null || q === null) return null; return /geç/.test(m[3]) ? at(h, q) : ((((h % 12) * 60 - q) % 720) + 720) % 720; }
    } else {
      s = drop(s, /(^| )(it's|it is|o'clock|oclock|minutes)( |$)/);
      m = /^(half|a quarter|quarter|.+) (past|to|after|before) (.+)$/.exec(s);
      if (m) { const q = m[1] === 'half' ? 30 : /quarter/.test(m[1]) ? 15 : num(m[1], lang), h = num(m[3], lang); if (h === null || q === null) return null; return /past|after/.test(m[2]) ? at(h, q) : ((((h % 12) * 60 - q) % 720) + 720) % 720; }
    }
    const w = s.split(' '), one = num(s, lang);
    if (w.length > 1) for (let i = w.length > 2 && num(w.slice(0, 2).join(' '), lang) <= 12 && /^(on|10)$/.test(w[0]) ? 2 : 1; i < w.length; i++) { const h = number(w.slice(0, i), lang), mi = number(w.slice(i), lang); if (h !== null && h >= 1 && h <= 12 && mi !== null && mi < 60 && (mi >= 10 || w[i] === 'oh')) return at(h, mi); }
    return one !== null && one >= 1 && one <= 12 ? at(one, 0) : null;
  }
  function fraction(s, lang) {
    let m = /^(\d+) ?\/ ?(\d+)$/.exec(s); if (m) return `${+m[1]}/${+m[2]}`;
    if (s === (lang === 'tr' ? 'yarım' : 'a half') || s === 'half') return '1/2'; if (/^(a )?(çeyrek|quarter)$/.test(s)) return '1/4';
    m = (lang === 'tr' ? /^(.+) bölü (.+)$/ : /^(.+) (?:over|out of) (.+)$/).exec(s); if (m) { const a = num(m[1], lang), b = num(m[2], lang); return a && b ? `${a}/${b}` : null; }
    const w = s.split(' ');
    if (lang === 'tr') { m = /^(\d+)'?[dt][ea] (.+)$/.exec(s); if (m) { const a = num(m[2], lang); return a ? `${a}/${+m[1]}` : null; } if (LOC[w[0]]) { const a = number(w.slice(1), lang); return a ? `${a}/${LOC[w[0]]}` : null; } }
    else if (PARTS[w[w.length - 1]]) { const a = w[0] === 'a' ? 1 : number(w.slice(0, -1), lang); return a ? `${a}/${PARTS[w[w.length - 1]]}` : null; }
    return null;
  }
  function decimal(s, lang) { // in hundredths
    let m = /^(\d+)[.,](\d{1,2})$/.exec(s); if (m) return +m[1] * 100 + +m[2].padEnd(2, '0');
    m = (lang === 'tr' ? /^(.+) (?:virgül|nokta) (.+)$/ : /^(.*?) ?point (.+)$/).exec(s);
    if (m) { const a = m[1] ? num(m[1], lang) : 0, w = m[2].split(' '); let d = w.length > 1 && lang !== 'tr' ? w.map((x) => num(x, lang)).join('') : String(num(m[2], lang)); if (/^(sıfır|zero|oh) /.test(m[2]) && d.length === 1) d = '0' + d; return a === null || !/^\d{1,2}$/.test(d) ? null : a * 100 + +d.padEnd(2, '0'); }
    if (lang === 'tr') { m = /^(.+) buçuk$/.exec(s); if (m) { const a = num(m[1], lang); return a === null ? null : a * 100 + 50; } if (s === 'yarım') return 50; }
    const a = num(s, lang); return a === null ? null : a * 100;
  }
  function money(s, lang) {
    const big = /(türk lirası|liradır|lira|tl|dolar|avro|euro|dollars?|euros?|liras)/, small = /(kuruş|sent|cents?)/;
    s = drop(s.replace(/[₺$€]/g, ' '), / and /g);
    const m = new RegExp(`^(.+?) ?${big.source} (.+?) ?${small.source}?$`).exec(s); if (m) { const a = num(m[1], lang), b = m[3] === 'buçuk' ? 50 : num(m[3], lang); return a === null || b === null || b > 99 ? null : a * 100 + b; }
    if (small.test(s)) { const b = num(drop(s, new RegExp(small.source, 'g')), lang); return b; }
    return decimal(drop(s, new RegExp(big.source, 'g')), lang);
  }
  /** Turns spoken text into a value of the question's kind; null if it was not understood */
  function parse(text, kind, lang) {
    const s = clean(text, lang).replace(/[.,]$/, '');
    if (!s) return null;
    if (kind === 'clock') return clock(s, lang);
    if (kind === 'frac') return fraction(s, lang);
    if (kind === 'dec') return decimal(s, lang);
    if (kind === 'money') return money(s, lang);
    return num(drop(s, /(^| )(cevap|eder|tane|lira|tl|santimetre|santimetrekare|santim|cm|cm²|the answer is|centimetres|it's)(?= |$)/g), lang);
  }
  /** A spoken option: "b", "option B" or the option itself. labels: option texts */
  function option(text, labels, lang) {
    const s = drop(clean(text, lang).replace(/[.,]/g, ' '), /(^| )(şıkkı|şık|seçeneği|cevap|option|answer|letter|harfi)(?= |$)/g), full = labels.map((l) => clean(l, lang)), i = full.indexOf(s);
    if (i >= 0) return i;
    const L = lang === 'tr' ? [['a', 'aa', 'ah'], ['b', 'be'], ['c', 'ce', 'je'], ['d', 'de']] : [['a', 'ay', 'hey'], ['b', 'be', 'bee'], ['c', 'see', 'sea'], ['d', 'dee']];
    const k = L.findIndex((a) => a.includes(s)); return k >= 0 ? k : null;
  }
  function command(text, lang) {
    const s = clean(text, lang).replace(/[.,]/g, '');
    if (/^(sonraki|ileri|geç|devam|next|skip|go on)$/.test(s)) return 'next'; if (/^(önceki|geri|previous|back)$/.test(s)) return 'prev'; if (/^(tekrar|tekrar oku|bir daha|repeat|again|read again)$/.test(s)) return 'repeat';
    return null;
  }
  return { parse, option, command, number: (t, l) => num(clean(t, l), l) };
});

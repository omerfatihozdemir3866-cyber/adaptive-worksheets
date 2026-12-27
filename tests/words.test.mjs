// Converting spoken answers
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const W = createRequire(import.meta.url)('../js/words.js');
let n = 0; const eq = (l, k, rows) => rows.forEach(([s, v]) => { n++; assert.deepEqual(W.parse(s, k, l), v, `${l} ${k}: "${s}"`); });
eq('tr', 'int', [['Yirmi dört', 24], ['24', 24], ['yüz yirmi', 120], ['bin iki yüz otuz dört', 1234], ['1.234', 1234], ['üç yüz beş', 305], ['sıfır', 0], ['cevap kırk', 40], ['on iki santimetre', 12], ['otuz lira', 30], ['elma', null], ['', null]]);
eq('en', 'int', [['twenty four', 24], ['Twenty-four', 24], ['one hundred and five', 105], ['two thousand three hundred', 2300], ['17', 17], ['apple', null]]);
eq('tr', 'clock', [['dörde çeyrek var', 225], ['Dörde çeyrek kala', 225], ["4'e çeyrek var", 225], ['üçü çeyrek geçiyor', 195], ['üçü yirmi geçe', 200], ['üç buçuk', 210], ['3 buçuk', 210], ['yarım', 30], ['saat beş', 300], ['3:45', 225], ['03.45', 225], ['üç kırk beş', 225], ['on iki', 0], ['on bir buçuk', 690], ['on ikiye beş var', 715], ['on biri yirmi geçiyor', 680], ['ona on var', 590], ['on bir kırk beş', 705], ['15:45', 225]]);
eq('en', 'clock', [['quarter to four', 225], ['a quarter past three', 195], ['half past three', 210], ['twenty past three', 200], ["five o'clock", 300], ["It's 3:45", null], ['3:45', 225], ['three forty five', 225], ['twelve thirty', 30], ['ten to ten', 590]]);
eq('tr', 'frac', [['dörtte üç', '3/4'], ["4'te 3", '3/4'], ['üç bölü dört', '3/4'], ['3/4', '3/4'], ['yarım', '1/2'], ['çeyrek', '1/4'], ['onda yedi', '7/10']]);
eq('en', 'frac', [['three quarters', '3/4'], ['three over four', '3/4'], ['half', '1/2'], ['a third', '1/3'], ['seven tenths', '7/10']]);
eq('tr', 'dec', [['bir virgül beş', 150], ['1,5', 150], ['sıfır virgül yirmi beş', 25], ['iki buçuk', 250], ['üç', 300], ['bir virgül sıfır beş', 105]]);
eq('en', 'dec', [['one point five', 150], ['zero point two five', 25], ['1.25', 125], ['one point oh five', 105]]);
eq('tr', 'money', [['on iki lira', 1200], ['on iki lira elli kuruş', 1250], ['on iki buçuk lira', 1250], ['12,50 TL', 1250], ['yetmiş beş kuruş', 75], ['₺20', 2000]]);
eq('en', 'money', [['twelve dollars', 1200], ['twelve dollars and fifty cents', 1250], ['$12.50', 1250], ['twenty cents', 20]]);
[['be', 1], ['B şıkkı', 1], ['ce', 2], ['Kapalı', 3], ['mor', null]].forEach(([s, v]) => { n++; assert.equal(W.option(s, ['açık', 'dolu', 'boş', 'kapalı'], 'tr'), v, s); });
[['sonraki', 'next'], ['Tekrar oku', 'repeat'], ['geri', 'prev'], ['yirmi', null]].forEach(([s, v]) => { n++; assert.equal(W.command(s, 'tr'), v, s); });
console.log(`OK: ${n} spoken answers converted correctly`);

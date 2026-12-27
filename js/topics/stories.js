/*
 * Everyday word problems. Hand-written story skeletons are combined with lists of items, places and containers.
 * Numbers are generated separately by grade and level. storyTemplates() lists every distinct template.
 * The English and Turkish sentences are written separately; neither is a translation of the other.
 *
 * Skeleton slots: {i} item · {j} second item · {pl}/{Pl} place · {k} container · {kd} Turkish dative of the container
 *                 {N}/{M} names · {N.gen} Ali'nin · {N.abl} Ali'den · {a} {b} {c} {p} numbers · {$a} an amount of money
 */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const rows = (t) => t.trim().split(/\s*\n\s*/).map((l) => l.split('|').map((x) => x.trim()));
  const items = (t) => t.trim().split(/\s*,\s*/).map((x) => { const [tr, one, many] = x.trim().split('/'); return { tr, one, many: many || one + 's' }; });
  // Category: items and the places where they are found (Turkish locative | English)
  const CATS = {
    stationery: {
      items: items('kalem/pen, defter/notebook, silgi/eraser, cetvel/ruler, boya kalemi/crayon, kalemtıraş/sharpener, dosya/folder, kitap/book, etiket/label, fırça/brush/brushes, zarf/envelope, karton/card sheet, ataç/paper clip'),
      places: rows(`kırtasiyede|at the stationery store
        sınıfta|in the classroom
        okul kütüphanesinde|in the school library
        resim atölyesinde|in the art room
        öğretmenler odasında|in the teachers’ room
        okulun deposunda|in the school supply room
        kurs merkezinde|at the learning center`)
    },
    fruit: {
      items: items('elma/apple, armut/pear, portakal/orange, muz/banana, şeftali/peach/peaches, kayısı/apricot, mandalina/tangerine, limon/lemon, nar/pomegranate, incir/fig, erik/plum, ayva/quince, kivi/kiwi, çilek/strawberry/strawberries'),
      places: rows(`manavda|at the produce stand
        pazarda|at the market
        bahçede|in the garden
        mutfakta|in the kitchen
        piknikte|at the picnic
        kampta|at the camp
        meyve deposunda|in the fruit store`)
    },
    vegetable: {
      items: items('domates/tomato/tomatoes, biber/pepper, patates/potato/potatoes, havuç/carrot, salatalık/cucumber, soğan/onion, patlıcan/eggplant, kabak/zucchini/zucchini, mısır/corn cob, turp/radish/radishes'),
      places: rows(`manavda|at the produce stand
        pazarda|at the market
        serada|in the greenhouse
        tarlada|in the field
        mutfakta|in the kitchen
        lokantada|at the restaurant
        markette|at the supermarket`)
    },
    bakery: {
      items: items('simit/bagel, poğaça/bun, kurabiye/cookie, kek/muffin, çörek/scone, ekmek/loaf of bread/loaves of bread, börek/pastry/pastries, sandviç/sandwich/sandwiches, gözleme/pancake, açma/roll'),
      places: rows(`fırında|at the bakery
        okul kantininde|at the school cafeteria
        pastanede|at the pastry shop
        kermeste|at the charity fair
        mutfakta|in the kitchen
        piknikte|at the picnic
        doğum günü partisinde|at the birthday party`)
    },
    toy: {
      items: items('bilye/marble, oyuncak araba/toy car, top/ball, balon/balloon, uçurtma/kite, yapboz/jigsaw puzzle, oyuncak bebek/doll, topaç/spinning top, oyuncak robot/toy robot, atlama ipi/jump rope, kukla/puppet, düdük/whistle'),
      places: rows(`oyuncakçıda|at the toy store
        lunaparkta|at the amusement park
        parkta|in the park
        anaokulunda|at the preschool
        oyun odasında|in the playroom
        çocuk kulübünde|at the children’s club
        okul şenliğinde|at the school festival`)
    },
    nature: {
      items: items('mantar/mushroom, yaprak/leaf/leaves, taş/stone, kozalak/pine cone, tüy/feather, çiçek/flower, palamut/acorn, kestane/chestnut'),
      places: rows(`doğa sergisinde|at the nature exhibition
        ormanda|in the forest
        parkta|in the park
        fen laboratuvarında|in the science lab
        izci kampında|at the scout camp
        köyde|in the village
        doğa müzesinde|at the nature museum`)
    },
    collection: {
      items: items('deniz kabuğu/seashell, pul/stamp, çıkartma/sticker, oyun kartı/playing card, rozet/badge, kartpostal/postcard, anahtarlık/key ring, boncuk/bead, düğme/button, mıknatıs/magnet, madalya/medal, kitap ayracı/bookmark'),
      places: rows(`sergide|at the exhibition
        hobi kulübünde|at the hobby club
        oyun odasında|in the playroom
        bit pazarında|at the flea market
        sınıfta|in the classroom
        hediyelik eşya dükkânında|at the gift shop
        çalışma odasında|in the study room`)
    },
    free: { items: [{ tr: '', one: '', many: '' }], places: [['', '']] }, // stories whose item and place are part of the sentence
    animal: {
      alive: true,
      items: items('tavuk/hen, koyun/sheep/sheep, kuzu/lamb, inek/cow, keçi/goat, ördek/duck, kaz/goose/geese, tavşan/rabbit, güvercin/pigeon, hindi/turkey'),
      places: rows(`çiftlikte|on the farm
        köyde|in the village
        hayvanat bahçesinde|at the zoo
        çocuk çiftliğinde|at the children’s farm
        doğa parkında|in the nature park
        dedemin çiftliğinde|on my grandfather’s farm`)
    },
    people: {
      alive: true, human: true,
      items: items('öğrenci/student, ziyaretçi/visitor, çocuk/child/children, turist/tourist, sporcu/athlete, gönüllü/volunteer, izci/scout, misafir/guest'),
      places: rows(`müzede|at the museum
        trende|on the train
        vapurda|on the ferry
        spor salonunda|in the sports hall
        kütüphanede|in the library
        parkta|in the park
        konser salonunda|in the concert hall`)
    }
  };
  // container | Turkish dative | English singular | plural
  const BOXES = rows(`kutu|kutuya|box|boxes
    sepet|sepete|basket|baskets
    poşet|poşete|bag|bags
    paket|pakete|pack|packs
    tepsi|tepsiye|tray|trays
    raf|rafa|shelf|shelves`);
  const NAMES_TR = 'Ali Ayşe Mehmet Zeynep Can Elif Emre Defne Kerem Ece Mert Selin Yusuf Nehir Ömer Duru Burak İpek Deniz Melis Arda Azra Efe Derya Kaan Nil Onur Yağmur Umut Ceren'.split(' ');
  const NAMES_EN = 'Alex Emma Noah Mia Sam Olivia Leo Ava Jack Lily Ben Zoe Max Ella Tom Ruby Finn Ivy Kai Nora Luke Amy Dan Eva Adam Lucy Jay Rosa Owen June'.split(' ');

  const goods = ['stationery', 'fruit', 'vegetable', 'bakery', 'toy', 'nature', 'collection'], living = ['animal', 'people'];
  const shop = ['stationery', 'fruit', 'vegetable', 'bakery', 'toy', 'collection'], every = goods.concat(living);

  /* op: the operation. Numbers are chosen in NUMBERS. */
  const S = [];
  const add = (skill, op, cats, tr, en) => S.push({ skill, op, cats, tr, en });
  // — addition
  add('prb_1', '+', every, '{Pl} {a} {i} vardı. Sonra {b} {i} daha geldi. Şimdi toplam kaç {i} var?', 'There were {a} {i} {pl}. Then {b} more came. How many {i} are there now?');
  add('prb_1', '+', every, '{Pl} sabah {a}, öğleden sonra {b} {i} sayıldı. Gün boyunca toplam kaç {i} sayıldı?', 'In the morning {a} {i} were counted {pl}, and in the afternoon {b}. How many {i} were counted in total?');
  add('prb_1', '+', every, '{N} {pl} {a} {i} gördü. {M} ise başka {b} {i} gördü. İkisi toplam kaç {i} gördü?', '{N} saw {a} {i} {pl}. {M} saw {b} other {i}. How many {i} did they see altogether?');
  add('prb_1', '+', goods, '{Pl} bir masada {a}, diğer masada {b} {i} duruyor. İki masada toplam kaç {i} var?', 'One table {pl} has {a} {i} and another table has {b}. How many {i} are on the two tables?');
  add('prb_1', '+', goods, '{Pl} {a} {i} varken {N} {b} {i} daha getirdi. Kaç {i} oldu?', 'There were {a} {i} {pl}. {N} brought {b} more. How many {i} are there now?');
  add('prb_1', '+', every, '{N} {pl} {a} {i} saydı. {M} ondan {b} fazla saydı. {M} kaç {i} saydı?', '{N} counted {a} {i} {pl}. {M} counted {b} more than {N}. How many {i} did {M} count?');
  add('prb_1', '$+', shop, '{N} {pl} {$a} tutarında {i}, {$b} tutarında {j} aldı. Toplam ne kadar ödedi?', '{N} spent {$a} on {i} and {$b} on {j} {pl}. How much did {N} pay in total?');
  // — subtraction
  add('prb_1', '-', every, '{Pl} {a} {i} vardı. {b} tanesi oradan ayrıldı. Geriye kaç {i} kaldı?', 'There were {a} {i} {pl}. {b} of them left. How many {i} remained?');
  add('prb_1', '-', goods, '{Pl} {a} {i} vardı. {N} bunların {b} tanesini aldı. Geriye kaç {i} kaldı?', 'There were {a} {i} {pl}. {N} took {b} of them. How many {i} were left?');
  add('prb_1', '-', every, '{Pl} toplam {a} {i} var. {b} tanesi büyük, diğerleri küçük. Kaç tane küçük {i} var?', 'There are {a} {i} {pl}. {b} are big and the rest are small. How many small {i} are there?');
  add('prb_1', '-', every, '{N} {pl} {a} {i}, {M} ise {b} {i} saydı. {N}, {M.abl} kaç {i} fazla saydı?', '{N} counted {a} {i} {pl} and {M} counted {b}. How many more {i} did {N} count than {M}?');
  add('prb_1', '-', every, '{Pl} {a} {i} olması bekleniyor. Şu anda {b} {i} var. Kaç {i} eksik?', '{a} {i} are expected {pl}. There are {b} right now. How many {i} are missing?');
  add('prb_1', '-', every, '{Pl} dün {a} {i} vardı, bugün {b} {i} var. Dünden bugüne kaç {i} azaldı?', 'Yesterday there were {a} {i} {pl}. Today there are {b}. By how many did the number go down?');
  add('prb_1', '$-', shop, '{N}, yanındaki {$a} ile {pl} {$b} tutarında {i} aldı. Geriye ne kadar parası kaldı?', '{N} had {$a} and spent {$b} on {i} {pl}. How much money does {N} have left?');
  // — multiplication
  add('prb_md', '×', goods, '{Pl} {a} {k} var. Her {k} içinde {b} {i} bulunuyor. Toplam kaç {i} var?', 'There are {a} {k} {pl}. Each {k1} holds {b} {i}. How many {i} are there in total?');
  add('prb_md', '×', every, '{N} {pl} her gün {b} {i} sayıyor. {a} günde toplam kaç {i} sayar?', '{N} counts {b} {i} {pl} every day. How many {i} does {N} count in {a} days?');
  add('prb_md', '×', every, '{Pl} {a} sıra var ve her sırada {b} {i} duruyor. Toplam kaç {i} var?', 'There are {a} rows {pl} with {b} {i} in each row. How many {i} are there in total?');
  add('prb_md', '$×', shop, '{N} {pl} tanesi {$b.abl} {a} {i} aldı. Toplam ne kadar ödedi?', '{N} bought {a} {i} {pl}. Each one costs {$b}. How much did {N} pay in total?');
  // — division
  add('prb_md', '÷', goods, '{Pl} {t} {i}, {a} {kd} eşit olarak paylaştırıldı. Bir {k} içinde kaç {i} var?', '{t} {i} {pl} were shared equally between {a} {k}. How many {i} are in each {k1}?');
  add('prb_md', '÷2', goods, '{Pl} {t} {i} var. Her {kd} {b} {i} konuyor. Kaç {k} gerekir?', 'There are {t} {i} {pl}. Each {k1} takes {b} {i}. How many {k} are needed?');
  add('prb_md', '÷', goods, '{N} {pl} bulduğu {t} {i} ile {a} arkadaşını sevindirdi: hepsine eşit sayıda verdi. Her arkadaşı kaç {i} aldı?', '{N} shared {t} {i} found {pl} equally among {a} friends. How many {i} did each friend get?');
  add('prb_md', '$÷', shop, '{N} {pl} {a} tane {i} için {$t} ödedi. Bir {i} ne kadardır?', '{N} paid {$t} for {a} {i} {pl}. How much does one cost?');
  // — two steps
  add('prb_2', '$a-pk', shop, '{N.gen} {$a} parası vardı. {Pl} tanesi {$b.abl} {k#} {i} aldı. Geriye ne kadar parası kaldı?', '{N} had {$a}. {N} bought {k#} {i} {pl} for {$b} each. How much money is left?');
  add('prb_2', '$a-pk-c', shop, '{N.gen} {$a} parası vardı. {Pl} tanesi {$b.abl} {k#} {i} aldı. Kalan parasıyla {$c} tutarında {jda} alırsa ne kadar parası artar?', '{N} had {$a} and bought {k#} {i} {pl} for {$b} each. {N} then spends {$c} on {j}. How much money is left?');
  add('prb_2', 'a+b-c', every, '{Pl} {a} {i} vardı. Önce {b} {i} daha geldi, sonra {c} tanesi ayrıldı. Şimdi kaç {i} var?', 'There were {a} {i} {pl}. First {b} more came, then {c} left. How many {i} are there now?');
  add('prb_2', 'pk+c', goods, '{Pl} her birinde {b} {i} olan {k#} {k} ve ayrıca {c} {i} daha var. Toplam kaç {i} var?', 'There are {k#} {k} {pl} with {b} {i} in each, and {c} loose {i}. How many {i} are there in total?');
  add('prb_2', '(a-b)/k', goods, '{Pl} {a} {i} vardı. {N} {b} tanesini ayırdı, kalanları {k#} {kd} eşit paylaştırdı. Bir {k} içinde kaç {i} var?', 'There were {a} {i} {pl}. {N} set {b} aside and shared the rest equally between {k#} {k}. How many {i} are in each {k1}?');
  add('prb_2', 'a+a+b', every, '{N} {pl} {a} {i} saydı. {M} ondan {b} fazla saydı. İkisi birlikte kaç {i} saydı?', '{N} counted {a} {i} {pl}. {M} counted {b} more than {N}. How many {i} did they count together?');
  add('prb_2', '$pk+c', shop, '{N} {pl} tanesi {$b.abl} {k#} {i} ve {$c} tutarında {j} aldı. Toplam ne kadar ödedi?', '{N} bought {k#} {i} {pl} for {$b} each and spent {$c} on {j}. How much did {N} pay in total?');

  // — everyday situations with a fixed item
  const F = ['free'];
  add('prb_1', '+', F, '{N} kitabından dün {a}, bugün {b} sayfa okudu. İki günde toplam kaç sayfa okudu?', '{N} read {a} pages yesterday and {b} pages today. How many pages is that in total?');
  add('prb_1', '+', F, 'Okul servisi sabah {a}, akşam {b} kilometre yol gitti. Gün boyunca toplam kaç kilometre gitti?', 'The school bus drove {a} km in the morning and {b} km in the evening. How many km did it drive in total?');
  add('prb_1', '+', F, '{N} ilk oyunda {a}, ikinci oyunda {b} puan aldı. Toplam kaç puanı oldu?', '{N} scored {a} points in the first game and {b} in the second. How many points is that altogether?');
  add('prb_1', '+', F, 'Kırmızı kurdele {a} santimetre, mavi kurdele ondan {b} santimetre daha uzun. Mavi kurdele kaç santimetre?', 'The red ribbon is {a} cm long. The blue ribbon is {b} cm longer. How long is the blue ribbon in cm?');
  add('prb_1', '$+', F, '{N.gen} kumbarasında {$a} vardı. Bu hafta {$b} daha attı. Kumbarada ne kadar para oldu?', '{N} had {$a} in a money box and put in {$b} more this week. How much is in the money box now?');
  add('prb_1', '-', F, '{N.gen} kitabı {a} sayfa. Şimdiye kadar {b} sayfasını okudu. Geriye kaç sayfa kaldı?', '{N} is reading a book with {a} pages and has read {b}. How many pages are left?');
  add('prb_1', '-', F, 'Trende {a} yolcu vardı. İlk istasyonda {b} yolcu indi. Trende kaç yolcu kaldı?', 'There were {a} passengers on a train. {b} got off at the first station. How many stayed on the train?');
  add('prb_1', '-', F, '{N} yarışmada {a}, {M} ise {b} puan topladı. {N}, {M.abl} kaç puan önde?', 'In the quiz {N} scored {a} points and {M} scored {b}. How many points is {N} ahead of {M}?');
  add('prb_1', '-', F, '{a} santimetrelik ipin {b} santimetresi kesildi. Geriye kaç santimetre ip kaldı?', '{b} cm was cut from a rope that was {a} cm long. How many cm of rope are left?');
  add('prb_1', '$-', F, '{N} bir oyuncak için {$a} biriktirmek istiyor. Şimdiye kadar {$b} biriktirdi. Ne kadar daha biriktirmeli?', '{N} wants to save {$a} for a toy and has saved {$b} so far. How much more is needed?');
  add('prb_md', '×', F, '{N} her gün {b} sayfa kitap okuyor. {a} günde toplam kaç sayfa okur?', '{N} reads {b} pages every day. How many pages does {N} read in {a} days?');
  add('prb_md', '×', F, 'Bir minibüse {b} kişi biniyor. {a} minibüse toplam kaç kişi biner?', 'One minibus carries {b} people. How many people can {a} minibuses carry?');
  add('prb_md', '×', F, 'Bir duvar {a} sıra tuğladan oluşuyor. Her sırada {b} tuğla var. Duvarda kaç tuğla var?', 'A wall has {a} rows of bricks with {b} bricks in each row. How many bricks are in the wall?');
  add('prb_md', '$×', F, '{N} her hafta {$b} harçlık alıyor. {a} haftada toplam ne kadar harçlık alır?', '{N} gets {$b} pocket money every week. How much is that in {a} weeks?');
  add('prb_md', '÷', F, '{N} {t} sayfalık kitabı her gün eşit sayıda sayfa okuyarak {a} günde bitirdi. Günde kaç sayfa okudu?', '{N} finished a book of {t} pages in {a} days, reading the same number each day. How many pages were read each day?');
  add('prb_md', '÷2', F, '{t} çocuk, her takımda {b} çocuk olacak şekilde takımlara ayrıldı. Kaç takım oldu?', '{t} children were split into teams of {b}. How many teams were there?');
  add('prb_2', 'a+b-c', F, 'Otobüste {a} yolcu vardı. Durakta {b} yolcu bindi, {c} yolcu indi. Otobüste şimdi kaç yolcu var?', 'There were {a} passengers on a bus. At the stop {b} got on and {c} got off. How many passengers are on the bus now?');
  add('prb_2', 'pk+c', F, '{N} {k#} gün boyunca günde {b} soru çözdü. Ertesi gün {c} soru daha çözdü. Toplam kaç soru çözdü?', '{N} solved {b} questions a day for {k#} days, then {c} more the next day. How many questions is that in total?');
  add('prb_2', 'a-pk', F, '{N} {a} sayfalık bir kitaptan {k#} gün boyunca günde {b} sayfa okudu. Geriye kaç sayfa kaldı?', '{N} read {b} pages a day for {k#} days from a book with {a} pages. How many pages are left?');
  add('prb_2', '(a-b)/k', F, 'Bir gezide {a} öğrenci vardı. {b} öğrenci yürüdü, kalanlar {k#} minibüse eşit sayıda bindi. Bir minibüste kaç öğrenci var?', 'There were {a} students on a trip. {b} walked and the rest got into {k#} minibuses in equal groups. How many students are in each minibus?');
  add('prb_2', 'a+a+b', F, '{N} oyunda {a} puan aldı. {M} ondan {b} puan fazla aldı. İkisinin toplam kaç puanı var?', '{N} scored {a} points in a game. {M} scored {b} more than {N}. How many points do they have together?');
  add('prb_2', '$pk+c', F, '{N.gen} kumbarasında {$c} vardı. {k#} hafta boyunca her hafta {$b} attı. Kumbarada ne kadar para oldu?', '{N} had {$c} in a money box and added {$b} every week for {k#} weeks. How much is in the money box now?');

  /* ---------- Turkish suffixes ---------- */
  const lastVowel = (w) => [...w.toLocaleLowerCase('tr')].reverse().find((c) => 'aeıioöuü'.includes(c));
  const endsVowel = (w) => 'aeıioöuü'.includes(w.slice(-1).toLocaleLowerCase('tr'));
  const four = (v) => ({ a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[v]);
  const gen = (w) => `${w}’${endsVowel(w) ? 'n' : ''}${four(lastVowel(w))}n`;
  const abl = (w) => `${w}’${'fstkçşhp'.includes(w.slice(-1).toLowerCase()) ? 't' : 'd'}${'aıou'.includes(lastVowel(w)) ? 'a' : 'e'}n`;
  const cap = (s, lang) => s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
  function moneyText(n, cur, lang) {
    if (lang === 'tr') return n + ' ' + { TRY: 'TL', USD: 'dolar', EUR: 'avro', GBP: 'sterlin' }[cur];
    return cur === 'TRY' ? n + ' lira' : { USD: '$', EUR: '€', GBP: '£' }[cur] + n;
  }
  function fill(sk, slot, lang) {
    const L = lang === 'tr', num = slot.n, box = slot.box;
    return sk[lang].replace(/\{([^}]+)\}/g, (_, t) => {
      if (t[0] === '$') { const [k, abl] = t.slice(1).split('.'); return slot.mask ? '¤' : moneyText(num[k], slot.cur, lang) + (abl ? { TRY: '’den', GBP: 'den' }[slot.cur] || 'dan' : ''); }
      if (t === 'i' || t === 'j') { const x = slot[t]; return L ? x.tr : x.many; }
      if (t === 'jda') return slot.j.tr + ('aıou'.includes(lastVowel(slot.j.tr)) ? ' da' : ' de');
      if (t === 'pl') return slot.place[L ? 0 : 1];
      if (t === 'Pl') return cap(slot.place[0], 'tr');
      if (t === 'k') return L ? box[0] : box[3];
      if (t === 'k1') return box[2];
      if (t === 'kd') return box[1];
      if (/^[NM]/.test(t)) { const w = slot.mask ? 'X' : (L ? NAMES_TR : NAMES_EN)[slot[t[0]]]; return slot.mask ? w : t.endsWith('.gen') ? gen(w) : t.endsWith('.abl') ? abl(w) : w; }
      return slot.mask ? '#' : String(num[t]);
    });
  }

  /* ---------- numbers ---------- */
  const TOP = { 1: [10, 15, 20], 2: [30, 60, 100], 3: [100, 300, 900], 4: [500, 2000, 8000] };
  const SMALL = { 2: [5, 6, 9], 3: [6, 9, 10], 4: [9, 10, 12] };
  function numbers(op, r, g, d) {
    const top = TOP[g][d - 1], sm = SMALL[g] ? SMALL[g][d - 1] : 5, o = op.replace('$', ''), I = (a, b) => r.int(a, b);
    if (o === '+') { const a = I(2, top - 2), b = I(2, Math.max(2, top - a)); return { n: { a, b }, answer: a + b, nums: [a, b], as: 'add_c' }; }
    if (o === '-') { const a = I(5, top), b = I(2, a - 2); return { n: { a, b }, answer: a - b, nums: [a, b], as: 'sub_b' }; }
    if (o === '×') { const a = I(2, sm), b = g === 4 && d > 1 ? I(11, 40) : I(2, 10); return { n: { a, b }, answer: a * b, nums: [a, b], as: 'mul_t' }; }
    if (o === '÷' || o === '÷2') { const a = I(2, sm), b = r.until(() => (g === 4 && d > 1 ? I(6, 30) : I(2, 10)), (x) => x !== a); return { n: { a, b, t: a * b }, answer: o === '÷' ? b : a, nums: [a * b, o === '÷' ? a : b], as: 'div_t' }; }
    const big = g === 4 ? 3 : 1, k = I(2, Math.min(9, sm)), b = I(2, g === 4 && d > 1 ? 25 : 10), miss = 'step_second_missed', first = 'step_first_missed';
    const S1 = 'mul_t', SA = 'add_c', SB = 'sub_b', SD = 'div_t';
    switch (o) {
      case 'a-pk': { const a = b * k + I(2, 40 * big); return { n: { a, b, 'k#': k }, answer: a - b * k, steps: [`${k} × ${b} = ${b * k}`, `${a} − ${b * k} = ${a - b * k}`], wrong: [[b * k, miss, SB], [a - b, first, S1], [Math.abs(a - b - k), first, S1]] }; }
      case 'a-pk-c': { const c = I(2, 15 * big), a = b * k + c + I(2, 30 * big), l = a - b * k; return { n: { a, b, c, 'k#': k }, answer: l - c, steps: [`${k} × ${b} = ${b * k}`, `${a} − ${b * k} = ${l}`, `${l} − ${c} = ${l - c}`], wrong: [[l, 'step_last_missed', SB], [b * k + c, miss, SB], [a - b - c, first, S1]] }; }
      case 'a+b-c': { const a = I(8, top), x = I(3, Math.max(4, Math.floor(top / 2))), c = r.until(() => I(2, a + x - 2), (v) => v !== x); return { n: { a, b: x, c }, answer: a + x - c, steps: [`${a} + ${x} = ${a + x}`, `${a + x} − ${c} = ${a + x - c}`], wrong: [[a + x, miss, SB], [Math.max(0, a - c), first, SA], [a + x + c, 'wrong_op', SB]] }; }
      case 'pk+c': { const c = I(2, 15 * big); return { n: { b, c, 'k#': k }, answer: b * k + c, steps: [`${k} × ${b} = ${b * k}`, `${b * k} + ${c} = ${b * k + c}`], wrong: [[b * k, miss, SA], [b + k + c, first, S1], [b + c, first, S1]] }; }
      case '(a-b)/k': { const q = I(2, g === 4 && d > 1 ? 25 : 10), x = I(2, 15 * big), a = q * k + x; return { n: { a, b: x, 'k#': k }, answer: q, steps: [`${a} − ${x} = ${q * k}`, `${q * k} ÷ ${k} = ${q}`], wrong: [[q * k, miss, SD], [Math.round(a / k), first, SB], [a - x - k, 'wrong_op', SD]] }; }
      default: { const a = I(5, Math.floor(top / 2)), x = I(2, Math.floor(top / 4)); return { n: { a, b: x }, answer: 2 * a + x, steps: [`${a} + ${x} = ${a + x}`, `${a} + ${a + x} = ${2 * a + x}`], wrong: [[a + x, miss, SA], [2 * a, first, SA]] }; }
    }
  }
  // Shopping stories only happen in places that sell things.
  const SELL = /kırtasiye|manav|pazar|market|fırın|kantin|pastane|kermes|lokanta|oyuncakçı|lunapark|dükkân|şenli/;
  const placesFor = (sk, cat) => { const p = sk.op[0] === '$' ? cat.places.filter((x) => SELL.test(x[0])) : cat.places; return p.length ? p : cat.places; };
  function make(skill) {
    const pool = S.filter((s) => s.skill === skill);
    return (r, g, d, cur) => {
      const sk = r.pick(pool), cat = CATS[r.pick(sk.cats)];
      const i = r.pick(cat.items), j = r.until(() => r.pick(cat.items), (x) => x !== i || cat.items.length === 1), N = r.int(0, NAMES_TR.length - 1);
      const M = r.until(() => r.int(0, NAMES_TR.length - 1), (x) => x !== N), num = numbers(sk.op, r, g, d);
      const slot = { i, j, N, M, place: r.pick(placesFor(sk, cat)), box: r.pick(BOXES), n: num.n, cur };
      return {
        answer: num.answer, nums: num.nums, as: num.as, steps: num.steps, wrong: num.wrong, money: sk.op[0] === '$' ? cur : null, op: undefined,
        story: { tr: fill(sk, slot, 'tr'), en: fill(sk, slot, 'en') }, key: S.indexOf(sk) + ':' + i.tr + JSON.stringify(num.n), solve: sk.op.replace('$', '')
      };
    };
  }
  function mistakes(q) {
    if (q.wrong) return q.wrong;
    const [a, b] = q.nums, base = E.SKILL[q.as].mistakes({ nums: q.nums, answer: q.answer, skill: q.as }).filter(([, w]) => w !== 'wrong_op');
    const other = q.as === 'add_c' ? Math.abs(a - b) : q.as === 'div_t' ? a - b : a + b;
    return [[other, 'story_op']].concat(base);
  }
  const skill = (grades, tr, en, id) => ({ kind: 'int', grades, name: { tr, en }, make: make(id), mistakes });
  E.register({
    id: 'prb', name: { tr: 'Problemler', en: 'Word problems' },
    skills: {
      prb_1: skill([1, 2, 3, 4], 'Toplama ve çıkarma problemi', 'Addition and subtraction stories', 'prb_1'),
      prb_md: skill([2, 3, 4], 'Çarpma ve bölme problemi', 'Multiplication and division stories', 'prb_md'),
      prb_2: skill([3, 4], 'İki aşamalı problem', 'Two-step problems', 'prb_2')
    }
  });
  /** Every template that is still distinct once numbers and names are masked. */
  E.storyTemplates = function (lang) {
    const out = new Set();
    S.forEach((sk) => sk.cats.forEach((c) => CATS[c].items.forEach((i, x) => placesFor(sk, CATS[c]).forEach((place) => {
      const js = /\{j(da)?\}/.test(sk.tr) ? CATS[c].items.filter((_, y) => y !== x) : [i], bs = /\{kd?\}/.test(sk.tr) ? BOXES : [BOXES[0]];
      js.forEach((j) => bs.forEach((box) => out.add(fill(sk, { i, j, place, box, mask: true, n: {} }, lang))));
    }))));
    return out;
  };
  E.storySkeletons = S.length;
});

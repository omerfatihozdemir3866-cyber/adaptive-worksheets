/* Turkish vocabulary and basic English words.
 * Words in the same numbered group are never offered as options for each other, so there is only one right answer. */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  const list = (text) => text.trim().split(/\s*\n\s*/).flatMap((line, grp) => line.split(',').map((p) => { const [a, b] = p.trim().split('='); return { a, b, grp }; }));
  // Each line is one group.
  const OPPOSITE_TR = list(`
    büyük=küçük, uzun=kısa, kalın=ince, geniş=dar, ağır=hafif
    sıcak=soğuk
    hızlı=yavaş, erken=geç, çalışkan=tembel
    açık=kapalı, dolu=boş
    iyi=kötü, güzel=çirkin, doğru=yanlış, kolay=zor
    gece=gündüz
    zengin=fakir, az=çok
    temiz=kirli, kuru=ıslak
    genç=yaşlı, yeni=eski
    ileri=geri, yukarı=aşağı, içeri=dışarı, sağ=sol, uzak=yakın, alt=üst
    yumuşak=sert, tatlı=acı
    gelmek=gitmek, almak=vermek, inmek=çıkmak, oturmak=kalkmak, başlamak=bitirmek
    ağlamak=gülmek
    cesur=korkak
    tok=aç`);
  const SAME_TR = list(`
    siyah=kara, beyaz=ak
    öğrenci=talebe, öğretmen=muallim, okul=mektep
    hediye=armağan
    yıl=sene
    cevap=yanıt, soru=sual, kelime=sözcük, hikâye=öykü
    doktor=hekim
    misafir=konuk
    anı=hatıra
    yaşlı=ihtiyar
    zengin=varlıklı, fakir=yoksul
    hızlı=süratli
    güç=kuvvet, cesur=yürekli
    barış=sulh, savaş=harp
    vatan=yurt, millet=ulus, bayrak=sancak
    önemli=mühim
    amaç=hedef, sebep=neden
    ilave=ek
    tabiat=doğa
    sonbahar=güz
    rüzgâr=yel
    fayda=yarar
    görev=vazife
    uzak=ırak`);
  const ENGLISH = list(`
    kedi=cat, köpek=dog, kuş=bird, balık=fish, at=horse, inek=cow, tavşan=rabbit, fil=elephant, aslan=lion, maymun=monkey
    kırmızı=red, mavi=blue, sarı=yellow, yeşil=green, siyah=black, beyaz=white, mor=purple, pembe=pink
    bir=one, iki=two, üç=three, dört=four, beş=five, altı=six, yedi=seven, sekiz=eight, dokuz=nine, on=ten
    anne=mother, baba=father, kız kardeş=sister, erkek kardeş=brother, bebek=baby
    elma=apple, muz=banana, süt=milk, su=water, ekmek=bread, yumurta=egg, peynir=cheese
    kitap=book, kurşun kalem=pencil, çanta=bag, masa=table, sandalye=chair, okul=school, öğretmen=teacher, kapı=door, pencere=window, ev=house
    göz=eye, kulak=ear, burun=nose, ağız=mouth, el=hand, ayak=foot, baş=head
    güneş=sun, ay=moon, yıldız=star, yağmur=rain, kar=snow, ağaç=tree, çiçek=flower
    araba=car, otobüs=bus, uçak=plane, gemi=ship, bisiklet=bicycle, top=ball`);
  const OPPOSITE_EN = list(`
    big=small, long=short, heavy=light, thick=thin, high=low
    hot=cold
    fast=slow, early=late
    happy=sad
    open=closed, full=empty
    day=night
    up=down, left=right, in=out, on=off
    old=new
    good=bad, easy=difficult
    clean=dirty, wet=dry
    rich=poor
    strong=weak
    first=last
    loud=quiet`);
  const SYLLABLE_WORDS = [
    'okul kitap kalem masa çanta elma armut karpuz kapı balon tavşan kartal güneş yıldız deniz orman çiçek ağaç bahçe yaprak toprak yağmur bulut kardeş anne baba dede gözlük saat uçak',
    'kelebek araba öğretmen portakal pencere uçurtma arkadaş dondurma makarna patates domates kahvaltı sandalye merdiven şemsiye eldiven hastane eczane oyuncak tiyatro',
    'bilgisayar televizyon limonata çikolata kaplumbağa salatalık ayakkabı buzdolabı kütüphane itfaiye karınca öğrenci papatya fotoğraf yumurta uğurböceği'
  ].map((s) => s.split(' '));
  const VOWEL = /[aeıioöuüâîû]/;
  // Every Turkish syllable has exactly one vowel; the last consonant between two vowels starts the next syllable.
  function syllables(word) {
    const v = [...word].map((c, i) => (VOWEL.test(c) ? i : -1)).filter((i) => i >= 0), cuts = [];
    for (let i = 1; i < v.length; i++) cuts.push(v[i] - v[i - 1] === 1 ? v[i] : v[i] - 1);
    return cutAt(word, cuts);
  }
  const cutAt = (word, cuts) => [0].concat(cuts).map((c, i, a) => word.slice(c, a[i + 1])).join('-');
  function badCuts(word) {
    const cuts = [], out = [];
    let p = 0;
    syllables(word).split('-').slice(0, -1).forEach((s) => { p += s.length; cuts.push(p); });
    const add = (c) => { const ok = c.every((x, i) => x > (i ? c[i - 1] : 0) && x < word.length); if (ok) out.push(cutAt(word, c)); };
    cuts.forEach((_, i) => [1, -1].forEach((k) => add(cuts.map((x, j) => (i === j ? x + k : x)))));
    add(cuts.map((x) => x + 1));
    cuts.forEach((_, i) => { if (cuts.length > 1) add(cuts.filter((x, j) => j !== i)); });
    [2, -2].forEach((k) => add(cuts.map((x, j) => (j ? x : x + k))));
    for (let i = 1; i < word.length; i++) if (!cuts.includes(i)) add(cuts.concat(i).sort((a, b) => a - b));
    return out;
  }
  const pairQuestion = (data, prompt, same) => (r, g, d) => {
    const p = r.pick(data), flip = r.next() < 0.5, word = flip ? p.b : p.a, answer = flip ? p.a : p.b;
    const others = data.filter((x) => (same ? x.grp === p.grp && x !== p : x.grp !== p.grp));
    const pool = r.shuffle(others.map((x) => (same ? (flip ? x.a : x.b) : r.pick([x.a, x.b]))));
    // same: options come from the same kind (animals, colours...); at the easy level they come from the whole list
    const wide = same && d === 1 ? r.shuffle(data.filter((x) => x.grp !== p.grp).map((x) => (flip ? x.a : x.b))) : pool;
    return { answer, word, key: [p.a, p.b].join('='), prompt: typeof prompt === 'function' ? prompt(flip) : prompt, pool: wide.filter((w) => w !== word) };
  };
  E.register({
    id: 'wrd', name: { tr: 'Türkçe kelimeler', en: 'Turkish words' },
    skills: {
      wrd_syl: { lang: 'tr',
        kind: 'text', grades: [1, 2, 3], name: { tr: 'Hecelerine ayırma', en: 'Splitting into syllables' },
        make(r, g, d) { const word = r.pick(SYLLABLE_WORDS[d - 1]); return { answer: syllables(word), word, key: 'syl' + word, prompt: 'syllables' }; },
        mistakes({ word }) { return badCuts(word).map((v) => [v, 'syl_split']); }
      },
      wrd_opp: { lang: 'tr', kind: 'choice', grades: [1, 2, 3, 4], name: { tr: 'Zıt anlamlı kelimeler', en: 'Opposites' }, make: pairQuestion(OPPOSITE_TR, 'opposite') },
      wrd_same: { lang: 'tr', kind: 'choice', grades: [2, 3, 4], name: { tr: 'Eş anlamlı kelimeler', en: 'Synonyms' }, make: pairQuestion(SAME_TR, 'synonym') }
    }
  });
  E.register({
    id: 'eng', name: { tr: 'İngilizce kelimeler', en: 'English words' },
    skills: {
      eng_voc: { lang: 'tr', kind: 'choice', grades: [1, 2, 3, 4], name: { tr: 'Kelime eşleştirme', en: 'Word matching (Turkish–English)' }, make: pairQuestion(ENGLISH, (flip) => (flip ? 'english_to_tr' : 'tr_to_english'), true) },
      eng_opp: { kind: 'choice', grades: [3, 4], name: { tr: 'İngilizce zıt kelimeler', en: 'English opposites' }, make: pairQuestion(OPPOSITE_EN, 'opposite_en') }
    }
  });
  E.syllables = syllables;
});

# Yeni bir konu modülü nasıl eklenir?

Bir konu tek bir küçük dosyadır. Sorunun nasıl üretileceğini ve çocukların hangi hataları yaptığını yazarsınız; ekranda çözme, şıklar, baskı, cevap anahtarı, kamerayla okuma, rapor ve uyarlanan test kendiliğinden çalışır.

Tam çalışan örnek kod [ADD-A-TOPIC.md](ADD-A-TOPIC.md) dosyasındadır (kod aynı, açıklamalar İngilizce). Adımlar:

1. **Konuyu yazın.** `js/topics/` içine yeni bir dosya açın, `E.registerTopic({ id, name, grades, kind, generate, mistakes })` çağırın.
   - Rastgelelik için yalnızca verilen `r` kullanılır (`r.int`, `r.pick`, `r.shuffle`). `Math.random()` kullanılırsa kâğıt kodu aynı soruları üretemez.
   - `key` soruyu tanımlar; aynı anahtarlı iki soru tekrar sayılır.
   - `mistakes` gerçek hataları döndürür: `[yanlış cevap, neden]`.
2. **Listenin sonuna ekleyin.** `index.html` ve `js/topics/index.js`. Sıra, kâğıt kodunun parçasıdır; araya eklemek basılmış kâğıtları bozar.
3. **Hataları açıklayın.** `js/i18n.js` içine `why_neden|Türkçe|English` satırları ekleyin.
4. **Test edin.** `tests/engine.test.mjs` içindeki listenin sonuna konuyu ve cevabı bağımsız hesaplayan bir kontrol ekleyin. Sonra `npm test`, `npm run stamp`, `npm start`.

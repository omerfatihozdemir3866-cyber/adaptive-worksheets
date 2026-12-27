/*
 * All interface text. Each line: key | Turkish | English
 * To add a language, append it to LANGS and add a column to the end of every line.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.I18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LANGS = ['tr', 'en'];
  const TABLE = `
app|Çalışma Kâğıdı|Worksheet Maker
tagline|Sınıfı ve konuyu seç, ekranda çöz ya da kâğıda yazdır.|Pick a grade and topics, then solve on screen or print.
skip|İçeriğe geç|Skip to content
nav_home|Çalış|Practice
nav_check|Kontrol et|Check
nav_class|Sınıfım|My class
nav_studio|Tasarla|Design
nav_report|Karne|Progress
settings|Ayarlar|Settings
close|Kapat|Close
back|Geri|Back
cancel|Vazgeç|Cancel
delete|Sil|Delete
save|Kaydet|Save
copy|Kopyala|Copy
copied|Kopyalandı|Copied
print|Yazdır|Print
download|İndir|Download
language|Dil|Language
set_dys|Kolay okunan yazı|Easier-to-read text
set_dys_h|Harf ve satır araları açılır|Wider letter and line spacing
set_con|Yüksek karşıtlık|High contrast
set_con_h|Siyah beyaz, kalın çizgiler|Black and white, thick lines
set_snd|Sesler|Sounds
set_snd_h|Kısa, hafif sesler|Short, quiet sounds
set_read|Soruları sesli oku|Read questions aloud
set_read_h|Her soru açılınca kendiliğinden okunur|Each question is read as it opens
bak_title|Yedek|Backup
bak_h|Karne, sınıflar ve tasarımlar tek dosyaya kaydedilir. Geri yüklerken mevcut kayıtlar silinmez, birleşir.|Saves the report card, classes and designs in one file. Restoring merges with what is already here; nothing is deleted.
bak_save|Yedeği indir|Download backup
bak_load|Yedeği geri yükle|Restore backup
bak_ok|Yedek yüklendi ve birleştirildi|Backup restored and merged
bak_bad|Bu dosya bir yedek dosyası değil.|This is not a backup file.
privacy_link|Gizlilik|Privacy
cloud_title|Google Drive’a yedekle|Back up to Google Drive
cloud_ask|Karne, sınıf listeleri ve tasarımlar kendi Google Drive’ında bir dosyada saklanır; başka cihazda bağlanınca birleşir. Uygulama yalnızca kendi oluşturduğu dosyaları görebilir. Kamera görüntüleri hiçbir zaman yüklenmez.|The report card, class lists and designs are kept in a file in your own Google Drive and merged when you connect another device. The app can only see files it created. Camera images are never uploaded.
cloud_privacy|Gizlilik sayfasını oku|Read the privacy page
cloud_go|Google ile bağlan|Connect with Google
cloud_h|İstersen cihazlar arasında kendi Google Drive’ınla eşitleyebilirsin.|You can also sync between devices through your own Google Drive.
cloud_connect|Google Drive’a bağlan|Connect Google Drive
cloud_sync|Şimdi eşitle|Sync now
cloud_disconnect|Bağlantıyı kes|Disconnect
cloud_off|Bağlantı kesildi. Drive’daki dosyan duruyor.|Disconnected. Your file is still in Drive.
cloud_last|Son eşitleme: {d}|Last sync: {d}
cloud_idle|Google Drive’a bağlan|Connect Google Drive
cloud_wait|Eşitlenmeyi bekleyen kayıt olabilir. Eşitlemek için dokun.|There may be changes to sync. Tap to sync.
cloud_busy|Eşitleniyor|Syncing
cloud_ok|Google Drive ile eşitlendi|Synced with Google Drive
cloud_fail|Google bağlantısı tamamlanmadı.|The Google connection was not completed.
cloud_offline|Google’a ulaşılamadı. Kayıtların bu cihazda güvende.|Could not reach Google. Your data is safe on this device.
gb_go|Google E-Tablolar’a aktar|Export to Google Sheets
gb_avg|Sınıf ortalaması|Class average
gb_done|E-Tabloya aktarıldı|Exported to Sheets
gb_h|Not defteri kendi Google Drive’ında. Aynı testi yeniden aktarırsan sayfası güncellenir.|The gradebook is in your own Google Drive. Exporting the same test again updates its tab.
gb_open|E-Tabloyu aç|Open the spreadsheet
set_wipe|Bu cihazdaki kayıtları sil|Erase records on this device
wipe_ask|Karne, rozetler, sınıf listesi ve ayarlar bu cihazdan silinecek. Geri alınamaz.|Progress, badges, class list and settings will be erased from this device. This cannot be undone.
wiped|Kayıtlar silindi|Records erased
privacy|Kayıtlar yalnızca bu cihazda durur.|Your data stays on this device.
grade|Sınıf|Grade
grade_n|{n}. sınıf|Grade {n}
topics|Konular|Topics
topics_h|İstediğin kadar seç|Pick as many as you like
subskills|Alt konuları tek tek seç|Choose individual skills
need_topic|En az bir konu seç.|Pick at least one topic.
level|Zorluk|Level
diff_1|Kolay|Easy
diff_2|Orta|Medium
diff_3|Zor|Hard
count|Soru sayısı|Number of questions
type|Soru tipi|Question type
type_open|Klasik|Open answers
type_open_h|Cevabı kendin yazarsın|You write the answer
type_mc|Şıklı|Multiple choice
type_mc_h|A, B, C, D; kâğıdı kamerayla okunur|A, B, C, D; the camera can mark it
extras|Diğer seçenekler|More options
currency|Para birimi|Currency
cur_TRY|Türk lirası|Turkish lira
cur_USD|Dolar|Dollar
cur_EUR|Avro|Euro
cur_GBP|Sterlin (£)|Pound (£)
opt_instant|Her sorudan sonra doğru mu göster|Show the result after each question
opt_timed|Süre tut, kendi rekorunla yarış|Time me against my own record
go_solve|Ekranda çöz|Solve on screen
go_print|Kâğıda yazdır|Print on paper
go_link|Link olarak gönder|Send as a link
go_live|Canlı sınıf|Live class
weak_title|Zorlandığın konular|Topics to work on
weak_go|Bunlardan test hazırla|Make a test from these
resume|Yarım kalan testin var|You have an unfinished test
resume_go|Devam et|Continue
q_of|Soru {n} / {t}|Question {n} of {t}
prev|Önceki|Previous
next|Sonraki|Next
finish|Testi bitir|Finish test
check_one|Kontrol et|Check
finish_ask|{n} soru boş. Yine de bitirilsin mi?|{n} questions are blank. Finish anyway?
finish_yes|Bitir|Finish
finish_no|Boşlara dön|Go to the blanks
leave_ask|Test yarım kalacak; sonra kaldığın yerden devam edebilirsin.|The test will be paused. You can continue later.
listen|Dinle|Listen
speak|Söyle|Speak
scratch|Karalama|Scratchpad
answer|Cevap|Answer
your_answer|Cevabın|Your answer
correct_answer|Doğrusu|Correct answer
blank|Boş|Blank
multi|Birden çok işaret|More than one mark
hour|Saat|Hour
minute|Dakika|Minute
numerator|Pay|Numerator
denominator|Payda|Denominator
plus_h|+1 saat|+1 hour
minus_h|−1 saat|−1 hour
plus_m|+5 dakika|+5 minutes
minus_m|−5 dakika|−5 minutes
hour_hand|Akrep (kısa kol)|Hour hand (short)
minute_hand|Yelkovan (uzun kol)|Minute hand (long)
slice|Dilim {n}|Slice {n}
cut_here|{a} ile {b} arasından ayır|Split between {a} and {b}
cut_hint|Ayırmak istediğin yere dokun|Tap where you want to split
pick_reason|1. Hatayı seç|1. Pick the mistake
fix_it|2. Doğrusunu yaz|2. Write the right answer
keys_open|Cevabı yaz, Enter ile ilerle|Type the answer, press Enter to go on
keys_mc|1–4 ya da A–D ile seç, Enter ile ilerle|Choose with 1–4 or A–D, press Enter to go on
right|Doğru|Correct
wrong|Yanlış|Wrong
good_1|Hepsi doğru!|All correct!
good_2|Çok iyi gidiyorsun.|You are doing really well.
good_3|Güzel çalıştın. Şimdi zorlandıklarına bakalım.|Good work. Let’s look at the tricky ones.
score|{t} soruda {r} doğru|{r} out of {t} correct
time_took|Süre: {t}|Time: {t}
adapt_solve|Yanlışlarıma göre yeni test|New test from my mistakes
adapt_print|Yanlışlarıma göre yeni kâğıt|New sheet from my mistakes
adapt_h|%70’i zorlandığın, %30’u iyi bildiğin konulardan|70% from tricky topics, 30% from ones you know
again|Aynı ayarlarla yeni test|New test, same settings
how|Nasıl çözülür?|How do I solve it?
diagnosis|Nerede takıldı?|What went wrong?
by_skill|Konulara göre|By topic
all_answers|Bütün cevaplar|All answers
name|Ad Soyad|Name
date|Tarih|Date
class_no|No|No
sheet_title|Çalışma Kâğıdı|Worksheet
sheet_code|Kâğıt kodu|Sheet code
key_title|Cevap Anahtarı|Answer Key
form_title|Cevaplar|Answers
form_hint|Kurşun kalemle yuvarlağın içini iyice doldur.|Fill the circles completely with a pencil.
sheet_sub|{g} · {d} · {n} soru|{g} · {d} · {n} questions
print_title|Yazdırmaya hazır|Ready to print
print_tip|Yazdırma penceresinde boyut {p}, ölçek %100 olsun.|In the print window choose {p} paper and 100% scale.
paper|Kâğıt boyu|Paper size
opt_key|Cevap anahtarı sayfası ekle|Add an answer key page
opt_listen|Her soruya dinleme karekodu ekle|Add a listening QR code to each question
opt_listen_no|Dinleme karekodu, site internette yayınlanınca çalışır.|Listening codes work once the site is published online.
opt_puzzle|Haftanın Zekâ Bulmacası köşesi ekle|Add a Puzzle of the Week corner
puzzle_title|Haftanın Zekâ Bulmacası|Puzzle of the Week
new_questions|Soruları yenile|New questions
pages_n|{n} sayfa|{n} pages
listen_title|Soruyu dinle|Listen to the question
listen_all|Kâğıttaki sorular|Questions on this sheet
link_title|Ödev linki|Homework link
link_h|Bu linki açan herkes birebir aynı soruları görür.|Anyone who opens this link gets exactly the same questions.
link_file|Site şu an bu bilgisayardan açılıyor. Link, site internette yayınlanınca başka cihazlarda da çalışır.|The site is running from this computer. The link will work on other devices once the site is online.
hw_title|Sana bir test gönderildi|You have been sent a test
hw_start|Başla|Start
bad_code|Bu kod ya da link geçerli değil. Harfleri kontrol et.|This code or link is not valid. Check the letters.
p_calc|İşlemi yap.|Work it out.
p_clock|Saat kaç?|What time is it?
p_clock_set|Saati ayarla: {t}|Set the clock to {t}
p_clock_set_mc|Hangi saat {t} zamanını gösteriyor?|Which clock shows {t}?
p_clock_draw|Akrep ve yelkovanı çiz: {t}|Draw the hands: {t}
p_frac_shaded|Boyalı kısım hangi kesri gösterir?|What fraction is shaded?
p_frac_paint|Şeklin {f} kadarını boya.|Shade {f} of the shape.
p_frac_paint_mc|Hangi şeklin {f} kadarı boyalı?|Which shape has {f} shaded?
p_frac_of|{w} sayısının {f} kadarı kaçtır?|What is {f} of {w}?
p_frac_add|Kesirleri topla.|Add the fractions.
p_frac_eq|{f} kesrini ondalık sayı olarak yaz.|Write {f} as a decimal.
p_money_count|Toplam ne kadar para var?|How much money is there?
p_money_change|Fiyatı {p}. Verilen para {b}. Para üstü ne kadar?|It costs {p}. You pay with {b}. How much change?
p_perimeter|Şeklin çevresi kaç cm?|What is the perimeter in cm?
p_area|Şeklin alanı kaç cm²?|What is the area in cm²?
p_syllables|“{w}” kelimesini hecelerine ayır.|Split the Turkish word “{w}” into syllables.
p_opposite|“{w}” kelimesinin zıt anlamlısı hangisi?|Which Turkish word is the opposite of “{w}”?
p_synonym|“{w}” kelimesinin eş anlamlısı hangisi?|Which Turkish word means the same as “{w}”?
p_tr_to_english|“{w}” kelimesinin İngilizcesi hangisi?|What is the English for “{w}”?
p_english_to_tr|“{w}” ne demek?|What is the Turkish for “{w}”?
p_opposite_en|İngilizce “{w}” kelimesinin zıt anlamlısı hangisi?|Which word is the opposite of “{w}”?
p_balance|Terazi dengede. Soru işareti kaçtır?|The scale is balanced. What is the missing number?
p_pattern|Sayılar bir kurala göre dizilmiş. Soru işareti kaçtır?|The numbers follow a rule. What is the missing number?
p_emoji|{e} kaçtır?|What is {e} worth?
p_find_error|Bu cevap yanlış. Neden?|This is wrong. Why?
says|Verilen cevap|Answer given
grid_note|Her kare 1 cm²|Each square is 1 cm²
s_clock_on|Saat kadranında akrep {h}, yelkovan {m} üzerinde. Saat kaçtır?|On the clock, the hour hand points to {h} and the minute hand to {m}. What time is it?
s_clock_mid|Saat kadranında akrep {a} ile {h} arasında, yelkovan {m} üzerinde. Saat kaçtır?|On the clock, the hour hand is between {a} and {h}, and the minute hand points to {m}. What time is it?
s_shaded|Bir şekil {d} eş parçaya bölünmüş, {n} parçası boyalı. Boyalı kısım hangi kesri gösterir?|A shape is split into {d} equal parts and {n} are shaded. What fraction is shaded?
s_rect|Kenarları {w} ve {h} santimetre olan bir dikdörtgen.|A rectangle with sides {w} and {h} centimeters.
s_tri|Kenarları {a}, {b} ve {c} santimetre olan bir üçgen.|A triangle with sides {a}, {b} and {c} centimeters.
s_balance|Sol kefede {a} ve {b}, sağ kefede {c} ve bilinmeyen sayı var.|The left side has {a} and {b}. The right side has {c} and the missing number.
s_missing|bilinmeyen|missing number
s_options|Şıklar|Options
op_+|artı|plus
op_-|eksi|minus
op_×|çarpı|times
op_÷|bölü|divided by
s_equals|kaç eder?|equals what?
s_makes|eşittir|equals
why_carry_forgot|Eldeyi eklemeyi unutmuş.|Added the ones correctly but forgot to add the carried ten to the tens column.
why_carry_written|Eldeyi üst basamağa eklemek yerine yan yana yazmış.|Wrote the full sum of a column next to the others instead of carrying the ten over.
why_addend_missed|Üç sayıdan birini toplamamış.|Left out one of the three numbers.
why_wrong_op|Başka bir işlem yapmış.|Used a different operation.
why_borrow_flip|Onluk bozmamış; küçük rakamı büyükten çıkarmış.|Did not regroup; took the smaller digit away from the larger one.
why_borrow_keep|Onluk bozmuş ama onluğu bir azaltmayı unutmuş.|Regrouped, but forgot to lower the digit that lent the ten.
why_zero_stays|Sıfırdan çıkarırken onluk bozmamış, sıfır yazmış.|Wrote zero instead of regrouping across the zero.
why_table_neighbor|Çarpım tablosunda bir yandaki sonucu söylemiş.|Gave the neighboring fact from the times table.
why_shift_forgot|Onlar basamağıyla çarparken bir basamak kaydırmamış.|Did not shift one place when multiplying by the tens.
why_partial_missed|Çapraz çarpımları eksik yapmış.|Missed some of the partial products.
why_place_slip|Bir basamakta 1 fazla ya da 1 eksik saymış.|One column is off by one.
why_count_slip|Küçük bir sayma hatası var.|A small counting slip.
why_hands_swapped|Akrep ile yelkovanı karıştırmış.|Mixed up the hour and minute hands.
why_hour_near|Akrep iki sayının arasındayken yanlış saati seçmiş.|Picked the wrong hour while the hand was between two numbers.
why_minute_misread|Yelkovanın gösterdiği dakikayı yanlış okumuş.|Misread the minute hand.
why_minute_literal|Yelkovanın üstündeki sayıyı dakika sanmış; 5 ile çarpmamış.|Read the number under the minute hand as minutes instead of counting in fives.
why_quarter_mix|Çeyrek geçe ile çeyrek kalayı karıştırmış.|Mixed up quarter past and quarter to.
why_part_to_part|Boyalıyı bütünle değil, boyasız parçalarla karşılaştırmış.|Compared shaded parts with unshaded parts, not with the whole.
why_unshaded|Boyalı kısım yerine boyasız kısma bakmış.|Used the unshaded part instead of the shaded part.
why_frac_flipped|Pay ile paydanın yerini değiştirmiş.|Swapped the numerator and denominator.
why_frac_numerator_missed|Yalnızca bir parçayı almış, payla çarpmamış.|Took one part only and did not multiply by the numerator.
why_frac_not_divided|Payla çarpmış ama paydaya bölmemiş.|Multiplied by the numerator but did not divide by the denominator.
why_dens_added|Paydaları da toplamış; payda aynı kalmalıydı.|Added the denominators too; they should stay the same.
why_dec_place|Virgülün yerini yanlış koymuş.|Put the decimal point in the wrong place.
why_dec_frac_literal|Pay ve paydayı virgülle yan yana yazmış.|Wrote the numerator and denominator on either side of the point.
why_dec_carry_after|Virgülden sonraki kısım 10’u geçince tam kısma eklememiş.|Did not carry into the whole part when the decimals passed ten.
why_coin_missed|Paralardan birini saymamış.|Missed one of the coins or bills.
why_coin_twice|Paralardan birini iki kez saymış.|Counted one coin or bill twice.
why_coin_as_whole|Kuruşu lira gibi saymış.|Counted cents as whole units.
why_price_copied|Para üstü yerine fiyatı yazmış.|Wrote the price instead of the change.
why_side_missed|Bütün kenarları toplamamış.|Did not add all the sides.
why_area_for_perimeter|Çevre yerine alanı bulmuş.|Found the area instead of the perimeter.
why_perimeter_for_area|Alan yerine çevreyi bulmuş.|Found the perimeter instead of the area.
why_syl_split|Heceyi yanlış yerden ayırmış.|Split a syllable in the wrong place.
why_word_mix|Kelimenin anlamını karıştırmış.|Mixed up the meaning of the word.
why_story_op|Hikâyede hangi işlemin gerektiğini karıştırmış.|Chose the wrong operation for the story.
why_step_first_missed|İlk adımı atlamış.|Skipped the first step.
why_step_second_missed|İlk adımı doğru yapmış, ikinci adımı yapmamış.|Did the first step but not the second.
why_step_last_missed|Son adımı yapmamış.|Left out the last step.
why_balance_total|İki kefeyi karşılaştırmak yerine sayıları toplamış.|Added the numbers instead of comparing the two sides.
why_balance_part|Soldaki sayılardan yalnızca birini kullanmış.|Used only one of the numbers on the left.
why_pattern_count|Kuralı bulmadan birer birer saymış.|Counted by ones instead of finding the rule.
why_pattern_dir|Kuralı ters yönde uygulamış.|Used the rule in the wrong direction.
why_pattern_rule|Aynı sayıyı eklemiş; oysa her adımda ikiye katlanıyor.|Added the same number, but the pattern doubles.
why_pattern_skip|Bir adım fazla ilerlemiş.|Went one step too far.
why_emoji_sum|Toplamı olduğu gibi yazmış.|Wrote the total as the answer.
why_emoji_other|Başka bir resmin değerini yazmış.|Gave the value of another picture.
why_emoji_half|İki resmin toplamını ikiye bölmeyi unutmuş.|Forgot to halve the total of two pictures.
open|Aç|Open
check_title|Kâğıt kontrol et|Check a sheet
check_h|Şıklı kâğıdı kameraya göster; puan saniyeler içinde çıkar. Resim bu cihazdan çıkmaz.|Show a multiple-choice sheet to the camera and get the score in seconds. The picture never leaves this device.
check_cam|Kamerayla oku|Use the camera
check_photo|Fotoğraf seç|Choose a photo
sample_t|Kâğıdın yok mu?|No paper at hand?
sample_h|İşaretlenmiş örnek formu okut ve sonucu gör. İstersen resmi ekranda açıp başka bir telefonla da okutabilirsin.|Read a sample form that is already filled in and see the result. You can also open the picture and scan it with another phone.
sample_go|Örnek formu oku|Read the sample form
sample_open|Resmi aç|Open the picture
sample_alt|İşaretlenmiş örnek form|Sample form with marked answers
check_code|Kod ile kontrol et|Check with the code
check_code_h|Klasik kâğıtlar için: kâğıdın üstündeki kodu yaz, cevap anahtarı açılsın.|For open-answer sheets: type the code at the top of the sheet to open its answer key.
cam_load|Hazırlanıyor… İlk açılışta biraz sürebilir.|Getting ready… The first time can take a moment.
cam_all|Kâğıdın dört köşesindeki siyah kareler görünsün.|Fit all four black corner squares in the picture.
cam_closer|Biraz yaklaştır ve gölge düşürme.|Move a little closer and avoid shadows.
cam_hold|Okunuyor, sabit tut…|Reading, hold still…
cam_denied|Kamera izni verilmedi. Tarayıcı ayarından izin verebilir ya da fotoğraf seçebilirsin.|Camera access was refused. Allow it in your browser settings, or choose a photo.
cam_none|Bu cihazda kamera bulunamadı. Fotoğraf seçebilirsin.|No camera found on this device. You can choose a photo.
cam_fail|Kamera açılamadı. Fotoğraf seçebilirsin.|The camera could not be opened. You can choose a photo.
photo_fail|Kâğıt okunamadı. Dört köşe de görünsün, kâğıt düz ve aydınlık olsun; ya da kodu elle yaz.|The sheet could not be read. Keep all four corners visible and the sheet flat and well lit, or type the code.
photo_bad|Bu dosya bir resim olarak açılamadı.|This file could not be opened as a picture.
scan_title|Okunan cevaplar|Answers found
scan_ok|Bütün işaretler net okundu. Yanlış okunan varsa dokunup düzelt.|All marks were clear. Tap to correct anything that was misread.
scan_unsure|{n} satır net değil (sarı). Kâğıda bakıp düzelt.|{n} rows are unclear (yellow). Check them against the sheet.
scan_grade|Puanla|Score it
scan_again|Yeniden tara|Scan again
look_again|Kâğıda bak|Check sheet
man_title|Cevap anahtarı|Answer key
man_h|Hepsi doğru sayıldı. Yanlış olanlara dokun.|Everything starts as correct. Tap the ones that are wrong.
given_h|Ne yazmış? (istersen)|What did they write? (optional)
unknown|Yanlış işaretlendi|Marked wrong
cls_title|Sınıfım|My class
cls_h|Bir kez isim listesini gir; her öğrenciye adı yazılı kâğıt hazırlansın.|Enter your class list once and print a named sheet for every student.
cls_step1|İsim listesini yapıştır.|Paste your list of names.
cls_step2|Bütün kâğıtları tek seferde yazdır.|Print all the sheets in one go.
cls_step3|Toplanan kâğıtları kameranın altından geçir, sınıf raporunu gör.|Pass the finished sheets under the camera and see the class report.
cls_new|Sınıf ekle|Add a class
cls_edit|Listeyi düzenle|Edit list
cls_delete|Sınıfı sil|Delete class
cls_delete_ask|{n} sınıfının listesi ve bütün sonuçları bu cihazdan silinecek. Geri alınamaz.|The list and all results for {n} will be erased from this device. This cannot be undone.
cls_name|Sınıfın adı|Class name
cls_name_ph|3-A|3A
cls_default|Sınıfım|My class
cls_list|İsimler|Names
cls_list_ph|Her satıra bir isim|One name per line
cls_list_h|Excel’den kopyalayıp yapıştırabilirsin. En çok 60 öğrenci.|You can paste from a spreadsheet. Up to 60 students.
cls_n|{n} öğrenci|{n} students
cls_empty|Listeye en az bir isim yaz.|Add at least one name.
cls_make|Yeni kâğıt hazırla|Prepare new sheets
cls_order|Kâğıtlar nasıl olsun?|How should the sheets differ?
cls_same|Aynı sorular, farklı sıra|Same questions, different order
cls_same_h|Sınav için: yan yana oturanlar kopya çekemez|For tests: neighbors can’t copy
cls_diff|Herkese farklı sorular|Different questions for everyone
cls_diff_h|Alıştırma için|For practice
cls_print|{n} kâğıdı hazırla|Prepare {n} sheets
cls_tests|Hazırladıkların|Your sheets
cls_read|{n} / {t} kâğıt okundu|{n} of {t} sheets read
cls_report|Rapor|Report
serial_title|Seri tarama|Continuous scanning
serial_h|Telefonu sabitle, kâğıtları sırayla altına koy.|Keep the phone still and slide the sheets under it one by one.
serial_go|Kâğıtları seri tara|Scan sheets one after another
serial_end|Bitir ve raporu gör|Finish and see the report
serial_noname|Bu kâğıtta öğrenci numarası yok. Sınıfım sayfasından yazdırılan kâğıtları kullan.|This sheet has no student number. Use sheets printed from My class.
serial_classic|Bu klasik bir kâğıt; seri tarama şıklı kâğıtları okur.|This is an open-answer sheet. Continuous scanning reads multiple-choice sheets.
rep_title|{n} raporu|Report for {n}
rep_csv|Excel’e aktar (CSV)|Export to Excel (CSV)
rep_class|Sınıf ortalaması: %{p}|Class average: {p}%
rep_hard|Sınıfın %{p} kadarı şu konuda zorlanıyor: {s}|{p}% of the class is struggling with: {s}
rep_none|Sınıfın genelinin takıldığı bir konu yok.|No topic is hard for a large part of the class.
rep_adapt|Sınıfın yanlışlarına göre yeni kâğıtlar|New sheets from the class’s mistakes
rep_students|Öğrenciler|Students
rep_weak|Zorlandığı konular|Struggling with
rep_missing|Kâğıdı okunmayanlar:|Not scanned yet:
csv_total|Soru sayısı|Questions
csv_pct|Başarı %|Score %
card_title|Gelişim Karnesi|Progress Report
card_empty|Bir test çözünce karnen burada oluşur.|Finish a test and your progress will appear here.
card_start|İlk testini çöz|Take your first test
card_make|Karneyi resim ya da PDF yap|Make a picture or PDF
stat_solved|soru çözüldü|questions done
stat_streak|gün üst üste|days in a row
stat_badges|rozet|badges
cal_label|Son haftalarda çalışılan günler|Practice days in recent weeks
map_title|Beceri haritası|Skill map
map_h|Her konunun son 20 cevabına bakılır.|Based on the last 20 answers in each skill.
lvl_high|Usta|Master
lvl_mid|Orta|Getting there
lvl_low|Geliştirilmeli|Needs work
badges|Rozetler|Badges
share_title|Paylaş|Share
cert_title|Başarı Sertifikası|Certificate of Achievement
cert_to|Tebrikler|Congratulations
cert_text|rozetini kazandı. Bugüne kadar {n} soru çözdü.|badge earned, with {n} questions completed so far.
cert_make|Sertifika: {b}|Certificate: {b}
cert_need|İlk sertifika için {n} soru daha çöz ya da 3 gün üst üste %90’ı geç.|For your first certificate, solve {n} more questions or score above 90% three days in a row.
need_name|Önce adını yaz.|Type a name first.
print_pdf|Yazdır ya da PDF kaydet|Print or save as PDF
get_png|Resim olarak indir|Download picture
bdh_first|İlk testini bitir|Finish your first test
bdh_streak3|3 gün art arda çalış|Practice 3 days in a row
bdh_streak5|5 gün art arda çalış|Practice 5 days in a row
bdh_perfect|10 ya da daha çok soruyu yanlışsız çöz|Get 10 or more questions all correct
bdh_sub|Bir testte 5 çıkarmayı yanlışsız çöz|Solve 5 subtractions in a test without a mistake
bdh_clock|20 saat sorusunu doğru çöz|Answer 20 clock questions correctly
bdh_table|30 çarpma ya da bölme çöz|Answer 30 times-table questions correctly
bdh_detective|15 mantık ya da hata bulma sorusu çöz|Answer 15 logic or find-the-mistake questions
bdh_hundred|100 soru çöz|Do 100 questions
bdh_fivehundred|500 soru çöz|Do 500 questions
bdh_good3|3 gün art arda %90’ı geç|Score above 90% three days in a row
bdh_record|Kendi süreni geç|Beat your own best time
voice_none|Bu cihazda bu dil için ses yok. Cihaz ayarlarından ses ekleyebilirsin.|This device has no voice for this language. You can add one in the device settings.
mic_title|Sesle cevap ver|Answer by voice
mic_ask|Sesi yazıya tarayıcın çevirir. Chrome gibi bazı tarayıcılar bunun için sesi kendi sunucularına gönderir. Bu uygulama sesi kaydetmez.|Your browser turns speech into text. Some browsers, such as Chrome, send the audio to their own servers to do this. This app does not record it.
mic_ok|Anladım, kullan|OK, use it
mic_say|Cevabı söyle: örneğin “yirmi dört”|Say the answer, for example “twenty four”
mic_say_opt|Şıkkın harfini ya da cevabı söyle|Say the letter or the answer
mic_miss|“{t}” duyuldu ama cevap anlaşılmadı. Tekrar dene.|Heard “{t}” but could not match an answer. Try again.
mic_denied|Mikrofon izni verilmedi.|Microphone access was refused.
mic_net|Sesle cevap için bu tarayıcıda internet gerekiyor.|This browser needs the internet for voice answers.
mic_quiet|Ses duyulmadı. Tekrar dene.|Nothing was heard. Try again.
sc_draw|Çiz|Draw
sc_blocks|Bloklar|Blocks
sc_abacus|Abaküs|Abacus
sc_erase|Silgi|Eraser
sc_undo|Geri al|Undo
sc_clear|Temizle|Clear
sc_blocks_h|Sürükleyerek taşı. Onluğa ya da yüzlüğe dokununca 10 parçaya ayrılır.|Drag to move. Tap a ten or a hundred to break it into 10 pieces.
sc_break_h|Dokun: 10 parçaya ayır|Tap to break into 10
sc_aba_h|9 boncuktan sonra bir üst basamağa geçilir.|After 9 beads, carry to the next column.
tu_p1|Birlik|Ones
tu_p10|Onluk|Tens
tu_p100|Yüzlük|Hundreds
tu_p1000|Binlik|Thousands
tu_p10000|On binlik|Ten thousands
tu_again|Baştan izle|Watch again
tu_answer|Cevap: {n}|Answer: {n}
tu_start|{n} sayısı: {d}|{n} is {d}
tu_cannot|{a} {p} var, {b} çıkarmak için yetmez.|There are {a} {p}. That is not enough to take away {b}.
tu_break|1 {p} bozulur, 10 {q} olur. Artık {n} {q} var.|Break 1 of the {p} into 10 {q}. Now there are {n} {q}.
tu_together|Sayıları bloklarla yan yana koyalım.|Put the numbers together as blocks.
tu_carry|10 {p} birleşir, {c} {q} olur. Elde {c}. Geriye {n} {p} kalır.|10 {p} make {c} {q}. Carry {c}. That leaves {n} {p}.
tu_rows|{a} sıra çiz, her sırada {b} tane olsun.|Draw {a} rows with {b} in each row.
tu_split|{n} = {p} diye ayır.|Split {n} into {p}.
tu_groups|{n} taneyi {b}’li sıralara ayıralım.|Put {n} into rows of {b}.
tu_count_groups|Kaç sıra {b} çıkıyor, say.|Count how many rows of {b} there are.
tu_div_done|{q} sıra çıktı, çünkü {q} × {b} = {n}.|There are {q} rows, because {q} × {b} = {n}.
tu_div_big|{n} içinde kaç tane {b} var? Büyük parçadan başla.|How many {b}s are in {n}? Start with a big part.
tu_div_part|{p} × {b} = {v}. Geriye {l} kalır.|{p} × {b} = {v}. That leaves {l}.
tu_clk_hands|Kısa kol akrep saati, uzun kol yelkovan dakikayı gösterir.|The short hand shows the hour. The long hand shows the minutes.
tu_clk_full|Saat tam {h} iken yelkovan 12’nin üzerindedir.|At exactly {h} o’clock the long hand points to 12.
tu_clk_count|Yelkovan {n} sayısına gelene kadar 5’er say: {m} dakika. Akrep de yavaşça ilerler.|Count in fives until the long hand reaches {n}: {m} minutes. The short hand creeps forward too.
tu_clk_between|Akrep {h} ile {x} arasında. {x} olmasına daha var, saat hâlâ {h}.|The short hand is between {h} and {x}. It has not reached {x} yet, so the hour is still {h}.
tu_clk_oclock|Yelkovan 12’nin üzerinde: tam saat. Akrep {h} sayısını gösteriyor.|The long hand is on 12, so it is exactly on the hour. The short hand points to {h}.
tu_clk_try|Şimdi kolları sen çevir.|Now turn the hands yourself.
tu_frc_all|Şekil kaç eş parça? {d}. Bu sayı alta (paydaya) yazılır.|How many equal parts? {d}. That goes at the bottom.
tu_frc_on|Kaç parça boyalı? {n}. Bu sayı üste (paya) yazılır.|How many are shaded? {n}. That goes on top.
tu_frc_den|Alttaki sayı {d}: şekil {d} eş parça.|The bottom number is {d}: the shape has {d} equal parts.
tu_frc_num|Üstteki sayı {n}: {n} parçayı boya.|The top number is {n}: shade {n} parts.
tu_frc_split|{w} sayısını {d} eş parçaya böl.|Split {w} into {d} equal parts.
tu_frc_take|Üstteki sayı kadar parça al: {n}.|Take as many parts as the top number: {n}.
tu_frc_same|Paydalar aynı ({d}): parçalar eşit büyüklükte. Yalnızca payları topla.|The bottoms are the same ({d}), so the parts are equal. Add only the tops.
tu_dec_line|Virgülleri alt alta getir, sonra her zamanki gibi hesapla.|Line up the decimal points, then work as usual.
tu_dec_ten|Bütün 10 parçaya bölünmüş, {n} parçası alınmış.|The whole is split into 10 parts and {n} are taken.
tu_dec_hun|Bütün 100 parçaya bölünmüş, {n} parçası alınmış.|The whole is split into 100 parts and {n} are taken.
tu_dec_one|Onda birler virgülden sonra bir basamakla yazılır.|Tenths take one place after the point.
tu_dec_two|Yüzde birler virgülden sonra iki basamakla yazılır.|Hundredths take two places after the point.
tu_mon_big|En büyük paradan başla: {v}|Start with the largest: {v}
tu_mon_up|{p} tutarından {b} tutarına kadar üstüne say.|Count up from {p} to {b}.
tu_mon_add|{v} tutarına tamamla.|Make it up to {v}.
tu_geo_walk|Çevre: şeklin kenarlarında bir tur at, bütün kenarları topla.|Perimeter: walk all the way round and add every side.
tu_geo_rows|Alan: içini 1 cm’lik karelerle doldur. {a} sıra, her sırada {b} kare.|Area: fill it with 1 cm squares. {a} rows with {b} squares in each.
tu_bal_left|Sol kefe:|Left side:
tu_bal_right|Sağ kefe de aynı olmalı:|The right side must match:
tu_pat_look|Yan yana sayılar nasıl değişiyor, bak.|Look at how the numbers change.
tu_pat_rule|Kural her adımda {r}.|The rule is {r} each time.
tu_st_two|Bu problem birden çok adımla çözülür.|This problem takes more than one step.
tu_st_step|{i}. adım|Step {i}
tu_st_op_+|Miktarlar birleşiyor ya da artıyor: topla.|Amounts are joined or grow: add.
tu_st_op_-|Azalıyor ya da fark soruluyor: çıkar.|Something is taken away or compared: subtract.
tu_st_op_×|Eşit gruplar var: çarp.|There are equal groups: multiply.
tu_st_op_÷|Eşit paylaştırılıyor: böl.|It is shared equally: divide.
tu_syl_vowel|Ünlü harfleri bul. Her hecede bir ünlü vardır.|Find the vowels. Each Turkish syllable has exactly one.
tu_syl_count|{n} ünlü var, {n} hece olur.|There are {n} vowels, so {n} syllables.
stu_h1|Kendi kâğıdını tasarla|Design your own sheet
stu_h|Kutuları sayfaya sürükle, yerini ve boyunu değiştir.|Drag boxes onto the page, then move and resize them.
stu_title|Kâğıdın başlığı|Sheet title
stu_questions|Sorular|Questions
stu_own|Kendi sorum|My own question
stu_q|Sorunun metni|Question text
stu_text|Yazı|Text
stu_lines|Yazma çizgileri|Writing lines
stu_puzzle|Bulmaca|Puzzle
stu_skill|Konu|Skill
stu_answer|Cevabı (anahtar sayfası için)|Answer (for the key page)
stu_text_ph|Buraya bir açıklama yaz.|Write some instructions here.
stu_own_ph|Buraya kendi sorunu yaz.|Write your own question here.
stu_pick|Bir kutu ekle ya da ayarlarını görmek için bir kutuya dokun.|Add a box, or tap one to change its settings.
stu_remove|Kutuyu sil|Delete box
stu_hit|Bu kutu başka bir kutunun üstünde. Kaydır.|This box overlaps another one. Move it.
stu_small|İçerik kutuya sığmıyor. Büyüt ya da soru sayısını azalt.|The content does not fit. Make the box bigger or use fewer questions.
stu_full|Sayfada boş yer kalmadı.|There is no free space on the page.
stu_link|Link ile paylaş|Share as a link
stu_link_h|Linki açan kişi bu tasarımın kopyasını görür ve değiştirebilir.|Anyone with the link gets a copy of this design that they can change.
stu_json|Dosya olarak indir|Download as a file
stu_open|Dosyadan aç|Open a file
stu_bad|Bu dosya bir tasarım dosyası değil.|This file is not a design file.
stu_new|Boş sayfa|Blank page
stu_new_ask|Sayfadaki kutular silinecek. Kaydettiğin tasarımlar durur.|The boxes on this page will be cleared. Saved designs stay.
stu_saved|Kayıtlı tasarımlar|Saved designs
stu_ok|Tasarım kaydedildi|Design saved
live_h|Öğrenciler kendi cihazında aynı anda çözer, ilerlemeyi buradan izlersin.|Students solve on their own devices at the same time while you watch their progress.
live_kids|Bağlananlar|Connected
live_empty|Henüz kimse yok. “Öğrenci ekle” ile başla.|Nobody yet. Start with “Add a student”.
live_add|Öğrenci ekle|Add a student
live_s1|1. Öğrenci bu karekodu tabletinin kamerasıyla okutsun|1. The student scans this code with their tablet camera
live_s2|2. Öğrencinin ekranında çıkan karekodu sen okut|2. Scan the code that appears on the student’s screen
live_scan|Öğrencinin kodunu oku|Scan the student’s code
live_paste|ya da kodu buraya yapıştır|or paste the code here
live_aim|Öğrencinin ekranındaki karekoda tut.|Point at the code on the student’s screen.
live_ok|Öğrenci bağlanıyor|Student is connecting
live_bad|Bu kod bu öğrenciye ait değil ya da bozuk.|This code is damaged or belongs to another student.
live_start|Testi başlat|Start the test
live_again|Baştan başlat|Start again
live_ready|Hazır|Ready
live_off|Bağlantı koptu|Disconnected
live_note|İki cihaz da aynı Wi-Fi ağında olmalı. Bazı okul ağları cihazların birbirini görmesini engeller; o zaman telefonun kişisel erişim noktasını kullan.|Both devices must be on the same Wi-Fi. Some school networks stop devices from seeing each other; if so, use a phone hotspot.
live_no|Bu tarayıcı canlı sınıfı desteklemiyor.|This browser does not support live class.
live_join_t|Canlı sınıfa katıl|Join the live class
live_name|Öğretmenin seni tanıması için adını yaz.|Type your name so your teacher can see who you are.
live_join|Katıl|Join
live_show|Bu karekodu öğretmenine göster|Show this code to your teacher
live_copy|Kodu kopyala|Copy the code
live_keep|Öğretmenin okutana kadar bu sayfayı kapatma.|Keep this page open until your teacher has scanned it.
live_in|Bağlandın!|You are connected!
live_wait|Öğretmenin başlatınca sorular açılacak.|The questions will open when your teacher starts.
new_record|Yeni rekor!|New record!
ghost_h|Hayalet: en iyi süren {t}|Ghost: your best time {t}
support|Projeyi destekle|Support this project
bdg_first|İlk Adım|First Step
bdg_streak3|3 Gün Üst Üste|3 Days in a Row
bdg_streak5|5 Gün Üst Üste|5 Days in a Row
bdg_perfect|Tam Puan|Full Marks
bdg_sub|Hatasız Çıkarma|Flawless Subtraction
bdg_clock|Saat Ustası|Clock Master
bdg_table|Tablo Ustası|Times Table Master
bdg_detective|Dedektif|Detective
bdg_hundred|100 Soru|100 Questions
bdg_fivehundred|500 Soru|500 Questions
bdg_good3|3 Gün %90 Üstü|3 Days Above 90%
bdg_record|Rekor Kıran|Record Breaker
err_carry_forgot|Eldeyi unutmuş|Forgot to carry
err_carry_written|Eldeyi yan yana yazmış|Wrote the carry in the answer
err_wrong_op|Başka işlem yapmış|Used another operation
err_count_slip|1 fazla ya da eksik saymış|Off by one
err_borrow_flip|Onluk bozmayı unutmuş|Forgot to borrow
err_borrow_keep|Onluğu azaltmayı unutmuş|Did not lower the tens
err_table_neighbor|Çarpım tablosunu karıştırmış|Times table slip
err_shift_forgot|Basamak kaydırmamış|Did not shift one place
err_hands_swapped|Akrep ile yelkovan karışmış|Swapped the hands
err_hour_near|Saati bir yanlış okumuş|Read the wrong hour
err_minute_literal|Dakikayı 5 ile çarpmamış|Did not count in fives
err_quarter_mix|Geçe ile kala karışmış|Mixed up past and to
`;
  const strings = {};
  LANGS.forEach((l) => { strings[l] = {}; });
  function add(table) {
    table.trim().split('\n').forEach((line) => {
      const p = line.split('|');
      if (p.length !== LANGS.length + 1) throw new Error('Hatalı metin satırı: ' + line);
      LANGS.forEach((l, i) => { strings[l][p[0]] = p[i + 1]; });
    });
  }
  add(TABLE);
  const api = {
    LANGS, strings, add, lang: 'tr',
    t(key, vars) {
      let s = strings[api.lang][key];
      if (s === undefined) return key;
      return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? '' : vars[k])) : s;
    },
    /** The text for the current language from a { tr, en } object */
    pick: (o) => (typeof o === 'string' ? o : o[api.lang] || o.tr)
  };
  return api;
});

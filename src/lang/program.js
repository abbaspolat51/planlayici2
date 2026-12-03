// 6 aylık bireysel dil programı
// 1. ay altyapı (gramer) · 2. ay okuma · 3. ay + haftalık yazı · 4. ay + dinleme · 5–6. ay + konuşma · sonrası: dili hayatının parçası yap
import { today, addDays, weekStart, isDate } from '../logic';

export const PROG_DAYS = 30; // bir aşama = 30 gün
export const WORD_GOAL = 3000; // 6. ayın sonunda: en az 3000 kelime ve kalıp
export const DAILY = { r: 60, l: 60 }; // günde 1 saat okuma, 1 saat dinleme
export const SKILL = {
  gram: ['Gramer', 'construct-outline'],
  r: ['Okuma', 'book-outline'],
  w: ['Yazma', 'create-outline'],
  l: ['Dinleme', 'headset-outline'],
  s: ['Konuşma', 'chatbubbles-outline'],
};

export const PHASES = [
  { n: 1, title: 'Altyapı', skills: ['gram'],
    text: 'Dilin kuralları ve yapısı, yani gramer. Her gün bir konu: 30 günde temel gramerin tamamı biter. Kelime kartlarını da her gün tekrar et.' },
  { n: 2, title: 'Okuma', skills: ['r'],
    text: 'Edebiyat eseri dışında bir kitap, makale ya da haber seç ve her gün 1 saat oku. Ne kadar yavaş ilerlersen ilerle, bırakma. Bilmediğin kelimeleri geçtiği cümleyle okuma defterine yaz ve ezberle.' },
  { n: 3, title: 'Okuma ve yazma', skills: ['r', 'w'],
    text: 'Okuma disiplini aynen devam eder. Haftada bir, bir konu hakkında yazı yaz: mektup, kompozisyon, ne olursa. Yazının %100 doğru olması gerekmez.' },
  { n: 4, title: 'Okuma, yazma, dinleme', skills: ['r', 'w', 'l'],
    text: 'Okuma ve yazma sürerken dinleme başlar: her gün 1 saat. Radyo (BBC, CNN…) ya da görüntülü yayın (Netflix, YouTube…) olabilir. Başta hiç anlamasan da dinle.' },
  { n: 5, title: 'Dört beceri', skills: ['r', 'w', 'l', 's'],
    text: 'Günde 1 saat okuma, 1 saat dinleme, haftada 1 yazı. Bunlara ek olarak her gün ya da iki günde bir, ana dili o dil olan biriyle konuşma saati.' },
  { n: 6, title: 'Dört beceri · son ay', skills: ['r', 'w', 'l', 's'],
    text: '5. ay aynen tekrarlanır. Ay sonunda hedef: en az 3000 kelime ve kalıp cümle ezberlemiş olmak, dinlediğini anlamak, kalıp cümlelerle kendini ifade edebilmek, yazarken düzgün cümle kurup kelimeleri doğru yazmak.' },
];
export const AFTER = {
  title: 'Hayatının parçası',
  text: 'Dil bu noktada bitmez. Artık kendini okumaya, yazmaya, dinlemeye ve konuşmaya mecbur bırakacak işler bul: akademik bir çalışma, yabancı biriyle düzenli yazışma ve konuşma, film ve belgeselleri o dilde izlemek. Dört beceriyi bırakma.',
};
export const NOTES = [
  'Bu program bireyseldir. Kursa ya da yurt dışına gitmen gerekmez. Birlikte başlayanlar zamanla bırakabilir; sen kendi temponla devam et.',
  'Uzun soluklu iş sıkıcı gelebilir. Yavaş ilerlemek sorun değil, bırakmamak önemli.',
];

// ---------- dinleme ve konuşma kaynakları ----------
export const LISTEN = {
  eng: [
    ['BBC Learning English', 'https://www.bbc.co.uk/learningenglish'],
    ['BBC World Service (radyo)', 'https://www.bbc.co.uk/worldserviceradio'],
    ['CNN', 'https://edition.cnn.com'],
    ['YouTube', 'https://www.youtube.com'],
    ['Netflix (İngilizce ses + İngilizce altyazı)', 'https://www.netflix.com'],
  ],
  deu: [
    ['DW Deutsch lernen', 'https://learngerman.dw.com'],
    ['Tagesschau (haberler)', 'https://www.tagesschau.de'],
    ['Easy German (YouTube)', 'https://www.youtube.com/@EasyGerman'],
    ['ARD Mediathek (dizi, belgesel)', 'https://www.ardmediathek.de'],
    ['Netflix (Almanca ses + Almanca altyazı)', 'https://www.netflix.com'],
  ],
};
export const SPEAK = [
  ['Cambly', 'https://www.cambly.com'],
  ['italki', 'https://www.italki.com'],
];

// ---------- 1. ay: 30 günlük gramer ----------
// { t: başlık, x: açıklama, e: [[örnek, Türkçesi], …] }
export const GRAMMAR = {
  eng: [
    { t: 'to be: am / is / are', x: '"Olmak" fiili. I → am, he/she/it → is, you/we/they → are. Olumsuzda not eklenir, soruda fiil başa geçer.', e: [['I am a student.', 'Ben öğrenciyim.'], ['She is not at home.', 'O evde değil.'], ['Are you tired?', 'Yorgun musun?']] },
    { t: 'Zamirler ve iyelik', x: 'Özne zamiri (I, you, he…), nesne zamiri (me, you, him…), iyelik sıfatı (my, your, his…) ve iyelik zamiri (mine, yours…). İyelikte isim + \'s kullanılır.', e: [['This is my book. It is mine.', 'Bu benim kitabım. O benim.'], ['Call him tomorrow.', 'Onu yarın ara.'], ["Ali's car is new.", "Ali'nin arabası yeni."]] },
    { t: 'İsimler, a / an / the', x: 'Tekil sayılabilen isimden önce a (ünsüz sesle) ya da an (ünlü sesle) gelir. Bilinen, belirli şeyde the kullanılır. Çoğul çoğunlukla -s ile yapılır; man → men, child → children gibi düzensizler var.', e: [['I have a dog and an umbrella.', 'Bir köpeğim ve bir şemsiyem var.'], ['The dog is in the garden.', 'Köpek bahçede.'], ['Two children and three men.', 'İki çocuk ve üç adam.']] },
    { t: 'this / that · there is / there are', x: 'this/these yakındakini, that/those uzaktakini gösterir. "Var" demek için tekilde there is, çoğulda there are kullanılır.', e: [['These shoes are new.', 'Bu ayakkabılar yeni.'], ['There is a bank near here.', 'Buraya yakın bir banka var.'], ['Are there any eggs?', 'Hiç yumurta var mı?']] },
    { t: 'Simple Present (geniş zaman)', x: 'Alışkanlıklar ve genel doğrular. He/she/it ile fiile -s eklenir: work → works, go → goes, study → studies.', e: [['I work in an office.', 'Bir ofiste çalışırım.'], ['She drinks coffee every morning.', 'O her sabah kahve içer.'], ['Water boils at 100 degrees.', 'Su 100 derecede kaynar.']] },
    { t: 'Simple Present: olumsuz ve soru', x: "Olumsuzda don't / doesn't, soruda Do / Does kullanılır. Does geldiğinde fiil -s almaz.", e: [["He doesn't like tea.", 'O çay sevmez.'], ['Do you speak English?', 'İngilizce konuşur musun?'], ['Where does she live?', 'O nerede yaşıyor?']] },
    { t: 'Sıklık zarfları', x: 'always, usually, often, sometimes, rarely, never. Normal fiilden önce, be fiilinden sonra gelir.', e: [['I usually get up at seven.', 'Genellikle yedide kalkarım.'], ['She is always late.', 'O hep geç kalır.'], ['We never eat meat.', 'Hiç et yemeyiz.']] },
    { t: 'Present Continuous', x: 'Şu an olan ya da geçici durumlar: am/is/are + fiil-ing. Planlanmış yakın gelecek için de kullanılır.', e: [["I'm reading a book now.", 'Şu an bir kitap okuyorum.'], ['They are not working today.', 'Bugün çalışmıyorlar.'], ["We're meeting Tom on Friday.", "Cuma günü Tom'la buluşuyoruz."]] },
    { t: 'Simple Present mi, Continuous mu?', x: 'Her zaman olan → Simple Present. Şu an olan → Continuous. know, like, want, need gibi durum fiilleri genelde -ing almaz.', e: [['I play tennis every Sunday.', 'Her pazar tenis oynarım.'], ["Look! It's raining.", 'Bak! Yağmur yağıyor.'], ['I know the answer.', 'Cevabı biliyorum.']] },
    { t: 'can / could (yetenek, izin, rica)', x: "can + fiil yalın hâli: yapabilmek. Olumsuzu can't. Geçmişte could. Kibar ricada Could you…?", e: [['I can swim.', 'Yüzebilirim.'], ["She couldn't come yesterday.", 'Dün gelemedi.'], ['Could you help me, please?', 'Bana yardım eder misiniz lütfen?']] },
    { t: 'Sayılabilen / sayılamayan isimler', x: 'Sayılamayanlar (water, money, information) çoğul olmaz. some olumluda, any soru ve olumsuzda kullanılır. many sayılabilen, much sayılamayan içindir; a lot of ikisiyle de olur.', e: [['I need some water.', 'Biraz suya ihtiyacım var.'], ["We don't have much time.", 'Fazla vaktimiz yok.'], ['How many people came?', 'Kaç kişi geldi?']] },
    { t: 'Edatlar: in / on / at', x: 'Zaman: at saat, on gün ve tarih, in ay, yıl, mevsim. Yer: in içinde, on üstünde, at bir noktada.', e: [['at 8 o\'clock, on Monday, in July', 'saat 8\'de, pazartesi, temmuzda'], ['The keys are on the table.', 'Anahtarlar masanın üstünde.'], ['She is at the bus stop.', 'O otobüs durağında.']] },
    { t: 'Simple Past: was / were', x: 'to be fiilinin geçmişi: I/he/she/it → was, you/we/they → were.', e: [['I was tired yesterday.', 'Dün yorgundum.'], ['Were they at the party?', 'Partide miydiler?'], ["It wasn't expensive.", 'Pahalı değildi.']] },
    { t: 'Simple Past: düzenli ve düzensiz fiiller', x: 'Düzenli fiiller -ed alır (worked, played). Düzensizlerin kendi biçimi vardır: go → went, see → saw, buy → bought. En sık 50 düzensiz fiili ezberle.', e: [['I visited my aunt last week.', 'Geçen hafta teyzemi ziyaret ettim.'], ['We went to the beach.', 'Plaja gittik.'], ['She bought a new phone.', 'Yeni bir telefon aldı.']] },
    { t: 'Simple Past: olumsuz ve soru', x: "Olumsuzda didn't, soruda Did kullanılır; fiil yalın hâline döner.", e: [["I didn't see him.", 'Onu görmedim.'], ['Did you call your mother?', 'Anneni aradın mı?'], ['What did they eat?', 'Ne yediler?']] },
    { t: 'Gelecek: will ve be going to', x: 'will: anlık karar, tahmin, söz. be going to: önceden verilmiş plan ya da kanıta dayalı tahmin.', e: [["I'll open the window.", 'Pencereyi açarım.'], ["I'm going to study medicine.", 'Tıp okuyacağım.'], ["Look at the clouds. It's going to rain.", 'Bulutlara bak. Yağmur yağacak.']] },
    { t: 'Present Perfect', x: 'have/has + V3. Geçmişte olup etkisi şimdi süren ya da zamanı belli olmayan olaylar. ever, never, already, yet ile sık kullanılır.', e: [["I've lost my keys.", 'Anahtarlarımı kaybettim.'], ['Have you ever been to London?', "Hiç Londra'ya gittin mi?"], ["She hasn't finished yet.", 'O henüz bitirmedi.']] },
    { t: 'Present Perfect mi, Simple Past mı? · for / since', x: 'Zaman belliyse (yesterday, in 2020) Simple Past. Süre: for + süre (for two years), since + başlangıç (since 2020).', e: [['I saw that film last week.', 'O filmi geçen hafta gördüm.'], ["I've lived here for ten years.", 'On yıldır burada yaşıyorum.'], ["She has worked here since May.", "Mayıstan beri burada çalışıyor."]] },
    { t: 'Sıfatlarda karşılaştırma', x: 'Kısa sıfat: -er / the -est (cheap, cheaper, the cheapest). Uzun sıfat: more / the most. Düzensiz: good, better, best; bad, worse, worst. Eşitlik için as … as.', e: [['My car is older than yours.', 'Arabam seninkinden eski.'], ['This is the most interesting book.', 'Bu en ilginç kitap.'], ['He is as tall as his father.', 'Babası kadar uzun.']] },
    { t: 'Zarflar · too / enough', x: 'Sıfat + -ly zarf yapar (quick → quickly); good → well. too: gereğinden fazla, enough: yeterince (sıfattan sonra gelir).', e: [['She speaks slowly.', 'Yavaş konuşur.'], ['This coffee is too hot.', 'Bu kahve çok sıcak.'], ["He isn't old enough to drive.", 'Araba kullanacak yaşta değil.']] },
    { t: 'must / have to / should', x: 'must: güçlü zorunluluk (genelde konuşanın kararı). have to: dışarıdan gelen zorunluluk. should: tavsiye. don\'t have to = gerek yok; mustn\'t = yasak.', e: [['I must call her.', 'Onu aramalıyım.'], ["You don't have to come.", 'Gelmek zorunda değilsin.'], ['You should see a doctor.', 'Doktora görünmelisin.']] },
    { t: 'may / might / could (olasılık)', x: 'Bir şeyin olabileceğini söyler. might ve could, may\'den biraz daha zayıf ihtimaldir.', e: [['It may rain later.', 'Sonra yağmur yağabilir.'], ['She might be at work.', 'İşte olabilir.'], ['That could be true.', 'Bu doğru olabilir.']] },
    { t: 'Past Continuous', x: 'was/were + -ing: geçmişte bir an sürmekte olan iş. Genelde Simple Past ile birlikte: sürerken bir şey oldu.', e: [['I was cooking when he called.', 'O aradığında yemek yapıyordum.'], ['What were you doing at 9?', "Saat 9'da ne yapıyordun?"], ['It was raining all day.', 'Bütün gün yağmur yağıyordu.']] },
    { t: 'Past Perfect', x: 'had + V3: geçmişteki bir olaydan daha önce olan iş.', e: [['When I arrived, the train had left.', 'Vardığımda tren gitmişti.'], ["I hadn't seen her before.", 'Onu daha önce görmemiştim.'], ['Had you eaten before the film?', 'Filmden önce yemiş miydin?']] },
    { t: 'Edilgen çatı (Passive)', x: 'be + V3. İşi kimin yaptığı önemli değilse ya da bilinmiyorsa kullanılır. Yapan by ile eklenebilir.', e: [['English is spoken here.', 'Burada İngilizce konuşulur.'], ['The bridge was built in 1990.', "Köprü 1990'da yapıldı."], ['The letter will be sent tomorrow.', 'Mektup yarın gönderilecek.']] },
    { t: 'Koşul cümleleri 0 ve 1', x: '0: genel gerçek (If + present, present). 1: gerçek olası durum (If + present, will + fiil).', e: [['If you heat ice, it melts.', 'Buzu ısıtırsan erir.'], ['If it rains, I will stay at home.', 'Yağmur yağarsa evde kalacağım.'], ["If you don't hurry, you'll miss the bus.", 'Acele etmezsen otobüsü kaçırırsın.']] },
    { t: 'Koşul cümleleri 2 ve 3 · wish', x: '2: şimdiki hayalî durum (If + past, would). 3: geçmişte olmayan durum (If + had V3, would have V3). wish ile pişmanlık ve dilek anlatılır.', e: [['If I had money, I would travel.', 'Param olsa seyahat ederdim.'], ['If I had studied, I would have passed.', 'Çalışsaydım geçerdim.'], ['I wish I spoke English fluently.', 'Keşke akıcı İngilizce konuşsam.']] },
    { t: 'İlgi cümleleri (who / which / that / where)', x: 'İsmi tanımlar: kişi için who, şey için which, ikisi için that, yer için where, iyelik için whose.', e: [['The man who called is my uncle.', 'Arayan adam amcam.'], ['This is the book that I bought.', 'Bu aldığım kitap.'], ['The city where I was born is small.', 'Doğduğum şehir küçük.']] },
    { t: 'Dolaylı anlatım (Reported speech)', x: 'Birinin sözünü aktarırken zaman genelde bir geri gider: "I am tired" → he said (that) he was tired. Soru: asked if/whether; emir: told me to.', e: [['She said she was busy.', 'Meşgul olduğunu söyledi.'], ['He asked if I liked coffee.', 'Kahve sevip sevmediğimi sordu.'], ['They told me to wait.', 'Bana beklememi söylediler.']] },
    { t: 'Fiil + -ing mi, to + fiil mi? · phrasal verbs', x: 'enjoy, finish, avoid → -ing. want, decide, hope → to + fiil. Phrasal verb: fiil + edat yeni anlam kazanır (give up = vazgeçmek). Okurken bunları kalıp olarak deftere yaz.', e: [['I enjoy reading.', 'Okumayı severim.'], ['She decided to leave.', 'Gitmeye karar verdi.'], ["Don't give up!", 'Vazgeçme!']] },
  ],
  deu: [
    { t: 'Okunuş · sein ve haben', x: 'ei = "ay", ie = "i:", ch, sch = "ş", ß = "ss", ü/ö/ä. En önemli iki fiil: sein (olmak) ve haben (sahip olmak), düzensiz çekimlenir.', e: [['Ich bin müde.', 'Yorgunum.'], ['Er ist Lehrer.', 'O öğretmen.'], ['Wir haben einen Hund.', 'Bir köpeğimiz var.']] },
    { t: 'Zamirler ve düzenli fiil çekimi', x: 'ich -e, du -st, er/sie/es -t, wir -en, ihr -t, sie/Sie -en. "Sie" büyük harfle resmî "siz"dir.', e: [['Ich wohne in Ankara.', "Ankara'da oturuyorum."], ['Wo wohnst du?', 'Nerede oturuyorsun?'], ['Woher kommen Sie?', 'Nerelisiniz?']] },
    { t: 'Artikeller: der / die / das · çoğul', x: 'Her ismin bir artikeli var: der (eril), die (dişil), das (nötr). Belirsiz: ein / eine. Çoğulda artikel hep die olur. İsmi artikeli ve çoğuluyla birlikte ezberle.', e: [['der Tisch, die Lampe, das Buch', 'masa, lamba, kitap'], ['Das ist eine Katze.', 'Bu bir kedi.'], ['die Bücher, die Kinder', 'kitaplar, çocuklar']] },
    { t: 'Düzensiz fiiller (Präsens)', x: 'Bazı fiillerde du ve er/sie/es ile ünlü değişir: fahren → du fährst, lesen → er liest, essen → er isst, nehmen → er nimmt.', e: [['Er fährt nach Berlin.', "O Berlin'e gidiyor."], ['Liest du gern?', 'Okumayı sever misin?'], ['Sie isst kein Fleisch.', 'O et yemez.']] },
    { t: 'Cümlede fiil ikinci sırada · sorular', x: 'Düz cümlede çekimli fiil hep 2. sıradadır; cümle zamanla başlarsa özne fiilden sonra gelir. Evet/hayır sorusunda fiil başa geçer. W-soruları: wer, was, wo, wann, wie, warum.', e: [['Heute gehe ich ins Kino.', 'Bugün sinemaya gidiyorum.'], ['Kommst du morgen?', 'Yarın geliyor musun?'], ['Wann beginnt der Kurs?', 'Kurs ne zaman başlıyor?']] },
    { t: 'Olumsuzluk: nicht ve kein', x: 'İsmi olumsuz yapmak için kein (ein\'in olumsuzu), geri kalan her şey için nicht kullanılır.', e: [['Ich habe kein Auto.', 'Arabam yok.'], ['Das ist nicht teuer.', 'Bu pahalı değil.'], ['Er kommt heute nicht.', 'O bugün gelmiyor.']] },
    { t: 'Akkusativ (-i hâli)', x: 'Doğrudan nesne. Yalnızca eril artikel değişir: der → den, ein → einen. haben, sehen, kaufen, brauchen gibi fiiller Akkusativ ister.', e: [['Ich sehe den Mann.', 'Adamı görüyorum.'], ['Sie kauft einen Mantel.', 'Bir palto alıyor.'], ['Wir brauchen eine Wohnung.', 'Bir daireye ihtiyacımız var.']] },
    { t: 'Dativ (-e hâli)', x: 'Dolaylı nesne: der/das → dem, die → der, çoğul → den (+n). helfen, danken, gefallen, gehören Dativ ister.', e: [['Ich gebe dem Kind ein Buch.', 'Çocuğa bir kitap veriyorum.'], ['Kannst du mir helfen?', 'Bana yardım edebilir misin?'], ['Das Kleid gefällt der Frau.', 'Elbise kadının hoşuna gidiyor.']] },
    { t: 'Modal fiiller', x: 'können, müssen, wollen, dürfen, sollen, möchten. Modal fiil 2. sırada çekimlenir, asıl fiil mastar olarak cümle sonuna gider.', e: [['Ich kann gut schwimmen.', 'İyi yüzebilirim.'], ['Du musst heute arbeiten.', 'Bugün çalışmak zorundasın.'], ['Ich möchte einen Kaffee trinken.', 'Bir kahve içmek istiyorum.']] },
    { t: 'Ayrılabilen fiiller', x: 'aufstehen, einkaufen, anrufen gibi fiillerde ön ek cümle sonuna gider. Modal fiille kullanıldığında ayrılmaz.', e: [['Ich stehe um sieben Uhr auf.', 'Saat yedide kalkarım.'], ['Er ruft seine Mutter an.', 'Annesini arıyor.'], ['Ich muss heute einkaufen.', 'Bugün alışveriş yapmalıyım.']] },
    { t: 'İyelik: mein, dein, sein, ihr…', x: 'mein (benim), dein (senin), sein (onun, eril/nötr), ihr (onun, dişil / onların), unser, euer, Ihr. Sonları ein gibi çekimlenir.', e: [['Das ist meine Schwester.', 'Bu benim kız kardeşim.'], ['Wo ist dein Handy?', 'Telefonun nerede?'], ['Ich sehe seinen Bruder.', 'Erkek kardeşini görüyorum.']] },
    { t: 'Dativ edatları', x: 'aus, bei, mit, nach, seit, von, zu hep Dativ ister. Kısaltmalar: zu dem → zum, zu der → zur, bei dem → beim, von dem → vom.', e: [['Ich fahre mit dem Bus.', 'Otobüsle gidiyorum.'], ['Sie kommt aus der Türkei.', "Türkiye'den geliyor."], ['Ich gehe zum Arzt.', 'Doktora gidiyorum.']] },
    { t: 'Akkusativ edatları', x: 'durch, für, gegen, ohne, um hep Akkusativ ister.', e: [['Das Geschenk ist für dich.', 'Hediye senin için.'], ['Wir gehen durch den Park.', 'Parkın içinden geçiyoruz.'], ['Ich trinke Kaffee ohne Zucker.', 'Kahveyi şekersiz içerim.']] },
    { t: 'İki yönlü edatlar (wo? / wohin?)', x: 'in, an, auf, über, unter, vor, hinter, neben, zwischen. Yer (wo?) → Dativ, yön (wohin?) → Akkusativ.', e: [['Das Buch liegt auf dem Tisch.', 'Kitap masanın üstünde.'], ['Ich lege das Buch auf den Tisch.', 'Kitabı masanın üstüne koyuyorum.'], ['Wir sind im Kino. / Wir gehen ins Kino.', 'Sinemadayız. / Sinemaya gidiyoruz.']] },
    { t: 'Perfekt (haben ile)', x: 'Konuşmada geçmiş zaman: haben + Partizip II (ge-…-t). Partizip cümle sonuna gider: machen → gemacht, kaufen → gekauft.', e: [['Ich habe Pizza gegessen.', 'Pizza yedim.'], ['Hast du das Buch gelesen?', 'Kitabı okudun mu?'], ['Wir haben viel gearbeitet.', 'Çok çalıştık.']] },
    { t: 'Perfekt (sein ile) · düzensiz Partizip', x: 'Yer değiştirme ve durum değişikliği fiilleri sein ile kurulur: gehen, fahren, kommen, bleiben, werden. Düzensiz Partizipler -en ile biter: gegangen, gefahren.', e: [['Ich bin nach Hause gegangen.', 'Eve gittim.'], ['Sie ist in Berlin geblieben.', "Berlin'de kaldı."], ['Wann bist du angekommen?', 'Ne zaman vardın?']] },
    { t: 'Präteritum: war, hatte, modallar', x: 'Konuşmada bile sein, haben ve modal fiiller çoğunlukla Präteritum ile kullanılır: war, hatte, konnte, musste, wollte.', e: [['Ich war gestern krank.', 'Dün hastaydım.'], ['Wir hatten keine Zeit.', 'Vaktimiz yoktu.'], ['Er konnte nicht kommen.', 'Gelemedi.']] },
    { t: 'Zaman ifadeleri: um, am, im', x: 'Saat: um acht Uhr. Gün ve tarih: am Montag, am 3. Mai. Ay, mevsim, yıl: im Juli, im Winter. Sıra sayıları: der erste, zweite, dritte.', e: [['Der Kurs beginnt um neun Uhr.', 'Kurs saat dokuzda başlıyor.'], ['Am Wochenende schlafe ich lange.', 'Hafta sonu uzun uyurum.'], ['Im Sommer fahren wir ans Meer.', 'Yazın denize gideriz.']] },
    { t: 'Emir kipi (Imperativ)', x: 'du: fiil kökü (Komm!), ihr: -t (Kommt!), Sie: fiil + Sie (Kommen Sie!). Ricayı yumuşatmak için bitte eklenir.', e: [['Komm bitte her!', 'Lütfen buraya gel!'], ['Seid leise!', 'Sessiz olun!'], ['Nehmen Sie Platz.', 'Oturun lütfen.']] },
    { t: 'Dönüşlü fiiller', x: 'sich freuen, sich waschen, sich interessieren gibi fiiller zamirle birlikte kullanılır: mich, dich, sich, uns, euch, sich.', e: [['Ich freue mich auf das Wochenende.', 'Hafta sonunu dört gözle bekliyorum.'], ['Interessierst du dich für Musik?', 'Müzikle ilgilenir misin?'], ['Wir treffen uns um acht.', 'Sekizde buluşuyoruz.']] },
    { t: 'Sıfat çekimi', x: 'İsimden önceki sıfat ek alır. der/die/das\'tan sonra çoğunlukla -e, çoğulda ve Dativ\'de -en. ein\'dan sonra sıfat cinsiyeti gösterir: ein großer Hund, ein kleines Kind.', e: [['der alte Mann', 'yaşlı adam'], ['Ich habe einen neuen Laptop.', 'Yeni bir dizüstü bilgisayarım var.'], ['mit meinen guten Freunden', 'iyi arkadaşlarımla']] },
    { t: 'Karşılaştırma', x: 'Komparativ: -er (schneller), Superlativ: am -sten (am schnellsten). Kısa sıfatlarda ünlü sıklıkla değişir: alt → älter. Düzensiz: gut → besser → am besten, gern → lieber → am liebsten. als = -den, wie = kadar.', e: [['Berlin ist größer als Hamburg.', "Berlin Hamburg'dan büyük."], ['Ich trinke lieber Tee.', 'Çayı tercih ederim.'], ['Er ist so alt wie ich.', 'O benim yaşımda.']] },
    { t: 'Yan cümleler: weil, dass, wenn, ob', x: 'Yan cümlede çekimli fiil en sona gider. Yan cümle başta gelirse ana cümle fiille başlar.', e: [['Ich lerne Deutsch, weil ich in Berlin arbeiten will.', "Almanca öğreniyorum, çünkü Berlin'de çalışmak istiyorum."], ['Ich weiß, dass du recht hast.', 'Haklı olduğunu biliyorum.'], ['Wenn es regnet, bleibe ich zu Hause.', 'Yağmur yağarsa evde kalırım.']] },
    { t: 'Bağlaçlar: und, aber, oder, denn, sondern', x: 'Bu bağlaçlar fiilin yerini değiştirmez (0. konum). sondern, nicht/kein\'dan sonra "bilakis" anlamında gelir.', e: [['Ich bin müde, aber ich gehe mit.', 'Yorgunum ama geliyorum.'], ['Er bleibt zu Hause, denn er ist krank.', 'Evde kalıyor, çünkü hasta.'], ['Das ist kein Tee, sondern Kaffee.', 'Bu çay değil, kahve.']] },
    { t: 'Gelecek (werden) · Konjunktiv II', x: 'Gelecek: werden + mastar (sona). Konjunktiv II ile ricalar ve hayaller: würde + mastar, hätte, wäre, könnte.', e: [['Ich werde nächstes Jahr studieren.', 'Gelecek yıl üniversite okuyacağım.'], ['Ich hätte gern einen Kaffee.', 'Bir kahve alabilir miyim?'], ['Wenn ich Zeit hätte, würde ich reisen.', 'Vaktim olsa seyahat ederdim.']] },
    { t: 'İlgi cümleleri (Relativsätze)', x: 'der, die, das ilgi zamiri olarak kullanılır; hâli yan cümledeki görevine göre değişir. Fiil sona gider.', e: [['Der Mann, der dort steht, ist mein Lehrer.', 'Orada duran adam öğretmenim.'], ['Das Buch, das ich lese, ist spannend.', 'Okuduğum kitap heyecanlı.'], ['Die Frau, der ich helfe, ist nett.', 'Yardım ettiğim kadın nazik.']] },
    { t: 'Genitiv · wegen, während, trotz', x: 'Genitiv iyelik bildirir: des Mannes, der Frau. Konuşmada çoğunlukla von + Dativ kullanılır. wegen, während, trotz Genitiv ister.', e: [['das Auto meines Vaters', 'babamın arabası'], ['Wegen des Regens bleiben wir hier.', 'Yağmur yüzünden burada kalıyoruz.'], ['Während des Kurses spreche ich nur Deutsch.', 'Kurs boyunca sadece Almanca konuşurum.']] },
    { t: 'Edilgen çatı (Passiv)', x: 'werden + Partizip II (sona). Geçmiş: wurde + Partizip II. Yapan von + Dativ ile eklenebilir.', e: [['Hier wird Deutsch gesprochen.', 'Burada Almanca konuşulur.'], ['Das Haus wurde 1900 gebaut.', "Ev 1900'de yapıldı."], ['Die Briefe werden morgen geschickt.', 'Mektuplar yarın gönderilecek.']] },
    { t: 'zu + mastar · um … zu', x: 'Bazı fiil ve ifadelerden sonra zu + mastar gelir: Ich habe keine Zeit, … zu … Amaç: um … zu (-mek için). Ayrılabilen fiilde zu araya girer: anzurufen.', e: [['Ich versuche, jeden Tag zu lesen.', 'Her gün okumaya çalışıyorum.'], ['Ich lerne Deutsch, um in Deutschland zu arbeiten.', "Almanya'da çalışmak için Almanca öğreniyorum."], ['Vergiss nicht, mich anzurufen!', 'Beni aramayı unutma!']] },
    { t: 'Yazı dilinde geçmiş: Präteritum · Plusquamperfekt', x: 'Kitap ve haberlerde geçmiş zaman Präteritum ile anlatılır: gehen → ging, kommen → kam, sehen → sah. Okurken bu biçimleri tanımalısın. Plusquamperfekt: hatte/war + Partizip II (daha önce).', e: [['Er ging nach Hause und schlief.', 'Eve gitti ve uyudu.'], ['Sie kam um acht Uhr an.', 'Saat sekizde vardı.'], ['Nachdem wir gegessen hatten, gingen wir spazieren.', 'Yemek yedikten sonra yürüyüşe çıktık.']] },
  ],
};

// ---------- hesaplar ----------
const dn = (d) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
export const progOn = (E) => !!(E && E.prog && isDate(E.prog.start));
// Kaçıncı aydasın (1–6; 7 ve sonrası: program bitti, dili hayatının parçası yap)
export function progMonth(E, td = today()) {
  if (!progOn(E)) return 0;
  return Math.max(1, Math.floor((dn(td) - dn(E.prog.start)) / PROG_DAYS) + 1);
}
export const phaseOf = (m) => (m >= 1 && m <= 6 ? PHASES[m - 1] : m > 6 ? { n: 7, title: AFTER.title, skills: PHASES[5].skills, text: AFTER.text } : null);
export const monthDay = (E, td = today()) => (progOn(E) ? ((dn(td) - dn(E.prog.start)) % PROG_DAYS) + 1 : 0);
export const phaseStart = (E, n) => addDays(E.prog.start, (n - 1) * PROG_DAYS);

export const mins = (E, k, d) => +(((E.prog && E.prog.log) || {})[d] || {})[k] || 0;
export function rangeMins(E, k, a, b) {
  let s = 0;
  for (const [d, v] of Object.entries((E.prog && E.prog.log) || {})) if (d >= a && d <= b) s += +v[k] || 0;
  return s;
}
export const weekMins = (E, k, td = today()) => rangeMins(E, k, weekStart(td), td);
export const wroteThisWeek = (E, td = today()) => ((E.prog && E.prog.writes) || []).some((w) => w.d >= weekStart(td) && w.d <= td);
// "Her gün ya da iki günde bir" konuşma: bugün ya da dün konuşma saati kaydı var mı
export const spokeRecently = (E, td = today()) => mins(E, 's', td) > 0 || mins(E, 's', addDays(td, -1)) > 0;
export const gramDone = (E) => Object.keys((E.prog && E.prog.gram) || {}).length;
export const gramNext = (E, lang) => {
  const G = GRAMMAR[lang] || [];
  const i = G.findIndex((_, k) => !((E.prog && E.prog.gram) || {})[k]);
  return i < 0 ? null : i;
};
export const gramToday = (E, td = today()) => Object.values((E.prog && E.prog.gram) || {}).includes(td);
// Haftanın yazı konusu: konuşma sorularından, haftaya göre
export const weekIndex = (td = today()) => Math.floor(dn(weekStart(td)) / 7);

// Süre ekle (dakika): k = r okuma, l dinleme, s konuşma
export function addMins(d, k, m, td = today()) {
  d.prog = d.prog || {};
  d.prog.log = d.prog.log || {};
  const L = d.prog.log[td] || (d.prog.log[td] = {});
  L[k] = Math.max(0, (+L[k] || 0) + Math.round(m));
  return d;
}
// Sayaç: E.prog.run = { k, t0 } — uygulama kapansa da sürer
export const MAX_RUN = 180; // tek oturumda en fazla 3 saat yazılır
export function stopRun(d, now = Date.now()) {
  const R = d.prog && d.prog.run;
  if (!R) return 0;
  const m = Math.min(MAX_RUN, Math.floor((now - R.t0) / 60000));
  d.prog.run = null;
  if (m > 0) addMins(d, R.k, m, today());
  return m;
}

// Bugünün adımları (programa göre)
export function progSteps(E, lang, due, td = today()) {
  const m = progMonth(E, td);
  if (!m) return [];
  const sk = phaseOf(m).skills;
  const out = [];
  if (sk.includes('gram')) {
    const i = gramNext(E, lang);
    const G = GRAMMAR[lang] || [];
    out.push({ k: 'gram', icon: 'construct', title: 'Gramer · günün konusu', sub: i === null ? 'Tüm konular bitti ✓' : (i + 1) + '/' + G.length + ' · ' + G[i].t, done: i === null || gramToday(E, td) });
  }
  if (sk.includes('r')) {
    const r = mins(E, 'r', td);
    out.push({ k: 'read', icon: 'book', title: 'Okuma · 1 saat', sub: r >= DAILY.r ? r + ' dk okundu ✓' : r + ' / ' + DAILY.r + ' dk · bilmediğin kelimeleri deftere yaz', done: r >= DAILY.r });
  }
  out.push({ k: 'review', icon: 'albums', title: due ? 'Kelime ezberi · ' + due + ' kart' : 'Kelime ezberi', sub: due ? '~' + Math.max(1, Math.round(due * 0.15)) + ' dk' : 'Bugün bekleyen kart yok', done: !due });
  if (sk.includes('w')) {
    const w = wroteThisWeek(E, td);
    out.push({ k: 'write', icon: 'create', title: 'Haftalık yazı', sub: w ? 'Bu haftanın yazısı tamam ✓' : 'Bu hafta bir yazı yaz · %100 doğru olması gerekmez', done: w });
  }
  if (sk.includes('l')) {
    const l = mins(E, 'l', td);
    out.push({ k: 'listen', icon: 'headset', title: 'Dinleme · 1 saat', sub: l >= DAILY.l ? l + ' dk dinlendi ✓' : l + ' / ' + DAILY.l + ' dk · anlamasan da dinle', done: l >= DAILY.l });
  }
  if (sk.includes('s')) {
    const s = spokeRecently(E, td);
    out.push({ k: 'speak', icon: 'chatbubbles', title: 'Konuşma saati', sub: s ? (mins(E, 's', td) ? 'Bugün konuştun ✓' : 'Dün konuştun · bugün de olur') : 'Ana dili bu dil olan biriyle konuş', done: s });
  }
  return out;
}

# Planlayıcı 2 (JavaScript / React Native)

Tamamen JavaScript ile yazılmış, telefonda gerçek bir uygulama olarak çalışan planlayıcı.
Aynı kod bilgisayarda tarayıcıda da çalışır. Veriler Firebase'de durur; telefon ve bilgisayar eşitlenir.

İçindekiler: görevler (öncelik renkleri, başlıklar, Günlük İşler), rutin zincirleri, ana takvim,
haftalık saat saat program, yemek/kalori takibi, pomodoro (zil + titreşim), ders ambarı, para takibi,
kitaplar, telefon takvimi bağlantısı, gruplar (yarış, öğretmen–öğrenci, birlikte pomodoro),
seçilebilir temalar (Klasik, Yumuşak, Okyanus), profil ve ayarlar, telefon bildirimleri.

Kurulum bir kerelik, yaklaşık 20 dakika sürer.

---

## 1. Firebase kurulumu (ücretsiz)

1. https://console.firebase.google.com adresine Google hesabınla gir → **Proje ekle** →
   bir ad ver (örn. `planlayici`) → Google Analytics'i kapatabilirsin → **Proje oluştur**.
2. Sol menüde **Derleme (Build) → Authentication → Başlayın** →
   **E-posta/Şifre**'yi seç → ilk anahtarı aç → **Kaydet**.
3. Sol menüde **Derleme → Firestore Database → Veritabanı oluştur** →
   konum olarak `eur3 (europe-west)` → **Üretim modunda başlat** → **Oluştur**.
   Sonra **Kurallar (Rules)** sekmesine geç, oradaki her şeyi sil, bu klasördeki
   `firestore.rules` dosyasının içeriğini yapıştır → **Yayınla**.
4. Sol üstteki dişli → **Proje ayarları** → aşağıda **Uygulamalarınız** → web simgesi (`</>`) →
   bir ad yaz → **Uygulamayı kaydet**. Ekranda `firebaseConfig` değerleri görünecek
   (apiKey, authDomain, projectId…). Bu sayfayı açık bırak.

## 2. GitHub'a yükleme

1. github.com'da **New repository** → ad: `planlayici2` → **Public** seç
   (bilgisayar sürümü için gerekli; verilerin yine sadece sana açık, Firebase kuralları koruyor) → **Create**.
2. **uploading an existing file** bağlantısına tıkla, bu klasörün *içindeki her şeyi* sürükle → **Commit changes**.
   (Actions sekmesinde iş görünmezse gizli `.github` klasörü yüklenmemiştir: **Add file → Create new file**
   ile `.github/workflows/android.yml` ve `.github/workflows/web.yml` dosyalarını oluşturup içeriklerini yapıştır.)
3. Depoda `firebaseConfig.js` dosyasına tıkla → kalem simgesi (Edit) → 1. bölümün 4. adımındaki değerleri
   tırnak içlerine yapıştır → **Commit changes**.
4. **Settings → Pages → Source: GitHub Actions** seç (bilgisayar sürümü için).

## 3. Uygulamayı kurma

- **Telefon:** Actions sekmesinde "Android APK" işi bitince (ilk sefer 20–30 dk) deponun
  **Releases → Planlayıcı (son sürüm)** sayfasından `Planlayici.apk`'yı telefondan indirip kur.
  İlk açılışta **Yeni hesap oluştur** ile e-posta ve şifre belirle, bildirim iznine **İzin ver** de.
- **Bilgisayar:** "Bilgisayar sürümü (web)" işi bitince `https://KULLANICI-ADIN.github.io/planlayici2/`
  adresini aç, aynı e-posta ve şifreyle giriş yap. Tarayıcıda "Yer işaretlerine ekle" ile kaydet.

Eski Planlayıcı uygulaması ayrı bir uygulama olarak kalır; yenisi çalışınca onu kaldırabilirsin.

## 4. Eski verileri taşıma

Eski planlayıcı sayfasının ana sayfasının en altındaki **Verilerini dışa aktar** düğmesine bas
(metin panoya kopyalanır). Yeni uygulamada **Ana sayfa → Ayarlar → Eski planlayıcıdan veri aktar**
kutusuna yapıştırıp **Aktar**'a bas.

## Sürüm 2.1 güncellemesi (bir kerelik)

1. **Firestore kuralları:** Firebase → Firestore Database → Kurallar → `firestore.rules` dosyasının
   yeni içeriğini yapıştır → Yayınla. (Gruplar için gerekli.)
2. **İş akışları:** `.github/workflows/android.yml` ve `web.yml` içindeki "Paketleri kur" adımı artık
   `npm run paketler` çalıştırıyor. Bundan sonra yeni paket eklemek için yalnızca `package.json` değişir.
3. Telefonda ilk açılışta **takvim iznine** "İzin ver" de.

## Günün ayeti ve hadisi nereden geliyor?

- **Ayetler:** Kur'an'ın 6236 ayetinden rastgele; Arapça metin ve **Diyanet İşleri meali**, [api.alquran.cloud](https://alquran.cloud) üzerinden.
- **Hadisler:** Arapça metin ve Türkçe tercümesiyle, kaynak kitabı ve sıhhat derecesi (yalnızca sahih ve hasen) ile
  [HadeethEnc – Tercüme Edilmiş Hadis Ansiklopedisi](https://hadeethenc.com) üzerinden.
- İnternet yoksa en son gösterilen ayet ve hadis, hiç yoksa uygulamanın içindeki küçük yedek liste görünür.

## Bilgisayar uygulaması (Windows)

`desktop/` klasörü Planlayıcı'yı Windows'ta kendi penceresinde açan küçük bir masaüstü uygulamasıdır.
GitHub'da **"Bilgisayar uygulaması (Windows)"** işi kurulum dosyasını derler ve **Releases → Planlayıcı masaüstü (Windows)**
sayfasına `Planlayici-Kurulum.exe` olarak koyar. Bir kez kurman yeter: içerik web sürümünden geldiği için
GitHub'a yüklediğin her güncelleme masaüstü uygulamasına da kendiliğinden yansır.
Kısayollar: F5 yenile, F11 tam ekran, Ctrl + / Ctrl - yakınlaştır.
Uygulamanın içinde (masaüstü ve tarayıcı): **Ctrl + K** bölüm ara, **Ctrl + Shift + E** hızlı ekle.

## Sürüm 2.9: 6 aylık dil programı

Dil bölümü (İngilizce ve Almanca) 6 aylık bireysel bir programa göre düzenlendi. Her ay bir beceri eklenir, önceki beceriler devam eder:

| Ay | Aşama | Her gün / her hafta |
|---|---|---|
| 1 | Altyapı (gramer) | Günde bir gramer konusu (30 konu), kelime ezberi |
| 2 | Okuma | Günde 1 saat okuma, okuma defteri (kelime + geçtiği cümle) |
| 3 | Okuma ve yazma | + haftada bir yazı (%100 doğru olması gerekmez) |
| 4 | + dinleme | + günde 1 saat dinleme (BBC, CNN, Netflix, YouTube…) |
| 5 | Dört beceri | + her gün ya da iki günde bir, ana dili bu dil olan biriyle konuşma |
| 6 | Dört beceri · son ay | 5. ay aynen; hedef en az 3000 kelime ve kalıp |
| 7+ | Hayatının parçası | Dört beceriyi bırakma: akademik çalışma, yabancılarla iletişim, film ve belgesel |

- **Programı başlat:** Dil ekranındaki **6 aylık program** kartından. Grameri biliyorsan "2. aydan başla" seçeneği var. Program sayfasından bir aşamayı ileri ya da geri kaydırabilir, programı kapatabilirsin; kayıtlar silinmez.
- **Bugünkü planın:** Program açıkken dil ekranındaki, Bugün ekranındaki ve rutindeki plan o ayın becerilerinden oluşur. Hepsi bitince rutin zinciri işaretlenir. Program kapalıyken eski 3 adımlı plan (tekrar, ders, konuşma) aynen çalışır.
- **Gramer (1. ay):** Her dilde 30 konu; Türkçe açıklama ve dinlenebilir örnek cümleler.
- **Okuma ve dinleme:** Sayaç uygulama kapansa da sürer, "Bitir" deyince süre yazılır. Sayacı unutursan süreyi elle eklersin (+10, +15, +30, +60 dk); tek oturumda en fazla 3 saat yazılır. Süre "İngilizce" / "Almanca" çalışması olarak hedef pilini doldurur (pomodoro çalışıyorsa iki kez yazılmaz). Son 7 gün grafikle görünür.
- **Okuma defteri:** Okuduğun metindeki kelimeyi geçtiği cümle ve anlamıyla yazarsın; kelime karta dönüşür ve her gün ezber tekrarına girer.
- **Haftalık yazı:** Her hafta bir konu önerilir (kendi konunu da yazabilirsin). Kelime sayacı var; yazılar saklanır.
- **Konuşma saati:** Cambly / italki bağlantıları; kimle ve kaç dakika konuştuğunu kaydedersin. Dün ya da bugün konuştuysan adım tamam sayılır.
- **6. ay hedefi:** Destedeki kelime ve kalıp sayısı 3000 hedefiyle birlikte gösterilir.
- **Aylık değerlendirme** okuma, dinleme, konuşma süresini ve yazı sayısını da gösterir. **Gruplardaki dil serisi** okuma, dinleme, yazı ve gramer çalışmasını da sayar.

Yeni izin ya da paket yok: web ve bilgisayar sürümüne kendiliğinden gelir, telefonda yeni APK gerekir.

## Sürüm 2.8: Tekrar metinleri, resmî kelime listeleri, grupta konuşma

2.7'de eksik kalan maddeler:

- **Tekrar metinleri:** A1 ve A2'de, İngilizce ve Almanca, her 10 dersten sonra bir tekrar metni açılır (her dilde 8 metin). Bu metinlerde yeni kelime yok. Önceki derslerde yalnızca bir kez geçen kelimeler yeni bir hikâyede tekrar geçer. Sonuç: A1–A2'de "tek metinde kalan" kelime sayısı İngilizcede 186'dan 2'ye, Almancada 269'dan 0'a indi. Tekrar metinleri Dersler listesinde bağlı oldukları dersin hemen altında görünür ve okunmadıysa ana ekranda **Okuma önerisi** olarak çıkar. Mevcut ders sırası değişmedi; ilerleme korunur.
- **İçerik denetimi:** `node eng/build.js` (ya da `de/build.js`) her seviye için tek metinde kalan kelime sayısını yazar. Tekrar metninde henüz öğrenilmemiş ya da sözlükte olmayan bir kelime varsa hata verir. `--once B1` o seviyede tek metinde kalan kelimeleri 10'ar derslik gruplar hâlinde listeler. Tekrar metni eklemek için seviye dosyasının sonuna `# T10 | Türkçe başlık | Başlık` biçiminde bir blok yazılır; `T10`, 10. dersten sonra açılacağı anlamına gelir.
- **Oxford / Goethe listeleri:** Dil ekranı → Araçlar → **Oxford listeleri** (Almancada **Goethe listeleri**). Listeler telifli olduğu için uygulamaya gömülmedi. Resmî sayfanın bağlantısı orada; listeyi kopyalayıp yapıştırırsın, liste yalnızca senin hesabında saklanır.
  - "abandon v. B2" gibi Oxford satırlarından kelime ve seviye otomatik okunur. Goethe'de "der Abend, -e" gibi satırlar okunur; seviyeyi sen seçersin.
  - "kelime = anlam" biçimi de çalışır.
  - Liste yüklenince metinlerdeki seviye renkleri ve kelime defterindeki seviyeler bu listeye göre gösterilir.
  - Her seviyede "kaç kelimesi destende" görünür; **10 ekle** ile sıradaki kelimeler desteye eklenir.
  - Oxford Phrase List gibi kalıp listelerinde Türkçe anlamı yazıp kalıbı kart yaparsın.
- **Grupta haftalık konuşma oturumu:** Grup sayfasında **Haftalık konuşma oturumu**: gün, saat, dil (İngilizce / Almanca), konu, görüşme bağlantısı (Meet / Zoom) ve kişi başı süre (1–5 dk, varsayılan 2) seçilir.
  - Oturumdan 10 dakika önce bildirim gelir.
  - "Oturumu başlat" deyince sıra karışık belirlenir ve günün sorusu herkesin ekranında görünür.
  - Sıra kendisine gelenin telefonu çalar; süre dolunca sıradakine geçilir.
  - Oturum bitince konuşanların dil serisine o gün sayılır.
- **Dil serisi yarışı:** Gruplarda yeni yarış bölümü **Dil (kelime serisi)**. Bugün görünümünde o gün tekrar edilen kart sayısı, haftalık görünümde art arda dil çalışılan gün sayısı (İngilizce + Almanca) yarışır. Grubu kuran kişi yarışılan bölümleri artık sonradan da değiştirebilir.

**Henüz yapılmayanlar:** B1–C2 için tekrar metni yazılmadı (yazmak için altyapı hazır). Bu seviyelerde tek metinde kalan kelime oranı İngilizcede %31–90, Almancada %48–91. `--once` raporu hangi kelimelerin tekrar metnine girmesi gerektiğini listeler.

Bu sürümde yeni izin yok; web ve bilgisayar sürümüne kendiliğinden gelir. Telefonda yeni APK gerekir.

## Sürüm 2.7: Dil bölümü — akıllı tekrar, okuma, konuşma

"Planlayıcı Dil Bölümü – Yapılacaklar Listesi" belgesindeki maddeler faz sırasıyla eklendi (İngilizce ve Almanca ortak).

**Faz 1**
- **FSRS tekrar takvimi:** Kart önce yalnızca soruyu gösterir; "Cevabı göster"e basınca açılır. Altında **Bilemedim / Zor / İyi / Kolay** düğmeleri ve her birinin bir sonraki tekrar günü yazar. Sonraki gün FSRS-5 algoritmasıyla (hedef %90 hatırlama) hesaplanır. Eski kutu sistemindeki kartlar kendiliğinden taşınır, ilerleme kaybolmaz. Bilgisayarda klavye: Boşluk = göster, 1–4 = not.
- **İki yönlü kartlar:** Bir kelimeyi ilk kez bildikten sonra ters kartı da açılır ("elma → ?"). Ters kartta örnek cümledeki kelime boşlukla gizlenir. Ayarlar'dan kapatılabilir.
- **Metinden "Desteye ekle":** Metinde kelimeye dokununca açılan kutuda **Dinle** ve **Desteye ekle** düğmeleri var. Kelime, geçtiği cümleyle kart olur. Almanca kalıp notları (+) ile kalıp kartı yapılabilir.
- **Öğrenme planı:** Dil bölümünde geçirdiğin süre (ekrana dokunduğun sürece, dakika dakika) "İngilizce" / "Almanca" çalışması olarak yazılır ve hedef pilini doldurur. Dil ekranındaki **Kişisel öğrenme planım** kartından tek dokunuşla "C1 İngilizce, yılda 800 saat" gibi bir hedef kurulur. Pomodoro çalışırken bu süre sayılmaz, böylece aynı süre iki kez yazılmaz.

**Faz 2**
- **Seviye testi (~10 dk):** Kelime ve okuma (boşluk doldurma) soruları A1'den başlayıp zorlaşır. Seviyeyi test önerir, tek dokunuşla oradan başlanır.
- **"%X'ini biliyorsun":** Dersler listesinde ve ders başlığında, metindeki kelimelerin yüzde kaçının destende olduğu yazar. %95–98 yeşil gösterilir (okumak için ideal). Ana ekranda bu aralığa en yakın metin **Okuma önerisi** olarak çıkar.
- **Seviye renkleri:** Okurken "Seviye renkleri" açılınca kelimeler CEFR seviyesine göre renklenir (A1 yeşil → C2 pembe).
- **Dinle (karaoke):** Metin cümle cümle sesli okunur, okunan cümle sarıyla vurgulanır. Bilgisayarda ve iPhone'da okunan kelime de vurgulanır.

**Faz 3**
- **Günlük konuşma görevi:** Her gün seviyene uygun bir soru gelir. Mikrofonla 1 dakika kaydedersin, dinlersin, sonra öz-değerlendirme listesini işaretlersin ("Geçmiş zamanı doğru kullandım" vb.). Kayıtlar tarihe göre saklanır. 3 ay önceki kayıtla yan yana dinleme seçeneği var. (Ses dosyaları telefonda kalır; bilgisayarda sayfa kapanınca dinlenemez.)
- **Seviye sonu görevi:** Bir seviyenin 40 dersi bitince 150 kelimelik e-posta (kelime sayacıyla) ve 2 dakikalık konuşma yapılır.
- **Aylık değerlendirme:** Ayın özeti (süre, ders, tekrar, hatırlama oranı, konuşma) ve "Ne işe yaradı / ne yaramadı / neyi değiştireceğim" alanları var. Ay sonunda ana ekranda hatırlatılır.
- **Cambly kelimeleri:** Ders notlarını yapıştır ("kelime = anlam" ya da yalnızca kelime), hepsi tek dokunuşla desteye eklenir.

**Yeni dil ana ekranı:** En üstte **Bugünkü planın** var: 1) Kelime tekrarı, 2) Günün dersi, 3) Konuşma. Sıradaki adım beyaz görünür. Altında kelime istatistikleri (destede, yerleşen, bugün, 30 günlük hatırlama oranı), öğrenme planı, **Araçlar** ızgarası, seviyeler (çıkış görevleriyle) ve ayarlar yer alır. Bugün ekranındaki kart da bu 3 adımın ilerlemesini gösterir.

Bu sürümde **yeni APK'yı bir kez kurman gerekir** (mikrofon izni). İlk kayıtta mikrofon iznine "İzin ver" de.

## Sürüm 2.6: Daha kullanışlı arayüz ve pomodoro süresi

- **Pomodoro süresi simgenin altında:** Sayaç çalışırken alt çubuktaki **Çalışma** simgesinin altında kalan süre (ör. `24:13`) ve ince bir ilerleme çizgisi görünür. Molada yeşile döner, duraklatınca ‖ simgesi çıkar. Çalışma alt çubukta yoksa sayaç çalıştığı sürece oraya kendiliğinden gelir. Bilgisayarda sol menüdeki Çalışma satırında, menü ızgarasında ve tarayıcı sekmesinin / pencerenin başlığında da süre yazar.
- **Bildirim çubuğunda sayaç (telefon):** Pomodoro çalışırken bildirim çubuğunda kalıcı, sessiz bir bildirim durur: "Çalışma · Bitiş 14:25 · 18 dk kaldı". Duraklatınca ya da sıfırlayınca kalkar. Ayarı telefonda "Çalışan pomodoro" bildirim kanalından değiştirilebilir.
- **Hızlı ekle (+) düğmesi:** Her ekranın sağ üstünde. Tek dokunuşla görev, günlük iş, rutin, haftalık program etkinliği ekler; pomodoroyu başlatır / duraklatır; yemek ve para takibine götürür.
- **Menüde arama:** "Tüm bölümler" penceresinde arama kutusu var; "pomodoro", "kalori", "bütçe" gibi sözcüklerle de bölüm bulunur.
- **Geri düğmesi:** Menüden açılan sayfalarda başlığın solunda Bugün'e dönen geri oku var.

Bu sürümde yeni APK'yı bir kez kurman gerekir (yeni bildirim kanalı için).

## Sürüm 2.5: Almanca, seviye seçme, yeni ayarlar

- **Almanca dersleri:** İngilizcedeki yapının aynısı: A1'den C2'ye 6 seviye, her seviyede 40 metin (yaklaşık 2.700 kelime). Hikâye aynı ama Almanya'ya uyarlandı: Deniz dil kursu için Berlin'e, yüksek lisans için Aachen'a gidiyor.
  - İsimler kartlarda artikeliyle görünür (ör. "das Haus").
  - Metinde çekimli bir kelimeye dokununca kökü de gösterilir (ör. "ging → gehen").
  - Ayrılabilir fiiller ve kalıplar ("aufstehen", "es gibt" gibi) her dersin kelime listesinin altında ayrıca açıklanır.
  - Menüde **Almanca** bölümü var. Rutinler ekranında **Günlük Almanca görevi** düğmesiyle zincire eklenir.
- **Seviye seçme:** İngilizce ve Almancada ilk açılışta "Hangi seviyeden başlamak istersin?" sorusu gelir. Sonra istediğin zaman **Seviye seç** düğmesiyle örneğin B1'in 1. dersine geçebilirsin. Bitirdiğin dersler ve kelime kartların silinmez; atladığın dersler "Dersler" listesinde okunabilir kalır.
- **Ayarlar bölümlere ayrıldı:** Profil ekranında artık uzun bir liste yerine bölümler var: Tema ve görünüm, Ana ekran, Bölümler, Telefon takvimi, Bildirimler ve zil, Hesap ve veriler. Birine dokununca kendi sayfası açılır.
- **Bugün ekranı:** "Tüm bölümler" kartı kaldırıldı; bölümlere sağ alttaki **Menü**'den ulaşılıyor.

Almanca kaynakları `de/content` klasöründe:
- `A1.txt` … `C2.txt`: metinler
- `dict.txt`: anlamlar ("haus = das Haus | ev" biçiminde)
- `forms.txt`: düzensiz biçimler ("ging > gehen")
- `names.txt`: özel adlar

Değişiklikten sonra `node de/build.js --write src/german/data.js` komutu uygulama verisini yeniden üretir. `src/screens/English.js` ve `src/english/logic.js` artık sadece yönlendirme dosyası; ortak ekran `src/screens/Language.js`, ortak mantık `src/lang` klasöründe.

## Sürüm 2.4: İngilizce kelime dersleri

Menüde yeni bir **İngilizce** bölümü var. Her gün bir ders açılır: A1, A2, B1, B2, C1 ve C2 olmak üzere 6 seviye var, her seviyede 40 metin (toplam 240 ders, yaklaşık 2.600 kelime).

- **Bağlantılı konular:** Metinler, mühendislik öğrencisi Deniz'in hikâyesini anlatır. A1'de üniversite ve aile var. A2'de Londra'da dil kursu, B1'de staj ve proje, B2'de mezuniyet ve yurt dışında yüksek lisans. C1'de araştırma ve girişim, C2'de mühendislik etiği ve olgunluk yılları anlatılır.
- **Seviye seviye kelime:** Her metin yalnızca önceki derslerde öğrenilen kelimeleri ve o günün yeni kelimelerini kullanır. Bu kural 240 metnin tamamında otomatik olarak denetlendi.
- **Ders akışı:**
  1. Metindeki yeni kelimeler, anlamlarıyla birlikte
  2. Metin: bir kelimeye dokununca anlamı altında açılır, yeni kelimeler altı çizili görünür; metni sesli de dinleyebilirsin
  3. Kelime kartları (dokunarak çevrilir)
  4. Kısa sınav: 4 seçenekli; yanlış cevaplanan soru sona eklenir
- **Tekrar:** Bitirdiğin kelimeler 1, 2, 4, 8, 16 ve 32 gün arayla tekrar kartı olarak geri gelir. Bildiğin kelime daha seyrek, bilemediğin kelime daha sık gelir.
- **Kelime defteri:** Öğrendiğin tüm kelimeleri seviyeye göre listeler, arama yapmanı sağlar.
- **Aç / kapat düğmesi:** İngilizce ekranında ve **Rutinler** ekranının üstünde **Günlük İngilizce görevi** düğmesi var.
  - Açınca rutinlerine "İngilizce: günün dersi" eklenir ve dersi bitirdiğin gün zincir kendiliğinden işaretlenir.
  - Kapatınca rutin kalkar ama zincirin saklanır; yeniden açınca geri gelir.
  - İstersen bir hatırlatma saati de koyabilirsin.
- Bölümü tamamen gizlemek için Ayarlar'da **Bölümleri aç / kapat**'ı kullan. Ana ekran kartı için de **Ana ekranda görünenler**'deki "Günün İngilizce dersi" ayarı var.

Sesli okuma için `expo-speech` paketi eklendi; GitHub derlemesi onu kendiliğinden kurar. Bu sürümde yeni APK'yı bir kez kurman gerekir.

Metinleri ve sözlüğü değiştirmek istersen kaynaklar `eng/content` klasöründe:
- `A1.txt` … `C2.txt`: metinler
- `dict.txt`: Türkçe anlamlar
- `names.txt`: özel adlar

Değişiklikten sonra `node eng/build.js --write src/english/data.js` komutu uygulama verisini yeniden üretir.

## Sürüm 2.3'te neler var

- **Yeni konsept "Nişan – hedefe odaklan":** gece mavisi/petrol yeşili, altın ve mercan renkler; ana sayfada hedef halkalı
  karşılama alanı (selamlama, bugünkü ilerleme, çalışma süresi, öndeki hedef), hızlı işlem düğmeleri, her bölümün kendi rengi,
  yüzen alt menü. Üst sağdaki güneş/ay düğmesiyle tek dokunuşta açık–koyu mod.
- **Açık (pastel) renk paletleri:** Pudra, Lavanta, Nane, Gökyüzü, Şeftali, Limon.
- **Ekip görevleri:** ekipte herkes birbirine görev verebilir (öğretmen–öğrencide yalnızca öğretmen); yeni görev panosu
  ve ana sayfada "Grup görevleri". Yeni uygulama simgesi: yay ve ok.

## Sürüm 2.2'de neler var

- **Yeni sade arayüz:** telefonda alt menü çubuğu (Bugün, Görevler, Hedefler, Çalışma, Menü), bilgisayarda sol menü.
  Tik kutularının hepsi açma–kapama düğmesi (switch) oldu.
- **Günün ayeti ve hadisi:** ana sayfanın en üstünde; karıştır düğmesiyle yenisi gelir.
- **Hedefler:** haftalık, aylık, yıllık hedefler; her hedef bir pil gibi dolar. Saat hedefleri pomodoro ile
  otomatik sayılır (örn. “C1 İngilizce, yıllık 800 saat”: Çalışma'da “C1 İngilizce”yi seçip çalıştıkça pil dolar).
- **Gruplar:** Grup çalışması, Öğretmen–öğrenci ve yeni **Ekip–lider**. Görevler ve Çalışma sayfalarında
  “Birlikte çalış” kartından rolünü seçersin. Atanan görevler bildirim olarak gider ve takvime işlenir;
  ekipte herkes birbirinin bugünkü/haftalık çalışma saatini ve şu an çalışıp çalışmadığını görür.
- **Temalar:** Sade, Klasik, Yumuşak, Okyanus, Orman, Gece mavisi; her birinin içinde 8 renk paleti.
- **Bölümleri aç / kapat:** Ayarlar'da kullanmadığın bölümü (örn. Yemek takibi) kapatabilirsin.

Bu sürüm için Firebase kurallarını değiştirmen gerekmez.

## Anlık bildirim (gruplar için, isteğe bağlı)

Öğretmen ya da ekip lideri görev atadığında ya da grupta birlikte çalışma başladığında, uygulama kapalıyken de
anında bildirim gelmesi için:

1. https://expo.dev adresinde ücretsiz hesap aç.
2. **Projects → Create a project**: ad `planlayici`. Açılan sayfadaki **Project ID**'yi kopyala.
3. GitHub'da `push.json` dosyasını düzenle: `projectId` ve `owner` (Expo kullanıcı adın) değerlerini yaz.
4. Firebase → Proje ayarları → **Uygulama ekle → Android** → paket adı `com.planlayici.mobil` →
   **Uygulamayı kaydet** → `google-services.json` dosyasını indir → GitHub'da deponun ana klasörüne yükle.
5. Firebase → Proje ayarları → **Hizmet hesapları → Yeni özel anahtar oluştur** → bir JSON dosyası iner.
   **Bu dosya gizlidir, GitHub'a yükleme.**
6. expo.dev → `planlayici` projesi → **Credentials → Android** → uygulama kimliği `com.planlayici.mobil` →
   **FCM V1 service account key** → 5. adımdaki dosyayı yükle.
7. Yeni APK derlenince kur. Profil → "Anlık bildirim" kartında **Kurulu** yazmalı.

Kurulmazsa da her şey çalışır; grup bildirimleri yalnızca uygulama açıkken gelir.

## Telefon takvimi

- Telefon takvimindeki etkinlikler (ve hatırlatıcıları) **Görevler → Telefon Takvimi** altına gelir,
  bilgisayarda da görünür. Takvim uygulamasında değiştirince burada da güncellenir.
- Görevlerin son günleri ve haftalık program telefonda **Planlayıcı** adlı ayrı bir takvime yazılır.
- Profil → Telefon takvimi kartından hangi takvimlerin alınacağını ve yönleri seçebilirsin.

## Bildirimler

- Göreve, rutine ya da haftalık programa saat eklediğinde telefon önümüzdeki 14 günün hatırlatmalarını kurar.
  Uygulama kapalıyken de gelir. Pomodoro bitince de bildirim gelir.
- Bilgisayardan eklediğin yeni hatırlatmalar, telefonda uygulamayı bir kez açtığında kurulur.
- Samsung'da gecikirse: Ayarlar → Uygulamalar → Planlayıcı → Pil → **Kısıtlanmamış**.

## Ders ambarı

PDF'ler eklendiği cihazda saklanır (telefona eklenen telefonda açılır). Her iki yerde de açmak
istediklerini Google Drive bağlantısı olarak ekle.

## Bir şey bozulursa

Actions sekmesinde kırmızı çarpılı işe tıkla, hatalı adımın son satırlarının ekran görüntüsünü al
ve Claude'a gönder.

## Geliştirme (isteğe bağlı)

```
npm install --legacy-peer-deps
npx expo start
```

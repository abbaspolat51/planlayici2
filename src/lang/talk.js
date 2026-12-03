// Konuşma görevleri: günün soruları, öz-değerlendirme listesi, seviye sonu görevleri. Yalnızca veri.

// [Türkçe, İngilizce, Almanca, en düşük seviye]
export const TALK_QS = [
  ['Dün ne yaptın? 1 dakika anlat.', 'What did you do yesterday? Talk for one minute.', 'Was hast du gestern gemacht? Erzähl eine Minute lang.', 'A1'],
  ['Kendini tanıt: adın, yaşın, nerede yaşadığın, ne yaptığın.', 'Introduce yourself: your name, age, where you live and what you do.', 'Stell dich vor: Name, Alter, Wohnort und was du machst.', 'A1'],
  ['Ailen hakkında konuş.', 'Talk about your family.', 'Erzähl von deiner Familie.', 'A1'],
  ['Evini ya da odanı anlat.', 'Describe your home or your room.', 'Beschreib deine Wohnung oder dein Zimmer.', 'A1'],
  ['Sıradan bir gününü baştan sona anlat.', 'Describe a normal day from morning to night.', 'Beschreib einen normalen Tag von morgens bis abends.', 'A1'],
  ['En sevdiğin yemek ne? Nasıl yapılır?', 'What is your favourite food? How do you make it?', 'Was ist dein Lieblingsessen? Wie macht man es?', 'A1'],
  ['Hafta sonu ne yapmayı planlıyorsun?', 'What are your plans for the weekend?', 'Was hast du am Wochenende vor?', 'A2'],
  ['Son gittiğin bir yolculuğu anlat.', 'Tell me about the last trip you took.', 'Erzähl von deiner letzten Reise.', 'A2'],
  ['Yaşadığın şehrin iyi ve kötü yanları neler?', 'What are the good and bad things about your city?', 'Was ist gut und was ist schlecht an deiner Stadt?', 'A2'],
  ['En iyi arkadaşını anlat. Nasıl tanıştınız?', 'Describe your best friend. How did you meet?', 'Beschreib deinen besten Freund oder deine beste Freundin. Wie habt ihr euch kennengelernt?', 'A2'],
  ['Çocukken neyi çok severdin?', 'What did you love doing as a child?', 'Was hast du als Kind sehr gern gemacht?', 'A2'],
  ['Bu hafta seni zorlayan bir şey oldu mu? Nasıl çözdün?', 'Did anything difficult happen this week? How did you deal with it?', 'Gab es diese Woche etwas Schwieriges? Wie bist du damit umgegangen?', 'B1'],
  ['Okuduğun ya da izlediğin son kitabı / filmi anlat ve öner.', 'Describe the last book or film you enjoyed and recommend it.', 'Erzähl von dem letzten Buch oder Film, der dir gefallen hat, und empfiehl ihn.', 'B1'],
  ['Beş yıl sonra kendini nerede görüyorsun?', 'Where do you see yourself in five years?', 'Wo siehst du dich in fünf Jahren?', 'B1'],
  ['Bir dil öğrenmenin en zor yanı ne sence?', 'In your opinion, what is the hardest part of learning a language?', 'Was ist deiner Meinung nach das Schwierigste beim Sprachenlernen?', 'B1'],
  ['Teknoloji hayatını nasıl değiştirdi?', 'How has technology changed your life?', 'Wie hat die Technik dein Leben verändert?', 'B1'],
  ['Üniversitede / işte bir projeyi anlat: ne yaptın, ne öğrendin?', 'Describe a project at university or work: what did you do and learn?', 'Beschreib ein Projekt an der Uni oder bei der Arbeit: Was hast du gemacht und gelernt?', 'B1'],
  ['Sosyal medyanın artıları ve eksileri neler?', 'What are the pros and cons of social media?', 'Was sind die Vor- und Nachteile von sozialen Medien?', 'B2'],
  ['Uzaktan çalışma mı ofiste çalışma mı? Gerekçelerinle savun.', 'Remote work or office work? Defend your choice with reasons.', 'Homeoffice oder Büro? Begründe deine Meinung.', 'B2'],
  ['Ülkendeki eğitim sisteminde neyi değiştirirdin?', 'What would you change about the education system in your country?', 'Was würdest du am Bildungssystem in deinem Land ändern?', 'B2'],
  ['Verdiğin zor bir kararı ve sonucunu anlat.', 'Talk about a difficult decision you made and its result.', 'Erzähl von einer schwierigen Entscheidung und ihren Folgen.', 'B2'],
  ['Yapay zekâ mühendisliği nasıl etkileyecek?', 'How will artificial intelligence affect engineering?', 'Wie wird künstliche Intelligenz das Ingenieurwesen verändern?', 'C1'],
  ['Bir mühendisin topluma karşı sorumlulukları nelerdir?', 'What responsibilities does an engineer have towards society?', 'Welche Verantwortung hat ein Ingenieur gegenüber der Gesellschaft?', 'C1'],
  ['Başarıyı nasıl tanımlarsın? Zamanla değişti mi?', 'How do you define success? Has it changed over time?', 'Wie definierst du Erfolg? Hat sich das mit der Zeit geändert?', 'C1'],
  ['İklim değişikliğine karşı bireyler mi devletler mi daha çok sorumlu?', 'Are individuals or governments more responsible for fighting climate change?', 'Sind eher Einzelne oder Staaten für den Klimaschutz verantwortlich?', 'C1'],
];

// Konuşmadan sonra öz-değerlendirme (otomatik dilbilgisi düzeltmesi olmadığı için)
export const SELF_CHECK = [
  'Geçmiş zamanı doğru kullandım',
  'Fiilleri özneye göre doğru çekimledim',
  'Cümleleri bağlaçlarla birbirine bağladım (and, but, because… / und, aber, weil…)',
  'Bu hafta öğrendiğim en az 2 yeni kelimeyi kullandım',
  'Uzun duraksamadan konuşmaya devam ettim',
  'Telaffuzum anlaşılırdı (kaydı dinleyince)',
  'Türkçe kelimeye kaçmadım',
];

// Seviye sonu çıkış görevi: e-posta konusu ve konuşma konusu
export const EXIT_TASKS = {
  A1: ['Yeni tanıştığın bir arkadaşa kendini, aileni ve şehrini anlatan kısa bir e-posta yaz.', 'Günlük rutinini ve hafta sonu sevdiğin şeyleri anlat.'],
  A2: ['Bir arkadaşına son tatilini anlatan bir e-posta yaz: nereye gittin, ne yaptın, nasıldı?', 'Yaşadığın şehri bir turiste tanıt: nereleri görmeli, ne yemeli?'],
  B1: ['Staj yaptığın şirkete teşekkür e-postası yaz: neler öğrendin, neyi sevdin?', 'Seni etkileyen bir deneyimi anlat ve senden neyi değiştirdiğini açıkla.'],
  B2: ['Bir yüksek lisans programına motivasyon e-postası yaz: neden bu program, neden sen?', 'Uzaktan eğitimin artılarını ve eksilerini tartış, kendi görüşünü savun.'],
  C1: ['Bir proje ekibine, yaşanan bir gecikmeyi açıklayan ve çözüm öneren resmî bir e-posta yaz.', 'Mühendislikte etik bir ikilemi anlat ve hangi tarafı neden seçtiğini savun.'],
  C2: ['Bir konferansa konuşmacı olarak katılma teklifini kabul eden, konunu kısaca özetleyen bir e-posta yaz.', 'Teknolojinin gelecek 20 yılda toplumu nasıl değiştireceğine dair kapsamlı bir görüş sun.'],
};
export const EXIT_WORDS = 150;
export const EXIT_SECONDS = 120;

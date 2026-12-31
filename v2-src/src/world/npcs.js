import { makeAvatar, animate } from '../core/avatar.js';
import { W } from './world.js';
import { BAND } from './interiors.js';
import { BUILDINGS, VENUES, GENRE_NAMES } from '../data/genres.js';
import { LIB } from '../services/library.js';

// Mekânların ve sokağın insanları. Yapay zekâ sohbeti Supabase'deki npc-chat fonksiyonu üzerinden.
// [ad, kim, konuşma tarzı, davranış] davranış: sit (oturur), walk (dolaşır), stand (ayakta), dance
const PEOPLE = {
  hiphop: [['Deniz', 'Beatmaker, gece işçi gündüz MC', 'samimi, argo kullanan'], ['Selin', 'Breakdans eğitmeni', 'enerjik, şakacı', 'dance'], ['Emre', 'Grafiti sanatçısı, garajın duvarlarını o boyadı', 'rahat, sanatçı ruhlu']],
  neon: [['Kaan', 'Hafta sonu DJ, mühendis', 'kısa ve net'], ['Mira', 'Işık tasarımcısı', 'hayalperest', 'dance'], ['Leo', 'Brezilyalı turist', 'Türkçesi bozuk, neşeli'], ['Defne', 'Kulübün barmeni, herkesin sırrını bilir', 'zeki, iğneleyici ama sıcak', 'stand', [-7, 3.8]]],
  anadolu: [['Hasan Usta', 'Saz ustası, 58 yaşında, Sivaslı', 'babacan, deyimlerle konuşan'], ['Elif', 'Halk bilimi öğrencisi', 'meraklı, kibar'], ['Fadime Ana', 'Avluda gözleme ve çay yapan, Sivaslı', 'anaç, herkese yemek ikram eden', 'stand', [7, -1]]],
  istanbul: [['Bora', 'Barın sahibi, eski davulcu', 'alaycı ama iyi kalpli'], ['Ece', 'Grubunda vokal, kafe çalışanı', 'neşeli, çabuk konuşan'], ['Cem', 'Ece\'nin grubunda bas gitarist', 'sakin, kuru espriler yapan']],
  rock: [['Metin', 'Plak koleksiyoncusu, 45 yaşında', 'az konuşan, bilgili'], ['Zeynep', 'Metal grubunda gitarist', 'sert görünümlü, sıcak'], ['Barış', 'Zeynep\'in grubunun davulcusu', 'az konuşan, lafı kısa, ritim delisi']],
  plak: [['Ayşe', 'Plak & Kahve\'nin sahibi', 'sakin, şiirsel'], ['Can', 'Şarkı yazarı, üniversite öğrencisi', 'utangaç, içten'], ['Nazlı', 'İllüstratör, plak kapakları çiziyor', 'renkli, hayalperest, biraz dalgın']],
  caz: [['Nevzat', 'Emekli piyanist', 'kibar, nostaljik'], ['Lale', 'Caz şarkıcısı', 'zarif, esprili'], ['Selim', 'Genç saksafoncu, Nevzat\'ın öğrencisi', 'hevesli, saygılı, biraz telaşlı']],
  street: [
    ['Simitçi Rıza', 'Sokağın köşesinde 30 yıldır simit satan amca', 'babacan, mahalle ağzıyla konuşan, herkesi tanıyan', 'stand', [-8, 3.2]],
    ['Melis', 'Fotoğrafçı, sokağın gece ışıklarını çekiyor', 'sakin, gözlemci, estetik meraklısı', 'walk'],
    ['Tuna', 'Kaykaycı lise son öğrencisi, Spotify listesiyle övünür', 'hızlı konuşan, genç argosu', 'walk'],
    ['Nermin Teyze', 'Emekli edebiyat öğretmeni, her akşam bankta oturur', 'nazik, eski İstanbul anılarıyla konuşan', 'sit'],
    ['Kerem', 'Sokak müzisyeni, parkta gitar çalar', 'romantik, şarkılarla konuşan', 'stand', [6, 11.3]],
    ['Yasemin', 'Kafede laptopla çalışan yazılımcı', 'esprili, teknoloji meraklısı', 'sit'],
    ['Okan', 'Kurye, molada', 'yorgun ama güler yüzlü, futbol sever', 'walk'],
    ['Derya', 'Sokağın etkinliklerini düzenleyen gönüllü', 'organizatör, coşkulu, herkesi etkinliğe çağıran', 'walk'],
    ['Zehra', 'Sokağın çiçekçisi', 'neşeli, çiçek dilinden konuşan', 'stand', [20, 2.6]],
    ['Mert', 'Köpeği Pamuk\'u gezdiren veteriner', 'hayvansever, rahat', 'walk'],
    ['Aylin', 'Melis\'in kız kardeşi, konservatuvar öğrencisi', 'heyecanlı, klasik müzik sever', 'sit'],
    ['Hakan', 'Gece taksicisi, molada', 'muhabbetçi, eski İstanbul şarkılarını seven', 'stand', [-30, 2.4]],
  ],
  arena: [['Burak', 'Stadyum güvenlik görevlisi, aslında rock hayranı', 'resmî başlar, sonra açılır', 'stand', [6, 14]], ['Aslı', 'Konser fotoğrafçısı', 'heyecanlı, sahne arkası hikâyeleri anlatan', 'dance'], ['Umut', 'İlk konserine gelmiş üniversiteli', 'çok heyecanlı, sorular soran', 'sit'], ['Kaya', 'Arena\'nın yerleşik DJ\'i', 'kendinden emin, rekabetçi', 'dance']],
  concert: [['Gizem', 'Festival müdavimi, çadırda kalıyor', 'özgür ruhlu, doğa sever', 'sit'], ['Ali Abi', 'Mısırcı, festival emektarı', 'şakacı, pazarlıkçı', 'stand', [-17, 6]], ['Ozan', 'Sahne teknisyeni', 'teknik detay meraklısı, pratik', 'dance'], ['Su', 'Gizem\'in festival arkadaşı, ukulele çalıyor', 'tatlı, sakin', 'sit']],
  cinema: [['Sinan', 'Sinemanın projeksiyoncusu, film kurdu', 'film repliklerini seven, tutkulu', 'stand', [2.5, 14.5]], ['Pelin', 'Film eleştirmeni olmak isteyen öğrenci', 'analitik, tartışmayı seven', 'sit'], ['Kadir Abi', 'Patlamış mısırcı, Ali Abi\'nin kardeşi', 'tatlı dilli, rekabetçi', 'stand', [-13.8, 14]]],
};
// İlişkiler: [A, B, A'nın gözünden B, B'nin gözünden A, aralarındaki kısa konuşmalar [A der, B der]]
const RELS = [
  ['Hasan Usta', 'Fadime Ana', 'eşin, 35 yıllık', 'eşin Hasan, 35 yıllık', [['Hanım, bir çay daha olur mu?', 'Olur Hasan, ama sazı akort et önce!'], ['Bu türküyü sana yazmıştım, hatırlar mısın?', 'Hatırlamaz olur muyum, gençtik…']]],
  ['Hasan Usta', 'Elif', 'çırağın, saz öğrettiğin öğrenci', 'saz hocan, usta', [['Elif kızım, bağlamayı dik tut.', 'Tamam ustam, bir daha deneyeyim.']]],
  ['Bora', 'Ece', 'barında çalışan, kızın gibi gördüğün kişi', 'patronun ama baba gibi', [['Ece, sahne yine senin akşam!', 'Bora abi zam yapmazsan söylemem 😄']]],
  ['Ece', 'Cem', 'grubundaki basçı, sürekli tartıştığın', 'grubundaki vokalist, tartıştığın', [['Cem, nakaratı hızlı çalıyorsun!', 'Ben değil, sen yavaş söylüyorsun.']]],
  ['Kerem', 'Ece', 'gizlice âşık olduğun kız', 'parkta gitar çalan, sana hep bakan çocuk', []],
  ['Deniz', 'Selin', 'ekip arkadaşın, beat konusunda kapıştığın', 'ekip arkadaşın, beat konusunda kapıştığın', [['Bu beat\'e dans edemezsin bence.', 'İzle de gör Deniz!']]],
  ['Deniz', 'Emre', 'kuzenin', 'kuzenin', [['Duvardaki yeni çizim efsane olmuş kuzen.', 'Senin yeni beat\'ine yaptım onu.']]],
  ['Kaan', 'Mira', 'eski sevgilin, şimdi iyi arkadaşın', 'eski sevgilin, şimdi iyi arkadaşın', [['Işıkları biraz mora çeker misin?', 'Her zamanki gibi mor, değil mi Kaan?']]],
  ['Kaan', 'Kaya', 'Arena\'daki DJ rakibin', 'Neon\'daki DJ rakibin', []],
  ['Defne', 'Leo', 'her akşam aynı kokteyli isteyen turist', 'çok iyi barmen arkadaşın', [['Yine mi aynısından Leo?', 'Sim! Aynısı, por favor!']]],
  ['Metin', 'Ayşe', 'eski sevgilin, hâlâ plak alıp verdiğin', 'eski sevgilin, plak koleksiyoncusu', []],
  ['Zeynep', 'Barış', 'grubunun davulcusu', 'grubunun gitaristi', [['Prova saat kaçtaydı?', 'Sekiz. Geç kalma.']]],
  ['Can', 'Nazlı', 'kapak çizen, sana yakın arkadaş', 'gizlice hoşlandığın şarkı yazarı', [['Yeni şarkıma kapak çizer misin?', 'Ç-çizerim tabii, ne zaman istersen!']]],
  ['Nevzat', 'Selim', 'öğrencin, genç saksafoncu', 'hocan', [['Selim, nefesini acele etme.', 'Haklısınız hocam, sakin olacağım.']]],
  ['Nevzat', 'Nermin Teyze', 'gençlikte dans ettiğin eski dost', 'gençlikte dans ettiğin eski dost', []],
  ['Simitçi Rıza', 'Nermin Teyze', '30 yıllık komşun', '30 yıllık komşun', [['Nermin Hanım, sıcak simit var!', 'Sağ ol Rıza, bir de çay olsa…']]],
  ['Tuna', 'Okan', 'abin', 'küçük kardeşin', [['Abi, bana da bir sipariş götür!', 'Git ders çalış Tuna!']]],
  ['Melis', 'Aylin', 'kız kardeşin', 'ablan', [['Aylin, gel şu ışıkta bir fotoğrafını çekeyim.', 'Yine mi abla?']]],
  ['Yasemin', 'Tuna', 'kod öğrettiğin genç', 'sana kod öğreten abla', [['Tuna, ödevin bitti mi?', 'Yarın bakarız ya…']]],
  ['Derya', 'Zehra', 'etkinliklerine çiçek veren arkadaşın', 'etkinlikleri düzenleyen arkadaşın', [['Zehra, Cuma\'ya çiçek lazım!', 'Ayçiçeği getiririm, söz.']]],
  ['Burak', 'Umut', 'ilk konserine gelen, sürekli soru soran çocuk', 'yardımsever güvenlik abi', [['Abi, sahne arkasına girebilir miyim?', 'Yok kardeşim, ama ön sıra senin.']]],
  ['Ali Abi', 'Kadir Abi', 'kardeşin, sinemada mısır satan rakibin', 'abin, konserde mısır satan rakibin', []],
  ['Gizem', 'Su', 'festival arkadaşın', 'festival arkadaşın', [['Su, o şarkıyı ukuleleyle çalsana.', 'Sen söylersen çalarım!']]],
  ['Sinan', 'Pelin', 'film öğrettiğin öğrenci', 'film hocan sayılır', [['Bu sahnedeki ışığa dikkat et Pelin.', 'Not aldım hocam!']]],
  ['Mert', 'Zehra', 'köpeğin Pamuk\'un en sevdiği çiçekçi', 'Pamuk\'un sahibi', []],
];
/* ---------- günlük hayat: İstanbul saatine göre nerede oldukları (saat 24'ü geçen aralıklar gece yarısından sonrasını kapsar) ---------- */
const SCHED = {
  'Kerem': [[9, 17, 'street', 'stand', [6, 11.3]], [17, 26, 'istanbul', 'sit']],
  'Nermin Teyze': [[8, 19, 'street', 'sit'], [19, 23, 'caz', 'sit']],
  'Simitçi Rıza': [[6, 20, 'street', 'stand', [-8, 3.2]]],
  'Yasemin': [[9, 19, 'street', 'sit'], [19, 24, 'plak', 'sit']],
  'Tuna': [[14, 21, 'street', 'walk'], [21, 26, 'hiphop', 'dance']],
  'Melis': [[15, 26, 'street', 'walk']],
  'Aylin': [[10, 18, 'street', 'sit'], [18, 24, 'caz', 'sit']],
  'Hakan': [[20, 30, 'street', 'stand', [-30, 2.4]]],
  'Zehra': [[8, 20, 'street', 'stand', [20, 2.6]]],
  'Derya': [[11, 20, 'street', 'walk'], [20, 26, 'arena', 'dance']],
  'Ece': [[9, 17, 'plak', 'stand', [3, -2]], [17, 26, 'istanbul', 'sit']],
  'Leo': [[11, 18, 'street', 'walk'], [18, 28, 'neon', 'dance']],
  'Okan': [[11, 23, 'street', 'walk']],
  'Mert': [[7, 11, 'street', 'walk'], [17, 22, 'street', 'walk']],
  'Sinan': [[16, 26, 'cinema', 'stand', [2.5, 14.5]]], 'Pelin': [[18, 26, 'cinema', 'sit']],
  'Gizem': [[13, 27, 'concert', 'sit']], 'Su': [[13, 27, 'concert', 'sit']],
};
const istHour = () => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })); return d.getHours() + d.getMinutes() / 60; };
/* ---------- her gün değişen hayat ----------
   Rastgelelik günün tarihine ve kişinin adına bağlı: aynı gün tüm arkadaşlarda aynı, ertesi gün farklı.
   SCHED yalnızca alışkanlık: o saatte oraya gitme ihtimalini artırır, kesin değildir. */
const DAY0 = Date.UTC(2026, 11, 31); const day = () => Math.max(0, Math.floor((Date.now() + 3 * 3600e3 - DAY0) / 864e5));
const hash = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let a = hash(String(seed)); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const wpick = (r, items) => { const tot = items.reduce((a, x) => a + x[1], 0); let v = r() * tot; for (const x of items) if ((v -= x[1]) < 0) return x[0]; return items[0][0]; };
const VENUE_POOL = ['street', 'hiphop', 'neon', 'anadolu', 'istanbul', 'rock', 'plak', 'caz', 'arena', 'concert', 'cinema'];
const BLOCKS = [[7, 12], [12, 17], [17, 21], [21, 25], [25, 31]]; // sabah, öğle, akşam, gece, gece yarısından sonra
const MOODS = ['keyifli', 'yorgun', 'heyecanlı', 'dalgın', 'neşeli', 'biraz hüzünlü', 'sinirli ama çabuk yumuşayan', 'çok konuşkan', 'romantik', 'nostaljik'];
const HAPPEN = [
  ['bugün doğum günün, birinin hatırlamasını bekliyorsun', 'Bugün doğum günüm, kimse hatırlamadı galiba…'], ['sabah telefonunu düşürüp ekranını kırdın', 'Telefonun ekranı paramparça oldu ya!'],
  ['dün gece çok güzel bir konserdeydin, hâlâ etkisindesin', 'Dünkü konser hâlâ kulaklarımda!'], ['yeni bir şarkı keşfettin, herkese anlatmak istiyorsun', 'Öyle bir şarkı buldum ki, dinlemen lazım!'],
  ['ev arkadaşınla küçük bir tartışma yaşadın', 'Ev arkadaşım yine bulaşıkları yıkamadı…'], ['yıllardır görmediğin eski bir arkadaşınla karşılaştın', 'Bugün kimi gördüm bil bakalım!'],
  ['dün gece az uyudun, çok yorgunsun', 'Üç saat uyudum, ayakta duramıyorum.'], ['küçük bir yarışmada ödül kazandın', 'Bugün bir ödül kazandım, inanamıyorum!'],
  ['kedini veterinere götürdün, iyi haber aldın', 'Kedim iyiymiş, oh be!'], ['işten erken çıktın, keyfin yerinde', 'Bugün erken çıktım, keyfim yerinde.'],
  ['yağmurda ıslandın, biraz üşüyorsun', 'Sırılsıklam oldum az önce.'], ['annenle uzun bir telefon konuşması yaptın, duygusalsın', 'Annemle konuştum, burnumun direği sızladı.'],
  ['yarın önemli bir işin var, biraz gerginsin', 'Yarın büyük gün, heyecanlıyım.'], ['bugün yeni bir şey öğrenmeye başladın (dans, enstrüman ya da dil)', 'Bugün yeni bir şeye başladım!'],
];
const HOMEOF = {}; for (const [home, L] of Object.entries(PEOPLE)) for (const p of L) HOMEOF[p[0]] = home;
const friendsOf = (name) => RELS.flatMap(([a, b]) => (a === name ? [b] : b === name ? [a] : []));
const PLAN = new Map();
export function dayPlan(name) {
  const key = day() + '|' + name; if (PLAN.has(key)) return PLAN.get(key);
  const r = rng(key), home = HOMEOF[name], habit = SCHED[name] || [];
  const plan = { off: r() < 0.08, mood: MOODS[Math.floor(r() * MOODS.length)], happen: r() < 0.4 ? HAPPEN[Math.floor(r() * HAPPEN.length)] : null, blocks: [] };
  for (const [a, b] of BLOCKS) {
    const c = [[home, home === 'street' ? 3 : 4], ['away', a >= 25 ? 5 : 1.2], ['street', home === 'street' ? 0 : 1.6]];
    for (const [ha, hb, area] of habit) if (ha < b && hb > a) c.push([area, 4]); // alışkanlık
    for (const f of friendsOf(name)) c.push([HOMEOF[f], 0.9]); // arkadaşlarının mekânına uğrar
    c.push([VENUE_POOL[Math.floor(r() * VENUE_POOL.length)], 0.8]); // bazen hiç beklenmedik bir yere
    plan.blocks.push([a, b, wpick(r, c)]);
  }
  PLAN.set(key, plan); return plan;
}
function placeOf(name, home, kind, at) {
  const P = dayPlan(name); if (P.off) return null; const h = istHour(), hh = h < 7 ? h + 24 : h;
  const blk = P.blocks.find(([a, b]) => hh >= a && hh < b); const area = blk ? blk[2] : home; if (area === 'away') return null;
  if (area === home) return { area, kind, at };
  const hab = (SCHED[name] || []).find((x) => x[2] === area); if (hab) return { area, kind: hab[3] || kind, at: hab[4] };
  return { area, kind: area === 'street' ? (Math.random() < 0.5 ? 'walk' : 'sit') : ['sit', 'dance', 'sit'][hash(name + area) % 3], at: null };
}
/* ---------- hikâyeler: ilerleyip ilerlememesi ve sonu her seferinde farklı olabilir ---------- */
const STORIES = [
  { key: 'kerem-ece', rel: ['Kerem', 'Ece'], stages: [
    { Kerem: ['Ece için bir şarkı yazdın ama vermeye cesaret edemiyorsun.', 'Bu şarkıyı birine yazdım ama…'], Ece: ['Biri sana isimsiz bir şarkı sözü bıraktı, merak ediyorsun.', 'Bu sözleri kim yazdı acaba?'], Bora: ['Ece\'nin aklı bir havada, sebebini merak ediyorsun.', 'Ece bu aralar dalgın…'] },
    { Kerem: ['Şarkıyı sonunda Ece\'ye verdin, cevabını bekliyorsun.', 'Cevap gelmedi daha…'], Ece: ['Şarkının Kerem\'den geldiğini öğrendin, ne diyeceğini düşünüyorsun.', 'Kerem… hiç beklemezdim.'], Bora: ['Ece\'ye birinin şarkı yazdığını duydun, kim olduğunu araştırıyorsun.', 'Kimmiş bu şarkıcı çocuk?'] },
  ], ends: [
    { rel: ['sevgilin', 'sevgilin'], Kerem: ['Ece ile çıkmaya başladınız, çok mutlusun.', 'Ece\'yle akşam buluşuyoruz 😊'], Ece: ['Kerem ile çıkmaya başladınız.', 'Kerem nerede kaldı?'], Bora: ['Ece ile Kerem çıkıyor; Kerem\'i sınamak için ona zor sorular soruyorsun.', 'Kerem, gözüm üstünde!'] },
    { rel: ['iyi arkadaşın, aranızda biraz tuhaflık var', 'iyi arkadaşın, onu kırmamaya çalışıyorsun'], Kerem: ['Ece şarkıyı çok sevdi ama sadece arkadaş kalmak istedi; kırgınsın ama yeni bir şarkı yazıyorsun.', 'Yeni bir şarkı yazıyorum, hüzünlü bir şey.'], Ece: ['Kerem\'e nazikçe arkadaş kalalım dedin, biraz suçlu hissediyorsun.', 'Umarım Kerem iyidir…'], Bora: ['Ece\'nin Kerem\'i reddettiğini duydun, ikisine de üzülüyorsun.', 'Gençler ya, dert ettikleri şeye bak.'] },
  ] },
  { key: 'dj-duello', rel: ['Kaan', 'Kaya'], stages: [
    { Kaan: ['Arena\'da Kaya ile DJ düellosu var, hazırlanıyorsun.', 'Kaya\'yı tozu dumana katacağım.'], Kaya: ['Kaan ile DJ düellosu yapacaksın, kazanacağından eminsin.', 'Arena benim evim.'] },
    { Kaan: ['Düello yaklaşıyor, gizli bir remiks hazırladın.', 'Gizli remiks hazır.'], Kaya: ['Kaan\'ın gizli bir remiks hazırladığını duydun, tedirginsin.', 'Kaan bir şey mi hazırlıyor?'] },
  ], ends: [
    { rel: ['eski rakibin, şimdi ortak set yaptığın DJ', 'eski rakibin, şimdi ortak set yaptığın DJ'], Kaan: ['Düelloyu kıl payı kazandın; Kaya ile barıştınız, ortak set yapacaksınız.', 'Kaya\'yla ortak set, kim derdi!'], Kaya: ['Düelloyu kıl payı kaybettin ama Kaan\'la barıştınız.', 'Kaan iyi DJ, kabul.'] },
    { rel: ['seni yenen rakibin, rövanş istediğin', 'yendiğin rakibin'], Kaan: ['Düelloyu Kaya kazandı; rövanş için gece gündüz çalışıyorsun.', 'Rövanş geliyor, görürsünüz.'], Kaya: ['Düelloyu kazandın, havan yerinde; Kaan rövanş istiyor.', 'Kral geri döndü.'] },
  ] },
  { key: 'kapak', rel: ['Can', 'Nazlı'], stages: [
    { Nazlı: ['Can\'ın yeni şarkısına kapak çiziyorsun, içine gizlice küçük bir kalp koydun.', 'Kalbi fark eder mi acaba…'], Can: ['Nazlı yeni şarkına kapak çiziyor, sabırsızlanıyorsun.', 'Kapak ne zaman biter?'] },
    { Nazlı: ['Can kapaktaki kalbi fark etti mi diye endişelisin.', 'Fark etti mi, etmedi mi?'], Can: ['Kapakta gizli bir kalp fark ettin, kafan karışık.', 'Bu kalp tesadüf mü…'] },
  ], ends: [
    { rel: ['birlikte dinleti hazırladığın, hoşlandığın kişi', 'birlikte dinleti hazırladığın, hoşlandığın kişi'], Nazlı: ['Can ile birlikte bir dinleti hazırlıyorsunuz, aranız ısınıyor.', 'Dinletiye çok az kaldı!'], Can: ['Nazlı ile dinleti hazırlıyorsunuz; ona karşı bir şeyler hissediyorsun.', 'Nazlı\'yla prova vakti.'] },
    { rel: ['kalbi hiç fark etmeyen şarkı yazarı', 'kapağını çizen yakın arkadaşın'], Nazlı: ['Can kalbi hiç fark etmedi; gülüp geçiyorsun ama içten içe biraz üzgünsün.', 'Erkekler hiçbir şeyi fark etmiyor.'], Can: ['Kapak çok beğenildi, Nazlı\'ya teşekkür etmek istiyorsun; kalbi hiç fark etmedin.', 'Kapak harika oldu, değil mi?'] },
  ] },
];
// bugün hikâye hangi noktada? her gün belli ihtimalle ilerler; sonu da rastgele seçilir (herkeste aynı)
function storyState(st) { let k = 0; for (let d = 1; d <= day(); d++) if (k < st.stages.length && rng(st.key + '|' + d)() < 0.55) k++; return k < st.stages.length ? st.stages[k] : st.ends[Math.floor(rng(st.key + '|son')() * st.ends.length)]; }
const storyFor = (name) => { for (const st of STORIES) { const s = storyState(st); if (s[name]) return s[name]; } return null; };
const relOverride = (a, b) => { for (const st of STORIES) if (st.rel[0] === a && st.rel[1] === b) return storyState(st).rel; return null; };
const SAY_OF = (name) => { const P = dayPlan(name); const L = []; const s = storyFor(name); if (s) L.push(s[1]); if (P.happen) L.push(P.happen[1]); return L; };
const relsOf = (name) => RELS.flatMap(([a, b, ab, ba]) => { const o = relOverride(a, b); if (o) [ab, ba] = o; return a === name ? [`${b} (${ab})`] : b === name ? [`${a} (${ba})`] : []; });
const LOOKS = (k, area) => ({ hair: ['short', 'long', 'curly', 'bun', 'buzz', 'mohawk', 'none'][(k + area.length) % 7], hairColor: ['#1b1b1b', '#6b4423', '#d9b26a', '#3b2416', '#a0a0a0'][(k * 3 + area.length) % 5], beard: (k + area.length) % 3 === 0 ? 'full' : 'none', top: ['tee', 'jacket', 'shirt', 'hoodie'][k % 4], topColor: ['#e76f51', '#2a9d8f', '#6a4c93', '#f4a261', '#1d3557', '#e9c46a', '#8d99ae'][(k + area.length) % 7], pants: ['#264653', '#3d405b', '#1b1b1b', '#6b705c'][k % 4], skin: ['#eac09c', '#d6a179', '#f6d7c3', '#b57c55', '#8d5524'][(k * 2 + area.length) % 5], hat: ['none', 'none', 'cap', 'beanie', 'none', 'fedora'][(k + area.length) % 6], glasses: k % 4 === 1 ? 'round' : 'none' });
// sokakta dolaşma rotası: kaldırım boyunca gidip gelir
const ROUTE = (k) => { const z = k % 2 ? 1.2 : 7.4; return [[-62 + k * 9, z], [-20 + k * 7, z], [30 - k * 5, z + (k % 2 ? 2 : -2)], [60 - k * 4, z]]; };

/* ---------- kalıcı ilişki ve hafıza (cihazda) ---------- */
const MEM = (name) => { try { return JSON.parse(localStorage.getItem('ms.npc.' + name)) || { aff: 0, mem: [], hist: [], met: 0 }; } catch { return { aff: 0, mem: [], hist: [], met: 0 }; } };
const saveMem = (n) => { try { localStorage.setItem('ms.npc.' + n.name, JSON.stringify({ aff: n.aff, mem: n.mem.slice(-12), hist: n.hist.slice(-20), met: n.met })); } catch { } };
export const BOND = (aff) => (aff >= 40 ? ['Kanka', '💛💛💛'] : aff >= 18 ? ['Arkadaş', '💛💛'] : aff >= 5 ? ['Tanıdık', '💛'] : ['Yeni tanıştınız', '🤍']);

export const NPCS = { list: [] };
export function spawnNPCs(area) {
  NPCS.list = []; const ppl = [];
  for (const [home, L] of Object.entries(PEOPLE)) L.forEach(([name, role, style, kind = 'sit', at], k) => { const pl = placeOf(name, home, kind, at); if (pl && pl.area === area) ppl.push([name, role, style, pl.kind, pl.at, home, k]); });
  if (!ppl.length) return;
  const seats = W.seats.filter((s) => !s.taken).sort(() => Math.random() - 0.5);
  ppl.forEach(([name, role, style, kind = 'sit', at, home, hk], k) => {
    const av = makeAvatar(LOOKS(hk, home)); W.root.add(av);
    let mode = kind; const s = kind === 'sit' ? seats.shift() : null;
    if (kind === 'dance' && W.danceZone) { const z = W.danceZone; av.position.set(z.x1 + 1 + ((k * 2.3) % Math.max(1, z.x2 - z.x1 - 2)), 0, (z.z1 + z.z2) / 2 + (k % 2 ? 0.8 : -0.8)); av.rotation.y = Math.PI; }
    else if (s) { s.taken = name; av.position.set(s.x, s.y || 0, s.z); av.rotation.y = s.ry; }
    else if (kind === 'walk') { const r = ROUTE(k); av.position.set(r[0][0], 0, r[0][1]); }
    else { mode = kind === 'sit' || kind === 'dance' ? 'stand' : kind; const p = at || [-6 + k * 3, 4]; av.position.set(p[0], 0, p[1]); av.rotation.y = Math.PI; }
    const m = MEM(name); const n = { name, role, style, av, mode, area, route: kind === 'walk' ? ROUTE(k) : null, wp: 1, ...m, greetT: 0, seat: s || null };
    NPCS.list.push(n);
    W.inter({ get x() { return av.position.x; }, get z() { return av.position.z; }, r: 1.8, icon: '💬', label: name + ' ile konuş', act: 'npc', npc: n });
  });
  W.updaters.push((dt, t) => NPCS.list.forEach((n, k) => {
    let an = n.mode === 'dance' ? (BAND.playing ? 'dance' : 'idle') : n.mode === 'sit' ? 'sit' : n.talking ? 'talk' : 'idle';
    // ara sıra kalkıp başka bir koltuğa ya da noktaya geçer (her oyuncuda farklı olabilir, önemli değil)
    if ((n.mode === 'sit' || n.mode === 'stand') && !n.talking && t > (n.nextMove ??= t + 30 + Math.random() * 90)) {
      n.nextMove = t + 45 + Math.random() * 120; const p = n.av.position; const free = W.seats.filter((q) => !q.taken && Math.hypot(q.x - p.x, q.z - p.z) < 14);
      if (n.seat) { n.seat.taken = null; n.seat = null; }
      const q = free.length && Math.random() < 0.7 ? free[Math.floor(Math.random() * free.length)] : null; const B = W.bounds;
      n.goal = q ? { x: q.x + Math.sin(q.ry) * 0.6, z: q.z + Math.cos(q.ry) * 0.6, seat: q } : { x: Math.max(B.x1 + 1, Math.min(B.x2 - 1, p.x + (Math.random() - 0.5) * 10)), z: Math.max(B.z1 + 1, Math.min(B.z2 - 1, p.z + (Math.random() - 0.5) * 8)) };
      if (q) q.taken = n.name; p.y = 0; n.mode = 'goto';
    }
    if (n.mode === 'goto' && !n.talking) { const p = n.av.position, dx = n.goal.x - p.x, dz = n.goal.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { const q = n.goal.seat; if (q) { p.set(q.x, q.y || 0, q.z); n.av.rotation.y = q.ry; n.seat = q; n.mode = 'sit'; } else n.mode = 'stand'; }
      else { p.x += (dx / d) * 1.1 * dt; p.z += (dz / d) * 1.1 * dt; n.av.rotation.y = Math.atan2(dx, dz); an = 'walk'; } }
    if (n.mode === 'walk' && !n.talking && !n.pause) { const [tx, tz] = n.route[n.wp], p = n.av.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.4) { n.wp = (n.wp + 1) % n.route.length; n.pause = 2 + Math.random() * 4; setTimeout(() => (n.pause = 0), n.pause * 1000); }
      else { const sp = 1.25; p.x += (dx / d) * sp * dt; p.z += (dz / d) * sp * dt; n.av.rotation.y = Math.atan2(dx, dz); an = 'walk'; } }
    animate(n.av, an, t + k * 1.7, 1);
  }));
}

/* ---------- yanına gelince selam, ara sıra kendi kendine söz ---------- */
const HELLO = { 'Yeni tanıştınız': ['Merhaba! Yeni misin buralarda?', 'Selam, hoş geldin 👋', 'Aa, merhaba!'], 'Tanıdık': ['Yine sen! Selam {ad}.', 'Hoş geldin {ad}!', 'Selam {ad}, nasıl gidiyor?'], 'Arkadaş': ['{ad}! Seni bekliyordum.', 'Gel otur {ad}, anlatacaklarım var.', 'Selam {ad}, bugün ne dinliyoruz?'], 'Kanka': ['{ad}! Kankaa 🙌', 'Nihayet geldin {ad}!', 'Bak kim geldi, {ad}!'] };
const IDLE = ['Bu şarkı tam bu akşamlık…', 'Bugün sokak çok güzel.', 'Biri bir istek şarkı söylesin!', 'Bu akşam Arena\'da bir şey var mı?', 'Kahveyi tazelemem lazım.', 'Şu nakarata bayılıyorum.'];
export function npcTick(me, pos, now) {
  let nearest = null, nd = 1e9;
  for (const n of NPCS.list) { const d = Math.hypot(n.av.position.x - pos.x, n.av.position.z - pos.z); if (d < nd) { nd = d; nearest = n; } }
  if (nearest && nd < 3.6 && now > nearest.greetT && !nearest.talking) { const L = HELLO[BOND(nearest.aff)[0]]; nearest.bub = L[Math.floor(Math.random() * L.length)].replace('{ad}', me); nearest.bubT = now + 4500; nearest.greetT = now + 90000; }
  // iki tanıdık NPC aynı yerdeyse arada bir kendi aralarında konuşur
  if (now > (NPCS.talkT || 0)) { NPCS.talkT = now + 18000 + Math.random() * 14000; const by = Object.fromEntries(NPCS.list.map((n) => [n.name, n]));
    const pairs = RELS.filter(([a, b, , , L]) => L.length && by[a] && by[b] && !by[a].talking && !by[b].talking && Math.hypot(by[a].av.position.x - pos.x, by[a].av.position.z - pos.z) < 18);
    if (pairs.length) { const [a, b, , , L] = pairs[Math.floor(Math.random() * pairs.length)]; const [la, lb] = L[Math.floor(Math.random() * L.length)]; const A = by[a], B = by[b];
      A.bub = la; A.bubT = now + 4200; setTimeout(() => { B.bub = lb; B.bubT = performance.now() + 4200; }, 2600); } }
  if (Math.random() < 0.0025 && NPCS.list.length) { const n = NPCS.list[Math.floor(Math.random() * NPCS.list.length)]; if (!n.talking && !(n.bubT > now)) { const own = SAY_OF(n.name); n.bub = own.length && Math.random() < 0.6 ? own[Math.floor(Math.random() * own.length)] : IDLE[Math.floor(Math.random() * IDLE.length)]; n.bubT = now + 4000; } }
}

/* ---------- sohbet: bağlam + hafıza + şarkı önerisi ---------- */
const SB = 'https://zvjuvbvpxahzzevskivt.supabase.co/functions/v1/npc-chat', KEY = 'sb_publishable_rbA3uD-LSJAM9O8SE726zQ_n37gLu8A';
function topArtists(n = 6) { const c = {}; for (const t of LIB.tracks) for (const a of t.a.split(', ')) c[a] = (c[a] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]); }
export async function npcSay(n, text, ctx) {
  const b = BUILDINGS.find((x) => x.id === n.area) || VENUES.find((x) => x.id === n.area);
  const pool = b?.genres ? LIB.forGenres(b.genres) : LIB.tracks; const cand = pool.slice().sort(() => Math.random() - 0.5).slice(0, 12);
  const hr = new Date().getHours(); const tod = hr < 6 ? 'gece yarısından sonra' : hr < 12 ? 'sabah' : hr < 18 ? 'öğleden sonra' : hr < 22 ? 'akşam' : 'gece';
  const [bond] = BOND(n.aff);
  const system = `Sen bir rol yapma oyununda gerçek bir insanı canlandırıyorsun. Oyun "Müzik Sokağı": İstanbul'da her müzik türüne ait mekânların olduğu sıcak, samimi bir sokak. Arkadaşlar burada buluşup müzik dinliyor.
Adın ${n.name}. ${n.role}. Konuşma tarzın: ${n.style}. Şu an ${b?.name || 'Müzik Sokağı\'nda, kaldırımda'} bulunuyorsun${b?.genres ? '; burada ' + b.genres.map((g) => GENRE_NAMES[g]).join(', ') + ' çalınır' : ''}. Saat: ${tod}.
Şu an çalan: ${ctx.song || 'bir şey çalmıyor'}${ctx.by ? ' (' + ctx.by + ')' : ''}.
${relsOf(n.name).length ? 'Tanıdığın insanlar (yeri gelince bahset, dedikodu yapabilirsin): ' + relsOf(n.name).join('; ') + '.' : ''}
${(() => { const P = dayPlan(n.name), st = storyFor(n.name); return `Bugünkü ruh hâlin: ${P.mood}.` + (P.happen ? ` Bugün başına gelen: ${P.happen[0]}.` : '') + (st ? ` Hayatındaki son gelişme: ${st[0]}` : ''); })()}
Karşındaki: ${ctx.me}. Aranızdaki ilişki: ${bond} (${n.met || 0}. sohbetiniz).${n.mem.length ? ' Onun hakkında bildiklerin: ' + n.mem.join('; ') + '.' : ''}${LIB.tracks.length ? ' En çok dinlediği sanatçılar: ' + topArtists().join(', ') + '.' : ''}
${cand.length ? 'Ona şarkı önerirsen SADECE bu listeden seç (numarasını song alanına yaz): ' + cand.map((t, i) => `${i}) ${t.n} — ${t.a}`).join(' | ') : 'Şarkı önerme (song: -1).'}
Kurallar: Doğal, akıcı, günlük Türkçe; 1-3 kısa cümle. Söyleneni anla ve doğrudan, mantıklı cevap ver; önceki konuşmayı ve bildiklerini hatırla, yeri gelince kullan. Kendi hayatından, mekândan, sokaktaki insanlardan bahset; ara sıra soru sor. İlişki ilerledikçe daha samimi ol. Şarkı istenirse ya da yeri gelirse listeden öner ve neden sevdiğini söyle. Bilmediğini uydurma. Asla yapay zekâ olduğunu söyleme. En fazla 1 emoji.`;
  try {
    const r = await fetch(SB, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify({ system, history: n.hist.slice(-14), message: text }) });
    const j = await r.json(); if (!j.reply) throw 0;
    const song = Number.isInteger(j.song) && j.song >= 0 && cand[j.song] ? cand[j.song] : null;
    n.hist.push({ role: 'user', content: text }, { role: 'assistant', content: j.reply, song: song ? { id: song.id, n: song.n, a: song.a } : undefined });
    n.aff = Math.max(-20, Math.min(80, (n.aff || 0) + Math.max(-4, Math.min(4, (j.aff || 0) / 2)) + 1));
    if (j.remember && j.remember.length > 3 && !n.mem.includes(j.remember)) n.mem.push(j.remember.slice(0, 120));
    n.bub = j.reply.length > 70 ? j.reply.slice(0, 68) + '…' : j.reply; n.bubT = performance.now() + 6000; saveMem(n);
    return { reply: j.reply, song };
  } catch { return null; }
}
export function npcMet(n) { n.met = (n.met || 0) + 1; saveMem(n); }

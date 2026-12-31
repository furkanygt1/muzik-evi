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
function placeOf(name, home, kind, at) { const S = SCHED[name]; if (!S) return { area: home, kind, at }; const h = istHour(), hh = h + 24;
  for (const [a, b, area, k2, at2] of S) if ((h >= a && h < b) || (hh >= a && hh < b)) return { area, kind: k2 || kind, at: at2 }; return null; }
/* ---------- günler içinde ilerleyen hikâyeler (herkes için aynı gün sayacı) ---------- */
const DAY0 = Date.UTC(2026, 11, 31); const day = () => Math.max(0, Math.floor((Date.now() - DAY0) / 864e5));
const STORY = {
  'Kerem': ['Ece için bir şarkı yazdın ama vermeye cesaret edemiyorsun; sırrını kimseye söyleme, ama yakın hissedersen ima edebilirsin.', 'Dün akşam şarkıyı sonunda Ece\'ye verdin, cevabını bekliyorsun, çok heyecanlısın.', 'Ece ile çıkmaya başladınız, çok mutlusun.'],
  'Ece': ['Biri sana isimsiz bir şarkı sözü bıraktı, kimden olduğunu merak ediyorsun.', 'Şarkının Kerem\'den geldiğini öğrendin, çok tatlı buldun ama biraz nazlanıyorsun.', 'Kerem ile çıkmaya başladınız; Bora abi bile seviniyor.'],
  'Bora': ['Ece\'nin bu aralar aklı bir havada, sebebini merak ediyorsun.', 'Ece\'ye birinin şarkı yazdığını duydun, baba gibi kim olduğunu araştırıyorsun.', 'Ece ile Kerem çıkıyor; Kerem\'i sınamak için barda ona zor sorular soruyorsun.'],
  'Kaan': ['Cumartesi Arena\'da Kaya ile DJ düellosu var, hazırlanıyorsun.', 'Düello yaklaşıyor, gizli bir remiks hazırladın.', 'Düelloyu kıl payı kazandın; Kaya ile barıştınız, ortak set yapacaksınız.'],
  'Kaya': ['Neon\'daki Kaan ile Arena\'da DJ düellosu yapacaksın, kazanacağından eminsin.', 'Kaan\'ın gizli bir remiks hazırladığını duydun, biraz tedirginsin.', 'Düelloyu kıl payı kaybettin ama Kaan\'la barıştınız, ortak set yapacaksınız.'],
  'Nazlı': ['Can\'ın yeni şarkısına kapak çiziyorsun ve içine gizlice küçük bir kalp koydun.', 'Can kapaktaki kalbi fark etti mi diye çok endişelisin.', 'Can ile Plak & Kahve\'de birlikte bir dinleti hazırlıyorsunuz, aranız ısınıyor.'],
  'Can': ['Nazlı yeni şarkına kapak çiziyor, sabırsızlanıyorsun.', 'Nazlı\'nın çizdiği kapakta gizli bir kalp fark ettin, kafan karışık.', 'Nazlı ile birlikte bir dinleti hazırlıyorsunuz; ona karşı bir şeyler hissediyorsun.'],
};
const SAY = {
  'Kerem': ['Bu şarkıyı birine yazdım ama…', 'Cevap gelmedi daha…', 'Ece\'yle akşam buluşuyoruz 😊'], 'Ece': ['Bu sözleri kim yazdı acaba?', 'Kerem… çok tatlıymış aslında.', 'Kerem nerede kaldı?'],
  'Kaan': ['Cumartesi Kaya\'yı tozu dumana katacağım.', 'Gizli remiks hazır.', 'Kaya\'yla ortak set, kim derdi!'], 'Kaya': ['Arena benim evim.', 'Kaan bir şey mi hazırlıyor?', 'Kaan iyi DJ, kabul.'],
  'Nazlı': ['Kalbi fark eder mi acaba…', 'Fark etti mi, etmedi mi?', 'Dinletiye çok az kaldı!'], 'Can': ['Kapak ne zaman biter?', 'Bu kalp tesadüf mü…', 'Nazlı\'yla prova vaktı.'],
};
const stage = (arr) => arr[Math.min(day(), arr.length - 1)];
const STAGE_REL = { 'Kerem|Ece': ['sevgilin', 'sevgilin'], 'Kaan|Kaya': ['eski rakibin, şimdi ortak set yaptığın DJ', 'eski rakibin, şimdi ortak set yaptığın DJ'] };
const relsOf = (name) => RELS.flatMap(([a, b, ab, ba]) => { const o = day() >= 2 && STAGE_REL[a + '|' + b]; if (o) [ab, ba] = o; return a === name ? [`${b} (${ab})`] : b === name ? [`${a} (${ba})`] : []; });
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
    const m = MEM(name); const n = { name, role, style, av, mode, area, route: kind === 'walk' ? ROUTE(k) : null, wp: 1, ...m, greetT: 0 };
    NPCS.list.push(n);
    W.inter({ get x() { return av.position.x; }, get z() { return av.position.z; }, r: 1.8, icon: '💬', label: name + ' ile konuş', act: 'npc', npc: n });
  });
  W.updaters.push((dt, t) => NPCS.list.forEach((n, k) => {
    let an = n.mode === 'dance' ? (BAND.playing ? 'dance' : 'idle') : n.mode === 'sit' ? 'sit' : n.talking ? 'talk' : 'idle';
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
  if (Math.random() < 0.0025 && NPCS.list.length) { const n = NPCS.list[Math.floor(Math.random() * NPCS.list.length)]; if (!n.talking && !(n.bubT > now)) { n.bub = SAY[n.name] && Math.random() < 0.6 ? stage(SAY[n.name]) : IDLE[Math.floor(Math.random() * IDLE.length)]; n.bubT = now + 4000; } }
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
${STORY[n.name] ? 'Hayatındaki son gelişme: ' + stage(STORY[n.name]) : ''}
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

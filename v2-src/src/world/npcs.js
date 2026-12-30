import { makeAvatar, animate } from '../core/avatar.js';
import { W } from './world.js';
import { BAND } from './interiors.js';
import { BUILDINGS, GENRE_NAMES } from '../data/genres.js';

// Her mekânın müdavimleri. Yapay zekâ sohbeti Supabase'deki npc-chat fonksiyonu üzerinden.
const PEOPLE = {
  hiphop: [['Deniz', 'Beatmaker, gece işçi gündüz MC', 'samimi, argo kullanan'], ['Selin', 'Breakdans eğitmeni', 'enerjik, şakacı']],
  neon: [['Kaan', 'Hafta sonu DJ, mühendis', 'kısa ve net'], ['Mira', 'Işık tasarımcısı', 'hayalperest'], ['Leo', 'Brezilyalı turist', 'Türkçesi bozuk, neşeli']],
  anadolu: [['Hasan Usta', 'Saz ustası, 58 yaşında, Sivaslı', 'babacan, deyimlerle konuşan'], ['Elif', 'Halk bilimi öğrencisi', 'meraklı, kibar']],
  istanbul: [['Bora', 'Barın sahibi, eski davulcu', 'alaycı ama iyi kalpli'], ['Ece', 'Grubunda vokal, kafe çalışanı', 'neşeli, çabuk konuşan']],
  rock: [['Metin', 'Plak koleksiyoncusu, 45 yaşında', 'az konuşan, bilgili'], ['Zeynep', 'Metal grubunda gitarist', 'sert görünümlü, sıcak']],
  plak: [['Ayşe', 'Plak & Kahve\'nin sahibi', 'sakin, şiirsel'], ['Can', 'Şarkı yazarı, üniversite öğrencisi', 'utangaç, içten']],
  caz: [['Nevzat', 'Emekli piyanist', 'kibar, nostaljik'], ['Lale', 'Caz şarkıcısı', 'zarif, esprili']],
};
export const NPCS = { list: [] };
export function spawnNPCs(area) {
  NPCS.list = []; const ppl = PEOPLE[area]; if (!ppl) return;
  const seats = W.seats.slice().sort(() => Math.random() - 0.5);
  ppl.forEach(([name, role, style], k) => {
    const look = { hair: ['short', 'long', 'curly', 'bun', 'buzz'][k % 5], hairColor: ['#1b1b1b', '#6b4423', '#d9b26a', '#3b2416'][k % 4], beard: k % 2 ? 'none' : 'stubble', top: ['tee', 'jacket', 'shirt', 'hoodie'][k % 4], topColor: ['#e76f51', '#2a9d8f', '#6a4c93', '#f4a261', '#1d3557'][(k + area.length) % 5], skin: ['#eac09c', '#d6a179', '#f6d7c3', '#b57c55'][k % 4] };
    const av = makeAvatar(look); W.root.add(av);
    const s = seats[k]; const dance = W.danceZone && k === 0;
    if (dance) av.position.set(-1 + k, 0, -3); else if (s) { s.taken = name; av.position.set(s.x, s.y, s.z); av.rotation.y = s.ry; } else av.position.set(-6 + k * 3, 0, 4);
    const n = { name, role, style, av, mode: dance ? 'dance' : s ? 'sit' : 'idle', area, hist: [] };
    NPCS.list.push(n);
    W.inter({ get x() { return av.position.x; }, get z() { return av.position.z; }, r: 1.7, icon: '💬', label: name + ' ile konuş', act: 'npc', npc: n });
  });
  W.updaters.push((dt, t) => NPCS.list.forEach((n, k) => animate(n.av, n.mode === 'dance' && BAND.playing ? 'dance' : n.mode === 'sit' ? 'sit' : n.talking ? 'talk' : 'idle', t + k * 1.7)));
}
const SB = 'https://zvjuvbvpxahzzevskivt.supabase.co/functions/v1/npc-chat', KEY = 'sb_publishable_rbA3uD-LSJAM9O8SE726zQ_n37gLu8A';
export async function npcSay(n, text, ctx) {
  const b = BUILDINGS.find((x) => x.id === n.area);
  const system = `Sen bir rol yapma oyununda gerçek bir insanı canlandırıyorsun. Oyun "Müzik Sokağı": İstanbul'da her müzik türüne ait mekânların olduğu sıcak bir sokak.
Adın ${n.name}. ${n.role}. Konuşma tarzın: ${n.style}. Şu an ${b?.name || 'sokakta'} mekânındasın; burada ${b ? b.genres.map((g) => GENRE_NAMES[g]).join(', ') : 'her tür'} çalınır.
Şu an çalan: ${ctx.song || 'bir şey çalmıyor'}${ctx.by ? ' (' + ctx.by + ')' : ''}. Karşındaki: ${ctx.me}.
Kurallar: Doğal, akıcı Türkçe; 1-3 cümle. Söyleneni anla ve doğrudan, mantıklı cevap ver; önceki konuşmayı hatırla. Kendi hayatından, fikirlerinden bahset; ara sıra soru sor. Bilmediğini uydurma. Asla yapay zekâ olduğunu söyleme. En fazla 1 emoji.`;
  try {
    const r = await fetch(SB, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify({ system, history: n.hist.slice(-12), message: text }) });
    const j = await r.json(); if (!j.reply) throw 0;
    n.hist.push({ role: 'user', content: text }, { role: 'assistant', content: j.reply }); return j.reply;
  } catch { return null; }
}

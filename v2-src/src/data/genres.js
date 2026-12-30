import { ARTIST_GENRE } from './artists.js';

// 18 alt tür -> 7 bina. Her binanın kendi cephe ve iç tasarım stili var (world/buildings.js).
export const BUILDINGS = [
  { id: 'hiphop', name: 'Hip-Hop Garajı', genres: ['rap'], color: '#ffb703', style: 'garage', icon: '🎤' },
  { id: 'neon', name: 'Neon Kulüp', genres: ['elektro', 'dunya'], color: '#ff3df2', style: 'club', icon: '🪩' },
  { id: 'anadolu', name: 'Anadolu Avlusu', genres: ['halk', 'sanat', 'anadolu'], color: '#e76f51', style: 'courtyard', icon: '🪕' },
  { id: 'istanbul', name: 'İstanbul Sahnesi', genres: ['trrock', 'trindie', 'pop'], color: '#e63946', style: 'rockbar', icon: '🎸' },
  { id: 'rock', name: 'Rock & Metal Mahzeni', genres: ['klasikrock', 'metal', 'prog', 'blues'], color: '#9d4edd', style: 'cellar', icon: '🤘' },
  { id: 'plak', name: 'Plak & Kahve', genres: ['folk', 'altin', 'yabpop'], color: '#2a9d8f', style: 'cafe', icon: '💿' },
  { id: 'caz', name: 'Caz Kulübü', genres: ['jazz', 'klasik'], color: '#d4a373', style: 'lounge', icon: '🎷' },
];
export const GENRE_NAMES = {
  rap: 'Hip-Hop & Rap', elektro: 'Elektronik & Dans', dunya: 'Latin & Dünya', halk: 'Türk Halk', sanat: 'Türk Sanat & Arabesk',
  pop: 'Türkçe Pop', trrock: 'Türkçe Rock', trindie: 'Türkçe Indie', anadolu: 'Anadolu Rock', klasikrock: 'Klasik & Hard Rock',
  metal: 'Metal', prog: 'Progresif', blues: 'Blues', folk: 'Folk', altin: 'Alternatif & Indie', yabpop: 'Yabancı Pop', jazz: 'Jazz & Soul', klasik: 'Klasik & Film',
};
export const buildingOf = (genre) => BUILDINGS.find((b) => b.genres.includes(genre)) || BUILDINGS[5];

// Spotify'ın sanatçı türü etiketlerinden alt türe. Sıra önemli: ilk eşleşen kazanır.
const RULES = [
  [/turkish (hip hop|rap|trap)|türkçe rap/, 'rap'], [/hip hop|rap|trap|drill|grime/, 'rap'],
  [/anatolian|anadolu/, 'anadolu'], [/turkish folk|halk|bağlama|turku|türkü/, 'halk'], [/arabesk|turkish classical|fasıl|sanat/, 'sanat'],
  [/turkish (rock|alternative rock)/, 'trrock'], [/turkish (indie|alternative)/, 'trindie'], [/turkish pop|türkçe pop/, 'pop'],
  [/metal|metalcore|thrash|doom/, 'metal'], [/prog|psychedel|krautrock/, 'prog'], [/blues/, 'blues'],
  [/classic rock|hard rock|album rock|glam/, 'klasikrock'], [/jazz|soul|funk|r&b|motown|swing|bossa/, 'jazz'],
  [/classical|orchestra|soundtrack|score|piano|neoclassical|opera/, 'klasik'],
  [/house|techno|edm|electro|trance|dance|dubstep|drum and bass|disco|electronica|synth/, 'elektro'],
  [/latin|reggaeton|flamenco|world|afro|balkan|arabic|k-pop|bollywood/, 'dunya'],
  [/folk|singer-songwriter|acoustic|americana|country/, 'folk'], [/indie|alternative|shoegaze|dream pop|grunge|punk|rock/, 'altin'],
  [/pop/, 'yabpop'],
];
export function classify(artist, spotifyGenres = []) {
  const k = ARTIST_GENRE[(artist || '').toLowerCase()];
  if (k) return k;
  const g = spotifyGenres.join(' | ').toLowerCase();
  for (const [re, key] of RULES) if (re.test(g)) return key;
  return /[çğıöşüÇĞİÖŞÜ]/.test(artist || '') ? 'pop' : 'yabpop';
}

// Sokağın uçlarındaki açık hava mekânları. Arena ve konser tüm türlerden çalar; sinema video içindir.
export const ALL_GENRES = Object.keys(GENRE_NAMES);
export const VENUES = [
  { id: 'arena', name: 'Arena Stadyumu', genres: ALL_GENRES, color: '#4cc9f0', icon: '🏟️' },
  { id: 'concert', name: 'Açık Hava Konseri', genres: ALL_GENRES, color: '#ff8a5c', icon: '🎪' },
  { id: 'cinema', name: 'Açık Hava Sineması', genres: null, color: '#ffd166', icon: '🎬' },
];

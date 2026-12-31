import * as THREE from 'three';
import { scene, box, cyl, sph, group, mat, glow, signMesh, patternTex, floor, QUALITY } from '../core/engine.js';
import { W } from './world.js';
import { BUILDINGS } from '../data/genres.js';

/* ---------- gökyüzü + ışık: sıcak akşam ---------- */
let sky, sun, hemi, stars;
export function setupSky() {
  const geo = new THREE.SphereGeometry(300, 24, 12); const top = new THREE.Color('#1b1f4a'), mid = new THREE.Color('#7a3d6b'), low = new THREE.Color('#f29e6d');
  const col = []; const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 300; const c = y > 0.25 ? mid.clone().lerp(top, Math.min(1, (y - 0.25) / 0.5)) : low.clone().lerp(mid, Math.max(0, (y + 0.05) / 0.3)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false })); scene.add(sky);
  stars = new THREE.Group(); sky.add(stars);
  for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, e = 0.35 + Math.random() * 0.6; const s = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.6, 4, 3), mat('#fff8e7', { basic: true })); s.position.set(Math.cos(a) * 280 * Math.cos(e), 280 * Math.sin(e), Math.sin(a) * 280 * Math.cos(e)); stars.add(s); }
  hemi = new THREE.HemisphereLight('#ffd6a5', '#3a2a4a', 1.1); scene.add(hemi);
  sun = new THREE.DirectionalLight('#ffb27a', 1.6); sun.position.set(-30, 40, 30); sun.castShadow = QUALITY !== 'dusuk';
  sun.shadow.mapSize.set(QUALITY === 'yuksek' ? 2048 : 1024, QUALITY === 'yuksek' ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target); scene.fog = new THREE.Fog('#6b3d5e', 40, 150);
}
/* ---------- gerçek saat (İstanbul) + gerçek hava (Open-Meteo, anahtarsız) ---------- */
const FOG_IN = new THREE.Color('#1a1220');
const PH = { // gökyüzü üst/orta/alt, yarımküre ışığı, güneş/ay, sis, yıldız
  night: { top: '#05081a', mid: '#141a3a', low: '#2b2346', hemi: '#8c9ad8', hemiI: 0.6, sun: '#9fb4ff', sunI: 0.6, fog: '#161630', stars: 1 },
  dusk: { top: '#1b1f4a', mid: '#7a3d6b', low: '#f29e6d', hemi: '#ffd6a5', hemiI: 1.1, sun: '#ffb27a', sunI: 1.6, fog: '#6b3d5e', stars: 0.7 },
  golden: { top: '#3b5aa0', mid: '#e8a06a', low: '#ffd39a', hemi: '#ffe2bf', hemiI: 1.3, sun: '#ffbe7a', sunI: 2.1, fog: '#d39a7f', stars: 0 },
  day: { top: '#2f6fc9', mid: '#86bde9', low: '#e6f1fb', hemi: '#ffffff', hemiI: 1.45, sun: '#fff3df', sunI: 2.5, fog: '#a9c6e0', stars: 0 },
};
// saat → iki evre arası karışım
const KEYS = [[0, 'night'], [5, 'night'], [6.5, 'golden'], [8.5, 'day'], [16, 'day'], [17.6, 'golden'], [18.8, 'dusk'], [20.5, 'night'], [24, 'night']];
export const ATM = { hemiI: 1.1, sunI: 1.6, hemiC: new THREE.Color(), sunC: new THREE.Color(), fogC: new THREE.Color('#6b3d5e'), fogNear: 40, fogFar: 150, phase: 'dusk', wx: null, hour: 19, override: null };
const istHour = () => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })); return d.getHours() + d.getMinutes() / 60; };
const C = (h) => new THREE.Color(h);
export function updateTime() {
  const h = ATM.override ?? istHour(); ATM.hour = h; let i = 0; while (KEYS[i + 1][0] <= h) i++;
  const [h0, a] = KEYS[i], [h1, b] = KEYS[i + 1], k = h1 > h0 ? (h - h0) / (h1 - h0) : 0, A = PH[a], B = PH[b];
  const mix = (x, y) => C(x).lerp(C(y), k), num = (x, y) => x + (y - x) * k;
  ATM.phase = k < 0.5 ? a : b;
  // bulut/yağmur gökyüzünü griye çeker, ışığı kısar
  const wx = ATM.wx, grey = wx ? (wx.kind === 'clear' ? 0 : wx.kind === 'cloud' ? 0.35 : 0.6) : 0, g = C('#6f7785');
  const top = mix(A.top, B.top).lerp(g, grey * 0.6), mid = mix(A.mid, B.mid).lerp(g, grey), low = mix(A.low, B.low).lerp(g, grey);
  const geo = sky.geometry, pos = geo.attributes.position, col = geo.attributes.color;
  for (let j = 0; j < pos.count; j++) { const y = pos.getY(j) / 300; const c = y > 0.25 ? mid.clone().lerp(top, Math.min(1, (y - 0.25) / 0.5)) : low.clone().lerp(mid, Math.max(0, (y + 0.05) / 0.3)); col.setXYZ(j, c.r, c.g, c.b); }
  col.needsUpdate = true;
  ATM.hemiC = mix(A.hemi, B.hemi); ATM.sunC = mix(A.sun, B.sun); ATM.hemiI = num(A.hemiI, B.hemiI) * (1 - grey * 0.3); ATM.sunI = num(A.sunI, B.sunI) * (1 - grey * 0.55);
  ATM.fogC = mix(A.fog, B.fog).lerp(g, grey * 0.7); ATM.fogNear = wx?.kind === 'fog' ? 8 : 40 - grey * 15; ATM.fogFar = wx?.kind === 'fog' ? 55 : 150 - grey * 50;
  stars.visible = num(A.stars, B.stars) * (1 - grey) > 0.3;
}
const WMO = (c) => (c === 0 ? 'clear' : c <= 3 ? (c === 3 ? 'cloud' : 'clear') : c <= 48 ? 'fog' : c <= 67 || (c >= 80 && c <= 82) ? 'rain' : c <= 77 || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'cloud');
const WICON = { clear: '☀️', cloud: '☁️', fog: '🌫️', rain: '🌧️', snow: '❄️', storm: '⛈️' };
export async function fetchWeather() {
  try { const j = await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.01&longitude=28.98&current=temperature_2m,weather_code,is_day&timezone=Europe%2FIstanbul').then((r) => r.json());
    const k = WMO(j.current.weather_code); ATM.wx = { kind: k, temp: Math.round(j.current.temperature_2m), icon: (k === 'clear' && !j.current.is_day) ? '🌙' : WICON[k] }; updateTime(); setWeather(k); } catch { }
  return ATM.wx;
}
// yağış parçacıkları kamerayı izler; yalnız dış mekânda görünür
export const WX = { group: new THREE.Group(), rain: null, snow: null, flash: 0 };
function setWeather(kind) {
  if (!WX.group.parent) scene.add(WX.group);
  if (!WX.rain) { const n = 1400, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = (Math.random() - 0.5) * 60; p.set([x, y, z, x + 0.05, y - 0.7, z], i * 6); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); WX.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b9d3f2', transparent: true, opacity: 0.45 })); WX.rain.frustumCulled = false; WX.group.add(WX.rain); }
  if (!WX.snow) { const n = 1100, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 60, Math.random() * 30, (Math.random() - 0.5) * 60], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); WX.snow = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', size: 0.14, transparent: true, opacity: 0.9 })); WX.snow.frustumCulled = false; WX.group.add(WX.snow); }
  WX.rain.visible = kind === 'rain' || kind === 'storm'; WX.snow.visible = kind === 'snow'; WX.kind = kind;
}
export function updateWeather(dt, cam) {
  if (!WX.group.visible || !WX.kind) return; WX.group.position.set(cam.position.x, 0, cam.position.z);
  const fall = (obj, sp, stride) => { const a = obj.geometry.attributes.position, arr = a.array; for (let i = 0; i < arr.length; i += stride) { arr[i + 1] -= sp * dt; if (stride === 6) arr[i + 4] -= sp * dt; else arr[i] += Math.sin((arr[i + 1] + i) * 0.3) * dt * 0.4; if (arr[i + 1] < 0) { arr[i + 1] += 30; if (stride === 6) arr[i + 4] += 30; } } a.needsUpdate = true; };
  if (WX.rain.visible) fall(WX.rain, 22, 6); if (WX.snow.visible) fall(WX.snow, 1.6, 3);
  if (WX.kind === 'storm') { WX.flash -= dt; if (WX.flash < -6 - Math.random() * 10) WX.flash = 0.18; hemi.intensity += WX.flash > 0 ? 2.5 : 0; }
}
export const weatherLabel = () => (ATM.wx ? `${ATM.wx.icon} ${ATM.wx.temp}°` : '');

export function lightFor(area, p) {
  // iç mekânda daha loş ve sıcak; gölge kamerası oyuncuyu izler
  const inside = !['street', 'arena', 'concert', 'cinema'].includes(area); sky.visible = !inside; scene.background = inside ? (scene.background?.isColor ? scene.background.set(area === 'lobby' ? '#1b1430' : '#120d18') : new THREE.Color('#120d18')) : null; hemi.intensity = inside ? 0.75 : ATM.hemiI; sun.intensity = inside ? 0.9 : ATM.sunI; if (!inside) { hemi.color.copy(ATM.hemiC); sun.color.copy(ATM.sunC); } else { hemi.color.set('#ffd6a5'); sun.color.set('#ffb27a'); }
  scene.fog.near = inside ? 30 : ATM.fogNear; scene.fog.far = inside ? 90 : ATM.fogFar; scene.fog.color.copy(inside ? FOG_IN : ATM.fogC); WX.group.visible = !inside;
  sun.position.set(p.x - 18, 34, p.z + 22); sun.target.position.set(p.x, 0, p.z); sun.target.updateMatrixWorld();
}

/* ---------- sokak ---------- */
const X0 = -60, DX = 20; export const doorX = (i) => X0 + i * DX;
export function buildStreet() {
  W.reset('street'); const R = W.root;
  W.bounds = { x1: -74, x2: 74, z1: -3.4, z2: 13.2 }; W.camBounds = { x1: -76, x2: 76, z1: -3.2, z2: 24, y2: 14 };
  floor(R, 160, 18, patternTex('cobble', '#6e5a4e', '#5d4a40', 40), 0, 4.5, 1);
  floor(R, 160, 30, patternTex('tile', '#3b3240', '#342c39', 20), 0, -19);
  box(R, 160, 0.18, 1.6, '#8c7b70', 0, 0.09, -3.4); box(R, 160, 0.18, 1.6, '#8c7b70', 0, 0.09, 13);
  BUILDINGS.forEach((b, i) => facade(R, b, doorX(i)));
  homeFacade(R, -40);
  park(R, 2, 16);
  songWall(R, -15.5, 12.75);
  // sokağın batı ucunda Arena, doğu ucunda açık hava konseri, güneyde açık hava sineması
  gate(R, -73.4, 5, Math.PI / 2, 'ARENA STADYUMU', '#4cc9f0', 'arena', 'Arena Stadyumu\'na git', '🏟️');
  gate(R, 73.4, 5, -Math.PI / 2, 'AÇIK HAVA KONSERİ', '#ff8a5c', 'concert', 'Açık hava konserine git', '🎪');
  gate(R, 40, 13.6, Math.PI, 'AÇIK HAVA SİNEMASI', '#ffd166', 'cinema', 'Açık hava sinemasına git', '🎬');
  // sokak lambaları, ampul dizileri, ağaçlar, banklar, saksılar
  const bulbs = []; for (let x = -70; x <= 70; x += 10) catenary(bulbs, x, -4.2, 6.4, x + (x % 20 ? 4 : -4), 13.6, 6.2);
  instancedBulbs(R, bulbs);
  for (let x = -68; x <= 68; x += 14) { lamp(R, x, -2.3); lamp(R, x + 7, 12.1); }
  for (const x of [-50, -30, -10, 10, 30, 50]) { tree(R, x, 11.2); planter(R, x + 3.5, -2.6); }
  for (const x of [-56, -24, 24, 56]) bench(R, x, 11.6, Math.PI);
  for (const x of [-46, 14, 46]) cafeTable(R, x, 9);
  cat(R, -15, 12.2); cat(R, 33, -2.5);
}
function facade(R, b, x) {
  const g = group(R, x, 0, -4); const c = b.color; const H = { garage: 6, club: 7, courtyard: 6.5, rockbar: 8, cellar: 6.5, cafe: 7, lounge: 8.5 }[b.style] || 7;
  const wallC = { garage: '#5b6066', club: '#14121c', courtyard: '#e8d8b8', rockbar: '#8b3a2e', cellar: '#3d3a40', cafe: '#f1e6d2', lounge: '#231a14' }[b.style];
  const wallTex = b.style === 'rockbar' ? patternTex('brick', '#8b3a2e', '#7a2f25', 3) : null;
  const front = box(g, 16, H, 0.5, wallC, 0, H / 2, -0.25, wallTex ? { map: wallTex } : undefined); W.wall(front);
  box(g, 16, H, 12, wallC, 0, H / 2, -6.5, { noShadow: true }); W.solid(x - 8, x + 8, -16.5, -4);
  box(g, 16.4, 0.4, 12.4, shade(wallC), 0, H + 0.2, -6.4);
  // kapı + giriş ışığı
  box(g, 2.4, 3, 0.15, '#1a120c', 0, 1.5, 0.03); glow(g, '#ffcf8a', 3.2, 0, 3.4, 0.4); box(g, 3.2, 0.12, 1.4, c, 0, 3.4, 0.7);
  for (const s of [-1, 1]) { box(g, 3.2, 2.4, 0.1, '#ffe2a8', s * 5, 2.6, 0.03, { emissive: '#ffb86b', ei: 0.7 }); box(g, 3.4, 0.12, 0.3, shade(wallC), s * 5, 1.35, 0.15); }
  signMesh(g, b.name, b.genres.length > 1 ? '' : '', '#111', c, 8, 0, H - 1.1, 0.06);
  STYLE[b.style]?.(g, c, H);
  W.inter({ x, z: -2.6, r: 2.2, icon: b.icon, label: b.name + "'na gir", act: 'enter', area: b.id });
}
const shade = (c) => '#' + new THREE.Color(c).multiplyScalar(0.7).getHexString();
/* her türe özel cephe detayları */
const STYLE = {
  garage(g, c) { for (let x = -7.6; x < 8; x += 0.4) box(g, 0.05, 5.8, 0.05, '#4a4f55', x, 2.9, 0.02, { noShadow: true }); box(g, 4, 1.4, 0.08, '#9aa0a6', 4.6, 4.4, 0.05); graffiti(g, -4.6, 4.4, c); for (let k = 0; k < 3; k++) box(g, 0.25, 0.12, 0.4, ['#fff', '#e63946', '#111'][k], -2 + k * 0.6, 5.2 - k * 0.1, 0.3); },
  club(g, c) { for (const y of [0.4, 6.6]) box(g, 16, 0.08, 0.08, c, 0, y, 0.05, { emissive: c, ei: 2, noShadow: true }); for (const x of [-7.9, 7.9]) box(g, 0.08, 7, 0.08, '#3de0ff', x, 3.5, 0.05, { emissive: '#3de0ff', ei: 2, noShadow: true }); for (let k = 0; k < 5; k++) cyl(g, 0.04, 0.04, 0.9, '#c9a227', -2 + k, 0.45, 1.6, 6); box(g, 4, 0.05, 0.05, '#a0101e', 0, 0.8, 1.6); },
  courtyard(g, c) { const arch = cyl(g, 1.25, 1.25, 0.16, '#6b3a1e', 0, 3, 0.05, 16); arch.rotation.x = Math.PI / 2; box(g, 5, 1.8, 1.3, '#8b5a2b', -4.5, 4.9, 0.6); for (let k = 0; k < 6; k++) box(g, 0.55, 1.5, 0.04, ['#9e2a2b', '#e09f3e', '#335c67'][k % 3], -6.2 + k * 0.7, 4.9, 1.27, { noShadow: true }); for (const s of [-1, 1]) { lantern(g, s * 3, 3.6, 0.6); } const r = box(g, 17, 0.35, 3, '#b5482a', 0, 6.7, 0.6); r.rotation.x = 0.5; },
  rockbar(g, c) { box(g, 7, 1.4, 1.6, '#111', 0, 4.6, 0.9); for (let k = 0; k < 16; k++) sph(g, 0.08, '#fff3c4', -3.3 + k * 0.44, 3.9, 1.7, { emissive: '#ffd27a', ei: 2, noShadow: true }); for (let k = 0; k < 4; k++) box(g, 0.9, 1.2, 0.03, ['#ffd23f', '#e63946', '#4cc9f0', '#f1faee'][k], -7 + k * 1.05, 2, 0.04, { noShadow: true }); },
  cellar(g, c) { for (let x = -7; x <= 7; x += 2) box(g, 0.12, 3, 0.12, '#222', x * 0.15, 1.5, 0.15); for (const s of [-1, 1]) { cyl(g, 0.05, 0.08, 0.5, '#333', s * 2.2, 2.6, 0.3, 6); glow(g, '#ff7b2e', 1.4, s * 2.2, 3, 0.35); sph(g, 0.1, '#ff9a3c', s * 2.2, 2.92, 0.32, { emissive: '#ff7b2e', ei: 3, noShadow: true }); } for (const s of [-1, 1]) box(g, 1.4, 2, 1, '#111', s * 6.5, 1, 0.8); },
  cafe(g, c) { for (let k = 0; k < 8; k++) { const a = box(g, 2, 0.1, 1.6, k % 2 ? '#fff' : c, -7 + k * 2, 3.9, 0.85); a.rotation.x = 0.35; } const d = cyl(g, 1.3, 1.3, 0.1, '#111', 0, 5.6, 0.06, 24); d.rotation.x = Math.PI / 2; cyl(g, 0.45, 0.45, 0.12, c, 0, 5.6, 0.1, 16).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { box(g, 1.4, 0.5, 0.5, '#6b4f3a', s * 7, 0.25, 0.5); for (let k = 0; k < 4; k++) sph(g, 0.15, ['#ff8fab', '#ffd166', '#90be6d', '#f4a261'][k], s * 7 - 0.45 + k * 0.3, 0.6, 0.5, { noShadow: true }); } bike(g, 6.4, 0.9); },
  lounge(g, c) { for (const x of [-7, -3.4, 3.4, 7]) box(g, 0.5, 8, 0.5, '#c9a227', x, 4, 0.2); box(g, 16.4, 0.5, 0.8, '#c9a227', 0, 8.2, 0.1); box(g, 6.5, 1.2, 1.6, '#2a0a0a', 0, 4.1, 0.9); for (let k = 0; k < 16; k++) sph(g, 0.08, '#fff1c1', -3 + k * 0.4, 3.5, 1.72, { emissive: '#ffe0a0', ei: 2.5, noShadow: true }); box(g, 2.4, 0.03, 4, '#a0101e', 0, 0.02, 2.2, { noShadow: true }); },
};
function graffiti(g, x, y, c) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const k = cv.getContext('2d'); k.fillStyle = '#2b2b30'; k.fillRect(0, 0, 512, 256); ['#ff3d6e', '#3de0ff', '#b8ff3b', c].forEach((col, i) => { k.fillStyle = col; k.beginPath(); k.ellipse(90 + i * 110, 128 + Math.sin(i) * 30, 70, 50, i, 0, 7); k.fill(); }); k.fillStyle = '#fff'; k.font = 'italic 900 92px sans-serif'; k.fillText('FLOW', 120, 160); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.75), new THREE.MeshStandardMaterial({ map: t })); m.position.set(x, y - 1.4, 0.03); g.add(m); }
function homeFacade(R, x) {
  const g = group(R, x, 0, 14); g.rotation.y = Math.PI; const f = box(g, 12, 5, 0.4, '#f1e3c6', 0, 2.5, -0.2); W.wall(f); box(g, 12, 5, 8, '#f1e3c6', 0, 2.5, -4.2, { noShadow: true });
  for (const s of [-1, 1]) { const r = box(g, 13, 0.3, 5, '#7a2e1e', 0, 6.1, -4.2 + s * 2); r.rotation.x = s * 0.55; }
  box(g, 1.6, 2.6, 0.12, '#7a4d2c', 0, 1.3, 0.02); glow(g, '#ffd27a', 2.4, 1.2, 2.8, 0.3); for (const s of [-1, 1]) box(g, 2, 1.4, 0.08, '#ffe9a8', s * 3.6, 2.4, 0.02, { emissive: '#ffcf8a', ei: 0.6 });
  for (let k = -5.5; k <= 5.5; k += 0.7) box(g, 0.08, 0.8, 0.08, '#fff', k, 0.4, 1.8);
  signMesh(g, 'Senin Evin', '', '#7a4d2c', '#fff1c1', 4, 0, 4.4, 0.05);
  W.solid(x - 6, x + 6, 14, 22.5); W.inter({ x, z: 12.9, r: 2, icon: '🏠', label: 'Evine gir', act: 'enter', area: 'home' });
}
function park(R, x, z) {
  const grass = floor(R, 30, 12, patternTex('tile', '#3f7a3a', '#3a7236', 8), x, z + 2, 2); void grass; W.solid(x - 15, x + 15, z - 3.6, z + 8);
  cyl(R, 2, 2.2, 0.6, '#b8b0a0', x, 0.3, z + 1, 20); cyl(R, 1.8, 1.8, 0.05, '#4cc9f0', x, 0.58, z + 1, 20, { emissive: '#4cc9f0', ei: 0.3 }); cyl(R, 0.25, 0.35, 1.6, '#b8b0a0', x, 1, z + 1, 10);
  for (const dx of [-10, -6, 6, 10]) tree(R, x + dx, z + 2);
}
function catenary(out, x1, z1, y1, x2, z2, y2) { for (let i = 0; i <= 14; i++) { const t = i / 14; out.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * 1.1, z1 + (z2 - z1) * t, i % 3]); } }
function instancedBulbs(R, pts) {
  const cols = ['#ffd27a', '#ff9e6d', '#fff1c1']; cols.forEach((c, ci) => { const P = pts.filter((p) => p[3] === ci); const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.5 }), P.length); const m4 = new THREE.Matrix4(); P.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); R.add(im); });
  pts.forEach((p, i) => { if (i % 4 === 0) glow(R, '#ffc88a', 0.9, p[0], p[1], p[2]); });
}
function lamp(R, x, z) { cyl(R, 0.07, 0.1, 4.2, '#2b2b2b', x, 2.1, z, 8); box(R, 0.5, 0.5, 0.5, '#2b2b2b', x, 4.4, z); box(R, 0.36, 0.36, 0.36, '#ffe2a8', x, 4.4, z, { emissive: '#ffcf8a', ei: 2, noShadow: true }); glow(R, '#ffcf8a', 3.4, x, 4.4, z); W.solid(x - 0.15, x + 0.15, z - 0.15, z + 0.15); }
function tree(R, x, z) { cyl(R, 0.18, 0.26, 2.2, '#5a3a1e', x, 1.1, z, 8); for (const [dx, dy, s] of [[0, 3, 1.5], [0.7, 2.6, 1], [-0.6, 2.7, 1.05]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), mat(['#2d6a4f', '#40916c', '#52b788'][Math.abs(Math.round(x + dx)) % 3], { rough: 1 })); m.position.set(x + dx, dy, z); m.castShadow = true; R.add(m); } for (let k = 0; k < 10; k++) sph(R, 0.05, '#fff1c1', x + Math.cos(k) * 1.3, 2.3 + (k % 4) * 0.4, z + Math.sin(k) * 1.3, { emissive: '#ffe0a0', ei: 3, noShadow: true }); W.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3); }
function planter(R, x, z) { box(R, 1.4, 0.6, 0.6, '#8b5a2b', x, 0.3, z); for (let k = 0; k < 5; k++) sph(R, 0.16, ['#ff6b6b', '#ffd166', '#f4a261', '#e9c46a', '#ff8fab'][k], x - 0.5 + k * 0.25, 0.72, z, { noShadow: true }); W.solid(x - 0.7, x + 0.7, z - 0.3, z + 0.3); }
function bench(R, x, z, ry) { const g = group(R, x, 0, z); g.rotation.y = ry; box(g, 2.2, 0.08, 0.6, '#8b5a2b', 0, 0.5, 0); box(g, 2.2, 0.5, 0.08, '#8b5a2b', 0, 0.8, 0.28); for (const s of [-1, 1]) box(g, 0.08, 0.5, 0.6, '#2b2b2b', s * 1, 0.25, 0); W.solid(x - 1.1, x + 1.1, z - 0.3, z + 0.3); for (const s of [-0.5, 0.5]) W.seat(x + s, z - 0.05, ry, 0.08); }
function cafeTable(R, x, z) { cyl(R, 0.5, 0.5, 0.05, '#ddd', x, 0.75, z, 14); cyl(R, 0.05, 0.05, 0.75, '#555', x, 0.37, z, 6); cyl(R, 0.04, 0.04, 2.2, '#666', x, 1.6, z, 6); const u = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 10, 1, true), mat('#e63946', { rough: 0.9 })); u.position.set(x, 2.6, z); u.castShadow = true; R.add(u); sph(R, 0.04, '#fff', x, 0.86, z, { emissive: '#ffd27a', ei: 2 }); W.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5); for (const a of [0, Math.PI]) W.seat(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, a + Math.PI, 0); }
function lantern(g, x, y, z) { box(g, 0.3, 0.45, 0.3, '#b5482a', x, y, z, { emissive: '#ff8c42', ei: 1.2 }); glow(g, '#ffae5c', 1.6, x, y, z + 0.1); }
function bike(g, x, z) { for (const s of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 18), mat('#222')); w.position.set(x + s, 0.34, z); g.add(w); } box(g, 1, 0.04, 0.04, '#2a9d8f', x, 0.6, z); }
function cat(R, x, z) { const g = group(R, x, 0, z); box(g, 0.4, 0.22, 0.2, '#e09f3e', 0, 0.2, 0); sph(g, 0.12, '#e09f3e', 0.24, 0.32, 0); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), mat('#e09f3e')); e.position.set(0.26, 0.45, s * 0.06); g.add(e); } W.updaters.push((dt, t) => { g.rotation.y = Math.sin(t * 0.3 + x) * 0.6; }); }

function gate(R, x, z, ry, title, c, area, label, icon) {
  const g = group(R, x, 0, z); g.rotation.y = ry;
  for (const s of [-1, 1]) { box(g, 0.7, 6, 0.7, '#2b2430', s * 3.6, 3, 0); sph(g, 0.3, c, s * 3.6, 6.3, 0, { emissive: c, ei: 2, noShadow: true }); glow(g, c, 2.4, s * 3.6, 6.3, 0.2); }
  box(g, 8, 1.6, 0.4, '#1b1622', 0, 5.4, 0); signMesh(g, title, '', '#1b1622', c, 7.4, 0, 5.4, 0.22);
  for (let k = 0; k < 14; k++) sph(g, 0.07, '#fff1c1', -3.4 + k * 0.52, 4.45, 0.24, { emissive: '#ffd27a', ei: 3, noShadow: true });
  const ax = Math.sin(ry), az = Math.cos(ry); W.inter({ x: x + ax * 1.8, z: z + az * 1.8, r: 2.4, icon, label, act: 'enter', area });
}

/* ---------- ortak şarkı duvarı: herkesin astığı şarkıların kapakları ---------- */
export const WALL = { c: null, tex: null, list: [] };
function songWall(R, x, z) {
  const g = group(R, x, 0, z); g.rotation.y = Math.PI;
  box(g, 7, 4.2, 0.3, '#3a2c55', 0, 2.1, 0); for (const sx of [-1, 1]) box(g, 0.3, 4.6, 0.4, '#2b2140', sx * 3.6, 2.3, 0);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 600; WALL.c = c; WALL.tex = new THREE.CanvasTexture(c); WALL.tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.87), new THREE.MeshBasicMaterial({ map: WALL.tex, toneMapped: false })); m.position.set(0, 2.15, 0.16); g.add(m);
  for (let i = 0; i < 9; i++) sph(g, 0.07, '#fff', -3.2 + i * 0.8, 4.35, 0.2, { emissive: '#ffcf8a', ei: 2.5, noShadow: true });
  W.solid(x - 3.8, x + 3.8, z - 0.3, z + 0.4); W.inter({ x, z: z - 1.4, r: 2.2, icon: '🎵', label: 'Şarkı duvarı: as, dinle', act: 'wall' });
  drawWall(WALL.list);
}
const imgCache = new Map();
export function drawWall(list) {
  WALL.list = list; if (!WALL.c) return; const x = WALL.c.getContext('2d'), W2 = 1024, H = 600;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1d45'); g.addColorStop(1, '#1a1230'); x.fillStyle = g; x.fillRect(0, 0, W2, H);
  x.fillStyle = '#ffd166'; x.font = '900 44px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('ŞARKI DUVARI', W2 / 2, 56);
  x.font = '700 22px Nunito, sans-serif'; x.fillStyle = '#ffffffaa'; x.fillText(list.length ? 'Sokağın astığı şarkılar · dokun, sen de as' : 'Henüz boş · ilk şarkıyı sen as', W2 / 2, 90);
  const S = 118, gap = 14, cols = 7, x0 = (W2 - (cols * S + (cols - 1) * gap)) / 2;
  list.slice(0, 14).forEach((it, i) => { const cx = x0 + (i % cols) * (S + gap), cy = 118 + Math.floor(i / cols) * (S + 92);
    x.fillStyle = '#000'; x.fillRect(cx - 3, cy - 3, S + 6, S + 6);
    const draw = (im) => { x.drawImage(im, cx, cy, S, S); WALL.tex.needsUpdate = true; };
    const u = it.track?.img; if (u) { const im = imgCache.get(u); if (im?.complete && im.naturalWidth) draw(im); else if (!im) { const n = new Image(); n.crossOrigin = 'anonymous'; n.onload = () => drawWall(WALL.list); n.src = u; imgCache.set(u, n); } }
    x.fillStyle = '#fff'; x.font = '800 17px Nunito, sans-serif'; const t = (it.track?.n || '').slice(0, 15); x.fillText(t, cx + S / 2, cy + S + 24);
    x.fillStyle = '#ffd166aa'; x.font = '700 15px Nunito, sans-serif'; x.fillText((it.by_name || '').slice(0, 14), cx + S / 2, cy + S + 46); });
  WALL.tex.needsUpdate = true;
}

import * as THREE from 'three';
import { box, cyl, sph, group, mat, glow, signMesh, patternTex, floor } from '../core/engine.js';
import { makeAvatar, animate } from '../core/avatar.js';
import { W } from './world.js';
import { screen, band, stageLights, BAND, tvSet, TVS, SCREEN } from './interiors.js';

// Sokağın uçlarındaki açık hava mekânları. Sokakta nereden girildiyse oraya dönülür.
export const GATES = { arena: { x: -69.5, z: 5, ry: Math.PI / 2 }, concert: { x: 69.5, z: 5, ry: -Math.PI / 2 }, cinema: { x: 40, z: 11.2, ry: Math.PI } };
const FACE = Math.PI; // oturan kişi sahneye/perdeye (−z) bakar

function stripes(a, b, n) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, (i * 256) / n, 256, 256 / n + 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function bulbs(R, x1, z1, x2, z2, y, n = 16) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x1 + (x2 - x1) * t, y - Math.sin(t * Math.PI) * 0.9, z1 + (z2 - z1) * t]); } const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffcf8a', emissiveIntensity: 2.5 }), pts.length); const m4 = new THREE.Matrix4(); pts.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); R.add(im); pts.forEach((p, i) => i % 4 === 0 && glow(R, '#ffc88a', 0.9, p[0], p[1], p[2])); }
function pole(R, x, z, h = 5) { cyl(R, 0.07, 0.09, h, '#2b2b2b', x, h / 2, z, 8); W.solid(x - 0.15, x + 0.15, z - 0.15, z + 0.15); }
function tree(R, x, z, s = 1) { cyl(R, 0.2 * s, 0.28 * s, 2.4 * s, '#5a3a1e', x, 1.2 * s, z, 8); for (const [dx, dy, r] of [[0, 3.2, 1.6], [0.8, 2.7, 1.1], [-0.7, 2.8, 1.1]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), mat(['#2d6a4f', '#40916c', '#52b788'][Math.abs(Math.round(x * 3 + dx)) % 3], { rough: 1 })); m.position.set(x + dx * s, dy * s, z); m.castShadow = true; R.add(m); } W.solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35); }
function exitGate(R, z, label = 'Sokağa dön') { for (const s of [-1, 1]) box(R, 0.4, 3.6, 0.4, '#2b2b2b', s * 2, 1.8, z); signMesh(R, 'ÇIKIŞ · SOKAK', '', '#0a3d1a', '#7cff9a', 3.6, 0, 3.9, z, Math.PI); W.inter({ x: 0, z: z - 1, r: 2, icon: '🚪', label, act: 'exit' }); }
function foodStand(R, x, z, ry, c, icon, label) { const g = group(R, x, 0, z); g.rotation.y = ry; box(g, 3.2, 1.1, 1.4, '#6b3a1e', 0, 0.55, 0); box(g, 3.4, 0.08, 1.6, '#e9c46a', 0, 1.12, 0); for (const s of [-1, 1]) box(g, 0.1, 2.4, 0.1, '#333', s * 1.6, 1.2, 0.7); for (let k = 0; k < 6; k++) { const a = box(g, 0.58, 0.08, 1.8, k % 2 ? '#fff' : c, -1.45 + k * 0.58, 2.5, 0.35); a.rotation.x = 0.3; } glow(g, '#ffd27a', 2, 0, 2, 0.8); W.solid(x - 1.7, x + 1.7, z - 0.8, z + 0.8); W.inter({ x: x + Math.sin(ry) * 1.6, z: z + Math.cos(ry) * 1.6, r: 1.6, icon, label, act: 'drink' }); }
function crowd(R, spots) {
  // dans eden kalabalık: müzik çalarken zıplar, susunca sallanır
  const geo = new THREE.CapsuleGeometry(0.2, 0.55, 3, 8); const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), spots.length); const col = new THREE.Color(); const pal = ['#e63946', '#f1faee', '#a8dadc', '#457b9d', '#ffd166', '#ff8fab', '#06d6a0', '#ffffff', '#ff9f1c'];
  spots.forEach((s, i) => im.setColorAt(i, col.set(pal[i % pal.length]))); im.castShadow = false; R.add(im); const m4 = new THREE.Matrix4();
  W.updaters.push((dt, t) => { spots.forEach((s, i) => { const j = BAND.playing ? Math.max(0, Math.sin(t * 7 + s[3])) * 0.35 : Math.sin(t * 1.5 + s[3]) * 0.03; m4.makeTranslation(s[0], s[1] + 0.48 + j, s[2]); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; });
}
function dancers(R, n, x1, x2, z1, z2) { const L = []; for (let i = 0; i < n; i++) { const a = makeAvatar({ hair: ['long', 'curly', 'short', 'bun', 'buzz'][i % 5], hairColor: ['#1b1b1b', '#6b4423', '#d9b26a', '#c0392b'][i % 4], top: ['tee', 'hoodie', 'jacket', 'shirt'][i % 4], topColor: ['#e63946', '#2a9d8f', '#ffd166', '#1d3557', '#ff8fab'][i % 5], skin: ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'][i % 4] }); a.position.set(x1 + Math.random() * (x2 - x1), 0, z1 + Math.random() * (z2 - z1)); a.rotation.y = Math.PI + (Math.random() - 0.5) * 0.8; R.add(a); L.push(a); } W.updaters.push((dt, t) => L.forEach((a, k) => animate(a, BAND.playing ? 'dance' : 'idle', t + k * 0.7))); }

/* ================= STADYUM ARENA ================= */
export function buildArena() {
  W.reset('arena'); TVS.length = 0; SCREEN.mesh = null; const R = W.root;
  W.bounds = { x1: -30, x2: 30, z1: -12, z2: 20.6 }; W.camBounds = { x1: -40, x2: 40, z1: -24, z2: 30, y2: 26 };
  floor(R, 160, 140, patternTex('tile', '#2e2a36', '#29252f', 30));
  floor(R, 64, 44, stripes('#3f8f3a', '#368232', 12), 0, 4, 1);
  for (const [w, d, x, z] of [[64, 0.12, 0, -18], [64, 0.12, 0, 26], [0.12, 44, -32, 4], [0.12, 44, 32, 4], [64, 0.12, 0, 4]]) box(R, w, 0.02, d, '#e8f5e0', x, 0.01, z, { noShadow: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.06, 4, 48), mat('#e8f5e0')); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.02, 4); R.add(ring);
  // tribünler: güney, doğu, batı; basamaklı, renkli koltuk sıraları, kalabalık
  const seatsC = ['#1d3557', '#457b9d', '#e63946', '#f1faee']; const spots = [];
  const tiers = 9;
  for (let k = 0; k < tiers; k++) {
    const h = 0.9 + k * 0.9, c = seatsC[k % 4];
    box(R, 70 + k * 2.4, h, 1.2, '#4a4652', 0, h / 2, 22 + k * 1.2); box(R, 70 + k * 2.4, 0.12, 0.5, c, 0, h + 0.06, 22.2 + k * 1.2, { noShadow: true });
    for (const s of [-1, 1]) { box(R, 1.2, h, 44 + k * 2.4, '#4a4652', s * (34 + k * 1.2), h / 2, 4); box(R, 0.5, 0.12, 44 + k * 2.4, c, s * (34.2 + k * 1.2), h + 0.06, 4, { noShadow: true }); }
    for (let i = 0; i < 26; i++) { if (Math.random() < 0.25) continue; spots.push([-33 + i * 2.6 + Math.random(), h, 22.3 + k * 1.2, Math.random() * 6]); }
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { if (Math.random() < 0.3) continue; spots.push([s * (34.3 + k * 1.2), h, -15 + i * 2.6 + Math.random(), Math.random() * 6]); }
  }
  W.solid(-80, 80, 21.4, 40); for (const s of [-1, 1]) W.solid(s * 33.4, s * 60, -30, 40);
  for (const s of [-1, 1]) { box(R, 1, 13, 1, '#3a3640', s * 46, 6.5, 33, { noShadow: true }); } box(R, 96, 0.4, 14, '#d9d4cc', 0, 12.6, 28, { noShadow: true }); for (const s of [-1, 1]) box(R, 14, 0.4, 56, '#d9d4cc', s * 44, 12.6, 4, { noShadow: true });
  crowd(R, spots);
  // ışık kuleleri
  for (const [x, z] of [[-40, -20], [40, -20], [-44, 30], [44, 30]]) { cyl(R, 0.35, 0.5, 26, '#555', x, 13, z, 8, { noShadow: true }); box(R, 5, 2.4, 0.6, '#222', x, 26, z, { noShadow: true }); for (let i = 0; i < 6; i++) sph(R, 0.32, '#fff', x - 1.8 + (i % 3) * 1.8, 25.4 + Math.floor(i / 3) * 1.2, z + (z < 0 ? 0.35 : -0.35), { emissive: '#fffbe8', ei: 3, noShadow: true }); glow(R, '#fff6d8', 14, x, 26, z); }
  // dev sahne
  box(R, 26, 1.4, 11, '#141414', 0, 0.7, -17); box(R, 26.2, 0.1, 11.2, '#4cc9f0', 0, 1.42, -17, { emissive: '#4cc9f0', ei: 0.7, noShadow: true }); W.solid(-13, 13, -23, -11.5);
  for (const [x, z] of [[-12.5, -12], [12.5, -12], [-12.5, -22], [12.5, -22]]) box(R, 0.6, 14, 0.6, '#2b2b2b', x, 7, z);
  box(R, 27, 0.8, 11.5, '#1a1a1a', 0, 14.2, -17); signMesh(R, 'ARENA', '', '#0b1320', '#4cc9f0', 14, 0, 15.8, -11.6);
  screen(R, 0, 8, -22, 17, 7.6);
  for (const s of [-1, 1]) { box(R, 2.2, 6, 2, '#111', s * 15.5, 3, -13); for (let k = 0; k < 3; k++) sph(R, 0.5, '#333', s * 15.5, 1.2 + k * 1.9, -11.95); W.solid(s * 15.5 - 1.1, s * 15.5 + 1.1, -14, -12); }
  band(R, 'arena', { z0: -22, sp: 7, y: 1.4 });
  stageLights(R, '#4cc9f0', { top: 13.8, z: -15, n: 6, sp: 4.2, len: 11 });
  W.danceZone = { x1: -10, x2: 10, z1: -11, z2: -4 }; W.inter({ x: 0, z: -7.5, r: 3, icon: '💃', label: 'Sahne önünde dans et', act: 'dance' });
  dancers(R, 10, -9, 9, -10.5, -5);
  // ön sıra koltukları (tribünün ilk basamağı)
  for (let x = -24; x <= 24; x += 3) W.seat(x, 21.9, FACE, 0.9);
  foodStand(R, 25, 12, -Math.PI / 2, '#4cc9f0', '🌭', 'Sosisli + kola al'); foodStand(R, -25, 12, Math.PI / 2, '#e63946', '🥤', 'Bir şey iç');
  exitGate(R, 19.8); W.spawn = { x: 0, z: 7, ry: Math.PI };
}

/* ================= AÇIK HAVA KONSERİ ================= */
export function buildConcert() {
  W.reset('concert'); TVS.length = 0; SCREEN.mesh = null; const R = W.root;
  W.bounds = { x1: -24, x2: 24, z1: -9.6, z2: 19.5 }; W.camBounds = { x1: -34, x2: 34, z1: -22, z2: 30, y2: 18 };
  floor(R, 140, 120, patternTex('tile', '#3d7337', '#386b33', 40));
  floor(R, 4, 30, patternTex('cobble', '#8c7b70', '#7a6a60', 6), 0, 8, 1);
  // ahşap sahne + kemer çatı
  box(R, 18, 1.2, 9, '#6b4a2e', 0, 0.6, -14); W.solid(-9, 9, -18.5, -9.5);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 9.4, 32, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#f5ebe0', roughness: 0.7, side: THREE.DoubleSide, emissive: '#ffb27a', emissiveIntensity: 0.12 }));
  shell.rotation.x = Math.PI / 2; shell.position.set(0, 1.2, -14); shell.castShadow = true; R.add(shell); W.wall(shell);
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; sph(R, 0.12, '#fff', Math.sin(a) * 8.4, 1.2 + Math.cos(a) * 8.4, -9.4, { emissive: '#ffcf8a', ei: 3, noShadow: true }); }
  screen(R, 0, 5.2, -18.2, 9, 4.2);
  band(R, 'concert', { z0: -18.6, sp: 4.2, y: 1.2 });
  stageLights(R, '#ff8a5c', { top: 9.4, z: -14.5, n: 4, sp: 3.4, len: 7.5 });
  for (const s of [-1, 1]) { box(R, 1.6, 4, 1.4, '#111', s * 10.4, 2, -11); W.solid(s * 10.4 - 0.8, s * 10.4 + 0.8, -11.7, -10.3); }
  signMesh(R, 'AÇIK HAVA KONSERİ', '', '#2a1708', '#ffd166', 9, 0, 10.6, -13.5);
  // dans alanı ve kalabalık
  W.danceZone = { x1: -7, x2: 7, z1: -9.2, z2: -3 }; W.inter({ x: 0, z: -6, r: 2.6, icon: '💃', label: 'Sahne önünde dans et', act: 'dance' });
  dancers(R, 8, -6.5, 6.5, -8.8, -3.6);
  // piknik örtüleri ve saman balyaları: otur, sahneyi izle
  [[-9, 2, '#e63946', '#f1faee'], [9, 2, '#2a9d8f', '#e9c46a'], [-9, 9, '#ffb703', '#8ecae6'], [9, 9, '#9d4edd', '#fff']].forEach(([x, z, a, b]) => { floor(R, 4, 3, patternTex('rug', a, b, 2), x, z, 2); for (const dx of [-0.9, 0.9]) W.seat(x + dx, z, FACE, 0.02); box(R, 0.5, 0.35, 0.4, '#8b5a2b', x + 1.6, 0.17, z - 1, { noShadow: true }); });
  for (const x of [-4, 4]) for (const z of [4, 11]) { box(R, 2, 0.6, 0.8, '#d4a373', x, 0.3, z); W.solid(x - 1, x + 1, z - 0.4, z + 0.4); for (const dx of [-0.5, 0.5]) W.seat(x + dx, z, FACE, 0.3); }
  // ışık direkleri ve ampul dizileri
  for (const z of [-2, 5]) { pole(R, -14, z, 5.5); pole(R, 14, z, 5.5); bulbs(R, -14, z, 14, z, 5.4, 20); }
  bulbs(R, -14, -2, -14, 5, 5.4, 7); bulbs(R, 14, -2, 14, 5, 5.4, 7);
  foodStand(R, -19, 6, Math.PI / 2, '#ff8a5c', '🌽', 'Mısır + limonata al'); foodStand(R, 19, 6, -Math.PI / 2, '#2a9d8f', '🍵', 'Çay al');
  for (const [x, z] of [[-22, -6], [22, -6], [-22, 14], [22, 14], [-12, 18], [12, 18], [-26, 4], [26, 4]]) tree(R, x, z, 1.1);
  exitGate(R, 19); W.spawn = { x: 0, z: 9, ry: Math.PI };
}

/* ================= AÇIK HAVA SİNEMASI ================= */
export function buildCinema() {
  W.reset('cinema'); const R = W.root; TVS.length = 0; SCREEN.mesh = null;
  W.bounds = { x1: -19, x2: 19, z1: -10.5, z2: 18 }; W.camBounds = { x1: -28, x2: 28, z1: -20, z2: 28, y2: 16 };
  floor(R, 140, 120, patternTex('tile', '#2a2730', '#26232b', 30));
  floor(R, 40, 30, patternTex('tile', '#3a6b35', '#356331', 10), 0, 4, 1);
  // perde: iki direk, çerçeve; perdede o an açık olan video yazar
  for (const s of [-1, 1]) { box(R, 0.8, 12, 0.8, '#3a3640', s * 10.6, 6, -14); W.solid(s * 10.6 - 0.5, s * 10.6 + 0.5, -14.5, -13.5); }
  box(R, 22, 0.6, 0.8, '#3a3640', 0, 11.6, -14); W.solid(-11, 11, -15, -13);
  tvSet(R, 0, 6.6, -13.9, 0, 19.6, 9.4);
  for (let k = 0; k < 24; k++) sph(R, 0.1, '#fff', -10 + k * (20 / 23), 11.95, -13.55, { emissive: '#ffcf8a', ei: 3, noShadow: true });
  signMesh(R, 'AÇIK HAVA SİNEMASI', '', '#1a0d0d', '#ffd166', 9, 0, 13.4, -13.9);
  // projektör kulübesi ve ışık huzmesi
  box(R, 3, 3, 2.6, '#4a3a2e', 0, 1.5, 16.8); W.solid(-1.5, 1.5, 15.5, 18.2);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.6, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.rotation.x = -Math.PI / 2 - 0.12; beam.position.set(0, 4.6, 1.3); R.add(beam); glow(R, '#e6f2ff', 2.4, 0, 2.4, 15.4);
  // koltuklar: kırmızı şezlonglar (5 sıra), yanlarda eski arabalar
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const x = -7.5 + i * 3, z = -3 + r * 3.2; const g = group(R, x, 0, z); box(g, 0.9, 0.25, 1, '#9b2226', 0, 0.35, 0); const b = box(g, 0.9, 0.9, 0.12, '#ae2012', 0, 0.75, 0.5); b.rotation.x = -0.35; for (const s of [-1, 1]) box(g, 0.06, 0.4, 1, '#2b2b2b', s * 0.45, 0.2, 0); W.solid(x - 0.45, x + 0.45, z - 0.5, z + 0.6); W.seat(x, z - 0.1, FACE, 0.18); }
  for (const [x, z, c] of [[-14, 2, '#2a9d8f'], [14, 2, '#e9c46a'], [-14, 9, '#e76f51'], [14, 9, '#8ecae6']]) { box(R, 2, 0.9, 4, c, x, 0.75, z, { rough: 0.4, metal: 0.3 }); box(R, 1.8, 0.7, 2, '#ffffff55', x, 1.5, z + 0.3, { opacity: 0.5 }); for (const [dx, dz] of [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]]) { const w = cyl(R, 0.35, 0.35, 0.25, '#111', x + dx, 0.35, z + dz, 12); w.rotation.z = Math.PI / 2; } W.solid(x - 1.1, x + 1.1, z - 2.1, z + 2.1); }
  foodStand(R, -16, 14, Math.PI / 2, '#e63946', '🍿', 'Patlamış mısır al'); foodStand(R, 16, 14, -Math.PI / 2, '#ffd166', '🥤', 'Kola al');
  for (const z of [-6, 3, 12]) { pole(R, -18, z); pole(R, 18, z); bulbs(R, -18, z, 18, z, 4.9, 22); }
  W.inter({ x: 0, z: -7.5, r: 3.2, icon: '🎬', label: 'Perdede ne oynasın? Video seç', act: 'tv' });
  for (const x of [-12, 12]) W.inter({ x, z: -6, r: 2, icon: '🎬', label: 'Video seç', act: 'tv' });
  exitGate(R, 13.6, 'Sokağa dön'); W.spawn = { x: 0, z: 4.5, ry: Math.PI };
}

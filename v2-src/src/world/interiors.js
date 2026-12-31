import * as THREE from 'three';
import { box, cyl, sph, group, mat, glow, signMesh, patternTex, floor } from '../core/engine.js';
import { makeAvatar, animate } from '../core/avatar.js';
import { W } from './world.js';
import { BUILDINGS } from '../data/genres.js';

const RW = 24, RD = 18, RH = 6; // oda ölçüleri
const LOOKS = { garage: ['#2b2b30', '#ffb703', 'tile'], club: ['#0d0b14', '#ff3df2', 'tile'], courtyard: ['#e8d8b8', '#e76f51', 'rug'], rockbar: ['#5a2a22', '#e63946', 'wood'], cellar: ['#2e2b30', '#9d4edd', 'tile'], cafe: ['#efe3cf', '#2a9d8f', 'wood'], lounge: ['#2a1d16', '#d4a373', 'wood'] };
export const SCREEN = { ctx: null, tex: null, img: null, imgUrl: '' };

export function buildInterior(id) {
  TVS.length = 0; SCREEN.mesh = null;
  const b = BUILDINGS.find((x) => x.id === id); W.reset(id); const R = W.root; const [wallC, acc, fl] = LOOKS[b.style];
  W.bounds = { x1: -RW / 2, x2: RW / 2, z1: -RD / 2, z2: RD / 2 }; W.camBounds = { x1: -RW / 2 + 0.4, x2: RW / 2 - 0.4, z1: -RD / 2 + 0.4, z2: RD / 2 - 0.4, y2: RH - 0.4 };
  floor(R, RW, RD, patternTex(fl, shade(wallC, b.style === 'cafe' || b.style === 'courtyard' ? -0.25 : 0.25), shade(wallC, b.style === 'cafe' ? -0.35 : 0.15), 6));
  const wm = mat(wallC, { rough: 0.95 });
  for (const [w, d, x, z] of [[RW, 0.3, 0, -RD / 2], [RW, 0.3, 0, RD / 2], [0.3, RD, -RW / 2, 0], [0.3, RD, RW / 2, 0]]) W.wall(box(R, w, RH, d, wallC, x, RH / 2, z, { material: wm }));
  box(R, RW, 0.2, RD, shade(wallC, -0.3), 0, RH, 0, { noShadow: true });
  // tavan ışıkları
  for (let x = -8; x <= 8; x += 8) for (const z of [-2, 4]) { box(R, 0.6, 0.1, 0.6, '#fff3d6', x, RH - 0.1, z, { emissive: '#ffd9a0', ei: 1.4, noShadow: true }); glow(R, '#ffd9a0', 2.2, x, RH - 0.3, z); }
  // sahne + ekran
  box(R, 13, 0.6, 4, '#141414', 0, 0.3, -RD / 2 + 2); box(R, 13.2, 0.06, 4.1, acc, 0, 0.62, -RD / 2 + 2, { emissive: acc, ei: 0.8, noShadow: true }); W.solid(-6.5, 6.5, -RD / 2, -RD / 2 + 4);
  screen(R, 0, 3.4, -RD / 2 + 0.2, 9, 4.2);
  for (const s of [-1, 1]) { box(R, 1.2, 2.2, 1, '#111', s * 7.6, 1.1, -RD / 2 + 1.2); sph(R, 0.32, '#333', s * 7.6, 1.5, -RD / 2 + 1.72); W.solid(s * 7.6 - 0.6, s * 7.6 + 0.6, -RD / 2, -RD / 2 + 1.8); }
  stageLights(R, acc);
  band(R, b.style);
  // çıkış kapısı
  box(R, 2.4, 3, 0.12, '#1a120c', 0, 1.5, RD / 2 - 0.2); glow(R, '#7cff9a', 1.4, 0, 3.3, RD / 2 - 0.3); signMesh(R, 'ÇIKIŞ', '', '#0a3d1a', '#7cff9a', 1.4, 0, 3.3, RD / 2 - 0.28, Math.PI);
  W.inter({ x: 0, z: RD / 2 - 1.2, r: 1.8, icon: '🚪', label: 'Sokağa çık', act: 'exit', area: id });
  signMesh(R, b.name, '', '#000', acc, 7, 0, RH - 0.8, -RD / 2 + 0.22);
  DECOR[b.style](R, acc, wallC);
  tvSet(R, -5.6, 2.4, RD / 2 - 0.25, Math.PI, 2.6, 1.5); W.inter({ x: -5.6, z: RD / 2 - 1.7, r: 1.7, icon: '📺', label: 'TV: YouTube, araştır', act: 'tv' });
  W.spawn = { x: 0, z: 3.2, ry: Math.PI };
}
const shade = (c, k) => '#' + new THREE.Color(c).offsetHSL(0, 0, k * 0.5).getHexString();

export function screen(R, x, y, z, w, h) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 360; SCREEN.ctx = c.getContext('2d'); SCREEN.tex = new THREE.CanvasTexture(c); SCREEN.tex.colorSpace = THREE.SRGBColorSpace;
  box(R, w + 0.3, h + 0.3, 0.1, '#050505', x, y, z);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: SCREEN.tex, toneMapped: false })); m.position.set(x, y, z + 0.07); R.add(m); SCREEN.mesh = m; SCREEN.w = w; SCREEN.h = h;
}
/* sahne ekranı: çalan şarkının kapağı, adı, kimin listesinden olduğu ve ritim çubukları */
export function drawScreen(t, cur, label, playing) {
  const x = SCREEN.ctx; if (!x) return; const Wd = 768, H = 360;
  const g = x.createLinearGradient(0, 0, Wd, H); g.addColorStop(0, '#120a1f'); g.addColorStop(1, '#2a0f24'); x.fillStyle = g; x.fillRect(0, 0, Wd, H);
  if (cur) {
    if (SCREEN.imgUrl !== cur.big) { SCREEN.imgUrl = cur.big; SCREEN.img = new Image(); SCREEN.img.crossOrigin = 'anonymous'; SCREEN.img.src = cur.big || cur.img; }
    if (SCREEN.img?.complete && SCREEN.img.naturalWidth) { x.save(); x.globalAlpha = 0.18; x.drawImage(SCREEN.img, 0, -200, Wd, Wd); x.restore(); x.drawImage(SCREEN.img, 36, 40, 280, 280); }
    x.fillStyle = '#fff'; x.font = '800 40px Nunito, sans-serif'; wrap(x, cur.n, 350, 110, 390, 46, 2);
    x.fillStyle = '#ffb3d1'; x.font = '600 28px Nunito, sans-serif'; x.fillText(cur.a, 350, 210);
    x.fillStyle = '#9cf0c8'; x.font = '700 24px Nunito, sans-serif'; x.fillText('♪ ' + label, 350, 254);
  } else { x.fillStyle = '#fff'; x.font = '800 44px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('Müzik bekleniyor…', Wd / 2, H / 2); x.textAlign = 'left'; }
  for (let i = 0; i < 24; i++) { const v = playing ? (Math.sin(t * 6 + i * 0.7) * 0.5 + 0.5) * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + i))) : 0.05; x.fillStyle = `hsl(${300 + i * 3},90%,65%)`; x.fillRect(350 + i * 16, 330 - v * 50, 11, v * 50); }
  SCREEN.tex.needsUpdate = true;
}
function wrap(x, s, X, Y, w, lh, max) { const words = s.split(' '); let line = '', n = 0; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > w && line) { x.fillText(line, X, Y + n * lh); line = wd; if (++n >= max) return; } else line = t; } x.fillText(line, X, Y + n * lh); }

export function stageLights(R, acc, o = {}) {
  const cones = []; const top = o.top ?? RH, z0 = o.z ?? -RD / 2 + 2.4, n = o.n ?? 4, sp = o.sp ?? 3, len = o.len ?? 5.4;
  for (let k = 0; k < n; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(len * 0.2, len, 16, 1, true), new THREE.MeshBasicMaterial({ color: [acc, '#4cc9f0', '#ffd166', acc][k % 4], transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); c.position.set(-(n - 1) * sp / 2 + k * sp, top - len / 2, z0); R.add(c); cones.push(c); }
  W.updaters.push((dt, t) => cones.forEach((c, k) => { c.rotation.z = Math.sin(t * 0.9 + k) * 0.35; c.rotation.x = Math.cos(t * 0.7 + k) * 0.2; }));
}
/* sahnedeki grup: şarkı çalarken çalar, çalmazken bekler */
export const BAND = { members: [], playing: false };
export function band(R, style, o = {}) {
  BAND.members = []; const Z0 = o.z0 ?? -RD / 2, SP = o.sp ?? 3.6, Y = o.y ?? 0.6;
  const lineup = { garage: ['dj', 'mic'], club: ['dj'], courtyard: ['saz', 'drum', 'mic'], rockbar: ['guitar', 'bass', 'drums', 'mic'], cellar: ['guitar', 'bass', 'drums'], cafe: ['guitar', 'mic'], lounge: ['piano', 'bass', 'sax'], arena: ['guitar', 'bass', 'drums', 'mic', 'piano'], concert: ['saz', 'guitar', 'drums', 'mic'] }[style];
  lineup.forEach((inst, k) => {
    const x = lineup.length === 1 ? 0 : -SP + (k * 2 * SP) / (lineup.length - 1); const z = Z0 + (inst === 'drums' || inst === 'dj' ? 1.4 : 2.6);
    const p = makeAvatar({ hair: ['long', 'curly', 'short', 'mohawk'][k % 4], hairColor: ['#1b1b1b', '#6b4423', '#c0392b', '#d9b26a'][k % 4], top: ['jacket', 'tee', 'hoodie', 'shirt'][k % 4], topColor: ['#111111', '#e63946', '#1d3557', '#f4a261'][k % 4], beard: k % 2 ? 'full' : 'none' });
    p.position.set(x, Y, z); R.add(p); const ins = instrument(R, inst, x, z, Y); BAND.members.push({ p, inst, ins });
  });
  W.updaters.push((dt, t) => BAND.members.forEach((m, k) => {
    animate(m.p, BAND.playing && m.inst === 'mic' ? 'talk' : 'idle', t + k);
    const u = m.p.userData; if (!BAND.playing) return; const b = Math.sin(t * 8 + k);
    u.hips.position.y = 0.92 + Math.abs(b) * 0.03; u.head.rotation.x = Math.abs(b) * 0.18;
    if (m.inst === 'guitar' || m.inst === 'bass' || m.inst === 'saz') { u.armR.rotation.x = -0.9 + b * 0.3; u.armL.rotation.x = -1.1; u.armL.rotation.z = -0.4; }
    if (m.inst === 'drums' || m.inst === 'drum') { u.armL.rotation.x = -1 + Math.sin(t * 12) * 0.4; u.armR.rotation.x = -1 - Math.sin(t * 12) * 0.4; }
    if (m.inst === 'dj' || m.inst === 'piano') { u.armL.rotation.x = u.armR.rotation.x = -1.1 + b * 0.08; }
    if (m.inst === 'sax') { u.armL.rotation.x = u.armR.rotation.x = -1.3; u.head.rotation.x = -0.1; }
    if (m.inst === 'mic') { u.armR.rotation.x = -1.7; }
  }));
}
function instrument(R, kind, x, z, y = 0.6) {
  const g = group(R, x, y, z);
  if (kind === 'guitar' || kind === 'bass' || kind === 'saz') { const c = kind === 'saz' ? '#a0522d' : kind === 'bass' ? '#1d3557' : '#e63946'; const body = kind === 'saz' ? new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(c)) : new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.08), mat(c)); body.position.set(0.05, 1.05, 0.25); body.rotation.z = 0.6; g.add(body); const neck = box(g, 0.06, kind === 'saz' ? 1.1 : 0.8, 0.05, '#3a2414', -0.3, 1.35, 0.25); neck.rotation.z = 1.6; }
  if (kind === 'drums' || kind === 'drum') { cyl(g, 0.35, 0.35, 0.5, '#e63946', 0, 0.25, 0.6, 16); for (const s of [-1, 1]) { cyl(g, 0.22, 0.22, 0.25, '#f1faee', s * 0.55, 0.65, 0.5, 14); cyl(g, 0.3, 0.3, 0.02, '#c9a227', s * 0.75, 1.15, 0.3, 14); } }
  if (kind === 'dj') { box(g, 2.2, 1, 0.8, '#111', 0, 0.5, 0.7); for (const s of [-1, 1]) cyl(g, 0.3, 0.3, 0.04, '#333', s * 0.55, 1.03, 0.7, 20); box(g, 2.3, 0.06, 0.06, '#ff3df2', 0, 0.2, 1.11, { emissive: '#ff3df2', ei: 2 }); }
  if (kind === 'piano') { box(g, 1.8, 0.9, 0.9, '#111', 0, 0.45, 0.8, { rough: 0.3 }); box(g, 1.7, 0.05, 0.25, '#f8f8f8', 0, 0.92, 0.45); }
  if (kind === 'sax') { const s = cyl(g, 0.05, 0.12, 0.6, '#c9a227', 0, 1.2, 0.3, 10, { metal: 0.8, rough: 0.3 }); s.rotation.x = 0.3; }
  if (kind === 'mic') { cyl(g, 0.02, 0.02, 1.5, '#333', 0, 0.75, 0.5, 6); sph(g, 0.06, '#555', 0, 1.55, 0.5); }
  return g;
}

/* ---------- türe özel iç detaylar ve yapılacak şeyler ---------- */
const FACE_STAGE = Math.PI; // oturan kişi sahneye (−z) bakar
function sofa(R, x, z, c) { const g = group(R, x, 0, z); box(g, 2.4, 0.45, 0.9, c, 0, 0.3, 0); box(g, 2.4, 0.7, 0.25, shade(c, -0.15), 0, 0.7, 0.4); for (const s of [-1, 1]) box(g, 0.25, 0.6, 0.9, shade(c, -0.15), s * 1.2, 0.45, 0); W.solid(x - 1.3, x + 1.3, z - 0.45, z + 0.55); for (const s of [-0.55, 0.55]) W.seat(x + s, z, FACE_STAGE, 0.1); }
function stool(R, x, z, c) { cyl(R, 0.22, 0.22, 0.08, c, x, 0.78, z, 12); cyl(R, 0.04, 0.04, 0.78, '#333', x, 0.39, z, 6); W.seat(x, z, FACE_STAGE, 0.38); }
function bar(R, x, z, w, acc) { box(R, w, 1.1, 0.8, '#4a2c1a', x, 0.55, z); box(R, w + 0.2, 0.08, 1, '#c9a227', x, 1.12, z, { metal: 0.5, rough: 0.4 }); box(R, w, 2.2, 0.3, '#2a1a10', x, 1.9, z - 1.4); for (let k = 0; k < 8; k++) cyl(R, 0.06, 0.06, 0.3, ['#2a9d8f', '#e9c46a', '#e76f51', '#8ecae6'][k % 4], x - w / 2 + 0.4 + k * (w - 0.8) / 7, 2.15, z - 1.3, 8, { emissive: acc, ei: 0.15 }); W.solid(x - w / 2, x + w / 2, z - 1.6, z + 0.4); W.inter({ x, z: z + 1, r: 1.6, icon: '🥤', label: 'Bir şey iç', act: 'drink' }); }
function danceFloor(R, acc) { const tiles = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const m = box(R, 0.95, 0.04, 0.95, '#222', -2.5 + i, 0.02, -4.3 + j, { noShadow: true, material: new THREE.MeshStandardMaterial({ color: '#222', emissive: acc, emissiveIntensity: 0 }) }); tiles.push(m); } W.danceZone = { x1: -3, x2: 3, z1: -4.8, z2: -0.8 }; W.inter({ x: 0, z: -2.8, r: 2.2, icon: '💃', label: 'Dans et', act: 'dance' }); W.updaters.push((dt, t) => tiles.forEach((m, k) => { m.material.emissiveIntensity = BAND.playing ? Math.max(0, Math.sin(t * 5 + k * 1.3)) * 1.2 : 0.05; })); }
function crate(R, x, z, label = 'Listemden şarkı seç') { box(R, 1.6, 0.6, 0.7, '#8b5a2b', x, 0.3, z); for (let k = 0; k < 10; k++) box(R, 0.04, 0.5, 0.5, ['#111', '#e63946', '#1d3557', '#ffd166'][k % 4], x - 0.65 + k * 0.14, 0.7, z, { noShadow: true }); W.solid(x - 0.8, x + 0.8, z - 0.35, z + 0.35); W.inter({ x, z: z + 1, r: 1.5, icon: '💿', label, act: 'pick' }); }
function jukebox(R, x, z, acc) { box(R, 1, 1.8, 0.7, '#5a1a10', x, 0.9, z); const a = cyl(R, 0.5, 0.5, 0.7, acc, x, 1.8, z, 16, { emissive: acc, ei: 0.6 }); a.rotation.x = Math.PI / 2; a.scale.set(1, 1, 1); box(R, 0.8, 0.5, 0.05, '#ffe9a8', x, 1.1, z + 0.36, { emissive: '#ffcf8a', ei: 1 }); glow(R, acc, 2, x, 1.6, z + 0.5); W.solid(x - 0.5, x + 0.5, z - 0.35, z + 0.35); W.inter({ x, z: z + 1, r: 1.5, icon: '🎶', label: 'Müzik kutusu: listemden seç', act: 'pick' }); }
function plant(R, x, z) { cyl(R, 0.3, 0.22, 0.5, '#8b5a2b', x, 0.25, z, 10); sph(R, 0.5, '#40916c', x, 0.95, z); W.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3); }
function poster(R, x, y, z, ry, c) { const m = box(R, 1.2, 1.6, 0.03, c, x, y, z, { noShadow: true }); m.rotation.y = ry; }
const DECOR = {
  garage(R, acc) { danceFloor(R, acc); for (const x of [-9, 9]) for (let k = 0; k < 3; k++) poster(R, x * 1.28, 2.6, -4 + k * 4, x < 0 ? Math.PI / 2 : -Math.PI / 2, ['#ff3d6e', '#3de0ff', acc][k]); for (const x of [-8, 8]) sofa(R, x, 3, '#3a3a40'); crate(R, -9, 7); box(R, 1, 1.8, 0.8, '#111', 9.5, 0.9, 7, { emissive: '#3de0ff', ei: 0.2 }); glow(R, '#3de0ff', 2, 9.5, 1.4, 7.5); W.solid(9, 10, 6.6, 7.4); },
  club(R, acc) { danceFloor(R, acc); const ball = sph(R, 0.5, '#ddd', 0, RH - 1, -2, { metal: 1, rough: 0.15 }); W.updaters.push((dt) => { ball.rotation.y += dt; }); bar(R, 7, 5.5, 6, acc); for (const x of [5, 6.5, 8, 9.5]) stool(R, x, 6.6, '#ff3df2'); for (const x of [-8.5, -5.5]) sofa(R, x, 5.5, '#2b1a3a'); crate(R, -9.5, 1); },
  courtyard(R, acc) { floor(R, 8, 5, patternTex('rug', '#9e2a2b', '#e09f3e', 1), 0, 2.5, 1); for (let i = 0; i < 6; i++) { const x = -3.5 + i * 1.4; box(R, 0.9, 0.18, 0.9, ['#9e2a2b', '#335c67', '#e09f3e'][i % 3], x, 0.09, 3.4); W.seat(x, 3.4, FACE_STAGE, -0.32); } box(R, 1.2, 0.9, 0.7, '#6b3a1e', -9.5, 0.45, 6); cyl(R, 0.18, 0.2, 0.4, '#c0c0c0', -9.5, 1.1, 6, 10); W.solid(-10.1, -8.9, 5.65, 6.35); W.inter({ x: -9.5, z: 7, r: 1.6, icon: '🍵', label: 'Çay iç', act: 'drink' }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = box(R, 0.3, 0.45, 0.3, '#b5482a', s * 11.5, 3.4, -5 + k * 5, { emissive: '#ff8c42', ei: 1.2 }); void l; glow(R, '#ffae5c', 1.5, s * 11.4, 3.4, -5 + k * 5); } crate(R, 9, 6, 'Plaklardan seç'); for (const x of [-7, 7]) plant(R, x, 7.5); },
  rockbar(R, acc) { danceFloor(R, acc); bar(R, -7, 5.5, 6, acc); for (const x of [-9.5, -8, -6.5, -5]) stool(R, x, 6.6, '#111'); jukebox(R, 9.6, 6.5, acc); box(R, 2.4, 0.8, 1.3, '#1b4332', 7, 0.8, 2); box(R, 2.5, 0.1, 1.4, '#3a2414', 7, 1.2, 2); W.solid(5.8, 8.2, 1.35, 2.65); for (let k = 0; k < 4; k++) poster(R, -11.8, 2.8, -6 + k * 2, Math.PI / 2, ['#ffd23f', '#e63946', '#4cc9f0', '#f1faee'][k]); },
  cellar(R, acc) { danceFloor(R, acc); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = -6 + k * 4; cyl(R, 0.05, 0.08, 0.5, '#333', s * 11.7, 2.6, z, 6); sph(R, 0.1, '#ff9a3c', s * 11.7, 2.95, z, { emissive: '#ff7b2e', ei: 3 }); glow(R, '#ff7b2e', 1.8, s * 11.6, 3.05, z); } bar(R, 7, 6, 5, acc); for (const x of [5.5, 7, 8.5]) stool(R, x, 7.1, '#222'); for (const x of [-8.5]) sofa(R, x, 5.5, '#2a1a2e'); crate(R, -9.8, 1.5); },
  cafe(R, acc) { for (let k = 0; k < 5; k++) box(R, 0.4, 2.6, 1.4, '#6b4f3a', -11.6, 1.3, -6 + k * 3); for (let k = 0; k < 40; k++) box(R, 0.05, 0.32, 0.32, ['#111', '#e63946', '#1d3557', '#ffd166', '#2a9d8f'][k % 5], -11.3, 0.5 + (k % 4) * 0.6, -6.5 + Math.floor(k / 4) * 1.4, { noShadow: true }); W.solid(-12, -11.3, -7, 7); crate(R, -9.5, 3); crate(R, -9.5, -1.5, 'Plakları karıştır');
    for (const [x, z] of [[3, 2], [7, 2], [3, 6], [7, 6]]) { cyl(R, 0.55, 0.55, 0.05, '#c9a27a', x, 0.75, z, 14); cyl(R, 0.06, 0.06, 0.75, '#555', x, 0.37, z, 6); sph(R, 0.05, '#fff', x, 0.86, z, { emissive: '#ffd27a', ei: 2 }); W.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5); W.seat(x, z + 0.9, FACE_STAGE, 0.1); W.seat(x - 0.9, z, -Math.PI / 2 + Math.PI, 0.1); }
    for (const z of [-4, 0]) { box(R, 1.6, 2.2, 1.6, '#2a9d8f', 10.8, 1.1, z, { opacity: 0.6 }); W.seat(10.8, z, -Math.PI / 2, 0.1); const h = cyl(R, 0.12, 0.12, 0.05, '#111', 10.8, 1.5, z + 0.4, 10); void h; } box(R, 2.4, 1.1, 0.8, '#6b4f3a', 6, 0.55, -5.5); box(R, 0.6, 0.6, 0.5, '#c0c0c0', 6, 1.4, -5.5, { metal: 0.7, rough: 0.3 }); W.solid(4.8, 7.2, -5.9, -5.1); W.inter({ x: 6, z: -4.5, r: 1.5, icon: '☕', label: 'Kahve al', act: 'drink' }); for (const x of [-4, 0]) plant(R, x, 7.6); },
  lounge(R, acc) { for (const [x, z] of [[-6, 1], [-2, 4], [2, 4], [6, 1], [-6, 6], [6, 6]]) { cyl(R, 0.5, 0.5, 0.05, '#3a2414', x, 0.75, z, 16); cyl(R, 0.06, 0.06, 0.75, '#c9a227', x, 0.37, z, 6); sph(R, 0.06, '#fff', x, 0.86, z, { emissive: '#ffb86b', ei: 2.5 }); glow(R, '#ffb86b', 0.8, x, 0.95, z); W.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45); W.seat(x, z + 0.9, FACE_STAGE, 0.1); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(R, 0.15, 3, 0.6, '#c9a227', s * 11.8, 2.5, -5 + k * 5, { metal: 0.6, rough: 0.35 }); bar(R, 8.5, 7.6, 4, acc); jukebox(R, -10, 7, acc); },
};

/* ---------- TV: ekranda o alanda açık olan video yazar ---------- */
export const TVS = [];
export function tvSet(R, x, y, z, ry, w, h) {
  const g = group(R, x, y, z); g.rotation.y = ry; box(g, w + 0.2, h + 0.2, 0.12, '#0a0a0c', 0, 0, 0, { rough: 0.4 });
  const c = document.createElement('canvas'); c.width = 512; c.height = 288; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.z = 0.07; g.add(m);
  const tv = { c, tex, mesh: m, w, h }; TVS.push(tv); drawTV(tv, null); return tv;
}
export function drawTV(tv, v) {
  const x = tv.c.getContext('2d'); const g = x.createLinearGradient(0, 0, 512, 288); g.addColorStop(0, v ? '#2a0d0d' : '#10131c'); g.addColorStop(1, v ? '#120606' : '#1b1430'); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
  x.textAlign = 'center'; x.fillStyle = v ? '#ff4d4d' : '#ffffff55'; x.beginPath(); x.roundRect(216, 64, 80, 56, 14); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(246, 78); x.lineTo(246, 106); x.lineTo(270, 92); x.fill();
  x.font = '800 26px Nunito, sans-serif'; x.fillStyle = '#fff'; x.fillText(v ? (v.t.length > 34 ? v.t.slice(0, 33) + '…' : v.t) : 'YouTube · Araştır · Uygulamalar', 256, 170);
  x.font = '700 20px Nunito, sans-serif'; x.fillStyle = '#ffd166'; x.fillText(v ? '▶ ' + v.byName + ' izliyor' : 'Açmak için yanına gel', 256, 210); tv.tex.needsUpdate = true;
}

/* ---------- ev: salon, kanepe, TV ---------- */
// Ev süsleme seçenekleri (social.js DEFAULT_DECO ile aynı anahtarlar)
export const DECO_OPTS = {
  wall: [['krem', 'Krem', '#f1e3c6'], ['gece', 'Gece mavisi', '#2b3a55'], ['kiremit', 'Kiremit', '#c96f4a'], ['adacayi', 'Adaçayı', '#a3b18a'], ['tugla', 'Tuğla', '#9c4a32']],
  floor: [['acik', 'Açık ahşap', ['#a47148', '#8b5e3c']], ['koyu', 'Koyu ahşap', ['#5c3d2e', '#4a3024']], ['beton', 'Beton', ['#8d8d8d', '#7f7f7f']], ['dama', 'Dama', ['#eeeeee', '#222222']]],
  rug: [['safran', 'Safran', ['#e9c46a', '#2a9d8f']], ['kilim', 'Kilim', ['#9e2a2b', '#e09f3e']], ['gece', 'Gece', ['#1d3557', '#a8dadc']], ['yok', 'Halı yok', null]],
  sofa: [['#2a9d8f', 'Turkuaz'], ['#9b2226', 'Bordo'], ['#3d405b', 'Lacivert'], ['#e9c46a', 'Hardal'], ['#6b705c', 'Haki']],
  light: [['#ffd9a0', 'Sıcak'], ['#ff5fd2', 'Neon pembe'], ['#6ec6ff', 'Buz mavisi'], ['#8cff9a', 'Nane'], ['#ffb26b', 'Gün batımı']],
};
const pick = (k, v) => DECO_OPTS[k].find((o) => o[0] === v) || DECO_OPTS[k][0];
function albumPoster(R, url, x, y, z, ry, wd = 1.5) {
  const hd = wd === 1.5 ? 1.5 : wd * 0.6; const g = group(R, x, y, z); g.rotation.y = ry; box(g, wd, hd, 0.08, wd === 1.5 ? '#111' : '#c9a227', 0, 0, 0, { noShadow: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wd - 0.18, hd - 0.18), new THREE.MeshBasicMaterial({ color: '#333' })); m.position.z = 0.05; g.add(m);
  if (url) new THREE.TextureLoader().setCrossOrigin('anonymous').load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; m.material.map = t; m.material.color.set('#fff'); m.material.needsUpdate = true; });
}
export function buildHome(deco = {}, mine = true) {
  TVS.length = 0; SCREEN.mesh = null;
  W.reset('home'); const R = W.root; const w = 16, d = 12;
  W.bounds = { x1: -w / 2, x2: w / 2, z1: -d / 2, z2: d / 2 }; W.camBounds = { x1: -w / 2 + 0.4, x2: w / 2 - 0.4, z1: -d / 2 + 0.4, z2: d / 2 - 0.4, y2: 4.4 };
  const fl = pick('floor', deco.floor)[2]; floor(R, w, d, deco.floor === 'dama' ? patternTex('tile', fl[0], fl[1], 8) : patternTex(deco.floor === 'beton' ? 'tile' : 'wood', fl[0], fl[1], 4));
  const rg = pick('rug', deco.rug)[2]; if (rg) floor(R, 6, 4, patternTex('rug', rg[0], rg[1], 1), 0, 0.5, 1);
  const wc = pick('wall', deco.wall); const wm = wc[0] === 'tugla' ? new THREE.MeshStandardMaterial({ map: patternTex('brick', '#9c4a32', '#7e3a26', 6), roughness: 0.95 }) : mat(wc[2]);
  for (const [a, b, x, z] of [[w, 0.3, 0, -d / 2], [w, 0.3, 0, d / 2], [0.3, d, -w / 2, 0], [0.3, d, w / 2, 0]]) W.wall(box(R, a, 4.8, b, wc[2], x, 2.4, z, { material: wm }));
  box(R, w, 0.2, d, '#e8d5b0', 0, 4.8, 0, { noShadow: true });
  tvSet(R, 0, 2.4, -d / 2 + 0.2, 0, 7, 3.9); box(R, 4, 0.5, 0.6, '#3a2a1e', 0, 0.25, -d / 2 + 0.6); W.solid(-2, 2, -d / 2, -d / 2 + 0.9);
  W.inter({ x: 0, z: -2.5, r: 2.2, icon: '📺', label: 'TV: YouTube, araştır', act: 'tv' });
  sofa(R, 0, 2.6, deco.sofa || '#2a9d8f');
  const lc = deco.light || '#ffd9a0';
  for (const s of [-1, 1]) { cyl(R, 0.15, 0.25, 1.6, '#333', s * 4, 0.8, 3.2, 8); sph(R, 0.3, '#fff1c1', s * 4, 1.75, 3.2, { emissive: lc, ei: 1.5 }); glow(R, lc, 2, s * 4, 1.75, 3.2); }
  const pl = Math.max(0, Math.min(4, deco.plants ?? 2)); [[-6.8, -4.8], [6.8, -4.8], [-6.8, 4.6], [6.8, 4.6]].slice(0, pl).forEach(([x, z]) => plant(R, x, z));
  crate(R, -6, 3, 'Plaklarımdan çal');
  if (deco.shelf !== false) { box(R, 1.6, 3, 0.4, '#7a4d2c', -6.8, 1.5, 0); for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) box(R, 0.06, 0.32, 0.3, ['#e63946', '#f1faee', '#457b9d', '#ffd166', '#2a9d8f'][(i + k) % 5], -7.3 + i * 0.2, 0.55 + k * 0.7, 0, { noShadow: true }); W.solid(-7.6, -6.4, -0.3, 0.3); }
  if (deco.fairy !== false) for (let i = 0; i < 26; i++) { const x = -7.6 + i * 0.6; sph(R, 0.06, '#fff', x, 4.2 - Math.sin((i / 25) * Math.PI) * 0.4, -d / 2 + 0.25, { emissive: lc, ei: 2.5, noShadow: true }); }
  if (deco.disco) { const b = sph(R, 0.45, '#ddd', 0, 4.1, 0.5, { metal: 1, rough: 0.15 }); W.updaters.push((dt) => (b.rotation.y += dt)); glow(R, '#fff', 3, 0, 4.1, 0.5); }
  if (deco.beanbags) for (const [x, z, c] of [[-4.5, -1.2, '#e76f51'], [4.5, -1.2, '#457b9d']]) { const m = sph(R, 0.6, c, x, 0.4, z, { rough: 0.9 }); m.scale.y = 0.65; W.seat(x, z, Math.PI, 0.35); }
  (deco.posters || []).slice(0, 4).forEach((u, i) => albumPoster(R, u, i < 2 ? -w / 2 + 0.2 : w / 2 - 0.2, 2.7, i % 2 ? 2.6 : -2.6, i < 2 ? Math.PI / 2 : -Math.PI / 2));
  (deco.photos || []).slice(0, 3).forEach((u, i) => albumPoster(R, u, [-5.6, 5.6, -4][i], [2.6, 2.6, 2.4][i], [-d / 2 + 0.25, -d / 2 + 0.25, d / 2 - 0.25][i], i < 2 ? 0 : Math.PI, 1.9));
  if (deco.neon) { signMesh(R, deco.neon.slice(0, 16), '', '#0000', lc, 5, 0, 4.15, -d / 2 + 0.3); glow(R, lc, 4, 0, 4.15, -d / 2 + 0.6); }
  // ziyaretçi defteri: kapının yanında küçük masa
  box(R, 1, 0.9, 0.6, '#5c3d2e', 3, 0.45, d / 2 - 0.7); box(R, 0.6, 0.06, 0.45, '#f1e3c6', 3, 0.93, d / 2 - 0.7, { noShadow: true }); W.solid(2.5, 3.5, d / 2 - 1, d / 2);
  W.inter({ x: 3, z: d / 2 - 1.6, r: 1.6, icon: '📖', label: 'Ziyaretçi defteri', act: 'book' });
  if (mine) W.inter({ x: -3, z: d / 2 - 1.4, r: 1.6, icon: '🎨', label: 'Evini düzenle', act: 'deco' });
  box(R, 1.6, 2.6, 0.12, '#7a4d2c', 0, 1.3, d / 2 - 0.2); W.inter({ x: 0, z: d / 2 - 1.2, r: 1.8, icon: '🚪', label: 'Sokağa çık', act: 'exit', area: 'home' });
  W.spawn = { x: 0, z: d / 2 - 2, ry: Math.PI };
}

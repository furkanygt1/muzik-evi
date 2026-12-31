import * as THREE from 'three';
import { mat } from './engine.js';

// Karakter seçenekleri (ana sayfadaki oluşturucu bunları gösterir)
export const LOOK_OPTS = {
  body: [['slim', 'İnce'], ['regular', 'Normal'], ['broad', 'Geniş']],
  skin: ['#f6d7c3', '#eac09c', '#d6a179', '#b57c55', '#8a5638', '#5c3a26'],
  hair: [['none', 'Kel'], ['short', 'Kısa'], ['buzz', 'Asker'], ['curly', 'Kıvırcık'], ['long', 'Uzun'], ['bun', 'Topuz'], ['mohawk', 'Mohikan']],
  hairColor: ['#1b1b1b', '#3b2416', '#6b4423', '#a0703c', '#d9b26a', '#c0392b', '#8e44ad', '#ecf0f1'],
  beard: [['none', 'Yok'], ['stubble', 'Kirli sakal'], ['mustache', 'Bıyık'], ['goatee', 'Keçi'], ['full', 'Gür']],
  top: [['tee', 'Tişört'], ['hoodie', 'Kapüşonlu'], ['jacket', 'Ceket'], ['shirt', 'Gömlek']],
  topColor: ['#f1faee', '#1d3557', '#e63946', '#2a9d8f', '#f4a261', '#111111', '#6a4c93', '#ffd166'],
  pants: ['#22223b', '#3d5a80', '#6b705c', '#111111', '#bc6c25', '#e9edc9'],
  shoes: ['#f8f9fa', '#111111', '#e63946', '#8d6e63'],
  hat: [['none', 'Yok'], ['beanie', 'Bere'], ['cap', 'Kep'], ['fedora', 'Fötr'], ['headphones', 'Kulaklık']],
  glasses: [['none', 'Yok'], ['round', 'Yuvarlak'], ['sun', 'Güneş']],
};
export const DEFAULT_LOOK = { body: 'regular', skin: '#eac09c', hair: 'short', hairColor: '#3b2416', beard: 'none', top: 'hoodie', topColor: '#1d3557', pants: '#22223b', shoes: '#f8f9fa', hat: 'none', glasses: 'none' };

const cap = (r, h, c) => new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 12), mat(c, { rough: 0.7 }));
const add = (p, m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };

/* Yumuşak hatlı alçak poligon karakter. userData: parçalar (animasyon için). */
export function makeAvatar(look = DEFAULT_LOOK) {
  const L = { ...DEFAULT_LOOK, ...look };
  const W = L.body === 'slim' ? 0.85 : L.body === 'broad' ? 1.18 : 1;
  const root = new THREE.Group(); const u = root.userData;
  const hips = new THREE.Group(); hips.position.y = 0.92; root.add(hips); u.hips = hips;
  // gövde
  const torso = add(hips, cap(0.22 * W, 0.38, L.topColor), 0, 0.33, 0); torso.scale.z = 0.72; u.torso = torso;
  if (L.top === 'hoodie') { const hood = add(hips, cap(0.17, 0.04, L.topColor), 0, 0.62, -0.1); hood.rotation.x = 1.2; }
  if (L.top === 'jacket') { add(hips, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.02), mat('#f1faee')), 0, 0.34, 0.165); }
  if (L.top === 'shirt') { for (let i = 0; i < 3; i++) add(hips, new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), mat('#eeeeee')), 0, 0.46 - i * 0.12, 0.165); }
  // kafa
  const head = new THREE.Group(); head.position.set(0, 0.86, 0); hips.add(head); u.head = head;
  add(head, new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), mat(L.skin, { rough: 0.6 })), 0, 0, 0).scale.set(1, 1.08, 1);
  for (const s of [-1, 1]) { add(head, new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat('#1a1a1a')), s * 0.07, 0.02, 0.18); add(head, new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(L.skin)), s * 0.2, -0.01, 0); }
  add(head, new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.01), mat('#7a3b2e')), 0, -0.08, 0.19);
  hairMesh(head, L);
  beardMesh(head, L);
  if (L.glasses !== 'none') { for (const s of [-1, 1]) { const g = add(head, new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16), mat('#111')), s * 0.075, 0.02, 0.19); if (L.glasses === 'sun') add(head, new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), mat('#111', { rough: 0.2 })), s * 0.075, 0.02, 0.192); } add(head, new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), mat('#111')), 0, 0.025, 0.195); }
  hatMesh(head, L);
  // kollar
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.28 * W, 0.6, 0); hips.add(arm);
    add(arm, cap(0.065 * W, 0.42, L.topColor), 0, -0.25, 0);
    add(arm, new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(L.skin)), 0, -0.52, 0);
    u[s < 0 ? 'armL' : 'armR'] = arm;
  }
  // bacaklar
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.1 * W, 0, 0); hips.add(leg);
    add(leg, cap(0.085 * W, 0.6, L.pants), 0, -0.42, 0);
    const shoe = add(leg, new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.24), mat(L.shoes, { rough: 0.5 })), 0, -0.86, 0.04);
    u[s < 0 ? 'legL' : 'legR'] = leg; void shoe;
  }
  u.look = L;
  return root;
}
function hairMesh(head, L) {
  const c = mat(L.hairColor, { rough: 0.9 }); const H = (g, x, y, z) => add(head, new THREE.Mesh(g, c), x, y, z);
  switch (L.hair) {
    case 'short': H(new THREE.SphereGeometry(0.212, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.03, -0.01).scale.set(1, 1.05, 1); break;
    case 'buzz': H(new THREE.SphereGeometry(0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), 0, 0.02, 0); break;
    case 'curly': for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; H(new THREE.SphereGeometry(0.075, 8, 6), Math.cos(a) * 0.15, 0.13 + (i % 2) * 0.05, Math.sin(a) * 0.15 - 0.02); } H(new THREE.SphereGeometry(0.13, 10, 8), 0, 0.2, 0); break;
    case 'long': H(new THREE.SphereGeometry(0.215, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), 0, 0.03, -0.01); H(new THREE.BoxGeometry(0.38, 0.36, 0.12), 0, -0.12, -0.13); break;
    case 'bun': H(new THREE.SphereGeometry(0.212, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.03, -0.01); H(new THREE.SphereGeometry(0.09, 10, 8), 0, 0.2, -0.14); break;
    case 'mohawk': for (let i = 0; i < 6; i++) H(new THREE.BoxGeometry(0.05, 0.12, 0.06), 0, 0.2 + Math.sin((i / 5) * Math.PI) * 0.03, 0.12 - i * 0.055); break;
  }
}
function beardMesh(head, L) {
  const c = mat(L.hairColor, { rough: 0.95 });
  if (L.beard === 'stubble') { const m = add(head, new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 12, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.6, Math.PI * 0.26), new THREE.MeshStandardMaterial({ color: L.hairColor, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 1 })), 0, 0, 0); m.scale.set(1.02, 1.1, 1.02); m.castShadow = false; } // kafa küresiyle aynı ölçek: tırtık olmasın
  if (L.beard === 'mustache') add(head, new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), c), 0, -0.055, 0.19);
  if (L.beard === 'goatee') { add(head, new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.03), c), 0, -0.055, 0.19); add(head, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.05), c), 0, -0.15, 0.16); }
  if (L.beard === 'full') add(head, new THREE.Mesh(new THREE.SphereGeometry(0.212, 16, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.4), c), 0, -0.01, 0.01);
}
function hatMesh(head, L) {
  const c = mat(L.topColor === '#111111' ? '#e63946' : '#111', { rough: 0.8 });
  if (L.hat === 'beanie') { add(head, new THREE.Mesh(new THREE.SphereGeometry(0.222, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), c), 0, 0.04, 0); add(head, new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.03, 6, 20), c), 0, 0.06, 0).rotation.x = Math.PI / 2; }
  if (L.hat === 'cap') { add(head, new THREE.Mesh(new THREE.SphereGeometry(0.218, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), c), 0, 0.04, 0); add(head, new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.16), c), 0, 0.07, 0.2); }
  if (L.hat === 'fedora') { add(head, new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.02, 24), c), 0, 0.12, 0); add(head, new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 20), c), 0, 0.21, 0); }
  if (L.hat === 'headphones') { const h = add(head, new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 20, Math.PI), mat('#222')), 0, 0.03, 0); h.rotation.y = Math.PI / 2; for (const s of [-1, 1]) add(head, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), mat('#ff3d6e')), s * 0.22, 0, 0).rotation.z = Math.PI / 2; }
}

/* Animasyonlar: idle, walk (hız 0..1), sit, dance, talk */
export function animate(av, kind, t, spd = 1) {
  const u = av.userData; if (!u.hips) return;
  const w = Math.sin(t * 9) * 0.6 * spd;
  u.hips.position.y = 0.92; u.hips.rotation.set(0, 0, 0); u.head.rotation.set(0, 0, 0);
  for (const k of ['armL', 'armR', 'legL', 'legR']) u[k].rotation.set(0, 0, 0);
  if (kind === 'walk') { u.legL.rotation.x = w; u.legR.rotation.x = -w; u.armL.rotation.x = -w * 0.8; u.armR.rotation.x = w * 0.8; u.hips.position.y = 0.92 + Math.abs(Math.cos(t * 9)) * 0.04 * spd; }
  else if (kind === 'sit') { u.hips.position.y = 0.5; u.legL.rotation.x = u.legR.rotation.x = -1.45; u.armL.rotation.x = u.armR.rotation.x = -0.5; u.head.rotation.x = Math.sin(t * 2) * 0.05; }
  else if (kind === 'dance') { const b = Math.sin(t * 7); u.hips.position.y = 0.92 + Math.abs(b) * 0.08; u.hips.rotation.y = Math.sin(t * 3.5) * 0.35; u.armL.rotation.z = -1.2 - b * 0.5; u.armR.rotation.z = 1.2 + b * 0.5; u.head.rotation.x = Math.abs(b) * 0.2; u.legL.rotation.x = b * 0.3; u.legR.rotation.x = -b * 0.3; }
  // ek dans figürleri: herkes aynı saati (Date.now) kullanınca senkron görünür
  else if (kind === 'dance2') { const b = Math.sin(t * 6); u.hips.position.y = 0.92 + Math.abs(b) * 0.05; u.armL.rotation.z = -2.6 + Math.sin(t * 6) * 0.35; u.armR.rotation.z = 2.6 + Math.sin(t * 6 + Math.PI) * 0.35; u.hips.rotation.z = b * 0.08; u.legL.rotation.z = -Math.max(0, b) * 0.2; u.legR.rotation.z = Math.max(0, -b) * 0.2; u.head.rotation.z = -b * 0.15; }
  else if (kind === 'dance3') { const ph = (t * 1.2) % 2; const j = Math.max(0, Math.sin(t * 8)); u.hips.rotation.y = ph < 1 ? ph * Math.PI * 2 : 0; u.hips.position.y = 0.92 + j * 0.16; u.legL.rotation.x = -j * 0.6; u.legR.rotation.x = -j * 0.6; u.armL.rotation.z = -0.9 - j; u.armR.rotation.z = 0.9 + j; }
  else if (kind === 'dance4') { const st = Math.floor(t * 4) % 4; const P = [[-1.5, 0, 0.3, 0], [0, 1.5, 0, 0.3], [-1.5, 1.5, 0.3, 0.3], [0, 0, 0, 0]][st]; u.armL.rotation.x = P[0]; u.armR.rotation.x = -P[1]; u.armL.rotation.z = -0.15; u.armR.rotation.z = 0.15; u.head.rotation.y = [0.4, -0.4, 0, 0][st]; u.hips.rotation.y = [0.2, -0.2, 0, 0][st]; u.legL.rotation.x = -P[2]; u.legR.rotation.x = -P[3]; }
  else if (kind === 'talk') { u.armR.rotation.x = -0.6 + Math.sin(t * 4) * 0.25; u.head.rotation.y = Math.sin(t * 1.3) * 0.15; }
  else { u.hips.position.y = 0.92 + Math.sin(t * 2) * 0.008; u.armL.rotation.z = -0.05; u.armR.rotation.z = 0.05; u.head.rotation.y = Math.sin(t * 0.6) * 0.12; }
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 900);
const Q = localStorage.getItem('ms.gfx') || (isMobile ? 'orta' : 'yuksek');

export const renderer = new THREE.WebGLRenderer({ antialias: Q !== 'dusuk', powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, Q === 'yuksek' ? 2 : Q === 'orta' ? 1.5 : 1));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = Q !== 'dusuk';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 400);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* --- küçük yardımcılar: aynı renkte malzemeyi tekrar kullan --- */
const MATS = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!MATS.has(key)) {
    const m = o.basic ? new THREE.MeshBasicMaterial({ color, transparent: !!o.opacity, opacity: o.opacity ?? 1 })
      : new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, emissive: o.emissive || '#000', emissiveIntensity: o.ei ?? 1, transparent: !!o.opacity, opacity: o.opacity ?? 1, map: o.map || null });
    MATS.set(key, m);
  }
  return MATS.get(key);
}
export function box(parent, w, h, d, color, x, y, z, o) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o?.material || mat(color, o));
  m.position.set(x, y, z); m.castShadow = !o?.noShadow; m.receiveShadow = true; parent.add(m); return m;
}
export function cyl(parent, rt, rb, h, color, x, y, z, seg = 12, o) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o));
  m.position.set(x, y, z); m.castShadow = !o?.noShadow; m.receiveShadow = true; parent.add(m); return m;
}
export function sph(parent, r, color, x, y, z, o) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(color, o));
  m.position.set(x, y, z); m.castShadow = !o?.noShadow; parent.add(m); return m;
}
export function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

/* yazılı tabela: kanvas dokusu */
export function signTex(title, sub, bg, fg, w = 1024, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const fit = (t, size, y, weight) => { let s = size; do { x.font = `${weight} ${s}px "Nunito", system-ui, sans-serif`; s -= 4; } while (x.measureText(t).width > w * 0.9 && s > 10); x.fillText(t, w / 2, y); };
  fit(title, sub ? h * 0.42 : h * 0.55, sub ? h * 0.4 : h / 2, 800);
  if (sub) { x.globalAlpha = 0.8; fit(sub, h * 0.2, h * 0.78, 600); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function signMesh(parent, title, sub, bg, fg, w, x, y, z, ry = 0) {
  const t = signTex(title, sub, bg, fg); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}
/* sıcak ışık halesi: nokta ışık yerine ucuz parıltı */
let glowTex;
export function glow(parent, color, size, x, y, z) {
  if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); parent.add(s); return s;
}
/* kanvasla çizilen zemin dokusu (parke taşı, ahşap, halı) */
export function patternTex(kind, a, b, repeat = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  if (kind === 'cobble') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 3 ? a : b; g.beginPath(); g.roundRect((x + (y % 2) * 0.5) * 32 - 14, y * 32 + 2, 28, 28, 8); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke(); } }
  if (kind === 'wood') { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, i * 32, 256, 30); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, i * 32 + 30, 256, 2); g.fillRect(((i * 97) % 256), i * 32, 2, 30); } }
  if (kind === 'tile') { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(x * 64, y * 64, 64, 64); } }
  if (kind === 'rug') { g.fillStyle = b; g.fillRect(16, 16, 224, 224); g.fillStyle = a; g.fillRect(40, 40, 176, 176); g.strokeStyle = b; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.strokeRect(60 + i * 18, 60 + i * 18, 136 - i * 36, 136 - i * 36); } }
  if (kind === 'brick') { for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x * 7 + y * 3) % 5 ? a : b; g.fillRect(x * 32 + (y % 2) * 16 - 16, y * 16, 30, 14); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// layer > 0: üst üste binen zeminler (halı, çim) titremesin diye derinlikte öne alınır
export function floor(parent, w, d, tex, x = 0, z = 0, layer = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, polygonOffset: layer > 0, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer * 4 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; parent.add(m); return m;
}

/* sahne temizliği: alan değiştirirken eski geometriyi bırak */
export function clearGroup(g) {
  g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && !o.material.map.isShared) o.material.map.dispose?.(); });
  while (g.children.length) g.remove(g.children[0]);
}
export const QUALITY = Q;

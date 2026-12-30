// Tasarım önizlemesi (yalnız geliştirme): karakter ve grafik stillerini yan yana göstermek için.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { renderer, scene, camera, box, cyl, glow } from './core/engine.js';
import { makeAvatar, animate } from './core/avatar.js';
import { W } from './world/world.js';
import { setupSky, buildStreet, lightFor } from './world/street.js';

const q = new URLSearchParams(location.search); const v = q.get('v'), s = q.get('s');
const grad = (n) => { const d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = Math.round((i / (n - 1)) * 255); const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
function toonify(root, outline = 0.025, steps = 3) {
  const g = grad(steps); const meshes = []; root.traverse((o) => o.isMesh && meshes.push(o));
  for (const m of meshes) {
    const old = m.material; if (!old || old.isMeshBasicMaterial || old.isSpriteMaterial) continue;
    m.material = new THREE.MeshToonMaterial({ color: old.color, map: old.map || null, gradientMap: g, emissive: old.emissive && old.emissive.getHex() ? old.emissive : old.color.clone().multiplyScalar(old.map ? 0 : 0.28), emissiveIntensity: old.emissive && old.emissive.getHex() ? old.emissiveIntensity ?? 1 : 1, transparent: old.transparent, opacity: old.opacity });
    if (outline > 0 && m.geometry.boundingSphere?.radius !== undefined || outline > 0) { m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius < 4) { const o = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: '#1a1020', side: THREE.BackSide })); o.scale.setScalar(1 + outline / Math.max(0.03, m.geometry.boundingSphere.radius)); o.castShadow = false; m.add(o); } }
  }
}
function chibi(av) {
  const u = av.userData; u.head.scale.setScalar(1.5); u.head.position.y = 0.98; u.hips.scale.set(1, 0.86, 1);
  // büyük parlak gözler, kaşlar, yanak allığı
  const H = u.head; for (const c of [...H.children]) if (c.geometry?.parameters?.radius === 0.025) H.remove(c);
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshToonMaterial({ color: '#fff' })); e.scale.z = 0.5; e.position.set(sx * 0.075, 0.02, 0.18); H.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: '#2b1a12' })); p.scale.z = 0.5; p.position.set(sx * 0.075, 0.015, 0.2); H.add(p);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(sx * 0.075 + 0.01, 0.03, 0.213); H.add(hl);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: '#3a2418' })); br.position.set(sx * 0.078, 0.085, 0.19); br.rotation.z = -sx * 0.15; H.add(br);
    const bl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), new THREE.MeshBasicMaterial({ color: '#ff8fa3', transparent: true, opacity: 0.55 })); bl.position.set(sx * 0.12, -0.04, 0.175); bl.rotation.y = sx * 0.4; H.add(bl);
  }
}
const LOOK = { hair: 'curly', hairColor: '#4a2c1a', top: 'hoodie', topColor: '#e76f51', pants: '#264653', shoes: '#f1faee', hat: 'headphones', skin: '#e0ac69' };
renderer.setSize(innerWidth, innerHeight); document.getElementById('app').appendChild(renderer.domElement);
setupSky();
if (v === 'char') {
  W.reset('lobby'); lightFor('lobby', { x: 0, z: 0 }); scene.background = new THREE.Color('#2a1f45');
  cyl(W.root, 1.2, 1.2, 0.2, '#3a2c55', 0, 0.1, 0, 40); glow(W.root, '#ff8a5c', 6, 0, 1.4, -1.6);
  const av = makeAvatar(LOOK); av.position.y = 0.2; av.rotation.y = 0.45; W.root.add(av); animate(av, 'idle', 0.3);
  if (s === 'b') toonify(av, 0.018, 3); if (s === 'c') { chibi(av); toonify(av, 0.012, 4); }
  camera.aspect = innerWidth / innerHeight; camera.position.set(0, 1.35, 3.1); camera.lookAt(0, 1.05, 0); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
} else {
  buildStreet(); const P = { x: -20, z: 4 }; lightFor('street', P);
  const av = makeAvatar(LOOK); av.position.set(P.x, 0, P.z); av.rotation.y = Math.PI * 0.85; scene.add(av); animate(av, 'idle', 0.3);
  camera.aspect = innerWidth / innerHeight; camera.position.set(P.x + 3.5, 3.2, P.z + 7.5); camera.lookAt(P.x - 1, 2.2, P.z - 4); camera.updateProjectionMatrix();
  if (s === 'c') { toonify(W.root, 0, 3); toonify(av, 0.018, 3); }
  if (s === 'a') renderer.render(scene, camera);
  else { const c = new EffectComposer(renderer); c.addPass(new RenderPass(scene, camera)); c.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), s === 'c' ? 0.4 : 0.45, 0.5, 0.9)); c.addPass(new OutputPass()); c.render(); }
}
window.__done = true;

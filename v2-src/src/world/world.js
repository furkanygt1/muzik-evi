import * as THREE from 'three';
import { scene, clearGroup } from '../core/engine.js';

// Aktif alan (sokak / bina içi / ev). Her alan kendi grubunu, çarpışmalarını ve etkileşimlerini kurar.
export const W = {
  root: new THREE.Group(), area: null, colliders: [], walls: [], inters: [], seats: [], bounds: null, camBounds: null, danceZone: null, updaters: [], spawn: { x: 0, z: 0, ry: 0 },
  reset(area) {
    clearGroup(this.root); this.area = area; this.colliders = []; this.walls = []; this.inters = []; this.seats = []; this.updaters = []; this.danceZone = null; this.camBounds = null;
  },
  solid(x1, x2, z1, z2) { this.colliders.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) }); },
  inter(o) { this.inters.push(o); return o; },
  seat(x, z, ry, y = 0) { const s = { x, z, ry, y }; this.seats.push(s); this.inter({ x: x + Math.sin(ry) * 0.6, z: z + Math.cos(ry) * 0.6, r: 1.1, icon: '🪑', label: 'Otur', act: 'sit', seat: s }); return s; },
  wall(mesh) { this.walls.push(mesh); return mesh; },
  update(dt, t) { for (const f of this.updaters) f(dt, t); },
  /* kamera için engeller: 0.9 m'den uzun, saydam olmayan her şey (duvar, bar, dolap, sahne yan kutuları) */
  collectBlockers() { const bb = new THREE.Box3(); this.root.updateMatrixWorld(true); this.root.traverse((o) => { if (!o.isMesh || o.isSprite || o.material?.transparent || this.walls.includes(o)) return; bb.setFromObject(o); const h = bb.max.y - bb.min.y; if (h > 0.9 && bb.max.y < 8 && Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 0.25) this.walls.push(o); }); },
  nearest(p) { let best = null, bd = 1e9; for (const it of this.inters) { const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < (it.r || 1.6) && d < bd) { bd = d; best = it; } } return best; },
};
scene.add(W.root);

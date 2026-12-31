import * as THREE from 'three';
import { camera } from './engine.js';
import { INPUT, moveVec } from './input.js';
import { animate } from './avatar.js';

// Oyuncu hareketi + kamera. Kamera duvarın arkasına geçmez: alanın sınırları içinde kalır ve
// oyuncuyla arasında duvar varsa duvarın önüne yaklaşır.
const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), tgt = new THREE.Vector3();
export const PLAYER = {
  obj: null, vel: new THREE.Vector2(), yaw: Math.PI, pitch: 0.32, dist: 6.2, sitting: null, dancing: false, an: 'idle', speed: 4.6,
  place(x, z, ry = 0) { this.obj.position.set(x, 0, z); this.obj.rotation.y = ry; this.yaw = ry + Math.PI; this.vel.set(0, 0); this.sitting = null; camera.position.set(x - Math.sin(this.yaw) * this.dist, 3, z - Math.cos(this.yaw) * this.dist); },
  sit(seat) { this.sitting = seat; this.obj.position.set(seat.x, seat.y || 0, seat.z); this.obj.rotation.y = seat.ry || 0; this.yaw = (seat.ry || 0) + Math.PI; },
  stand() { if (!this.sitting) return; const s = this.sitting; this.sitting = null; this.obj.position.set(s.x + Math.sin(s.ry || 0) * 0.9, 0, s.z + Math.cos(s.ry || 0) * 0.9); },

  update(dt, t, W) {
    const p = this.obj.position; const mv = moveVec();
    // kamera sürükleme
    const K = INPUT.keys, kr = ((K.has('arrowleft') || K.has('q')) ? 1 : 0) - ((K.has('arrowright') || K.has('e')) ? 1 : 0), kp = (K.has('f') || K.has('pagedown') ? 1 : 0) - (K.has('r') || K.has('pageup') ? 1 : 0);
    this.yaw -= INPUT.camDX * 0.0055 - kr * dt * 2.2; this.pitch = Math.min(0.9, Math.max(0.08, this.pitch + INPUT.camDY * 0.004 + kp * dt * 0.9)); INPUT.camDX = INPUT.camDY = 0;
    if (mv.m > 0 && this.sitting) this.stand();
    if (this.sitting) { animate(this.obj, 'sit', t); this.an = 'sit'; }
    else {
      // kameraya göre yön; yumuşak ivme
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); const rx = -fz, rz = fx;
      const tx = (rx * mv.x - fx * mv.y) * this.speed * mv.m, tz = (rz * mv.x - fz * mv.y) * this.speed * mv.m;
      const k = 1 - Math.exp(-dt * (mv.m ? 10 : 12)); this.vel.x += (tx - this.vel.x) * k; this.vel.y += (tz - this.vel.y) * k;
      const sp = this.vel.length();
      if (sp > 0.05) {
        let nx = p.x + this.vel.x * dt, nz = p.z + this.vel.y * dt;
        [nx, nz] = collide(W, p.x, p.z, nx, nz); p.x = nx; p.z = nz;
        const want = Math.atan2(this.vel.x, this.vel.y); this.obj.rotation.y = lerpAngle(this.obj.rotation.y, want, 1 - Math.exp(-dt * 14));
        // joystick'le yürürken kamera yavaşça arkaya döner
        if (mv.m > 0) this.yaw = lerpAngle(this.yaw, this.obj.rotation.y + Math.PI, 1 - Math.exp(-dt * 1.4 * mv.m));
        this.dancing = false;
      }
      if (sp > 0.3) this.emote = null; // yürüyünce dans biter
      this.an = sp > 0.3 ? 'walk' : this.emote && performance.now() < this.emote.until ? this.emote.kind : this.dancing || (W.danceZone && inZone(W.danceZone, p)) ? 'dance' : 'idle';
      animate(this.obj, this.an, this.an.startsWith('dance') ? Date.now() / 1000 : t, Math.min(1, sp / this.speed + 0.2));
    }
    this.updateCamera(dt, W);
  },
  updateCamera(dt, W) {
    const p = this.obj.position; tgt.set(p.x, 1.45 + (this.sitting ? -0.4 : 0), p.z);
    const d = this.dist, cp = Math.cos(this.pitch);
    let cx = tgt.x + Math.sin(this.yaw) * d * cp, cy = tgt.y + Math.sin(this.pitch) * d, cz = tgt.z + Math.cos(this.yaw) * d * cp;
    // 1) duvar varsa önüne yaklaş
    if (W.walls.length) {
      tmp.set(cx - tgt.x, cy - tgt.y, cz - tgt.z); const len = tmp.length(); tmp.normalize();
      ray.set(tgt, tmp); ray.far = len; const hit = ray.intersectObjects(W.walls, false)[0];
      if (hit) { const k = Math.max(0.6, hit.distance - 0.35) / len; cx = tgt.x + (cx - tgt.x) * k; cy = tgt.y + (cy - tgt.y) * k; cz = tgt.z + (cz - tgt.z) * k; }
    }
    // 2) alanın sınırları dışına çıkma
    const B = W.camBounds; if (B) { cx = Math.min(B.x2, Math.max(B.x1, cx)); cz = Math.min(B.z2, Math.max(B.z1, cz)); }
    // duvar ya da sınır kamerayı oyuncuya çok yaklaştırdıysa yukarı kaldır: yüz ekranı kaplamasın
    const hd = Math.hypot(cx - tgt.x, cz - tgt.z); if (hd < 3.2) cy = Math.max(cy, tgt.y + (3.2 - hd) * 0.9 + 0.6);
    if (B) cy = Math.min(B.y2 ?? 99, Math.max(0.6, cy));
    const k = 1 - Math.exp(-dt * 9); camera.position.x += (cx - camera.position.x) * k; camera.position.y += (cy - camera.position.y) * k; camera.position.z += (cz - camera.position.z) * k;
    if (B) { camera.position.x = Math.min(B.x2, Math.max(B.x1, camera.position.x)); camera.position.z = Math.min(B.z2, Math.max(B.z1, camera.position.z)); }
    camera.lookAt(tgt);
  },
};
export function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; }
const inZone = (z, p) => p.x > z.x1 && p.x < z.x2 && p.z > z.z1 && p.z < z.z2;
// çember (0.35 m) ile kutuların çarpışması: eksen eksen kayarak
export function collide(W, ox, oz, nx, nz) {
  const r = 0.35, B = W.bounds;
  nx = Math.min(B.x2 - r, Math.max(B.x1 + r, nx)); nz = Math.min(B.z2 - r, Math.max(B.z1 + r, nz));
  const hit = (x, z) => W.colliders.some((c) => x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r);
  if (!hit(nx, nz)) return [nx, nz]; if (!hit(nx, oz)) return [nx, oz]; if (!hit(ox, nz)) return [ox, nz]; return [ox, oz];
}

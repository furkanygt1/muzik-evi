// Joystick (sol alt), ekranın geri kalanında sürükleyerek kamera döndürme, klavye.
export const INPUT = { x: 0, y: 0, active: false, camDX: 0, camDY: 0, keys: new Set() };

export function initInput(el) {
  const joy = document.getElementById('joy'), knob = document.getElementById('knob');
  let jid = null, cx = 0, cy = 0; const R = 46;
  joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(jid); const b = joy.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; move(e); INPUT.active = true; });
  const move = (e) => { if (e.pointerId !== jid) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; } knob.style.transform = `translate(${dx}px,${dy}px)`; INPUT.x = dx / R; INPUT.y = dy / R; };
  const end = (e) => { if (e.pointerId !== jid) return; jid = null; INPUT.x = INPUT.y = 0; INPUT.active = false; knob.style.transform = ''; };
  joy.addEventListener('pointermove', move); joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  // kamera sürükleme
  let cid = null, lx = 0, ly = 0;
  el.addEventListener('pointerdown', (e) => { if (cid !== null) return; cid = e.pointerId; lx = e.clientX; ly = e.clientY; INPUT.tapStart = { x: lx, y: ly, t: performance.now() }; });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== cid) return; INPUT.camDX += e.clientX - lx; INPUT.camDY += e.clientY - ly; lx = e.clientX; ly = e.clientY; });
  const cend = (e) => { if (e.pointerId !== cid) return; cid = null; const s = INPUT.tapStart; if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8 && performance.now() - s.t < 350) INPUT.tap = { x: e.clientX, y: e.clientY }; };
  el.addEventListener('pointerup', cend); el.addEventListener('pointercancel', cend);
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; const k = e.key.toLowerCase(); if (k.startsWith('arrow')) e.preventDefault(); INPUT.keys.add(k); });
  addEventListener('blur', () => INPUT.keys.clear());
  addEventListener('keyup', (e) => INPUT.keys.delete(e.key.toLowerCase()));
}
export function moveVec() {
  let x = INPUT.x, y = INPUT.y; const k = INPUT.keys;
  // WASD ve ↑/↓ yürür; ←/→ ve Q/E kamerayı çevirir, R/F kamerayı eğer (player.js)
  if (k.has('w') || k.has('arrowup')) y = -1; if (k.has('s') || k.has('arrowdown')) y = 1; if (k.has('a')) x = -1; if (k.has('d')) x = 1;
  const m = Math.min(1, Math.hypot(x, y)); return m < 0.12 ? { x: 0, y: 0, m: 0 } : { x: x / Math.max(1, Math.hypot(x, y)), y: y / Math.max(1, Math.hypot(x, y)), m };
}

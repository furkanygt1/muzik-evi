import * as THREE from 'three';
import { renderer, scene, camera, box, cyl, glow, isMobile } from './core/engine.js';
import { makeAvatar, animate, LOOK_OPTS, DEFAULT_LOOK } from './core/avatar.js';
import { initInput, INPUT } from './core/input.js';
import { PLAYER, lerpAngle } from './core/player.js';
import { W } from './world/world.js';
import { setupSky, buildStreet, lightFor, doorX } from './world/street.js';
import { buildInterior, buildHome, drawScreen, BAND } from './world/interiors.js';
import { spawnNPCs, npcSay, NPCS } from './world/npcs.js';
import { SP } from './services/spotify.js';
import { LIB } from './services/library.js';
import { NET } from './services/online.js';
import { MUSIC } from './services/music.js';
import { BUILDINGS } from './data/genres.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = (k, v) => { if (v === undefined) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } } localStorage.setItem(k, JSON.stringify(v)); };
const toast = (t, ms = 2600) => { const e = $('toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.add('hidden'), ms); };

const PROFILE = { name: LS('ms.name') || '', look: { ...DEFAULT_LOOK, ...(LS('ms.look') || {}) } };
let MODE = 'home';
setupSky(); LIB.load();

/* ================= ANA SAYFA ================= */
let preview = null;
function homeScene() {
  W.reset('lobby'); W.bounds = { x1: -5, x2: 5, z1: -5, z2: 5 };
  box(W.root, 3.2, 0.3, 3.2, '#3a2c55', 0, 0.15, 0); cyl(W.root, 1.5, 1.5, 0.04, '#ff8a5c', 0, 0.32, 0, 40, { emissive: '#ff8a5c', ei: 0.6 });
  glow(W.root, '#ff8a5c', 7, 0, 1.4, -1.5); refreshPreview();
  camera.position.set(0, 1.9, isMobile ? 4.4 : 3.8); camera.lookAt(0, isMobile ? 0.25 : 0.7, 0); lightFor('lobby', { x: 0, z: 0 });
}
function refreshPreview() { if (preview) W.root.remove(preview); preview = makeAvatar(PROFILE.look); preview.position.set(0, 0.32, 0); W.root.add(preview); }
const TABS = [['body', 'Vücut'], ['skin', 'Ten'], ['hair', 'Saç'], ['hairColor', 'Saç rengi'], ['beard', 'Sakal'], ['top', 'Üst'], ['topColor', 'Üst rengi'], ['pants', 'Alt'], ['shoes', 'Ayakkabı'], ['hat', 'Şapka'], ['glasses', 'Gözlük']];
let tab = 'hair';
function renderHome() {
  $('hName').value = PROFILE.name;
  $('hTabs').innerHTML = TABS.map(([k, n]) => `<button type="button" data-k="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
  const opts = LOOK_OPTS[tab]; const cur = PROFILE.look[tab];
  $('hOpts').innerHTML = opts.map((o) => Array.isArray(o) ? `<button type="button" data-v="${o[0]}" class="${cur === o[0] ? 'on' : ''}">${o[1]}</button>` : `<button type="button" data-v="${o}" class="sw ${cur === o ? 'on' : ''}" style="background:${o}" aria-label="${o}"></button>`).join('');
  renderSpotifyCard();
}
function renderSpotifyCard() {
  const c = $('hSpotify');
  if (!SP.on) { c.className = 'sp-card off'; c.innerHTML = `<span style="font-size:26px">🎧</span><b>Spotify'ını bağla<small>Bir kez bağlarsın; odalar senin şarkılarınla çalar.</small></b><button class="btn" type="button" id="spBtn">Bağla</button>`; $('spBtn').onclick = () => SP.login(); return; }
  c.className = 'sp-card';
  const n = LIB.tracks.length; c.innerHTML = `<span style="font-size:26px">🟢</span><b>${esc(SP.me?.display_name || 'Spotify')} bağlı<small id="libInfo">${LIB.loading ? 'Şarkıların yükleniyor…' : n ? n + ' şarkı odalara dağıtıldı' : 'Şarkıların hazırlanıyor…'}</small></b>`;
}
$('hTabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.k; renderHome(); };
$('hOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; PROFILE.look[tab] = b.dataset.v; LS('ms.look', PROFILE.look); refreshPreview(); renderHome(); };
$('hName').oninput = (e) => { PROFILE.name = e.target.value.trim().slice(0, 16); LS('ms.name', PROFILE.name); };
$('hGo').onclick = () => { if (!PROFILE.name) { $('hName').focus(); toast('Önce bir ad yaz'); return; } enterWorld(); };

async function syncLibrary() {
  if (!SP.on || !LIB.stale) return;
  try { await LIB.sync((d, t) => { const i = $('libInfo'); if (i) i.textContent = `Şarkıların yükleniyor: ${d} / ${t}`; }); renderSpotifyCard(); toast(`🎵 ${LIB.tracks.length} şarkın odalara dağıtıldı`); }
  catch (e) { toast(e.status === 403 ? 'Spotify erişimi yok: hesabının geliştirici listesine eklenmesi gerekiyor' : 'Şarkılar yüklenemedi, sonra tekrar denenecek'); renderSpotifyCard(); }
}

/* ================= DÜNYA ================= */
function enterWorld() {
  MODE = 'world'; $('home').classList.add('hidden'); $('hud').classList.remove('hidden');
  PLAYER.obj = makeAvatar(PROFILE.look); scene.add(PLAYER.obj);
  const last = LS('ms.place'); goArea(last?.area && (last.area === 'street' || last.area === 'home' || BUILDINGS.some((b) => b.id === last.area)) ? last.area : 'street', last);
  NET.join({ name: PROFILE.name, look: PROFILE.look, area: W.area }).catch(() => { });
  SP.initWebPlayer().catch(() => { });
}
function goArea(area, at) {
  const from = W.area; MUSIC.leave(); PLAYER.sitting = null;
  if (area === 'street') { buildStreet(); const i = BUILDINGS.findIndex((b) => b.id === from); const x = i >= 0 ? doorX(i) : from === 'home' ? -40 : 0; const z = i >= 0 ? -1.6 : from === 'home' ? 11 : 4; PLAYER.place(at?.x ?? x, at?.z ?? z, at ? at.ry : from === 'home' ? Math.PI : 0); }
  else if (area === 'home') { buildHome(); PLAYER.place(W.spawn.x, W.spawn.z, W.spawn.ry); }
  else { buildInterior(area); spawnNPCs(area); PLAYER.place(at?.x ?? W.spawn.x, at?.z ?? W.spawn.z, at ? at.ry : W.spawn.ry); }
  W.collectBlockers(); PLAYER.dist = area === 'street' ? 6.5 : area === 'home' ? 4.6 : 5.2; PLAYER.pitch = area === 'street' ? 0.32 : 0.5;
  const b = BUILDINGS.find((x) => x.id === area); $('where').textContent = b ? b.icon + ' ' + b.name : area === 'home' ? '🏠 Evin' : '🌆 Müzik Sokağı';
  peerAvatars.forEach((a) => scene.remove(a)); peerAvatars.clear();
  NET.updateProfile({ area }).catch(() => { }); MUSIC.enter(area); LS('ms.place', { area });
}
function interact(it) {
  if (it.act === 'enter') goArea(it.area);
  else if (it.act === 'exit') goArea('street');
  else if (it.act === 'sit') PLAYER.sit(it.seat);
  else if (it.act === 'dance') { PLAYER.dancing = true; toast('💃 Dans pistindesin'); }
  else if (it.act === 'pick') openPanel('music');
  else if (it.act === 'drink') { toast(['🥤 Buz gibi limonata, afiyet olsun', '🍵 Çay geldi, ince belli bardakta', '☕ Kahven hazır'][Math.floor(Math.random() * 3)]); }
  else if (it.act === 'npc') openChat(it.npc);
  else if (it.act === 'tv') toast('📺 YouTube TV bir sonraki güncellemede geliyor');
}
$('act').onclick = () => { const it = W.nearest(PLAYER.obj.position); if (it) interact(it); };

/* ---------- diğer oyuncular ---------- */
const peerAvatars = new Map(); const tmpV = new THREE.Vector3();
function updatePeers(dt, t) {
  const tags = $('tags'); const seen = new Set();
  for (const p of NET.peers.values()) {
    if (p.area !== W.area) continue; seen.add(p.id);
    let a = peerAvatars.get(p.id); if (!a || p.dirty) { if (a) scene.remove(a); a = makeAvatar(p.look || DEFAULT_LOOK); a.position.set(p.x, 0, p.z); scene.add(a); peerAvatars.set(p.id, a); p.dirty = false; }
    const k = 1 - Math.exp(-dt * 8); a.position.x += (p.x - a.position.x) * k; a.position.z += (p.z - a.position.z) * k; a.rotation.y = lerpAngle(a.rotation.y, p.r, k);
    animate(a, p.an || 'idle', t); a.position.y = p.an === 'sit' ? 0.08 : 0;
    let tag = $('tag_' + p.id); if (!tag) { tag = document.createElement('div'); tag.id = 'tag_' + p.id; tags.appendChild(tag); }
    const bub = p.bubT > performance.now(); tag.className = bub ? 'bub' : ''; tag.textContent = bub ? p.bub : p.name;
    tmpV.set(a.position.x, 2.35, a.position.z).project(camera); tag.style.display = tmpV.z < 1 ? 'block' : 'none'; tag.style.left = (tmpV.x * 0.5 + 0.5) * innerWidth + 'px'; tag.style.top = (-tmpV.y * 0.5 + 0.5) * innerHeight + 'px';
  }
  for (const [id, a] of peerAvatars) if (!seen.has(id)) { scene.remove(a); peerAvatars.delete(id); $('tag_' + id)?.remove(); }
}
NET.onEvent('chat', (m) => { const p = NET.peers.get(m.id); if (p) { p.bub = m.text; p.bubT = performance.now() + 6000; } CHAT.push(m); if (panel === 'chat') renderChat(); else toast('💬 ' + m.name + ': ' + m.text); });
const CHAT = [];

/* ---------- müzik çubuğu ---------- */
MUSIC.on(() => renderNow());
SP.listeners.push(() => renderNow());
function renderNow() {
  const c = MUSIC.cur; const b = MUSIC.building();
  $('nowTitle').textContent = c ? c.track.n + ' — ' + c.track.a : b ? (SP.on ? (LIB.tracks.length ? 'Bu odaya uygun şarkın yok' : 'Şarkıların yükleniyor…') : 'Spotify bağlı değil') : 'Sokakta';
  $('nowBy').textContent = c ? '♪ ' + MUSIC.label() : b ? '' : 'Bir mekâna gir, müzik başlasın';
  $('nowImg').src = c ? c.track.img : ''; $('nowImg').style.visibility = c ? 'visible' : 'hidden';
  const bn = $('banner');
  if (MUSIC.needApp && SP.on) { bn.innerHTML = `<span>🎧 Şarkıyı duymak için Spotify'ı bir kez aç, sonra buraya dön.</span><button class="btn pri" type="button" id="bnGo">Aç</button>`; bn.classList.remove('hidden'); $('bnGo').onclick = () => SP.openApp('spotify:track:' + MUSIC.needApp.track.id); }
  else if (MUSIC.premium) { bn.innerHTML = '<span>Tam şarkı çalmak için Spotify Premium gerekiyor.</span>'; bn.classList.remove('hidden'); }
  else if (b && !SP.on) { bn.innerHTML = `<span>🎵 Müziği duymak için Spotify'ını bağla.</span><button class="btn pri" type="button" id="bnGo">Bağla</button>`; bn.classList.remove('hidden'); $('bnGo').onclick = () => SP.login(); }
  else bn.classList.add('hidden');
}
$('now').onclick = () => openPanel('music');

/* ================= PANELLER: harita, müzik, kişiler, sohbet ================= */
let panel = null;
document.querySelector('.dock').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p === 'me') { backHome(); return; } openPanel(b.dataset.p); };
$('sClose').onclick = () => closePanel();
function closePanel() { panel = null; $('sheet').classList.add('hidden'); }
function openPanel(p) { panel = p; $('sheet').classList.remove('hidden'); ({ map: renderMap, music: renderMusic, people: renderPeople, chat: renderChat })[p](); }
function renderMap() {
  $('sTitle').textContent = '🗺️ Harita';
  // dikey şema: sokak yukarıdan aşağı akar; mekânlar solda sırayla, evin ve park sağda
  const n = BUILDINGS.length, Y = (i) => 6 + (i * 88) / (n - 1);
  const pins = BUILDINGS.map((b, i) => ({ icon: b.icon, name: b.name, c: b.color, l: 26, t: Y(i), area: b.id })).concat([{ icon: '🏠', name: 'Evin', c: '#f4a261', l: 78, t: Y(1), area: 'home' }, { icon: '⛲', name: 'Park', c: '#52b788', l: 78, t: Y(3), area: 'park' }]);
  const idx = (x) => Math.max(0, Math.min(n - 1, (x + 60) / 20));
  const posOf = (area, x) => { const i = BUILDINGS.findIndex((b) => b.id === area); if (i >= 0) return { l: 34, t: Y(i) }; if (area === 'home') return { l: 70, t: Y(1) }; if (area === 'street') return { l: 52, t: 6 + idx(x) * (88 / (n - 1)) }; return null; };
  const me = posOf(W.area, PLAYER.obj.position.x);
  const people = [...NET.peers.values()].map((p) => ({ ...posOf(p.area, p.x), n: p.name })).filter((p) => p.t != null);
  $('sBody').innerHTML = `<div class="mapbox" style="height:66vh"><div style="position:absolute;left:44%;width:16%;top:2%;bottom:2%;background:#6e5a4e;border-radius:12px;box-shadow:inset 0 0 0 3px #8c7b70"></div><div style="position:absolute;left:51.6%;width:0;top:4%;bottom:4%;border-left:3px dashed #ffd16688"></div>
    ${pins.map((p) => `<button type="button" class="pin" data-a="${p.area}" style="left:${p.l}%;top:${p.t}%"><span style="background:${p.c}">${p.icon}</span><b>${esc(p.name)}</b></button>`).join('')}
    ${people.map((p) => `<div class="dot" style="left:${p.l + 4}%;top:${p.t}%;background:#ffd166"></div>`).join('')}
    ${me ? `<div class="dot" style="left:${me.l}%;top:${me.t}%;background:#1a73e8;width:20px;height:20px"></div>` : ''}</div>
    <p style="color:var(--muted);font-weight:700;margin:10px 2px 0">Bir yere dokun, oraya git. 🔵 sensin, 🟡 diğer oyuncular.</p>`;
  $('sBody').querySelectorAll('.pin').forEach((b) => (b.onclick = () => { window.closePanel(); const a = b.dataset.a; if (a === 'park') { if (W.area !== 'street') goArea('street'); PLAYER.place(2, 11.5, Math.PI); } else goArea(a); }));
}
function renderMusic() {
  const b = MUSIC.building(); $('sTitle').textContent = '🎵 ' + (b ? b.name : 'Müzik');
  const c = MUSIC.cur; let h = '';
  if (!SP.on) h += `<div class="sp-card off"><b>Spotify bağlı değil<small>Bağlayınca odalar senin şarkılarınla çalar.</small></b><button class="btn" type="button" id="mSp">Bağla</button></div>`;
  if (c) h += `<div class="row"><img src="${esc(c.track.img)}" alt=""><span class="grow"><b>${esc(c.track.n)}</b><small>${esc(c.track.a)} · ♪ ${esc(MUSIC.label())}</small></span><button class="btn" type="button" id="mNext">⏭</button></div>`;
  if (!b) h += '<p style="color:var(--muted);font-weight:700">Sokakta oda müziği yok. Bir mekâna gir: odaya ilk giren kendi listesinden çalar, sonra gelenler aynı şarkıyı dinler.</p>';
  else { const list = LIB.forGenres(b.genres); h += `<input class="search" id="mQ" placeholder="Listende ara (${list.length} şarkı bu odaya uygun)" />` + `<div id="mList"></div>`; }
  $('sBody').innerHTML = h;
  $('mSp') && ($('mSp').onclick = () => SP.login()); $('mNext') && ($('mNext').onclick = () => { MUSIC.next(); renderMusic(); });
  if (b) { const draw = (q) => { const list = LIB.forGenres(b.genres).filter((t) => !q || (t.n + ' ' + t.a).toLocaleLowerCase('tr').includes(q)).slice(0, 80); $('mList').innerHTML = list.map((t) => `<button class="row" type="button" data-id="${t.id}"><img src="${esc(t.img)}" alt="" loading="lazy"><span class="grow"><b>${esc(t.n)}</b><small>${esc(t.a)}</small></span></button>`).join('') || '<p style="color:var(--muted)">Bu odaya uygun şarkın yok.</p>'; };
    draw(''); $('mQ').oninput = (e) => draw(e.target.value.toLocaleLowerCase('tr').trim());
    $('mList').onclick = (e) => { const r = e.target.closest('[data-id]'); if (!r) return; const t = LIB.tracks.find((x) => x.id === r.dataset.id); MUSIC.playMine(t); closePanel(); toast('🎵 Senin listenden: ' + t.n); }; }
}
function renderPeople() {
  $('sTitle').textContent = '👥 Kişiler'; const P = [...NET.peers.values()];
  const where = (a) => BUILDINGS.find((b) => b.id === a)?.name || (a === 'home' ? 'Evinde' : 'Sokakta');
  $('sBody').innerHTML = (NET.on ? '' : '<p style="color:var(--muted)">Sunucuya bağlanılıyor…</p>') + (P.length ? P.map((p) => `<div class="row"><span style="font-size:28px">👤</span><span class="grow"><b>${esc(p.name)}</b><small>${esc(where(p.area))}${NET.music.get(p.area)?.by === p.id ? ' · DJ' : ''}</small></span><button class="btn pri" type="button" data-go="${p.id}">Yanına git</button></div>`).join('') : '<p style="color:var(--muted);font-weight:700">Şu an sokakta senden başka kimse yok. Arkadaşlarına bu sayfanın linkini gönder.</p>') + `<button class="btn" type="button" id="share" style="width:100%;margin-top:6px">🔗 Arkadaşını davet et</button>`;
  $('sBody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const p = NET.peers.get(b.dataset.go); closePanel(); if (p.area !== W.area) goArea(p.area); setTimeout(() => PLAYER.place(p.x + 1, p.z + 1, p.r), 60); }));
  $('share').onclick = async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: 'Müzik Sokağı', text: 'Müzik Sokağı\'nda takılalım!', url }); else { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); } } catch { } };
}
let chatNPC = null;
function openChat(n) { chatNPC = n; n.talking = true; openPanel('chat'); }
function renderChat() {
  const n = chatNPC; $('sTitle').textContent = n ? '💬 ' + n.name : '💬 Sohbet';
  const msgs = n ? n.hist.map((m) => ({ me: m.role === 'user', name: m.role === 'user' ? PROFILE.name : n.name, text: m.content })) : CHAT.slice(-40).map((m) => ({ me: m.id === NET.id, name: m.name, text: m.text }));
  $('sBody').innerHTML = `${n ? `<p style="color:var(--muted);font-weight:700;margin-top:0">${esc(n.role)}</p>` : '<p style="color:var(--muted);font-weight:700;margin-top:0">Sokaktaki herkesle sohbet. Bir müdavimle konuşmak için yanına git.</p>'}
    <div id="cLog" style="display:flex;flex-direction:column;gap:6px;max-height:44vh;overflow:auto;margin-bottom:10px">${msgs.map((m) => `<div style="align-self:${m.me ? 'flex-end' : 'flex-start'};max-width:82%;padding:9px 12px;border-radius:16px;background:${m.me ? '#2f80ed' : '#ffffff18'};font-weight:700">${m.me ? '' : `<small style="color:#ffd166">${esc(m.name)}</small><br>`}${esc(m.text)}</div>`).join('')}</div>
    <div style="display:flex;gap:8px"><input class="search" id="cIn" placeholder="Bir şey yaz…" style="margin:0" maxlength="200"/><button class="btn pri" type="button" id="cGo">Gönder</button></div>`;
  $('cLog').scrollTop = 1e9;
  const send = async () => { const v = $('cIn').value.trim(); if (!v) return; $('cIn').value = '';
    if (n) { n.hist.push({ role: 'user', content: v }); renderChat(); n.hist.pop(); const r = await npcSay(n, v, { song: MUSIC.cur ? MUSIC.cur.track.n + ' — ' + MUSIC.cur.track.a : '', by: MUSIC.cur ? MUSIC.label() : '', me: PROFILE.name }); if (!r) { n.hist.push({ role: 'user', content: v }, { role: 'assistant', content: '(cevap gelmedi, bir daha yaz)' }); } if (panel === 'chat' && chatNPC === n) renderChat(); }
    else { const m = { id: NET.id, name: PROFILE.name, text: v.slice(0, 200) }; NET.send('chat', m); CHAT.push(m); PLAYER.bub = v; renderChat(); } };
  $('cGo').onclick = send; $('cIn').onkeydown = (e) => { if (e.key === 'Enter') send(); };
}
const _close = closePanel; window.closePanel = () => { if (chatNPC) chatNPC.talking = false; chatNPC = null; _close(); };
$('sClose').onclick = () => window.closePanel();
function backHome() { MODE = 'home'; window.closePanel(); $('hud').classList.add('hidden'); $('home').classList.remove('hidden'); scene.remove(PLAYER.obj); homeScene(); renderHome(); }

/* ================= DÖNGÜ ================= */
const clock = new THREE.Clock(); let pollT = 0, scrT = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (MODE === 'home') { preview && (preview.rotation.y += dt * 0.5); animate(preview, 'idle', t); }
  else {
    PLAYER.update(dt, t, W); W.update(dt, t); lightFor(W.area, PLAYER.obj.position);
    const it = W.nearest(PLAYER.obj.position); const a = $('act');
    if (it && !(it.act === 'sit' && PLAYER.sitting)) { a.classList.remove('hidden'); $('actIcon').textContent = it.icon; $('actLabel').textContent = it.label; } else a.classList.add('hidden');
    NET.tick(dt, { area: W.area, x: PLAYER.obj.position.x, z: PLAYER.obj.position.z, r: PLAYER.obj.rotation.y, an: PLAYER.an });
    updatePeers(dt, t);
    BAND.playing = !!(MUSIC.cur && (!SP.on || SP.state?.playing !== false));
    scrT -= dt; if (scrT < 0) { scrT = 0.12; drawScreen(t, MUSIC.cur?.track, MUSIC.label(), BAND.playing); }
    pollT -= dt; if (pollT < 0) { pollT = 5; SP.poll(); }
    if (INPUT.tap) INPUT.tap = null;
  }
  renderer.render(scene, camera); requestAnimationFrame(frame);
}

/* ================= BAŞLANGIÇ ================= */
(async () => {
  homeScene(); renderHome(); frame();
  if (await SP.handleRedirect().catch(() => false)) toast('🟢 Spotify bağlandı');
  renderSpotifyCard(); syncLibrary();
  SP.listeners.push(() => MODE === 'home' && renderSpotifyCard());
  initInput(renderer.domElement);
  window.__MS = { W, PLAYER, MUSIC, NET, LIB, SP, goArea, enterWorld, openPanel, NPCS };
})();

import * as THREE from 'three';
import { renderer, scene, camera, box, cyl, glow, isMobile } from './core/engine.js';
import { makeAvatar, animate, LOOK_OPTS, DEFAULT_LOOK } from './core/avatar.js';
import { initInput, INPUT } from './core/input.js';
import { PLAYER, lerpAngle } from './core/player.js';
import { W } from './world/world.js';
import { setupSky, buildStreet, lightFor, doorX } from './world/street.js';
import { buildInterior, buildHome, drawScreen, BAND } from './world/interiors.js';
import { spawnNPCs, npcSay, NPCS, npcTick, BOND, npcMet } from './world/npcs.js';
import { SP } from './services/spotify.js';
import { LIB } from './services/library.js';
import { NET } from './services/online.js';
import { MUSIC } from './services/music.js';
import { BUILDINGS, VENUES } from './data/genres.js';
import { buildArena, buildConcert, buildCinema, GATES } from './world/venues.js';
import { TV } from './services/tv.js';
import { svg, AREA_ICON } from './data/icons.js';
import { emblem } from './data/emblems.js';
import { EVENTS, PROFILES } from './services/events.js';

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
  const L = innerWidth > innerHeight * 1.2; camera.position.set(L ? 1.5 : 0, L ? 1.3 : 1.9, isMobile ? 4.4 : 3.8); camera.lookAt(L ? 1.5 : 0, L ? 0.9 : isMobile ? 0.25 : 0.7, 0); lightFor('lobby', { x: 0, z: 0 });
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
$('hOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; PROFILE.look[tab] = b.dataset.v; LS('ms.look', PROFILE.look); refreshPreview(); renderHome(); saveProfile(); };
$('hName').oninput = (e) => { PROFILE.name = e.target.value.trim().slice(0, 16); LS('ms.name', PROFILE.name); saveProfile(); };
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
  MUSIC.paused = true; MUSIC.autoHold = true; // girişte müzik kendiliğinden başlamaz; ▶ ya da başka bir mekâna geçince başlar
  const last = LS('ms.place'); goArea(last?.area && (last.area === 'street' || last.area === 'home' || GATES[last.area] || BUILDINGS.some((b) => b.id === last.area)) ? last.area : 'street', last);
  NET.join({ name: PROFILE.name, look: PROFILE.look, area: W.area }).catch(() => { });
  if (MUSIC.building()) setTimeout(() => MUSIC.paused && toast('🎵 Müzik kapalı. Başlatmak için üstteki ▶'), 1500);
  SP.initWebPlayer().catch(() => { });
}
function goArea(area, at) {
  const from = W.area; MUSIC.leave(); PLAYER.sitting = null;
  if (MUSIC.autoHold && from !== 'lobby') { MUSIC.autoHold = false; MUSIC.paused = false; }
  if (TV.open_) TV.close();
  if (area === 'street') { buildStreet(); spawnNPCs('street'); const i = BUILDINGS.findIndex((b) => b.id === from); const G = GATES[from]; const x = G ? G.x : i >= 0 ? doorX(i) : from === 'home' ? -40 : 0; const z = G ? G.z : i >= 0 ? -1.6 : from === 'home' ? 11 : 4; PLAYER.place(at?.x ?? x, at?.z ?? z, at ? at.ry : G ? G.ry : from === 'home' ? Math.PI : 0); }
  else if (GATES[area]) { ({ arena: buildArena, concert: buildConcert, cinema: buildCinema })[area](); spawnNPCs(area); PLAYER.place(at?.x ?? W.spawn.x, at?.z ?? W.spawn.z, at ? at.ry : W.spawn.ry); }
  else if (area === 'home') { buildHome(); PLAYER.place(W.spawn.x, W.spawn.z, W.spawn.ry); }
  else { buildInterior(area); spawnNPCs(area); PLAYER.place(at?.x ?? W.spawn.x, at?.z ?? W.spawn.z, at ? at.ry : W.spawn.ry); }
  W.collectBlockers(); PLAYER.dist = GATES[area] ? 9 : area === 'street' ? 6.5 : area === 'home' ? 4.6 : 5.2; PLAYER.pitch = area === 'cinema' ? 0.22 : GATES[area] ? 0.46 : area === 'street' ? 0.32 : 0.5;
  $('where').innerHTML = svg(AREA_ICON[area] || 'map', 18, 2) + '<span>' + esc(areaName(area)) + '</span>';
  peerAvatars.forEach((a) => scene.remove(a)); peerAvatars.clear();
  NET.updateProfile({ area }).catch(() => { }); MUSIC.enter(area); TV.enterArea(area); LS('ms.place', { area });
}
function areaName(a) { return (BUILDINGS.find((b) => b.id === a) || VENUES.find((v) => v.id === a))?.name || (a === 'home' ? 'Evin' : 'Müzik Sokağı'); }
function tvTitle() { return W.area === 'cinema' ? '🎬 Açık Hava Sineması' : W.area === 'home' ? '📺 Evindeki TV' : '📺 ' + areaName(W.area) + ' TV'; }
function interact(it) {
  if (it.act === 'enter') goArea(it.area);
  else if (it.act === 'exit') goArea('street');
  else if (it.act === 'sit') PLAYER.sit(it.seat);
  else if (it.act === 'dance') { PLAYER.dancing = true; toast('💃 Dans pistindesin'); }
  else if (it.act === 'pick') openPanel('music');
  else if (it.act === 'drink') { toast(['🥤 Buz gibi limonata, afiyet olsun', '🍵 Çay geldi, ince belli bardakta', '☕ Kahven hazır'][Math.floor(Math.random() * 3)]); }
  else if (it.act === 'npc') openChat(it.npc);
  else if (it.act === 'tv') TV.open(tvTitle());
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
  // NPC adları ve konuşma balonları (yakındakiler)
  const now = performance.now(); npcTick(PROFILE.name || 'dostum', PLAYER.obj.position, now); const live = new Set();
  NPCS.list.forEach((n, i) => { const id = 'ntag_' + i; const d = n.av.position.distanceTo(PLAYER.obj.position); const bub = n.bubT > now; if (d > (bub ? 16 : 9)) return; live.add(id);
    let tag = $(id); if (!tag) { tag = document.createElement('div'); tag.id = id; tags.appendChild(tag); } tag.className = bub ? 'bub npc' : 'npc'; tag.textContent = bub ? n.bub : n.name;
    tmpV.set(n.av.position.x, n.av.position.y + 2.3, n.av.position.z).project(camera); tag.style.display = tmpV.z < 1 ? 'block' : 'none'; tag.style.left = (tmpV.x * 0.5 + 0.5) * innerWidth + 'px'; tag.style.top = (-tmpV.y * 0.5 + 0.5) * innerHeight + 'px'; });
  tags.querySelectorAll('.npc').forEach((el) => !live.has(el.id) && el.remove());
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
  const pp = $('nowPP'); pp.classList.toggle('hidden', !SP.on); pp.innerHTML = svg(MUSIC.paused ? 'play' : 'pause', 22, 2.4); pp.setAttribute('aria-label', MUSIC.paused ? 'Müziği devam ettir' : 'Müziği durdur'); $('now').classList.toggle('paused', MUSIC.paused);
  const bn = $('banner');
  if (MUSIC.needApp && SP.on) { bn.innerHTML = `<span>🎧 Şarkıyı duymak için Spotify'ı bir kez aç, sonra buraya dön.</span><button class="btn pri" type="button" id="bnGo">Aç</button>`; bn.classList.remove('hidden'); $('bnGo').onclick = () => SP.openApp('spotify:track:' + MUSIC.needApp.track.id); }
  else if (MUSIC.premium) { bn.innerHTML = '<span>Tam şarkı çalmak için Spotify Premium gerekiyor.</span>'; bn.classList.remove('hidden'); }
  else if (b && !SP.on) { bn.innerHTML = `<span>🎵 Müziği duymak için Spotify'ını bağla.</span><button class="btn pri" type="button" id="bnGo">Bağla</button>`; bn.classList.remove('hidden'); $('bnGo').onclick = () => SP.login(); }
  else bn.classList.add('hidden');
}
$('now').onclick = () => openPanel('music');
$('nowPP').onclick = () => togglePause();
function togglePause() { MUSIC.autoHold = false; if (MUSIC.paused) { MUSIC.resume(); toast('▶ Müzik devam ediyor'); } else { MUSIC.pause(); toast('⏸ Müzik durdu'); } if (panel === 'music') setTimeout(renderMusic, 50); }

/* ================= PANELLER: harita, müzik, kişiler, sohbet ================= */
let panel = null;
document.querySelector('.dock').onclick = (e) => { const b = e.target.closest('button'); if (!b || !b.dataset.p) return; if (b.dataset.p === 'me') { backHome(); return; } openPanel(b.dataset.p); };
$('sClose').onclick = () => closePanel();
function closePanel() { panel = null; $('sheet').classList.add('hidden'); }
function openPanel(p) { panel = p; $('sheet').classList.remove('hidden'); ({ map: renderMap, music: renderMusic, people: renderPeople, chat: renderChat, events: renderEvents })[p](); }
function renderMap() {
  $('sTitle').innerHTML = svg('map', 22, 2) + ' Harita';
  // dikey şema: sokak yukarıdan (batı, Arena) aşağı (doğu, konser) akar; mekânlar solda, evin/park/sinema sağda
  const n = BUILDINGS.length, T0 = 15, T1 = 83, Y = (i) => T0 + (i * (T1 - T0)) / (n - 1), YX = (x) => T0 + Math.max(-0.6, Math.min(n - 0.4, (x + 60) / 20)) * ((T1 - T0) / (n - 1));
  const pins = [
    ...BUILDINGS.map((b, i) => ({ area: b.id, name: b.name, c: b.color, l: 39, t: Y(i), side: 'l' })),
    { area: 'arena', name: 'Arena Stadyumu', c: '#4cc9f0', l: 52, t: 5, side: 'r' }, { area: 'concert', name: 'Açık Hava Konseri', c: '#ff8a5c', l: 52, t: 95, side: 'r' },
    { area: 'home', name: 'Evin', c: '#f4a261', l: 65, t: YX(-40), side: 'r' }, { area: 'park', name: 'Park', c: '#52b788', l: 65, t: YX(2), side: 'r' }, { area: 'cinema', name: 'Açık Hava Sineması', c: '#ffd166', l: 65, t: YX(40), side: 'r' },
  ];
  const posOf = (area, x) => { const p = pins.find((q) => q.area === area); if (p) return { l: p.l + 4, t: p.t - 2.6 }; if (area === 'street') return { l: 52, t: YX(x) }; return null; };
  const me = posOf(W.area, PLAYER.obj.position.x);
  const people = [...NET.peers.values()].map((p) => posOf(p.area, p.x)).filter(Boolean);
  $('sBody').innerHTML = `<div class="mapbox" style="height:68vh"><div class="map-street"></div>
    ${pins.map((p) => `<button type="button" class="pin ${p.side} ${W.area === p.area ? 'here' : ''}" data-a="${p.area}" style="left:${p.l}%;top:${p.t}%;--c:${p.c}"><span>${emblem(p.area, 48)}</span><b>${esc(p.name)}</b></button>`).join('')}
    ${people.map((p) => `<div class="dot" style="left:${p.l + 3}%;top:${p.t + 2}%;background:#ffd166"></div>`).join('')}
    ${me ? `<div class="dot me" style="left:${me.l}%;top:${me.t}%"></div>` : ''}</div>
    <p style="color:var(--muted);font-weight:700;margin:10px 2px 0">Bir yere dokun, oraya git. Mavi nokta sensin, sarılar diğer oyuncular.</p>`;
  $('sBody').querySelectorAll('.pin').forEach((b) => (b.onclick = () => { window.closePanel(); const a = b.dataset.a; if (a === 'park') { if (W.area !== 'street') goArea('street'); PLAYER.place(2, 11.5, Math.PI); } else goArea(a); }));
}
function renderMusic() {
  const b = MUSIC.building(); $('sTitle').innerHTML = svg('music', 22, 2) + ' ' + esc(b ? b.name : 'Müzik');
  const c = MUSIC.cur; let h = '';
  if (!SP.on) h += `<div class="sp-card off"><b>Spotify bağlı değil<small>Bağlayınca odalar senin şarkılarınla çalar.</small></b><button class="btn" type="button" id="mSp">Bağla</button></div>`;
  if (c) h += `<div class="row"><img src="${esc(c.track.img)}" alt=""><span class="grow"><b>${esc(c.track.n)}</b><small>${esc(c.track.a)} · ♪ ${esc(MUSIC.label())}</small></span>${MUSIC.isDJ() ? '<button class="btn" type="button" id="mNext" aria-label="Sonraki şarkı">⏭</button>' : ''}</div>`;
  if (SP.on) h += `<button class="btn big-pp ${MUSIC.paused ? 'pri' : ''}" type="button" id="mPP">${svg(MUSIC.paused ? 'play' : 'pause', 22, 2.4)} ${MUSIC.paused ? 'Müziği devam ettir' : 'Müziği durdur'}</button>`;
  if (!b) h += '<p style="color:var(--muted);font-weight:700">Burada oda müziği yok. Bir mekâna gir: odaya ilk giren DJ olur ve kendi listesinden çalar; sonra gelenler aynı şarkıyı dinler, şarkı ister ve oy verir.</p>';
  else { const list = LIB.forGenres(b.genres); h += `<div id="mQueue"></div><p class="muted" style="margin:4px 2px 8px">${MUSIC.isDJ() ? 'DJ sensin: dokunduğun şarkı hemen çalar.' : 'DJ ' + esc(c.byName) + ': dokunduğun şarkı sıraya girer, en çok oy alan sıradaki olur.'}</p><input class="search" id="mQ" placeholder="Listende ara (${list.length} şarkı bu odaya uygun)" /><div id="mList"></div>`; }
  $('sBody').innerHTML = h;
  $('mSp') && ($('mSp').onclick = () => SP.login()); $('mPP') && ($('mPP').onclick = () => togglePause()); $('mNext') && ($('mNext').onclick = () => { MUSIC.next(); renderMusic(); });
  if (b) { renderQueue(); const draw = (q) => { const list = LIB.forGenres(b.genres).filter((t) => !q || (t.n + ' ' + t.a).toLocaleLowerCase('tr').includes(q)).slice(0, 80); $('mList').innerHTML = list.map((t) => `<button class="row" type="button" data-id="${t.id}"><img src="${esc(t.img)}" alt="" loading="lazy"><span class="grow"><b>${esc(t.n)}</b><small>${esc(t.a)}</small></span><span class="tag">${MUSIC.isDJ() ? '▶ Çal' : '＋ İste'}</span></button>`).join('') || '<p style="color:var(--muted)">Bu odaya uygun şarkın yok.</p>'; };
    draw(''); $('mQ').oninput = (e) => draw(e.target.value.toLocaleLowerCase('tr').trim());
    $('mList').onclick = (e) => { const r = e.target.closest('[data-id]'); if (!r) return; const t = LIB.tracks.find((x) => x.id === r.dataset.id);
      if (MUSIC.isDJ()) { MUSIC.playMine(t); closePanel(); toast('🎵 Çalıyor: ' + t.n); } else { MUSIC.request(t); toast('＋ Sıraya eklendi: ' + t.n); } }; }
}
function renderQueue() {
  const el = $('mQueue'); if (!el) return; const Q = [...MUSIC.queue].sort((a, z) => z.votes.length - a.votes.length || a.at - z.at);
  el.innerHTML = Q.length ? `<h3 class="qh">Sıradakiler · istekler</h3>` + Q.map((q, i) => `<div class="row"><img src="${esc(q.track.img)}" alt=""><span class="grow"><b>${i === 0 ? '⏭ ' : ''}${esc(q.track.n)}</b><small>${esc(q.track.a)} · ${esc(q.byName)} istedi</small></span><button class="btn vote ${q.votes.includes(NET.id) ? 'on' : ''}" type="button" data-v="${q.rid}" aria-label="Oy ver">👍 ${q.votes.length}</button></div>`).join('') : '';
  el.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) MUSIC.vote(b.dataset.v); };
}
MUSIC.on(() => panel === 'music' && renderQueue());
/* ---------- etkinlik takvimi ---------- */
const PLACES = () => [...VENUES, ...BUILDINGS].map((b) => [b.id, b.name]).concat([['street', 'Müzik Sokağı'], ['home', 'Benim evim']]);
const when = (iso) => { const d = new Date(iso), now = new Date(); const day = d.toDateString() === now.toDateString() ? 'Bugün' : d.toDateString() === new Date(Date.now() + 864e5).toDateString() ? 'Yarın' : d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }); return day + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
async function renderEvents(reload = true) {
  $('sTitle').innerHTML = svg('calendar', 22, 2) + ' Etkinlikler';
  const def = new Date(Date.now() + 3600e3); def.setMinutes(0, 0, 0); const loc = new Date(def - def.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const L = EVENTS.upcoming();
  $('sBody').innerHTML = `${L.length ? L.map((e) => `<div class="row"><span class="emb-s">${emblem(GATES[e.area] || BUILDINGS.some((b) => b.id === e.area) || e.area === 'home' ? e.area : 'concert', 44)}</span><span class="grow"><b>${esc(e.title)}</b><small>${EVENTS.live(e) ? '<span style="color:#7cff9a">● Şimdi</span>' : esc(when(e.starts_at))} · ${esc(areaName(e.area))} · ${esc(e.by_name || '')}</small></span><button class="btn pri" type="button" data-go="${esc(e.area)}">Git</button></div>`).join('') : '<p class="muted">Yakında etkinlik yok. İlkini sen kur: arkadaşlarına "bu akşam 21:00 Arena\'da" de.</p>'}
    <form id="evF" class="ev-form"><h3 class="qh">Yeni etkinlik</h3><input class="search" id="evT" maxlength="60" placeholder="Ne olacak? (ör. Duman gecesi, film akşamı)" required />
      <div style="display:flex;gap:8px"><select class="search" id="evA">${PLACES().map(([id, n]) => `<option value="${id}"${id === 'arena' ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><input class="search" id="evD" type="datetime-local" value="${loc}" required /></div>
      <button class="btn pri" type="submit" style="width:100%">Etkinliği duyur</button></form>`;
  $('sBody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { window.closePanel(); goArea(b.dataset.go); }));
  $('evF').onsubmit = async (e) => { e.preventDefault(); const t = $('evT').value.trim(), d = $('evD').value; if (!t || !d) return; if (Date.parse(d) < Date.now() - 6e5) { toast('Geçmiş bir saat seçtin'); return; }
    try { await EVENTS.add(t, $('evA').value, d); toast('📅 Etkinlik duyuruldu'); renderEvents(false); } catch { toast('Etkinlik kaydedilemedi, internetini kontrol et'); } };
  if (reload && await EVENTS.load() && panel === 'events') renderEvents(false);
}
function checkEvents() { const e = EVENTS.due(); if (!e) return; const b = $('vBanner'); b.innerHTML = `<span>🎉 <b>${esc(e.title)}</b> başladı · ${esc(areaName(e.area))}</span><button class="btn pri" type="button" id="evGo">Git</button><button class="btn" type="button" id="evNo" aria-label="Kapat">✕</button>`; b.classList.remove('hidden'); $('evGo').onclick = () => { b.classList.add('hidden'); goArea(e.area); }; $('evNo').onclick = () => b.classList.add('hidden'); }

/* ---------- kalıcı profil: Spotify hesabına bağlı, her cihazda aynı karakter ---------- */
async function syncProfile() {
  const id = SP.me?.id; if (!id) return;
  const r = await PROFILES.get(id).catch(() => null);
  if (r && (!LS('ms.look') || !PROFILE.name)) { if (r.name) { PROFILE.name = r.name; LS('ms.name', r.name); } if (r.look) { PROFILE.look = { ...DEFAULT_LOOK, ...r.look }; LS('ms.look', PROFILE.look); } if (MODE === 'home') { refreshPreview(); renderHome(); } }
  else PROFILES.save(id, PROFILE.name, PROFILE.look);
}
const saveProfile = () => SP.me?.id && PROFILES.save(SP.me.id, PROFILE.name, PROFILE.look);

function renderPeople() {
  $('sTitle').textContent = '👥 Kişiler'; const P = [...NET.peers.values()];
  const where = (a) => BUILDINGS.find((b) => b.id === a)?.name || (a === 'home' ? 'Evinde' : 'Sokakta');
  $('sBody').innerHTML = (NET.on ? '' : '<p style="color:var(--muted)">Sunucuya bağlanılıyor…</p>') + (P.length ? P.map((p) => `<div class="row"><span style="font-size:28px">👤</span><span class="grow"><b>${esc(p.name)}</b><small>${esc(where(p.area))}${NET.music.get(p.area)?.by === p.id ? ' · DJ' : ''}</small></span><button class="btn pri" type="button" data-go="${p.id}">Yanına git</button></div>`).join('') : '<p style="color:var(--muted);font-weight:700">Şu an sokakta senden başka kimse yok. Arkadaşlarına bu sayfanın linkini gönder.</p>') + `<button class="btn" type="button" id="share" style="width:100%;margin-top:6px">🔗 Arkadaşını davet et</button>`;
  $('sBody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const p = NET.peers.get(b.dataset.go); closePanel(); if (p.area !== W.area) goArea(p.area); setTimeout(() => PLAYER.place(p.x + 1, p.z + 1, p.r), 60); }));
  $('share').onclick = async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: 'Müzik Sokağı', text: 'Müzik Sokağı\'nda takılalım!', url }); else { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); } } catch { } };
}
let chatNPC = null;
function openChat(n) { chatNPC = n; n.talking = true; npcMet(n); openPanel('chat'); }
// Türkçe yönelme eki: Rıza'ya, Kerem'e
const dat = (n) => { const v = (n.toLocaleLowerCase('tr').match(/[aeıioöuü]/g) || ['e']).pop(); return n + "'" + (/[aeıioöuü]$/i.test(n) ? 'y' : '') + ('aıou'.includes(v) ? 'a' : 'e'); };
const QUICK = ['Nasılsın?', 'Ne dinliyorsun?', 'Bana bir şarkı öner', 'Burası nasıl bir yer?', 'Kendinden bahset'];
function renderChat(typing = false) {
  const n = chatNPC; $('sTitle').textContent = n ? '💬 ' + n.name : '💬 Sohbet';
  const msgs = n ? n.hist.map((m) => ({ me: m.role === 'user', name: m.role === 'user' ? PROFILE.name : n.name, text: m.content, song: m.song })) : CHAT.slice(-40).map((m) => ({ me: m.id === NET.id, name: m.name, text: m.text }));
  const [bl, bh] = n ? BOND(n.aff || 0) : [];
  $('sBody').innerHTML = `${n ? `<p class="muted" style="margin-top:0">${esc(n.role)} · <span style="color:#ffd166">${bh} ${esc(bl)}</span></p>` : '<p class="muted" style="margin-top:0">Sokaktaki herkesle sohbet. Bir müdavimle konuşmak için yanına git.</p>'}
    <div id="cLog" class="clog">${msgs.map((m) => `<div class="msg ${m.me ? 'me' : ''}">${m.me ? '' : `<small>${esc(m.name)}</small>`}${esc(m.text)}${m.song ? `<button type="button" class="song-chip" data-sid="${esc(m.song.id)}">🎵 ${esc(m.song.n)} — ${esc(m.song.a)}<b>${MUSIC.isDJ() ? '▶ Çal' : '＋ İste'}</b></button>` : ''}</div>`).join('')}${typing ? `<div class="msg typing"><small>${esc(n.name)}</small><i></i><i></i><i></i></div>` : ''}</div>
    ${n ? `<div class="chips qk">${QUICK.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
    <div style="display:flex;gap:8px"><input class="search" id="cIn" placeholder="${n ? esc(dat(n.name)) + ' bir şey yaz…' : 'Herkese yaz…'}" style="margin:0" maxlength="200"/><button class="btn pri" type="button" id="cGo">Gönder</button></div>`;
  $('cLog').scrollTop = 1e9;
  $('cLog').onclick = (e) => { const c = e.target.closest('[data-sid]'); if (!c) return; const t = LIB.tracks.find((x) => x.id === c.dataset.sid); if (!t) return; if (MUSIC.isDJ() && MUSIC.building()) { MUSIC.playMine(t); toast('🎵 Çalıyor: ' + t.n); } else if (MUSIC.building()) { MUSIC.request(t); toast('＋ Sıraya eklendi: ' + t.n); } else toast('Bir mekâna girince çalabilirsin'); };
  const send = async (txt) => { const v = (txt ?? $('cIn').value).trim(); if (!v) return; $('cIn').value = '';
    if (n) { if (n.busy) return; n.busy = true; n.hist.push({ role: 'user', content: v }); renderChat(true); n.hist.pop();
      const r = await npcSay(n, v, { song: MUSIC.cur && !MUSIC.paused ? MUSIC.cur.track.n + ' — ' + MUSIC.cur.track.a : '', by: MUSIC.cur ? MUSIC.label() : '', me: PROFILE.name || 'bir misafir' }); n.busy = false;
      if (!r) n.hist.push({ role: 'user', content: v }, { role: 'assistant', content: '(cevap gelmedi, bir daha yaz)' }); if (panel === 'chat' && chatNPC === n) renderChat(); }
    else { const m = { id: NET.id, name: PROFILE.name, text: v.slice(0, 200) }; NET.send('chat', m); CHAT.push(m); PLAYER.bub = v; renderChat(); } };
  $('cGo').onclick = () => send(); $('cIn').onkeydown = (e) => { if (e.key === 'Enter') send(); };
  document.querySelector('.qk')?.addEventListener('click', (e) => { const q = e.target.closest('[data-q]'); if (q) send(q.dataset.q); });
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
    BAND.playing = !!(MUSIC.cur && !MUSIC.paused && (!SP.on || SP.state?.playing !== false));
    TV.frame(camera);
    scrT -= dt; if (scrT < 0) { scrT = 0.12; drawScreen(t, MUSIC.cur?.track, MUSIC.label(), BAND.playing); }
    pollT -= dt; if (pollT < 0) { pollT = 5; SP.poll(); }
    if (INPUT.tap) INPUT.tap = null;
  }
  renderer.render(scene, camera); requestAnimationFrame(frame);
}

/* ================= BAŞLANGIÇ ================= */
/* açılış ekranı: dokununca (mümkünse) tam ekrana geçer */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
function goFull() { const d = document.documentElement; const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f && !document.fullscreenElement) f.call(d, { navigationUI: 'hide' })?.catch?.(() => { }); }
function splashReady() {
  $('spBar').style.width = '100%'; $('spGo').textContent = 'Dokun, başla';
  if (isIOS && !standalone) $('spTip').textContent = "Tam ekran için Safari'de Paylaş → Ana Ekrana Ekle, sonra simgeden aç.";
  const go = () => { goFull(); $('splash').classList.add('out'); setTimeout(() => $('splash').remove(), 600); };
  $('splash').onclick = go; $('splash').onkeydown = (e) => (e.key === 'Enter' || e.key === ' ') && go();
}
addEventListener('resize', () => { if (MODE === 'home') homeScene(); });
/* yeni yayın varsa kendini yenile (bir sürüm için bir kez) */
async function checkUpdate() {
  try { const { v } = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json());
    if (v && v !== __BUILD__ && sessionStorage.getItem('ms.upd') !== v) { sessionStorage.setItem('ms.upd', v); location.replace(location.pathname + '?v=' + v + location.hash); } } catch { }
}
checkUpdate(); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && MODE !== 'world' && checkUpdate());
(async () => {
  $('spBar').style.width = '55%';
  homeScene(); renderHome(); frame();
  document.fonts?.ready.then(() => setTimeout(splashReady, 500)) ?? setTimeout(splashReady, 800);
  if (await SP.handleRedirect().catch(() => false)) toast('🟢 Spotify bağlandı');
  renderSpotifyCard(); syncLibrary(); syncProfile();
  EVENTS.load().then(checkEvents); setInterval(() => MODE === 'world' && checkEvents(), 30000);
  SP.listeners.push(() => MODE === 'home' && renderSpotifyCard());
  initInput(renderer.domElement);
  TV.init({ area: () => W.area, name: () => PROFILE.name || 'Biri', title: tvTitle, seated: () => !!PLAYER.sitting, autoWatch: () => W.area === 'cinema' || !!PLAYER.sitting,
    sitNear: () => { if (PLAYER.sitting) return PLAYER.sitting; const p = PLAYER.obj.position; let b = null, bd = 1e9; for (const st of W.seats) { const d = Math.hypot(st.x - p.x, st.z - p.z); if (d < bd) { bd = d; b = st; } } if (b && bd < 16) PLAYER.sit(b); if (b) PLAYER.pitch = innerWidth < innerHeight ? 0.34 : 0.14; return b; } });
  // telefonda menü açılır kapanır
  const dock = document.querySelector('.dock'); const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'dock-tg'; tg.setAttribute('aria-label', 'Menüyü aç/kapat');
  const setDock = (open) => { dock.classList.toggle('closed', !open); tg.innerHTML = `<span>${svg(open ? 'close' : 'menu', 24, 2.2)}</span>${open ? 'Gizle' : 'Menü'}`; tg.setAttribute('aria-expanded', open); LS('ms.dock', open); };
  dock.prepend(tg); setDock(LS('ms.dock') ?? !isMobile); tg.onclick = (e) => { e.stopPropagation(); setDock(dock.classList.contains('closed')); };
  document.querySelectorAll('.dock button[data-p]').forEach((b) => { b.querySelector('span').innerHTML = svg({ map: 'map', music: 'music', people: 'people', chat: 'chat', events: 'calendar', me: 'shirt' }[b.dataset.p], 26); });
  window.__MS = { W, PLAYER, MUSIC, NET, LIB, SP, TV, goArea, enterWorld, openPanel, NPCS, interact };
})();

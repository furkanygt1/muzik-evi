import * as THREE from 'three';
import { renderer, scene, camera, box, cyl, glow, isMobile } from './core/engine.js';
import { makeAvatar, animate, LOOK_OPTS, DEFAULT_LOOK } from './core/avatar.js';
import { initInput, INPUT } from './core/input.js';
import { PLAYER, lerpAngle } from './core/player.js';
import { W } from './world/world.js';
import { setupSky, buildStreet, lightFor, doorX, updateTime, fetchWeather, updateWeather, weatherLabel, drawWall, WALL } from './world/street.js';
import { sb, SB_URL } from './services/online.js';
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
import { ACT, PUSH, HOMES, BOOK, DEFAULT_DECO, pushCall } from './services/social.js';
import { QUIZ } from './services/quiz.js';
import { DECO_OPTS } from './world/interiors.js';
import { gen } from './services/music.js';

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
/* ---------- evler: her oyuncunun kendi evi; ağda 'home:<sahip>' olarak ayrılır ---------- */
const HOME = { owner: NET.id, name: '', deco: null };
const netArea = (a) => (a === 'home' ? 'home:' + HOME.owner : a);
const myHome = () => HOME.owner === NET.id;
const myDeco = () => ({ ...DEFAULT_DECO, ...(LS('ms.deco') || {}) });
async function visitHome(owner, name) {
  if (owner === NET.id) return goArea('home', { owner });
  const row = await HOMES.get(owner).catch(() => null);
  if (row && !row.open) { toast('🔒 ' + name + ' kapısını kapatmış'); return; }
  goArea('home', { owner, name, deco: row?.deco || DEFAULT_DECO });
}
function goArea(area, at) {
  const from = W.area; MUSIC.leave(); PLAYER.sitting = null; if (QUIZ.g) QUIZ.stop();
  if (MUSIC.autoHold && from !== 'lobby') { MUSIC.autoHold = false; MUSIC.paused = false; }
  if (TV.open_) TV.close();
  if (area === 'street') { buildStreet(); spawnNPCs('street'); const i = BUILDINGS.findIndex((b) => b.id === from); const G = GATES[from]; const x = G ? G.x : i >= 0 ? doorX(i) : from === 'home' ? -40 : 0; const z = G ? G.z : i >= 0 ? -1.6 : from === 'home' ? 11 : 4; PLAYER.place(at?.x ?? x, at?.z ?? z, at ? at.ry : G ? G.ry : from === 'home' ? Math.PI : 0); }
  else if (GATES[area]) { ({ arena: buildArena, concert: buildConcert, cinema: buildCinema })[area](); spawnNPCs(area); PLAYER.place(at?.x ?? W.spawn.x, at?.z ?? W.spawn.z, at ? at.ry : W.spawn.ry); }
  else if (area === 'home') { HOME.owner = at?.owner || NET.id; HOME.name = at?.name || ''; HOME.deco = myHome() ? myDeco() : { ...DEFAULT_DECO, ...(at?.deco || {}) }; buildHome(HOME.deco, myHome()); if (myHome()) HOMES.save(HOME.deco, LS('ms.door') ?? true); PLAYER.place(at?.x ?? W.spawn.x, at?.z ?? W.spawn.z, at?.ry ?? W.spawn.ry); }
  else { buildInterior(area); spawnNPCs(area); PLAYER.place(at?.x ?? W.spawn.x, at?.z ?? W.spawn.z, at ? at.ry : W.spawn.ry); }
  W.collectBlockers(); PLAYER.dist = GATES[area] ? 9 : area === 'street' ? 6.5 : area === 'home' ? 4.6 : 5.2; PLAYER.pitch = area === 'cinema' ? 0.22 : GATES[area] ? 0.46 : area === 'street' ? 0.32 : 0.5;
  $('where').innerHTML = svg(AREA_ICON[area] || 'map', 18, 2) + '<span>' + esc(areaName(area)) + (['street', 'arena', 'concert', 'cinema'].includes(area) && weatherLabel() ? ' · ' + weatherLabel() : '') + '</span>';
  peerAvatars.forEach((a) => scene.remove(a)); peerAvatars.clear();
  NET.updateProfile({ area: netArea(area) }).catch(() => { }); MUSIC.enter(netArea(area)); TV.enterArea(netArea(area)); if (area === 'street') loadWall(); LS('ms.place', { area });
}
function areaName(a) { if (a === 'home') return myHome() ? 'Evin' : (HOME.name ? gen(HOME.name) + ' evi' : 'Bir arkadaşın evi'); return (BUILDINGS.find((b) => b.id === a) || VENUES.find((v) => v.id === a))?.name || (a === 'home' ? 'Evin' : 'Müzik Sokağı'); }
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
  else if (it.act === 'deco') openPanel('deco');
  else if (it.act === 'wall') openPanel('wall');
  else if (it.act === 'book') openPanel('book');
}
$('act').onclick = () => { const it = W.nearest(PLAYER.obj.position); if (it) interact(it); };

/* ---------- diğer oyuncular ---------- */
const peerAvatars = new Map(); const tmpV = new THREE.Vector3();
function updatePeers(dt, t) {
  const tags = $('tags'); const seen = new Set();
  for (const p of NET.peers.values()) {
    if (p.area !== netArea(W.area)) continue; seen.add(p.id);
    let a = peerAvatars.get(p.id); if (!a || p.dirty) { if (a) scene.remove(a); a = makeAvatar(p.look || DEFAULT_LOOK); a.position.set(p.x, 0, p.z); scene.add(a); peerAvatars.set(p.id, a); p.dirty = false; }
    const k = 1 - Math.exp(-dt * 8); a.position.x += (p.x - a.position.x) * k; a.position.z += (p.z - a.position.z) * k; a.rotation.y = lerpAngle(a.rotation.y, p.r, k);
    animate(a, p.an || 'idle', (p.an || '').startsWith('dance') ? Date.now() / 1000 : t); a.position.y = p.an === 'sit' ? 0.08 : 0;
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
NET.onEvent('chat', (m) => { const p = NET.peers.get(m.id); if (p) { p.bub = m.audio ? '🎤 Sesli mesaj' : m.text; p.bubT = performance.now() + 6000; } CHAT.push(m); if (panel === 'chat') renderChat(); else toast('💬 ' + m.name + ': ' + m.text); });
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
document.querySelector('.dock').onclick = (e) => { const b = e.target.closest('button'); if (!b || !b.dataset.p) return; if (b.dataset.p === 'me') { backHome(); return; } if (b.dataset.p === 'photo') { PHOTO.open(); return; } openPanel(b.dataset.p); };
$('sClose').onclick = () => closePanel();
function closePanel() { panel = null; $('sheet').classList.add('hidden'); }
function openPanel(p) { panel = p; $('sheet').classList.remove('hidden'); ({ map: renderMap, music: renderMusic, people: renderPeople, chat: renderChat, events: renderEvents, deco: renderDeco, book: renderBook, wall: renderWall })[p](); }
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
  h += quizBtn();
  if (SP.on) h += `<button class="btn big-pp ${MUSIC.paused ? 'pri' : ''}" type="button" id="mPP">${svg(MUSIC.paused ? 'play' : 'pause', 22, 2.4)} ${MUSIC.paused ? 'Müziği devam ettir' : 'Müziği durdur'}</button>`;
  if (!b) h += '<p style="color:var(--muted);font-weight:700">Burada oda müziği yok. Bir mekâna gir: odaya ilk giren DJ olur ve kendi listesinden çalar; sonra gelenler aynı şarkıyı dinler, şarkı ister ve oy verir.</p>';
  else { const list = LIB.forGenres(b.genres); h += `<div id="mQueue"></div><p class="muted" style="margin:4px 2px 8px">${MUSIC.isDJ() ? 'DJ sensin: dokunduğun şarkı hemen çalar.' : 'DJ ' + esc(c.byName) + ': dokunduğun şarkı sıraya girer, en çok oy alan sıradaki olur.'}</p><input class="search" id="mQ" placeholder="Listende ara (${list.length} şarkı bu odaya uygun)" /><div id="mList"></div>`; }
  $('sBody').innerHTML = h;
  $('mSp') && ($('mSp').onclick = () => SP.login()); $('mPP') && ($('mPP').onclick = () => togglePause()); $('mQuiz') && ($('mQuiz').onclick = () => { closePanel(); QUIZ.start(netArea(W.area)); }); $('mNext') && ($('mNext').onclick = () => { MUSIC.next(); renderMusic(); });
  if (b) { renderQueue(); const draw = (q) => { const list = LIB.forGenres(b.genres).filter((t) => !q || (t.n + ' ' + t.a).toLocaleLowerCase('tr').includes(q)).slice(0, 80); $('mList').innerHTML = list.map((t) => `<button class="row" type="button" data-id="${t.id}"><img src="${esc(t.img)}" alt="" loading="lazy"><span class="grow"><b>${esc(t.n)}</b><small>${esc(t.a)}</small></span><span class="tag">${MUSIC.isDJ() ? '▶ Çal' : '＋ İste'}</span></button>`).join('') || '<p style="color:var(--muted)">Bu odaya uygun şarkın yok.</p>'; };
    draw(''); $('mQ').oninput = (e) => draw(e.target.value.toLocaleLowerCase('tr').trim());
    $('mList').onclick = (e) => { const r = e.target.closest('[data-id]'); if (!r) return; const t = LIB.tracks.find((x) => x.id === r.dataset.id);
      if (MUSIC.isDJ()) { MUSIC.playMine(t); closePanel(); toast('🎵 Çalıyor: ' + t.n); } else { MUSIC.request(t); ACT.post('🎵', `'${t.n}' şarkısını istedi`, netArea(W.area)); toast('＋ Sıraya eklendi: ' + t.n); } }; }
}
function quizBtn() { return MUSIC.building() && !QUIZ.g ? (QUIZ.canHost() ? '<button class="btn pri" type="button" id="mQuiz" style="width:100%;margin-bottom:10px">🎯 Şarkıyı Tahmin Et oyunu başlat</button>' : '') : ''; }
function renderQueue() {
  const el = $('mQueue'); if (!el) return; const Q = [...MUSIC.queue].sort((a, z) => z.votes.length - a.votes.length || a.at - z.at);
  el.innerHTML = Q.length ? `<h3 class="qh">Sıradakiler · istekler</h3>` + Q.map((q, i) => `<div class="row"><img src="${esc(q.track.img)}" alt=""><span class="grow"><b>${i === 0 ? '⏭ ' : ''}${esc(q.track.n)}</b><small>${esc(q.track.a)} · ${esc(q.byName)} istedi</small></span><button class="btn vote ${q.votes.includes(NET.id) ? 'on' : ''}" type="button" data-v="${q.rid}" aria-label="Oy ver">👍 ${q.votes.length}</button></div>`).join('') : '';
  el.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) MUSIC.vote(b.dataset.v); };
}
MUSIC.on(() => panel === 'music' && renderQueue());
// DJ olunca arkadaşlara duyur
let lastDJ = ''; MUSIC.on(() => { const c = MUSIC.cur; const k = c ? c.area + ':' + c.by : ''; if (c && c.by === NET.id && k !== lastDJ && !MUSIC.paused) ACT.post('🎧', `${areaName(W.area)}'da DJ oldu`, netArea(W.area)); lastDJ = k; });
let arrived = false; NET.onEvent('online', () => { if (arrived) return; arrived = true; ACT.post('👋', 'sokağa geldi', 'street'); pushCall({ type: 'arrive' }); PUSH.refresh(); });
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
    try { const an = areaName($('evA').value); await EVENTS.add(t, $('evA').value, d, an); ACT.post('📅', `'${t}' etkinliği kurdu · ${when(new Date(d).toISOString())} · ${an}`); pushCall({ type: 'event_new', title: t, when: when(new Date(d).toISOString()), area: an }); toast('📅 Etkinlik duyuruldu'); renderEvents(false); } catch { toast('Etkinlik kaydedilemedi, internetini kontrol et'); } };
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

/* ---------- sesli mesaj (en çok 15 sn) ---------- */
const REC = { mr: null, chunks: [], t0: 0, timer: 0 };
async function toggleRec() {
  if (REC.mr) { REC.mr.stop(); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('Bu tarayıcı ses kaydını desteklemiyor'); return; }
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('Mikrofon izni verilmedi'); return; }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const mr = new MediaRecorder(st, type ? { mimeType: type } : undefined); REC.mr = mr; REC.chunks = []; REC.t0 = Date.now();
  mr.ondataavailable = (e) => e.data.size && REC.chunks.push(e.data);
  mr.onstop = async () => { st.getTracks().forEach((t) => t.stop()); clearInterval(REC.timer); REC.mr = null; const dur = Math.max(1, Math.round((Date.now() - REC.t0) / 1000)); $('cMic') && ($('cMic').textContent = '🎤');
    const blob = new Blob(REC.chunks, { type: mr.mimeType || 'audio/webm' }); if (blob.size < 800) return;
    const ext = blob.type.includes('mp4') ? 'm4a' : 'webm', path = `voice/${NET.id}-${Date.now()}.${ext}`; toast('🎤 Gönderiliyor…');
    const { error } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type.split(';')[0], upsert: false }); if (error) { toast('Sesli mesaj gönderilemedi'); return; }
    const m = { id: NET.id, name: PROFILE.name, text: '🎤 Sesli mesaj', audio: `${SB_URL}/storage/v1/object/public/media/${path}`, dur }; NET.send('chat', m); CHAT.push(m); PLAYER.bub = '🎤 Sesli mesaj'; if (panel === 'chat') renderChat(); };
  mr.start(); REC.timer = setInterval(() => { const s2 = Math.round((Date.now() - REC.t0) / 1000); $('cMic') && ($('cMic').textContent = '⏹ ' + s2); if (s2 >= 15) mr.stop(); }, 250); toast('⏺ Kayıt başladı, bitirmek için tekrar dokun');
}

/* ---------- dans figürleri: aynı dansı yapanlar senkron oynar ---------- */
const DANCES = [['dance', '🕺', 'Salla'], ['dance2', '🙌', 'Eller havaya'], ['dance3', '🌀', 'Dön zıpla'], ['dance4', '🤖', 'Robot']];
function setupDance() {
  const b = document.createElement('button'); b.id = 'danceBtn'; b.type = 'button'; b.className = 'dance-btn'; b.textContent = '💃'; b.setAttribute('aria-label', 'Dans et');
  const m = document.createElement('div'); m.id = 'danceMenu'; m.className = 'dance-menu hidden'; m.innerHTML = DANCES.map(([k, i, n]) => `<button type="button" data-d="${k}"><span>${i}</span>${n}</button>`).join('') + '<button type="button" data-d="stop"><span>✋</span>Dur</button>';
  $('hud').append(b, m); b.onclick = () => m.classList.toggle('hidden');
  m.onclick = (e) => { const d = e.target.closest('[data-d]'); if (!d) return; m.classList.add('hidden'); PLAYER.emote = d.dataset.d === 'stop' ? null : { kind: d.dataset.d, until: performance.now() + 20000 }; };
}
let syncT = 0;
function checkSync(now) { if (!PLAYER.an?.startsWith('dance') || now < syncT) return; const P = PLAYER.obj.position; const mates = [...NET.peers.values()].filter((p) => p.area === netArea(W.area) && p.an === PLAYER.an && Math.hypot(p.x - P.x, p.z - P.z) < 7);
  if (mates.length) { syncT = now + 25000; toast(`🔥 Senkron dans! ${mates.map((p) => p.name).join(', ')} ile`); } }

/* ---------- fotoğraf modu ---------- */
const PHOTO = { on: false, shoot: false, last: null,
  open() { closePanel(); this.on = true; document.body.classList.add('photo'); $('photoBar').classList.remove('hidden'); $('photoPrev').classList.add('hidden'); },
  close() { this.on = false; document.body.classList.remove('photo'); $('photoBar').classList.add('hidden'); $('photoPrev').classList.add('hidden'); },
  taken(url) { this.last = url; $('photoImg').src = url; $('photoPrev').classList.remove('hidden'); $('photoHome').classList.toggle('hidden', W.area !== 'home' || !myHome()); flash(); },
  async save() { const blob = await (await fetch(this.last)).blob(); const f = new File([blob], `muzik-sokagi-${Date.now()}.jpg`, { type: 'image/jpeg' });
    try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: 'Müzik Sokağı' }); return; } } catch { return; }
    const a = document.createElement('a'); a.href = this.last; a.download = f.name; a.click(); },
  async hang() { const blob = await (await fetch(this.last)).blob(); const path = `photos/${NET.id}-${Date.now()}.jpg`; toast('🖼 Asılıyor…');
    const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' }); if (error) { toast('Fotoğraf yüklenemedi'); return; }
    const d = myDeco(); const nd = { ...d, photos: [`${SB_URL}/storage/v1/object/public/media/${path}`, ...(d.photos || [])].slice(0, 3) }; LS('ms.deco', nd); HOMES.save(nd, LS('ms.door') ?? true);
    const p = PLAYER.obj.position; this.close(); goArea('home', { owner: NET.id, x: p.x, z: p.z, ry: PLAYER.obj.rotation.y }); toast('🖼 Fotoğraf duvarına asıldı'); },
};
function flash() { const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 400); }

/* ---------- ortak şarkı duvarı ---------- */
async function loadWall() { let data = null; try { ({ data } = await sb.from('wall_songs').select('*').order('created_at', { ascending: false }).limit(30)); } catch { } if (data) { drawWall(data); if (panel === 'wall') renderWall(); } }
NET.onEvent('wall', () => W.area === 'street' && loadWall());
function renderWall() {
  $('sTitle').textContent = '🎵 Şarkı duvarı'; const L = WALL.list;
  $('sBody').innerHTML = `<p class="muted" style="margin-top:0">Sokaktaki herkesin astığı şarkılar. Dokun, kendi Spotify'ında çalsın.</p>
    <div class="wall-grid">${L.map((it, i) => `<button type="button" data-w="${i}"><img src="${esc(it.track.img || '')}" alt="" loading="lazy"><b>${esc(it.track.n)}</b><small>${esc(it.track.a)} · ${esc(it.by_name || '')}</small></button>`).join('') || '<p class="muted">Duvar boş.</p>'}</div>
    <h3 class="qh" style="margin-top:14px">Duvara şarkı as</h3><input class="search" id="wQ" placeholder="Listende ara" /><div id="wList"></div>`;
  $('sBody').querySelector('.wall-grid').onclick = async (e) => { const b = e.target.closest('[data-w]'); if (!b) return; const t = L[+b.dataset.w].track; if (!SP.on) { toast('Önce Spotify\'ı bağla'); return; } const r = await SP.play('spotify:track:' + t.id, 0); if (r?.needApp) toast('Spotify\'ı bir kez açman gerekiyor'); else toast('🎵 Çalıyor: ' + t.n); };
  const draw = (q) => { $('wList').innerHTML = q ? LIB.tracks.filter((t) => (t.n + ' ' + t.a).toLocaleLowerCase('tr').includes(q)).slice(0, 20).map((t) => `<button class="row" type="button" data-id="${t.id}"><img src="${esc(t.img)}" alt=""><span class="grow"><b>${esc(t.n)}</b><small>${esc(t.a)}</small></span><span class="tag">📌 As</span></button>`).join('') || '<p class="muted">Bulunamadı.</p>' : ''; };
  $('wQ').oninput = (e) => draw(e.target.value.toLocaleLowerCase('tr').trim());
  $('wList').onclick = async (e) => { const r = e.target.closest('[data-id]'); if (!r) return; const t = LIB.tracks.find((x) => x.id === r.dataset.id);
    const { error } = await sb.from('wall_songs').insert({ track: { id: t.id, n: t.n, a: t.a, img: t.img }, by_name: (PROFILE.name || 'Biri').slice(0, 20), by_id: NET.id });
    if (error) { toast('Asılamadı'); return; } NET.send('wall', {}); ACT.post('📌', `'${t.n}' şarkısını duvara astı`, 'street'); toast('📌 Duvara asıldı'); loadWall(); };
}

const whereOf = (a) => (a?.startsWith('home:') ? (a === 'home:' + NET.id ? 'Senin evinde' : 'Bir evde') : areaName(a) || 'Sokakta');
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'şimdi' : m < 60 ? m + ' dk önce' : Math.round(m / 60) + ' sa önce'; };
function renderPeople() {
  $('sTitle').innerHTML = svg('people', 22, 2) + ' Kişiler'; const P = [...NET.peers.values()];
  const ios = /iPhone|iPad/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  const bell = !PUSH.supported ? (ios && !standalone ? `<p class="muted">🔔 Telefon bildirimi için önce Safari'de Paylaş → Ana Ekrana Ekle, sonra uygulamayı simgeden aç.</p>` : '') : `<button class="btn ${PUSH.on ? '' : 'pri'}" type="button" id="bell" style="width:100%;margin-bottom:10px">${PUSH.on ? '🔔 Bildirimler açık · kapat' : '🔕 Bildirimleri aç: arkadaşın gelince, etkinlik başlayınca, evine not bırakılınca'}</button>`;
  $('sBody').innerHTML = bell + (NET.on ? '' : '<p class="muted">Sunucuya bağlanılıyor…</p>') + (P.length ? P.map((p) => `<div class="row"><span style="font-size:28px">👤</span><span class="grow"><b>${esc(p.name)}</b><small>${esc(whereOf(p.area))}${NET.music.get(p.area)?.by === p.id ? ' · DJ' : ''}</small></span><button class="btn" type="button" data-home="${p.id}" aria-label="Evine git">🏠</button><button class="btn pri" type="button" data-go="${p.id}">Yanına git</button></div>`).join('') : '<p class="muted">Şu an senden başka kimse yok. Arkadaşlarına linki gönder.</p>')
    + `<button class="btn" type="button" id="share" style="width:100%;margin-top:6px">🔗 Arkadaşını davet et</button>`
    + `<h3 class="qh" style="margin-top:16px">Son hareketler</h3>` + (ACT.list.length ? ACT.list.slice(0, 20).map((a) => `<div class="act"><span>${a.icon}</span><p><b>${esc(a.name)}</b> ${esc(a.text)}<small>${ago(a.at)}</small></p></div>`).join('') : '<p class="muted">Henüz bir hareket yok.</p>');
  $('sBody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const p = NET.peers.get(b.dataset.go); closePanel(); if (p.area?.startsWith('home:')) visitHome(p.area.slice(5), p.name); else { if (p.area !== W.area) goArea(p.area); setTimeout(() => PLAYER.place(p.x + 1, p.z + 1, p.r), 60); } }));
  $('sBody').querySelectorAll('[data-home]').forEach((b) => (b.onclick = () => { const p = NET.peers.get(b.dataset.home); closePanel(); visitHome(p.id, p.name); }));
  $('bell') && ($('bell').onclick = async () => { try { if (PUSH.on) { await PUSH.disable(); toast('🔕 Bildirimler kapandı'); } else { await PUSH.enable(); toast('🔔 Bildirimler açıldı'); } } catch (e) { toast(e.message === 'denied' ? 'Bildirim izni verilmedi. Telefon ayarlarından açabilirsin.' : 'Bildirim açılamadı'); } renderPeople(); });
  $('share').onclick = async () => { const url = location.origin + location.pathname.replace(/v2\/?$/, ''); try { if (navigator.share) await navigator.share({ title: 'Müzik Sokağı', text: 'Müzik Sokağı\'nda takılalım!', url }); else { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); } } catch { } };
}
ACT.on((a) => { if (a.id !== NET.id && ['👋', '🎧', '📅', '🎯', '📖'].includes(a.icon)) toast(a.icon + ' ' + a.name + ' ' + a.text); if (panel === 'people') renderPeople(); });

/* ---------- ev süsleme ---------- */
function renderDeco() {
  $('sTitle').textContent = '🎨 Evini düzenle'; const d = myDeco(); const open = LS('ms.door') ?? true;
  const sw = (k, label) => `<h3 class="qh">${label}</h3><div class="deco-sw">${DECO_OPTS[k].map((o) => `<button type="button" data-k="${k}" data-v="${o[0]}" class="${d[k] === o[0] ? 'on' : ''}" ${k === 'sofa' || k === 'light' ? `style="--sw:${o[0]}"` : k === 'wall' ? `style="--sw:${o[2]}"` : ''}>${k === 'sofa' || k === 'light' || k === 'wall' ? '<i></i>' : ''}${esc(o[1])}</button>`).join('')}</div>`;
  const imgs = [...new Map(LIB.tracks.filter((t) => t.img).map((t) => [t.img, t])).values()].slice(0, 24);
  const tg = (k, label) => `<button type="button" data-t="${k}" class="${d[k] ? 'on' : ''}">${label}</button>`;
  $('sBody').innerHTML = `<button class="btn ${open ? '' : 'pri'}" type="button" id="door" style="width:100%;margin-bottom:8px">${open ? '🚪 Kapın açık: arkadaşların gelebilir · kapat' : '🔒 Kapın kapalı · aç'}</button>
    ${sw('wall', 'Duvar')}${sw('floor', 'Zemin')}${sw('rug', 'Halı')}${sw('sofa', 'Kanepe')}${sw('light', 'Işık rengi')}
    <h3 class="qh">Eşyalar</h3><div class="deco-sw">${tg('shelf', '📚 Plak rafı')}${tg('fairy', '✨ Ampul dizisi')}${tg('disco', '🪩 Disko topu')}${tg('beanbags', '🛋 Armut koltuk')}<button type="button" id="plants">🪴 Saksı: ${d.plants}</button></div>
    <h3 class="qh">Neon yazı</h3><input class="search" id="neon" maxlength="16" placeholder="Duvara neon yazı (ör. Yiğit'in Yeri)" value="${esc(d.neon)}" />
    <h3 class="qh">Albüm posterleri (en çok 4)</h3>${imgs.length ? `<div class="deco-posters">${imgs.map((t) => `<button type="button" data-p="${esc(t.img)}" class="${d.posters.includes(t.img) ? 'on' : ''}" title="${esc(t.n)}"><img src="${esc(t.img)}" alt="${esc(t.n)}" loading="lazy"></button>`).join('')}</div>` : '<p class="muted">Spotify\'ı bağlayınca kendi albüm kapaklarını asabilirsin.</p>'}`;
  const apply = (nd) => { LS('ms.deco', nd); HOMES.save(nd, LS('ms.door') ?? true); const p = PLAYER.obj.position; goArea('home', { owner: NET.id, x: p.x, z: p.z, ry: PLAYER.obj.rotation.y }); renderDeco(); };
  $('sBody').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => apply({ ...d, [b.dataset.k]: b.dataset.v })));
  $('sBody').querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => apply({ ...d, [b.dataset.t]: !d[b.dataset.t] })));
  $('plants').onclick = () => apply({ ...d, plants: (d.plants + 1) % 5 });
  $('neon').onchange = (e) => apply({ ...d, neon: e.target.value.trim().slice(0, 16) });
  $('sBody').querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { const u = b.dataset.p; const P = d.posters.includes(u) ? d.posters.filter((x) => x !== u) : [...d.posters, u].slice(-4); apply({ ...d, posters: P }); }));
  $('door').onclick = () => { LS('ms.door', !open); HOMES.save(d, !open); renderDeco(); toast(!open ? '🚪 Kapın açıldı' : '🔒 Kapın kapandı'); };
}

/* ---------- ziyaretçi defteri ---------- */
async function renderBook() {
  $('sTitle').textContent = '📖 Ziyaretçi defteri'; const owner = HOME.owner;
  $('sBody').innerHTML = `<p class="muted" style="margin-top:0">${myHome() ? 'Evine gelenlerin bıraktığı notlar.' : esc(areaName('home')) + ': bir not bırak, sahibine bildirim gider.'}</p>
    ${myHome() ? '' : `<div style="display:flex;gap:8px;margin-bottom:10px"><input class="search" id="bkT" maxlength="140" placeholder="Bir not yaz…" style="margin:0"/><button class="btn pri" type="button" id="bkGo">Bırak</button></div>`}<div id="bkL"><p class="muted">Yükleniyor…</p></div>`;
  const load = async () => { const L = await BOOK.list(owner).catch(() => null); if (panel !== 'book') return; $('bkL').innerHTML = L == null ? '<p class="muted">Defter açılamadı.</p>' : L.length ? L.map((e) => `<div class="act"><span>✍️</span><p><b>${esc(e.from_name)}</b> ${esc(e.text)}<small>${ago(Date.parse(e.created_at))}</small></p></div>`).join('') : '<p class="muted">Defter henüz boş.</p>'; };
  load();
  $('bkGo') && ($('bkGo').onclick = async () => { const t = $('bkT').value.trim(); if (!t) return; try { await BOOK.add(owner, t); ACT.post('📖', `${HOME.name ? gen(HOME.name) + ' evine' : 'bir eve'} not bıraktı`, netArea('home')); $('bkT').value = ''; toast('📖 Not bırakıldı'); load(); } catch { toast('Not kaydedilemedi'); } });
}

let chatNPC = null;
function openChat(n) { chatNPC = n; n.talking = true; npcMet(n); openPanel('chat'); }
// Türkçe yönelme eki: Rıza'ya, Kerem'e
const dat = (n) => { const v = (n.toLocaleLowerCase('tr').match(/[aeıioöuü]/g) || ['e']).pop(); return n + "'" + (/[aeıioöuü]$/i.test(n) ? 'y' : '') + ('aıou'.includes(v) ? 'a' : 'e'); };
const QUICK = ['Nasılsın?', 'Ne dinliyorsun?', 'Bana bir şarkı öner', 'Burası nasıl bir yer?', 'Kendinden bahset'];
function renderChat(typing = false) {
  const n = chatNPC; $('sTitle').textContent = n ? '💬 ' + n.name : '💬 Sohbet';
  const msgs = n ? n.hist.map((m) => ({ me: m.role === 'user', name: m.role === 'user' ? PROFILE.name : n.name, text: m.content, song: m.song })) : CHAT.slice(-40).map((m) => ({ me: m.id === NET.id, name: m.name, text: m.text, audio: m.audio, dur: m.dur }));
  const [bl, bh] = n ? BOND(n.aff || 0) : [];
  $('sBody').innerHTML = `${n ? `<p class="muted" style="margin-top:0">${esc(n.role)} · <span style="color:#ffd166">${bh} ${esc(bl)}</span></p>` : '<p class="muted" style="margin-top:0">Sokaktaki herkesle sohbet. Bir müdavimle konuşmak için yanına git.</p>'}
    <div id="cLog" class="clog">${msgs.map((m) => `<div class="msg ${m.me ? 'me' : ''}">${m.me ? '' : `<small>${esc(m.name)}</small>`}${m.audio ? `<button type="button" class="voice" data-au="${esc(m.audio)}">▶ Sesli mesaj · ${m.dur || ''} sn</button>` : esc(m.text)}${m.song ? `<button type="button" class="song-chip" data-sid="${esc(m.song.id)}">🎵 ${esc(m.song.n)} — ${esc(m.song.a)}<b>${MUSIC.isDJ() ? '▶ Çal' : '＋ İste'}</b></button>` : ''}</div>`).join('')}${typing ? `<div class="msg typing"><small>${esc(n.name)}</small><i></i><i></i><i></i></div>` : ''}</div>
    ${n ? `<div class="chips qk">${QUICK.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
    <div style="display:flex;gap:8px">${n ? '' : '<button class="btn mic" type="button" id="cMic" aria-label="Sesli mesaj kaydet">🎤</button>'}<input class="search" id="cIn" placeholder="${n ? esc(dat(n.name)) + ' bir şey yaz…' : 'Herkese yaz…'}" style="margin:0" maxlength="200"/><button class="btn pri" type="button" id="cGo">Gönder</button></div>`;
  $('cLog').scrollTop = 1e9;
  $('cLog').onclick = (e) => { const c = e.target.closest('[data-sid]'); if (!c) return; const t = LIB.tracks.find((x) => x.id === c.dataset.sid); if (!t) return; if (MUSIC.isDJ() && MUSIC.building()) { MUSIC.playMine(t); toast('🎵 Çalıyor: ' + t.n); } else if (MUSIC.building()) { MUSIC.request(t); toast('＋ Sıraya eklendi: ' + t.n); } else toast('Bir mekâna girince çalabilirsin'); };
  const send = async (txt) => { const v = (txt ?? $('cIn').value).trim(); if (!v) return; $('cIn').value = '';
    if (n) { if (n.busy) return; n.busy = true; n.hist.push({ role: 'user', content: v }); renderChat(true); n.hist.pop();
      const r = await npcSay(n, v, { song: MUSIC.cur && !MUSIC.paused ? MUSIC.cur.track.n + ' — ' + MUSIC.cur.track.a : '', by: MUSIC.cur ? MUSIC.label() : '', me: PROFILE.name || 'bir misafir' }); n.busy = false;
      if (!r) n.hist.push({ role: 'user', content: v }, { role: 'assistant', content: '(cevap gelmedi, bir daha yaz)' }); if (panel === 'chat' && chatNPC === n) renderChat(); }
    else { const m = { id: NET.id, name: PROFILE.name, text: v.slice(0, 200) }; NET.send('chat', m); CHAT.push(m); PLAYER.bub = v; renderChat(); } };
  $('cGo').onclick = () => send(); $('cIn').onkeydown = (e) => { if (e.key === 'Enter') send(); };
  document.querySelector('.qk')?.addEventListener('click', (e) => { const q = e.target.closest('[data-q]'); if (q) send(q.dataset.q); });
  $('cLog').addEventListener('click', (e) => { const v = e.target.closest('[data-au]'); if (v) new Audio(v.dataset.au).play().catch(() => toast('Ses çalınamadı')); });
  $('cMic') && ($('cMic').onclick = () => toggleRec());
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
    NET.tick(dt, { area: netArea(W.area), x: PLAYER.obj.position.x, z: PLAYER.obj.position.z, r: PLAYER.obj.rotation.y, an: PLAYER.an });
    updatePeers(dt, t);
    BAND.playing = !!(MUSIC.cur && !MUSIC.paused && (!SP.on || SP.state?.playing !== false));
    TV.frame(camera); checkSync(performance.now());
    scrT -= dt; if (scrT < 0) { scrT = 0.12; drawScreen(t, MUSIC.cur?.track, MUSIC.label(), BAND.playing); }
    pollT -= dt; if (pollT < 0) { pollT = 5; SP.poll(); }
    if (INPUT.tap) INPUT.tap = null;
  }
  if (MODE === 'world') updateWeather(dt, camera);
  renderer.render(scene, camera); if (PHOTO.shoot) { PHOTO.shoot = false; PHOTO.taken(renderer.domElement.toDataURL('image/jpeg', 0.9)); }
  requestAnimationFrame(frame);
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
  setupDance(); updateTime(); fetchWeather().then(() => MODE === 'world' && ($('where').innerHTML = svg(AREA_ICON[W.area] || 'map', 18, 2) + '<span>' + esc(areaName(W.area)) + (weatherLabel() && ['street', 'arena', 'concert', 'cinema'].includes(W.area) ? ' · ' + weatherLabel() : '') + '</span>'));
  setInterval(updateTime, 60000); setInterval(fetchWeather, 15 * 60000);
  $('photoShot').onclick = () => (PHOTO.shoot = true); $('photoX').onclick = () => PHOTO.close(); $('photoSave').onclick = () => PHOTO.save(); $('photoHome').onclick = () => PHOTO.hang(); $('photoAgain').onclick = () => $('photoPrev').classList.add('hidden');
  QUIZ.init({ area: () => netArea(W.area), name: () => PROFILE.name || 'Biri', where: () => areaName(W.area) });
  TV.init({ area: () => netArea(W.area), name: () => PROFILE.name || 'Biri', title: tvTitle, seated: () => !!PLAYER.sitting, autoWatch: () => W.area === 'cinema' || !!PLAYER.sitting,
    sitNear: () => { if (PLAYER.sitting) return PLAYER.sitting; const p = PLAYER.obj.position; let b = null, bd = 1e9; for (const st of W.seats) { const d = Math.hypot(st.x - p.x, st.z - p.z); if (d < bd) { bd = d; b = st; } } if (b && bd < 16) PLAYER.sit(b); if (b) PLAYER.pitch = innerWidth < innerHeight ? 0.34 : 0.14; return b; } });
  // telefonda menü açılır kapanır
  const dock = document.querySelector('.dock'); const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'dock-tg'; tg.setAttribute('aria-label', 'Menüyü aç/kapat');
  const setDock = (open) => { dock.classList.toggle('closed', !open); tg.innerHTML = `<span>${svg(open ? 'close' : 'menu', 24, 2.2)}</span>${open ? 'Gizle' : 'Menü'}`; tg.setAttribute('aria-expanded', open); LS('ms.dock', open); };
  dock.prepend(tg); setDock(LS('ms.dock') ?? !isMobile); tg.onclick = (e) => { e.stopPropagation(); setDock(dock.classList.contains('closed')); };
  document.querySelectorAll('.dock button[data-p]').forEach((b) => { b.querySelector('span').innerHTML = svg({ map: 'map', music: 'music', people: 'people', chat: 'chat', events: 'calendar', photo: 'camera', me: 'shirt' }[b.dataset.p], 26); });
  window.__MS = { W, PLAYER, MUSIC, NET, LIB, SP, TV, goArea, enterWorld, openPanel, NPCS, interact };
})();

import { SP } from './spotify.js';
import { LIB } from './library.js';
import { NET } from './online.js';
import { BUILDINGS, VENUES, ALL_GENRES } from '../data/genres.js';
// evde de birlikte dinlenir: ilk giren DJ, tüm türlerden çalar
const HOME_VENUE = { id: 'home', name: 'Ev', genres: ALL_GENRES };

// Oda müziği: odaya ilk giren kendi listesinden çalar; sonra gelenler aynı şarkıyı aynı saniyeden dinler.
// Kimin listesinden çaldığı hep görünür. Sahibi çıkarsa sıra odadaki bir sonraki kişiye geçer.
// Türkçe tamlayan eki: Ali'nin, Yiğit'in, Ayşe'nin, Umut'un
export function gen(n) { const v = (n.toLocaleLowerCase('tr').match(/[aeıioöuü]/g) || ['e']).pop(); const h = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[v]; return n + "'" + (/[aeıioöuü]$/i.test(n) ? 'n' : '') + h + 'n'; }
export const MUSIC = {
  area: null, cur: null, paused: false, queue: [], listeners: [], played: new Set(), endTimer: null, waitTimer: null, needApp: null,
  on(f) { this.listeners.push(f); }, emit() { this.listeners.forEach((f) => f(this)); },
  building() { if (this.area?.startsWith('home:')) return HOME_VENUE; return BUILDINGS.find((b) => b.id === this.area) || VENUES.find((v) => v.id === this.area && v.genres); },
  label() { const c = this.cur; if (!c) return ''; const who = c.by === NET.id ? 'Senin listenden' : `${gen(c.byName)} listesinden`; return c.reqBy ? `${c.reqBy} istedi · DJ ${c.by === NET.id ? 'sensin' : c.byName}` : who; },
  isDJ() { return !this.cur || this.cur.by === NET.id || !this.alive(this.cur); },

  async enter(area) {
    this.area = area; this.queue = []; clearTimeout(this.endTimer); clearTimeout(this.waitTimer);
    if (!this.building()) return; // sokak: kişisel dinleme, eşleme yok
    NET.send('askMusic', { area });
    this.waitTimer = setTimeout(() => { const m = NET.music.get(area); if (m && this.alive(m)) this.follow(m); else this.startMine(); }, NET.on ? 900 : 0);
  },
  leave() { clearTimeout(this.endTimer); clearTimeout(this.waitTimer); this.area = null; },
  alive(m) { return Date.now() < m.at + m.track.d - 1500; },

  async startMine(track) {
    const b = this.building(); if (!b) return;
    // sırada istek varsa en çok oy alanı çal; yoksa kendi listenden rastgele
    let req = null; if (!track && this.queue.length) { req = [...this.queue].sort((a, z) => z.votes.length - a.votes.length || a.at - z.at)[0]; this.queue = this.queue.filter((q) => q !== req); NET.send('reqDone', { area: this.area, rid: req.rid }); }
    const t = track || req?.track || LIB.pick(b.genres, this.played);
    if (!t) { this.cur = null; this.emit(); return; }
    this.played.add(t.id); if (this.played.size > 200) this.played.clear();
    const m = { area: this.area, by: NET.id, byName: NET.profile?.name || 'Ben', track: t, at: Date.now(), reqBy: req?.byName || null };
    NET.music.set(this.area, m); NET.send('music', m); await this.apply(m);
  },
  async follow(m) { await this.apply(m); },
  async apply(m) {
    this.cur = m; this.emit(); clearTimeout(this.endTimer);
    const off = Math.max(0, Date.now() - m.at);
    if (SP.on && !this.paused) { const r = await SP.play('spotify:track:' + m.track.id, off).catch(() => ({})); this.needApp = r.needApp ? m : null; this.premium = !!r.premium; this.emit(); }
    // şarkı bitince: sahibi sırayı sürdürür; değilse sahibinin yenisini bekler, gelmezse devralır
    this.endTimer = setTimeout(() => {
      if (this.area !== m.area) return;
      if (m.by === NET.id) this.startMine();
      else this.waitTimer = setTimeout(() => { const n = NET.music.get(this.area); if (!n || n === m || !this.alive(n)) this.startMine(); }, 4000);
    }, Math.max(1000, m.track.d - off));
  },
  /* başkasından şarkı gelince (ya da sahibi değiştirince) */
  remote(m) { if (m.area !== this.area) return; if (!this.cur || this.cur.at !== m.at || this.cur.track.id !== m.track.id) this.follow(m); },
  next() { this.paused = false; this.autoHold = false; this.startMine(); },
  /* durdur / devam: oda müziği akmaya devam eder, sen sessize alırsın; devamda canlı yerden girersin */
  async pause() { this.paused = true; this.emit(); if (SP.on) await SP.pause(); },
  async resume() { this.paused = false; this.emit(); const m = this.cur; if (m && m.area === this.area && this.alive(m)) await this.apply(m); else if (this.building()) this.startMine(); else if (SP.on) await SP.resume(); },
  playMine(t) { this.paused = false; this.autoHold = false; this.startMine(t); },
  /* istek ve oylama: DJ başkasıysa şarkı sıraya girer, en çok oy alan sıradaki olur */
  request(t) { const it = { rid: NET.id + Date.now().toString(36), track: { id: t.id, n: t.n, a: t.a, img: t.img, big: t.big, d: t.d }, by: NET.id, byName: NET.profile?.name || 'Biri', votes: [NET.id], at: Date.now() }; this.queue.push(it); NET.send('req', { area: this.area, item: it }); this.emit(); },
  vote(rid) { const q = this.queue.find((x) => x.rid === rid); if (!q) return; const on = !q.votes.includes(NET.id); q.votes = on ? [...q.votes, NET.id] : q.votes.filter((v) => v !== NET.id); NET.send('vote', { area: this.area, rid, by: NET.id, on }); this.emit(); },
};
NET.onEvent('music', (m) => MUSIC.remote(m));
NET.onEvent('req', (p) => { if (p.area === MUSIC.area && !MUSIC.queue.some((q) => q.rid === p.item.rid)) { MUSIC.queue.push(p.item); MUSIC.emit(); } });
NET.onEvent('vote', (p) => { const q = MUSIC.queue.find((x) => x.rid === p.rid); if (p.area !== MUSIC.area || !q) return; q.votes = p.on ? [...new Set([...q.votes, p.by])] : q.votes.filter((v) => v !== p.by); MUSIC.emit(); });
NET.onEvent('reqDone', (p) => { if (p.area === MUSIC.area) { MUSIC.queue = MUSIC.queue.filter((q) => q.rid !== p.rid); MUSIC.emit(); } });
NET.onEvent('askQueue', (p) => { if (p.area === MUSIC.area && MUSIC.queue.length) NET.send('queue', { area: p.area, q: MUSIC.queue }); });
NET.onEvent('queue', (p) => { if (p.area !== MUSIC.area) return; for (const it of p.q) if (!MUSIC.queue.some((q) => q.rid === it.rid)) MUSIC.queue.push(it); MUSIC.emit(); });

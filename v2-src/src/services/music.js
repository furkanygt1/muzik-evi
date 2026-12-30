import { SP } from './spotify.js';
import { LIB } from './library.js';
import { NET } from './online.js';
import { BUILDINGS, VENUES } from '../data/genres.js';

// Oda müziği: odaya ilk giren kendi listesinden çalar; sonra gelenler aynı şarkıyı aynı saniyeden dinler.
// Kimin listesinden çaldığı hep görünür. Sahibi çıkarsa sıra odadaki bir sonraki kişiye geçer.
export const MUSIC = {
  area: null, cur: null, paused: false, listeners: [], played: new Set(), endTimer: null, waitTimer: null, needApp: null,
  on(f) { this.listeners.push(f); }, emit() { this.listeners.forEach((f) => f(this)); },
  building() { return BUILDINGS.find((b) => b.id === this.area) || VENUES.find((v) => v.id === this.area && v.genres); },
  label() { const c = this.cur; if (!c) return ''; return c.by === NET.id ? 'Senin listenden' : `${c.byName}'in listesinden`; },

  async enter(area) {
    this.area = area; clearTimeout(this.endTimer); clearTimeout(this.waitTimer);
    if (!this.building()) return; // sokak: kişisel dinleme, eşleme yok
    NET.send('askMusic', { area });
    this.waitTimer = setTimeout(() => { const m = NET.music.get(area); if (m && this.alive(m)) this.follow(m); else this.startMine(); }, NET.on ? 900 : 0);
  },
  leave() { clearTimeout(this.endTimer); clearTimeout(this.waitTimer); this.area = null; },
  alive(m) { return Date.now() < m.at + m.track.d - 1500; },

  async startMine(track) {
    const b = this.building(); if (!b) return;
    const t = track || LIB.pick(b.genres, this.played);
    if (!t) { this.cur = null; this.emit(); return; }
    this.played.add(t.id); if (this.played.size > 200) this.played.clear();
    const m = { area: this.area, by: NET.id, byName: NET.profile?.name || 'Ben', track: t, at: Date.now() };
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
  next() { this.paused = false; this.startMine(); },
  /* durdur / devam: oda müziği akmaya devam eder, sen sessize alırsın; devamda canlı yerden girersin */
  async pause() { this.paused = true; this.emit(); if (SP.on) await SP.pause(); },
  async resume() { this.paused = false; this.emit(); const m = this.cur; if (m && m.area === this.area && this.alive(m)) await this.apply(m); else if (this.building()) this.startMine(); else if (SP.on) await SP.resume(); },
  playMine(t) { this.paused = false; this.startMine(t); },
};
NET.onEvent('music', (m) => MUSIC.remote(m));

import { SP } from './spotify.js';
import { classify } from '../data/genres.js';

// Kişinin beğendiği şarkılar: bir kez çekilir, telefonda saklanır, sonra arada sırada yenilenir.
const KEY = 'ms.lib.v1';
export const LIB = {
  tracks: [], byGenre: {}, updated: 0, loading: false,
  load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { Object.assign(this, d); this.index(); } } catch { } return this; },
  save() { localStorage.setItem(KEY, JSON.stringify({ tracks: this.tracks, updated: this.updated })); },
  index() { this.byGenre = {}; for (const t of this.tracks) (this.byGenre[t.g] ||= []).push(t); },
  get stale() { return !this.tracks.length || Date.now() - this.updated > 7 * 864e5; },

  async sync(onProgress = () => { }) {
    if (this.loading || !SP.on) return; this.loading = true;
    try {
      const out = []; let url = '/me/tracks?limit=50'; let total = 0;
      while (url) {
        const j = await SP.api('GET', url); total = j.total;
        for (const it of j.items) { const t = it.track; if (!t || !t.id) continue; out.push({ id: t.id, n: t.name, a: t.artists[0]?.name || '', aid: t.artists[0]?.id, img: (t.album.images.at(-1) || t.album.images[0] || {}).url || '', big: (t.album.images[0] || {}).url || '', d: t.duration_ms }); }
        onProgress(out.length, total);
        url = j.next ? j.next.replace('https://api.spotify.com/v1', '') : null;
      }
      // sanatçı türleri: listede olmayanlar için Spotify'a sor (50'şerli)
      const ids = [...new Set(out.filter((t) => !classifyKnown(t.a)).map((t) => t.aid).filter(Boolean))];
      const gen = {};
      for (let i = 0; i < ids.length; i += 50) {
        try { const j = await SP.api('GET', '/artists?ids=' + ids.slice(i, i + 50).join(',')); for (const a of j.artists || []) if (a) gen[a.id] = a.genres || []; } catch { break; }
      }
      for (const t of out) { t.g = classify(t.a, gen[t.aid] || []); delete t.aid; }
      this.tracks = out; this.updated = Date.now(); this.index(); this.save();
    } finally { this.loading = false; }
  },
  forGenres(genres) { return genres.flatMap((g) => this.byGenre[g] || []); },
  pick(genres, avoid = new Set()) { const pool = this.forGenres(genres).filter((t) => !avoid.has(t.id)); return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null; },
};
import { ARTIST_GENRE } from '../data/artists.js';
const classifyKnown = (a) => !!ARTIST_GENRE[(a || '').toLowerCase()];

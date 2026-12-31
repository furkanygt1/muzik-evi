import { createClient } from '@supabase/supabase-js';

// Tek sunucu: herkes aynı "dünya" kanalında. Konumlar, kim nerede, odalarda ne çalıyor.
export const SB_URL = 'https://zvjuvbvpxahzzevskivt.supabase.co';
export const SB_KEY = 'sb_publishable_rbA3uD-LSJAM9O8SE726zQ_n37gLu8A';
export const sb = createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 20 } } });

export const NET = {
  id: localStorage.getItem('ms.id') || (() => { const v = 'u' + Math.random().toString(36).slice(2, 10); localStorage.setItem('ms.id', v); return v; })(),
  ch: null, peers: new Map(), music: new Map(), video: new Map(), on: false, handlers: {},
  onEvent(ev, f) { (this.handlers[ev] ||= []).push(f); },
  fire(ev, p) { (this.handlers[ev] || []).forEach((f) => f(p)); },

  async join(profile) {
    this.profile = profile;
    const ch = sb.channel('ms-world', { config: { presence: { key: this.id }, broadcast: { self: false } } }); this.ch = ch;
    ch.on('broadcast', { event: 'pos' }, ({ payload: p }) => { const P = this.peer(p.id); Object.assign(P, { area: p.a, x: p.x, z: p.z, r: p.r, an: p.an, t: performance.now() }); })
      .on('broadcast', { event: 'music' }, ({ payload: p }) => { this.music.set(p.area, p); this.fire('music', p); })
      .on('broadcast', { event: 'askMusic' }, ({ payload: p }) => { const m = this.music.get(p.area); if (m && m.by === this.id) { this.send('music', m); this.fire('askQueue', p); } })
      .on('broadcast', { event: 'video' }, ({ payload: p }) => { this.video.set(p.area, p); this.fire('video', p); })
      .on('broadcast', { event: 'askVideo' }, ({ payload: p }) => { const v = this.video.get(p.area); if (v && v.by === this.id) this.send('video', v); })
      .on('broadcast', { event: 'req' }, ({ payload: p }) => this.fire('req', p))
      .on('broadcast', { event: 'vote' }, ({ payload: p }) => this.fire('vote', p))
      .on('broadcast', { event: 'reqDone' }, ({ payload: p }) => this.fire('reqDone', p))
      .on('broadcast', { event: 'queue' }, ({ payload: p }) => this.fire('queue', p))
      .on('broadcast', { event: 'event' }, ({ payload: p }) => this.fire('event', p))
      .on('broadcast', { event: 'wall' }, ({ payload: p }) => this.fire('wall', p))
      .on('broadcast', { event: 'act' }, ({ payload: p }) => this.fire('act', p))
      .on('broadcast', { event: 'quiz' }, ({ payload: p }) => this.fire('quiz', p))
      .on('broadcast', { event: 'quizAns' }, ({ payload: p }) => this.fire('quizAns', p))
      .on('broadcast', { event: 'chat' }, ({ payload: p }) => this.fire('chat', p))
      .on('broadcast', { event: 'emote' }, ({ payload: p }) => this.fire('emote', p))
      .on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState(); const live = new Set(Object.keys(st));
        for (const [id] of this.peers) if (!live.has(id)) { this.peers.delete(id); this.fire('leave', id); }
        for (const [id, arr] of Object.entries(st)) if (id !== this.id) { const m = arr[0]; const P = this.peer(id); P.name = m.name; if (JSON.stringify(P.look) !== JSON.stringify(m.look)) { P.look = m.look; P.dirty = true; } P.area = P.area ?? m.area; }
        this.fire('peers', this.peers);
      })
      .subscribe(async (s) => { if (s === 'SUBSCRIBED') { this.on = true; await ch.track({ name: profile.name, look: profile.look, area: profile.area || 'street' }); this.fire('online', true); } if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { this.on = false; this.fire('online', false); } });
  },
  peer(id) { if (!this.peers.has(id)) this.peers.set(id, { id, name: 'Biri', look: null, x: 0, z: 0, r: 0, area: 'street', an: 'idle', dirty: true }); return this.peers.get(id); },
  send(event, payload) { if (this.on) this.ch.send({ type: 'broadcast', event, payload }); },
  last: '', sendT: 0,
  tick(dt, me) {
    if (!this.on) return; this.sendT -= dt; if (this.sendT > 0) return; this.sendT = 0.1;
    const p = { id: this.id, a: me.area, x: +me.x.toFixed(2), z: +me.z.toFixed(2), r: +me.r.toFixed(2), an: me.an };
    const k = JSON.stringify(p); this.hb = (this.hb || 0) - 0.1; if (k === this.last && this.hb > 0) return; this.last = k; this.hb = 3; this.send('pos', p);
  },
  async updateProfile(pr) { this.profile = { ...this.profile, ...pr }; if (this.on) await this.ch.track({ name: this.profile.name, look: this.profile.look, area: this.profile.area }); },
  peersIn(area) { return [...this.peers.values()].filter((p) => p.area === area); },
};

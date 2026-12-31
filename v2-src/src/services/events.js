import { sb, NET } from './online.js';

// Etkinlik takvimi (Supabase "events" tablosu) ve Spotify hesabına bağlı kalıcı profil ("profiles").
export const EVENTS = {
  list: [], seen: new Set(JSON.parse(localStorage.getItem('ms.evSeen') || '[]')),
  async load() { const { data, error } = await sb.from('events').select('*').gt('starts_at', new Date(Date.now() - 3 * 3600e3).toISOString()).order('starts_at').limit(60); if (!error) this.list = data; return !error; },
  async add(title, area, startsAt, areaName = '') {
    const row = { title: title.slice(0, 60), area, area_name: areaName.slice(0, 40), starts_at: new Date(startsAt).toISOString(), by_name: (NET.profile?.name || 'Biri').slice(0, 20), by_id: NET.id };
    const { data, error } = await sb.from('events').insert(row).select().single(); if (error) throw error;
    this.list.push(data); this.list.sort((a, b) => a.starts_at.localeCompare(b.starts_at)); NET.send('event', data); return data;
  },
  live(e) { const t = Date.parse(e.starts_at); return Date.now() >= t && Date.now() < t + 2 * 3600e3; },
  upcoming() { return this.list.filter((e) => Date.parse(e.starts_at) + 2 * 3600e3 > Date.now()); },
  /* başlayan ve henüz haber verilmemiş etkinlik */
  due() { const e = this.list.find((x) => this.live(x) && Date.now() < Date.parse(x.starts_at) + 15 * 60e3 && !this.seen.has(x.id)); if (e) { this.seen.add(e.id); localStorage.setItem('ms.evSeen', JSON.stringify([...this.seen].slice(-50))); } return e; },
};
NET.onEvent('event', (e) => { if (!EVENTS.list.some((x) => x.id === e.id)) { EVENTS.list.push(e); EVENTS.list.sort((a, b) => a.starts_at.localeCompare(b.starts_at)); } });

export const PROFILES = {
  async get(spId) { const { data } = await sb.from('profiles').select('name,look').eq('sp_id', spId).maybeSingle(); return data; },
  t: 0, save(spId, name, look) { clearTimeout(this.t); this.t = setTimeout(() => sb.from('profiles').upsert({ sp_id: spId, name, look, updated_at: new Date().toISOString() }).then(() => { }), 1200); },
};

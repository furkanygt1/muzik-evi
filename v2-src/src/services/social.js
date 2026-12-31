import { sb, NET, SB_URL, SB_KEY } from './online.js';

// Arkadaş hareketleri, telefon bildirimleri, ev süsleme ve ziyaretçi defteri.
const PUSH_URL = `${SB_URL}/functions/v1/push`;
export const pushCall = (body) => fetch(PUSH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify({ id: NET.id, name: NET.profile?.name, ...body }) }).then((r) => r.json()).catch(() => null);

/* ---------- arkadaş hareketleri ---------- */
export const ACT = {
  list: JSON.parse(localStorage.getItem('ms.act') || '[]'), subs: [],
  post(icon, text, area) { const a = { id: NET.id, name: NET.profile?.name || 'Biri', icon, text, area, at: Date.now() }; this.add(a); NET.send('act', a); },
  add(a) { this.list.unshift(a); this.list = this.list.slice(0, 40); localStorage.setItem('ms.act', JSON.stringify(this.list)); this.subs.forEach((f) => f(a)); },
  on(f) { this.subs.push(f); },
};
NET.onEvent('act', (a) => ACT.add(a));

/* ---------- telefon bildirimleri ---------- */
const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
export const PUSH = {
  supported: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  get on() { return this.supported && Notification.permission === 'granted' && localStorage.getItem('ms.push') === '1'; },
  async reg() { return navigator.serviceWorker.register('./sw.js', { scope: './' }); },
  async enable() {
    if (!this.supported) throw new Error('unsupported');
    const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('denied');
    const reg = await this.reg(); await navigator.serviceWorker.ready;
    const { key } = await pushCall({ type: 'key' });
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
    const r = await pushCall({ type: 'subscribe', sub: sub.toJSON() }); if (!r?.ok) throw new Error('save');
    localStorage.setItem('ms.push', '1');
  },
  async disable() { localStorage.setItem('ms.push', '0'); const reg = await navigator.serviceWorker.getRegistration(); const s = await reg?.pushManager.getSubscription(); if (s) { await pushCall({ type: 'unsubscribe', endpoint: s.endpoint }); await s.unsubscribe(); } },
  // abonelik bilgisi yenilenmiş olabilir: açıksa sessizce tekrar kaydet
  async refresh() { if (!this.on) return; try { const reg = await this.reg(); const s = await reg.pushManager.getSubscription(); if (s) pushCall({ type: 'subscribe', sub: s.toJSON() }); } catch { } },
};

/* ---------- ev ve ziyaretçi defteri ---------- */
export const DEFAULT_DECO = { wall: 'krem', floor: 'acik', rug: 'safran', sofa: '#2a9d8f', light: '#ffd9a0', neon: '', posters: [], shelf: true, plants: 2, fairy: true, disco: false, beanbags: false };
export const HOMES = {
  async get(owner) { const { data } = await sb.from('homes').select('*').eq('owner', owner).maybeSingle(); return data; },
  t: 0, save(deco, open) { clearTimeout(this.t); this.t = setTimeout(() => sb.from('homes').upsert({ owner: NET.id, owner_name: (NET.profile?.name || '').slice(0, 20), deco, open, updated_at: new Date().toISOString() }).then(() => { }), 800); },
};
export const BOOK = {
  async list(owner) { const { data } = await sb.from('guestbook').select('*').eq('owner', owner).order('created_at', { ascending: false }).limit(30); return data || []; },
  async add(owner, text) { const { error } = await sb.from('guestbook').insert({ owner, from_name: (NET.profile?.name || 'Biri').slice(0, 20), from_id: NET.id, text: text.slice(0, 140) }); if (error) throw error; if (owner !== NET.id) pushCall({ type: 'guestbook', owner, text }); },
};

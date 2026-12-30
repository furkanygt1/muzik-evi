// Spotify: tek seferlik bağlanma (PKCE + yenileme jetonu), cihaz yönetimi, çalma.
// iPhone'da şarkıyı Spotify uygulaması çalar; bilgisayarda tarayıcının kendisi oynatıcı olur (Web Playback SDK).
const CLIENT_ID = 'ea797a1f471547ababf05a40c0a6b641';
const REDIRECT = location.origin + location.pathname;
const SCOPES = 'user-library-read user-read-private user-read-playback-state user-modify-playback-state user-read-currently-playing streaming';
const LS = (k, v) => { if (v === undefined) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } } localStorage.setItem(k, JSON.stringify(v)); };
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const isPhone = /iPhone|iPad|Android/i.test(navigator.userAgent);

export const SP = {
  tok: LS('ms.sp.tok'), me: LS('ms.sp.me'), deviceId: null, webDevice: null, state: null, listeners: [],
  get on() { return !!(this.tok && this.tok.refresh); },
  emit() { this.listeners.forEach((f) => f(this)); },

  async login() {
    const v = b64(crypto.getRandomValues(new Uint8Array(48)));
    localStorage.setItem('ms.sp.verifier', v);
    const ch = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: CLIENT_ID, response_type: 'code', redirect_uri: REDIRECT, scope: SCOPES, code_challenge_method: 'S256', code_challenge: ch });
  },
  async handleRedirect() {
    const q = new URLSearchParams(location.search); const code = q.get('code');
    if (!code) return false;
    history.replaceState(null, '', REDIRECT);
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: CLIENT_ID, grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: localStorage.getItem('ms.sp.verifier') || '' }) });
    if (!r.ok) return false;
    this.saveTok(await r.json());
    this.me = await this.api('GET', '/me'); LS('ms.sp.me', this.me); this.emit(); return true;
  },
  saveTok(j) { this.tok = { access: j.access_token, refresh: j.refresh_token || this.tok?.refresh, exp: Date.now() + (j.expires_in - 60) * 1000 }; LS('ms.sp.tok', this.tok); },
  async token() {
    if (!this.tok) return null;
    if (Date.now() < this.tok.exp) return this.tok.access;
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: CLIENT_ID, grant_type: 'refresh_token', refresh_token: this.tok.refresh }) });
    if (!r.ok) { if (r.status === 400) this.logout(); return null; }
    this.saveTok(await r.json()); return this.tok.access;
  },
  logout() { this.tok = null; this.me = null; localStorage.removeItem('ms.sp.tok'); localStorage.removeItem('ms.sp.me'); this.emit(); },
  async api(method, path, body) {
    const t = await this.token(); if (!t) throw new Error('auth');
    const r = await fetch('https://api.spotify.com/v1' + path, { method, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 204) return null;
    if (r.status === 429) { await new Promise((res) => setTimeout(res, (+r.headers.get('Retry-After') || 2) * 1000)); return this.api(method, path, body); }
    if (!r.ok) { const e = new Error('spotify ' + r.status); e.status = r.status; e.body = await r.text().catch(() => ''); throw e; }
    return r.headers.get('content-type')?.includes('json') ? r.json() : null;
  },

  /* bilgisayarda tarayıcının kendisini Spotify cihazı yap: uyandırma derdi yok */
  async initWebPlayer() {
    if (isPhone || this.webDevice || !this.on) return;
    await new Promise((res) => { window.onSpotifyWebPlaybackSDKReady = res; const s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; document.head.appendChild(s); });
    const p = new window.Spotify.Player({ name: 'Müzik Sokağı', getOAuthToken: async (cb) => cb(await this.token()), volume: 0.8 });
    p.addListener('ready', ({ device_id }) => { this.webDevice = device_id; });
    p.addListener('player_state_changed', (s) => { if (s) { this.state = { uri: s.track_window.current_track?.uri, pos: s.position, playing: !s.paused, at: performance.now() }; this.emit(); } });
    await p.connect(); this.player = p;
  },

  /* Doğru cihazı bul: tarayıcı oynatıcısı > çalan cihaz > bu telefon > herhangi biri */
  async pickDevice() {
    if (this.webDevice) return this.webDevice;
    const { devices = [] } = (await this.api('GET', '/me/player/devices')) || {};
    const ok = devices.filter((d) => !d.is_restricted);
    const d = ok.find((d) => d.is_active) || ok.find((d) => d.type === 'Smartphone') || ok[0];
    return d ? d.id : null;
  },
  /* Çal: cihaz yoksa tek dokunuşla Spotify'ı aç; geri dönünce kaldığı saniyeden kendisi devam eder */
  pending: null,
  async play(uri, posMs = 0) {
    this.pending = { uri, posMs, t: Date.now() };
    const dev = await this.pickDevice().catch(() => null);
    if (!dev) return { needApp: true };
    try {
      await this.api('PUT', '/me/player/play?device_id=' + dev, { uris: [uri], position_ms: Math.max(0, Math.round(posMs)) });
      this.pending = null; this.state = { uri, pos: posMs, playing: true, at: performance.now() }; this.emit(); return { ok: true };
    } catch (e) {
      if (e.status === 404) return { needApp: true };
      if (e.status === 403) return { premium: true };
      throw e;
    }
  },
  /* iPhone'da Spotify uygulamasını o şarkıyla açar. Kullanıcı oyuna dönünce kalan süreden eşlenir. */
  openApp(uri) { const id = uri.split(':').pop(); location.href = 'spotify:track:' + id; },
  async resumePending() { if (!this.pending) return; const p = this.pending; const pos = p.posMs + (Date.now() - p.t); await this.play(p.uri, pos); },
  async pause() { try { await this.api('PUT', '/me/player/pause'); } catch { } if (this.state) this.state.playing = false; this.emit(); },
  async resume() { try { await this.api('PUT', '/me/player/play'); } catch { } if (this.state) this.state.playing = true; this.emit(); },
  async poll() {
    if (!this.on || this.webDevice) return;
    try { const s = await this.api('GET', '/me/player/currently-playing'); this.state = s && s.item ? { uri: s.item.uri, pos: s.progress_ms, playing: s.is_playing, dur: s.item.duration_ms, at: performance.now() } : null; this.emit(); } catch { }
  },
  posNow() { const s = this.state; return s ? s.pos + (s.playing ? performance.now() - s.at : 0) : 0; },
};
// oyuna geri dönünce bekleyen şarkıyı başlat
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => SP.resumePending().catch(() => { }), 700); });

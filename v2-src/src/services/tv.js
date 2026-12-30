import { NET, SB_URL, SB_KEY } from './online.js';
import { MUSIC } from './music.js';
import { TVS, drawTV } from '../world/interiors.js';

// TV: uygulamadan çıkmadan YouTube arama + izleme, Wikipedia'da araştırma, uygulama kısayolları.
// Bir alanda video açan herkese duyurur; aynı alandakiler aynı saniyeden katılabilir.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (d) => (d ? `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}` : '');
const CHIPS = ['Türkçe pop klipler', 'Canlı konser', 'Film fragmanları', 'Stand-up', 'Maç özetleri', 'Lo-fi müzik', 'Belgesel', 'Komik videolar'];
const cache = new Map();

export const TV = {
  ctx: null, tab: 'yt', open_: false, playing: null, pausedMusic: false, results: [], q: '',
  init(ctx) { this.ctx = ctx; $('tvClose').onclick = () => this.close(); $('tvTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.tab = b.dataset.t; this.render(); } }; },
  live(v) { return v && v.id && Date.now() < v.at + (v.d ? v.d * 1000 : 3 * 3600e3); },
  current() { const v = NET.video.get(this.ctx.area()); return this.live(v) ? v : null; },
  refreshScreens() { const v = this.current(); TVS.forEach((t) => drawTV(t, v)); },
  enterArea(area) { NET.send('askVideo', { area }); this.refreshScreens(); $('vBanner').classList.add('hidden'); },

  open(title) {
    this.open_ = true; $('tvTitle').textContent = title; $('tv').classList.remove('hidden');
    const v = this.current(); if (v && (!this.playing || this.playing.id !== v.id)) this.play(v, false); // alanda video varsa ona katıl
    this.render(); if (!this.results.length && this.tab === 'yt') this.search(CHIPS[0]);
  },
  close() { this.stop(); this.open_ = false; $('tv').classList.add('hidden'); },

  async search(q) {
    this.q = q; this.tab = 'yt'; this.loading = true; this.render();
    try {
      if (!cache.has(q)) { const r = await fetch(`${SB_URL}/functions/v1/yt-search?q=${encodeURIComponent(q)}`, { headers: { apikey: SB_KEY } }); const j = await r.json(); cache.set(q, j.items || []); }
      this.results = cache.get(q); this.err = this.results.length ? '' : 'Sonuç bulunamadı.';
    } catch { this.results = []; this.err = 'Arama şu an yapılamadı. İnternetini kontrol edip tekrar dene.'; }
    this.loading = false; if (this.open_) this.render();
  },
  /* oynat: kendi açtığın video alandaki herkese duyurulur; başkasınınkine katılırsan kaldığı saniyeden başlar */
  play(item, mine = true) {
    const area = this.ctx.area();
    const v = mine ? { area, id: item.id, t: item.t, c: item.c || '', d: item.d || 0, at: Date.now(), by: NET.id, byName: this.ctx.name() } : item;
    if (mine) { NET.video.set(area, v); NET.send('video', v); }
    const start = Math.max(0, Math.floor((Date.now() - v.at) / 1000));
    this.playing = v;
    $('tvPlayer').innerHTML = `<div class="tv-frame"><iframe src="https://www.youtube.com/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&rel=0&start=${start}" title="${esc(v.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <div class="tv-meta"><span class="grow"><b>${esc(v.t)}</b><small>${v.by === NET.id ? '👥 Bu alandaki herkes görebilir' : '👥 ' + esc(v.byName) + ' açtı, birlikte izliyorsunuz'} · <a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}&t=${start}" target="_blank" rel="noopener">Oynamazsa YouTube'da aç</a></small></span><button class="btn" type="button" id="tvStop">Videoyu kapat</button></div>`;
    $('tvPlayer').classList.remove('hidden'); $('tv').classList.add('has-video'); $('tvStop').onclick = () => this.stop();
    if (!MUSIC.paused && MUSIC.cur) { this.pausedMusic = true; MUSIC.pause(); } // video sesi müzikle karışmasın
    this.refreshScreens(); $('vBanner').classList.add('hidden');
  },
  stop() {
    if (!this.playing) return; const v = this.playing; this.playing = null; $('tvPlayer').innerHTML = ''; $('tvPlayer').classList.add('hidden'); $('tv').classList.remove('has-video');
    if (v.by === NET.id) { const s = { ...v, id: null }; NET.video.set(v.area, s); NET.send('video', s); }
    if (this.pausedMusic) { this.pausedMusic = false; MUSIC.resume(); }
    this.refreshScreens();
  },
  remote(v) {
    if (v.area !== this.ctx.area()) return; this.refreshScreens();
    if (!v.id) { if (this.playing && this.playing.by === v.by) this.stop(); return; }
    if (this.playing?.id === v.id) return;
    if (this.open_) { this.play(v, false); return; }
    const b = $('vBanner'); b.innerHTML = `<span>🎬 <b>${esc(v.byName)}</b> açtı: ${esc(v.t)}</span><button class="btn pri" type="button" id="vGo">İzle</button><button class="btn" type="button" id="vNo" aria-label="Kapat">✕</button>`; b.classList.remove('hidden');
    $('vGo').onclick = () => { b.classList.add('hidden'); this.open(this.ctx.title()); }; $('vNo').onclick = () => b.classList.add('hidden');
  },

  render() {
    document.querySelectorAll('#tvTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === this.tab));
    const B = $('tvBody');
    if (this.tab === 'yt') {
      B.innerHTML = `<form id="ytF" class="tv-search"><input class="search" id="ytQ" placeholder="YouTube'da ara" value="${esc(this.q)}" enterkeyhint="search" /><button class="btn pri" type="submit">Ara</button></form>
        <div class="chips">${CHIPS.map((c) => `<button type="button" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div class="yt-grid">${this.loading ? '<p class="muted">Aranıyor…</p>' : this.err ? `<p class="muted">${esc(this.err)}</p>` : this.results.map((v, i) => `<button type="button" class="yt-item" data-i="${i}"><img src="${esc(v.th)}" alt="" loading="lazy"><span><b>${esc(v.t)}</b><small>${esc(v.c)}${v.d ? ' · ' + fmt(v.d) : ''}</small></span></button>`).join('')}</div>`;
      $('ytF').onsubmit = (e) => { e.preventDefault(); const q = $('ytQ').value.trim(); if (q) { $('ytQ').blur(); this.search(q); } };
      B.querySelector('.chips').onclick = (e) => { const c = e.target.closest('[data-q]'); if (c) this.search(c.dataset.q); };
      B.querySelector('.yt-grid').onclick = (e) => { const it = e.target.closest('[data-i]'); if (it) { this.play(this.results[+it.dataset.i]); $('tv').scrollTop = 0; } };
    } else if (this.tab === 'wiki') {
      B.innerHTML = `<form id="wF" class="tv-search"><input class="search" id="wQ" placeholder="Bir şey araştır (Vikipedi)" enterkeyhint="search" /><button class="btn pri" type="submit">Ara</button></form><div id="wOut"><p class="muted">Sanatçı, şarkı, film, şehir… Uygulamadan çıkmadan okursun.</p></div>`;
      $('wF').onsubmit = async (e) => { e.preventDefault(); const q = $('wQ').value.trim(); if (!q) return; $('wQ').blur(); const o = $('wOut'); o.innerHTML = '<p class="muted">Aranıyor…</p>';
        try { const j = await fetch(`https://tr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&origin=*&srlimit=8`).then((r) => r.json());
          const L = j.query?.search || []; o.innerHTML = (L.length ? L.map((r) => `<button type="button" class="row" data-w="${esc(r.title)}"><span class="grow"><b>${esc(r.title)}</b><small>${esc(r.snippet.replace(/<[^>]+>/g, ''))}…</small></span></button>`).join('') : '<p class="muted">Sonuç yok.</p>') + `<a class="btn" style="display:block;text-align:center;margin-top:6px" href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">Google'da ara (yeni sekme)</a>`;
          o.onclick = async (ev) => { const r = ev.target.closest('[data-w]'); if (!r) return; o.innerHTML = '<p class="muted">Açılıyor…</p>'; const s = await fetch(`https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(r.dataset.w)}`).then((x) => x.json()).catch(() => ({}));
            o.innerHTML = `<article class="wiki">${s.thumbnail ? `<img src="${esc(s.thumbnail.source)}" alt="">` : ''}<h3>${esc(s.title || r.dataset.w)}</h3><p>${esc(s.extract || 'Özet bulunamadı.')}</p><a href="${esc(s.content_urls?.mobile?.page || '#')}" target="_blank" rel="noopener">Vikipedi'de tamamını oku</a></article>`; };
        } catch { o.innerHTML = '<p class="muted">Şu an aranamadı.</p>'; } };
    } else {
      const A = [['Instagram', 'https://www.instagram.com/', '#e1306c'], ['WhatsApp', /iPhone|Android/i.test(navigator.userAgent) ? 'https://wa.me/' : 'https://web.whatsapp.com/', '#25d366'], ['Google', 'https://www.google.com/', '#4285f4'], ['YouTube', 'https://m.youtube.com/', '#ff0000'], ['Spotify', 'https://open.spotify.com/', '#1db954'], ['X', 'https://x.com/', '#888']];
      B.innerHTML = `<div class="apps">${A.map(([n, u, c]) => `<a href="${u}" target="_blank" rel="noopener" style="--c:${c}"><i>${n[0]}</i>${n}</a>`).join('')}</div><p class="muted">Instagram ve WhatsApp başka sitelerin içinde açılmaya izin vermiyor; dokununca kendi uygulamasında açılır. Geri döndüğünde oyun kaldığın yerde bekler.</p>`;
    }
  },
};
NET.onEvent('video', (v) => TV.remote(v));

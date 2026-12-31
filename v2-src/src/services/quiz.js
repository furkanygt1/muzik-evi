import { NET } from './online.js';
import { SP } from './spotify.js';
import { LIB } from './library.js';
import { MUSIC } from './music.js';
import { ACT } from './social.js';

// Şarkıyı Tahmin Et: oyunu başlatan kendi listesinden şarkı seçer, odadakiler aynı saniyeden dinleyip 4 şıktan tahmin eder.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROUNDS = 6, LISTEN = 15000, GAP = 4500;
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);

export const QUIZ = {
  g: null, // { area, host, hostName, round, q, scores: {id: {name, pts}}, answered }
  ctx: null, timers: [],
  init(ctx) { this.ctx = ctx; },
  canHost() { return SP.on && LIB.tracks.length >= 12; },
  start(area) {
    const pool = (MUSIC.building()?.genres ? LIB.forGenres(MUSIC.building().genres) : []).length >= 8 ? LIB.forGenres(MUSIC.building().genres) : LIB.tracks;
    const picks = shuffle(pool).slice(0, ROUNDS);
    this.g = { area, host: NET.id, hostName: this.ctx.name(), round: 0, scores: {}, picks, pool };
    ACT.post('🎯', `${this.ctx.where()}'da Şarkıyı Tahmin Et başlattı`, area);
    NET.send('quiz', { area, kind: 'start', host: NET.id, hostName: this.ctx.name() });
    this.wasPaused = MUSIC.paused; MUSIC.pause(); this.next();
  },
  next() { // yalnızca oyunu başlatan
    const g = this.g; if (!g || g.host !== NET.id) return;
    if (g.round >= g.picks.length) { const fin = { area: g.area, kind: 'end', scores: g.scores }; NET.send('quiz', fin); this.recv(fin); return; }
    const t = g.picks[g.round];
    const others = shuffle(g.pool.filter((x) => x.a !== t.a && x.n !== t.n)).filter((x, i, A) => A.findIndex((y) => y.a === x.a) === i).slice(0, 3);
    const opts = shuffle([t, ...others]).map((x) => ({ n: x.n, a: x.a }));
    const q = { area: g.area, kind: 'q', round: g.round + 1, of: g.picks.length, id: t.id, img: t.img, ans: opts.findIndex((o) => o.n === t.n && o.a === t.a), opts, pos: Math.floor(Math.min(60000, (t.d || 120000) * 0.35) + Math.random() * 15000), at: Date.now() + 1200 };
    NET.send('quiz', q); this.recv(q); g.round++;
    this.timers.push(setTimeout(() => this.next(), LISTEN + GAP + 1200));
  },
  recv(m) {
    if (m.area !== this.ctx.area()) return;
    if (m.kind === 'start') { if (!this.g || this.g.host !== m.host) { this.g = { area: m.area, host: m.host, hostName: m.hostName, scores: {} }; this.wasPaused = MUSIC.paused; MUSIC.pause(); } this.render(); return; }
    if (!this.g) this.g = { area: m.area, host: null, scores: {} };
    if (m.kind === 'q') { this.g.q = m; this.g.answered = null; this.g.reveal = false; const wait = Math.max(0, m.at - Date.now());
      this.timers.push(setTimeout(() => { if (SP.on) SP.play('spotify:track:' + m.id, m.pos); this.g.started = Date.now(); this.render(); }, wait));
      this.timers.push(setTimeout(() => { if (this.g?.q === m) { this.g.reveal = true; if (SP.on) SP.pause(); this.render(); } }, wait + LISTEN)); this.render(); }
    if (m.kind === 'end') { this.g.final = m.scores; this.g.q = null; this.render(); this.timers.push(setTimeout(() => this.stop(), 9000)); }
  },
  answer(i) {
    const g = this.g; if (!g?.q || g.answered != null || g.reveal || !g.started) return; g.answered = i;
    const ok = i === g.q.ans; const pts = ok ? Math.max(100, 1000 - Math.floor((Date.now() - g.started) / 15)) : 0;
    const a = { area: g.area, id: NET.id, name: this.ctx.name(), round: g.q.round, pts }; NET.send('quizAns', a); this.score(a); this.render();
  },
  score(a) { if (!this.g || a.area !== this.g.area) return; const s = (this.g.scores[a.id] ||= { name: a.name, pts: 0, rounds: {} }); if (s.rounds[a.round] == null) { s.rounds[a.round] = a.pts; s.pts += a.pts; } this.render(); },
  stop() { this.timers.forEach(clearTimeout); this.timers = []; const was = this.wasPaused; this.g = null; $('quiz').classList.add('hidden'); if (!was) MUSIC.resume(); },
  render() {
    const g = this.g, el = $('quiz'); if (!g) { el.classList.add('hidden'); return; } el.classList.remove('hidden');
    const board = Object.values(g.final || g.scores).sort((a, b) => b.pts - a.pts);
    if (g.final) { el.innerHTML = `<h3>🏆 Oyun bitti</h3>${board.map((s, i) => `<div class="qz-row"><b>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${esc(s.name)}</b><span>${s.pts}</span></div>`).join('') || '<p class="muted">Kimse puan alamadı.</p>'}<button class="btn" type="button" id="qzX" style="width:100%;margin-top:8px">Kapat</button>`; $('qzX').onclick = () => this.stop(); return; }
    const q = g.q; if (!q) { el.innerHTML = `<h3>🎯 Şarkıyı Tahmin Et</h3><p class="muted">${esc(g.hostName || '')} oyunu başlattı, ilk şarkı geliyor…</p>`; return; }
    const left = g.started && !g.reveal ? Math.max(0, Math.ceil((LISTEN - (Date.now() - g.started)) / 1000)) : 0;
    el.innerHTML = `<div class="qz-top"><b>🎯 ${q.round}/${q.of}</b><span>${g.reveal ? 'Doğru cevap' : g.started ? `⏱ ${left} sn` : 'Hazır ol…'}</span><button type="button" class="qz-x" id="qzX" aria-label="Oyundan çık">✕</button></div>
      ${!SP.on ? '<p class="muted" style="margin:0 0 6px">Şarkıyı duymak için Spotify\'ı bağla.</p>' : ''}
      <div class="qz-opts">${q.opts.map((o, i) => `<button type="button" data-i="${i}" class="${g.reveal ? (i === q.ans ? 'ok' : i === g.answered ? 'bad' : '') : i === g.answered ? 'sel' : ''}"><b>${esc(o.n)}</b><small>${esc(o.a)}</small></button>`).join('')}</div>
      ${board.length ? `<div class="qz-board">${board.slice(0, 4).map((s) => `<span>${esc(s.name)} <b>${s.pts}</b></span>`).join('')}</div>` : ''}`;
    el.querySelector('.qz-opts').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) this.answer(+b.dataset.i); };
    $('qzX').onclick = () => this.stop();
    if (g.started && !g.reveal) { clearTimeout(this.rt); this.rt = setTimeout(() => this.render(), 1000); }
  },
};
NET.onEvent('quiz', (m) => QUIZ.recv(m));
NET.onEvent('quizAns', (a) => QUIZ.score(a));

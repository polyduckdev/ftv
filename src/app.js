const VER = '1.4.1';
/* FTV – Programm-Logik. Alles läuft im Browser, kein Server nötig. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, tv = $('#tv'), VID = $$('.vid'); let v = VID[0];
const onV = (n, f) => VID.forEach(x => x.addEventListener(n, e => { if (x === v && !E.on) f(e) }));   // nur der sichtbare Player zählt
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('millenial.' + k)) ?? d } catch { return d } },
  set(k, x) { try { localStorage.setItem('millenial.' + k, JSON.stringify(x)) } catch { } }
};
const APP = / FTV(-TV)?\//.test(navigator.userAgent), isTV = /\bAFT|BRAVIA|Android TV|SmartTV|GoogleTV|FTV-TV/i.test(navigator.userAgent);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PIXU = {}; for (const k in PIX) PIXU[k] = URL.createObjectURL(new Blob([Uint8Array.from(atob(PIX[k]), x => x.charCodeAt(0))], { type: 'image/webp' }));   // 3D-Emojis (Fluent Emoji, Microsoft, MIT)
const S = Object.assign({ react: true, warm: true, noads: true, theme: 'glas', static: true, sounds: true, breaks: true, crt: false, eco: isTV, zoom: 1, dens: 1, corner: '', acc: null, bg: '', live: true, pic: 'contain', bug: false, fsclock: false, h12: false, first: 'last', fullstart: false, lay: '' }, store.get('settings', {}));
const save = () => store.set('settings', S);
let favs = new Set(store.get('favs', [])), broken = store.get('broken', {}), remind = store.get('remind', []), hide = new Set(store.get('hide', []));

/* ---------- Sendeplan: aus Uhrzeit und Senderliste berechnet, überall gleich ---------- */
const EPOCH = Date.UTC(2026, 0, 1), MIN = 6e4;
const WEB = /^http/.test(location.protocol);          // YouTube-Player brauchen eine echte Webadresse
const BASE = CHANNELS.map(c => ({ ...c, all: (LIB[c.key] || []).map(([id, f, d, t, y, a, lg, k]) => ({ id, f, d: d * 1000, t, y, a, lg: lg || 'en', k, x: k && (f || id), u: k && (k === 'ytl' ? 'https://www.youtube.com/playlist?list=' + f : 'https://www.youtube.com/watch?v=' + id) })) })).filter(c => c.all.length);
const CH = [];
const LANGS = { de: 'German', en: 'English', ja: 'Japanese', fr: 'French', it: 'Italian', es: 'Spanish', pl: 'Polish', nl: 'Dutch', hu: 'Hungarian', pt: 'Portuguese', ru: 'Russian', sv: 'Swedish', cs: 'Czech', tr: 'Turkish', zh: 'Chinese', ko: 'Korean', hi: 'Hindi', ar: 'Arabic', el: 'Greek', da: 'Danish', no: 'Norwegian', fi: 'Finnish', x: 'No speech' };
let lang = new Set(store.get('lang', []));            // leer = alle Sprachen
const COUNT = {}; BASE.forEach(c => c.all.forEach(x => COUNT[x.lg] = (COUNT[x.lg] || 0) + 1));
const LSHOW = ['de', 'en', 'ja']; lang = new Set([...lang].filter(l => LSHOW.includes(l)));
const iaLang = l => { const m = /^(eng?|ger|deu?|jpn?|fre|fra|spa|ita|rus|por)\b/i.exec(l || ''); return m ? { en: 'English', ge: 'German', de: 'German', jp: 'Japanese', fr: 'French', sp: 'Spanish', it: 'Italian', ru: 'Russian', po: 'Portuguese' }[m[0].slice(0, 2).toLowerCase()] : l };
const langOK = it => !lang.size || lang.has(it.lg);
/* Werbung zwischen und mitten in den Filmen, wie im echten Fernsehen */
const AD = { en: (LIB.ads || []).concat(LIB.drivein || []).filter(x => x[2] >= 25 && x[2] <= 240 && x[5]), de: (LIB.spots_de || []) };
const ADS = {}; for (const l in AD) ADS[l] = AD[l].map(([id, f, d, t, y, a]) => ({ id, f, d: d * 1000, t, y, a, lg: l, ad: 1 }));
const wantsAds = c => S.breaks && (c.group === 'film' || ['cartoon', 'rubber', 'tvclass', 'xmas', 't_monster', 't_defilm'].includes(c.key));
const byNum = n => CH.find(c => c.num === n);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function cycle(c, n) {
  let r = c.cyc.get(n); if (r) return r;
  const rand = rng(c.num * 7919 + n * 104729), a = c.items.slice();
  if (!c.seq) for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] }
  let t = EPOCH + n * c.total, since = 0, b = null; const slots = [], blocks = [], pool = c.ads && c.ads.slice();
  if (pool) for (let i = pool.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0;[pool[i], pool[j]] = [pool[j], pool[i]] }
  const ad = () => { const it = pool.pop(); return { it, s: t, e: t += it.d, from: 0, ad: 1 } };
  for (const it of a) {
    if (!pool) { slots.push({ it, s: t, e: t += it.d, from: 0 }); continue }
    const parts = c.parts(it); let from = 0; since += it.d;
    for (let i = 0; i < parts; i++) { const d = it.d / parts; slots.push({ it, s: t, e: t += d, from, part: i, parts }); from += d; if (i < parts - 1) slots.push(ad()) }
    if (c.after(it)) slots.push(ad())
  }
  for (const x of slots) {                       // Kurzes zu lesbaren Blöcken bündeln
    if (b && (x.ad || x.part > 0)) { b.e = x.e; continue }
    const short = x.it.d < 12 * MIN && !c.seq;
    if (short && b && b.short && b.e - b.s < 25 * MIN) { b.list.push(x); b.e = x.e }
    else blocks.push(b = { s: x.s, e: x.e, list: [x], short });
  }
  r = { slots, blocks }; c.cyc.set(n, r); if (c.cyc.size > 12) c.cyc.delete(c.cyc.keys().next().value); return r;
}
const PART = 27 * MIN;
function prep(c) {                                // Laufzeiten eines Senders vorbereiten
  c.cyc = new Map(); let raw = c.items; c.uniq = raw.length; if (raw.length) { const base = raw.slice(); while (raw.reduce((s, x) => s + x.d, 0) < 72e5 && raw.length < 800) raw = raw.concat(base); c.items = raw }
  c.parts = it => it.d > 42 * MIN && !it.k ? Math.round(it.d / PART) : 1; c.after = it => it.d > 5 * MIN;
  const l = lang.size === 1 && lang.has('de') || c.lg === 'de' ? 'de' : 'en', p = ADS[l]?.length ? ADS[l] : ADS.en; c.adpool = !c.seq && wantsAds(c) && p.length ? p : null;
  c.ads = null; if (c.adpool) { const n = c.items.reduce((s, x) => s + c.parts(x) - 1 + (c.after(x) ? 1 : 0), 0), o = c.num * 7; c.ads = Array.from({ length: n }, (_, i) => p[(i + o) % p.length]) }
  c.total = c.items.concat(c.ads || []).reduce((s, x) => s + x.d, 0)
}
function mount() { CH.length = 0; for (const c of BASE) { if (hide.has(c.num)) continue; const items = c.all.filter(langOK); if (items.length >= Math.min(3, c.all.length)) { const q = { ...c, items }; const n = {}; c.all.forEach(x => n[x.lg] = (n[x.lg] || 0) + 1); q.lg = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; prep(q); CH.push(q) } } mountOwn() }
const cyc = (c, t) => Math.floor((t - EPOCH) / c.total);
const findIn = (a, t) => { let l = 0, h = a.length - 1; while (l < h) { const m = l + h + 1 >> 1; a[m].s <= t ? l = m : h = m - 1 } return a[l] };
const slotAt = (c, t) => findIn(cycle(c, cyc(c, t)).slots, t), blockAt = (c, t) => findIn(cycle(c, cyc(c, t)).blocks, t);
function blocks(c, a, b) { const o = []; for (let n = cyc(c, a); n <= cyc(c, b); n++)for (const x of cycle(c, n).blocks) if (x.e > a && x.s < b) o.push(x); return o }
const keyOf = it => it.id + '/' + it.f, noLive = it => /^(ytl|twl|hls|gd)$/.test(it.k || '');
function onAir(c, t) {                           // Defekte Bänder werden ersetzt
  const s = slotAt(c, t); if (!broken[keyOf(s.it)]) return { ...s, off: t - s.s + (s.from || 0) };
  const ok = (s.ad ? c.adpool : c.items).filter(x => !broken[keyOf(x)]); if (!ok.length) return { ...s, off: t - s.s };
  const it = ok[(s.s / 1000 | 0) % ok.length]; return { it, s: s.s, e: s.e, off: (t - s.s) % it.d, sub: true };
}
const hm = t => S.h12 ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const dur = ms => { const m = Math.max(1, Math.round(ms / MIN)); return m < 60 ? m + ' min' : (m / 60 | 0) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') };
const blockTitle = b => b.list[0].it.t, blockMore = b => b.list.length > 1 ? `and ${b.list.length - 1} more` : '';
const srcUrl = it => it.u || `https://archive.org/download/${encodeURIComponent(it.id)}/${it.f.split('/').map(encodeURIComponent).join('/')}`;

/* ---------- Klang: kurze, gerechnete Töne je Design ---------- */
let AC = null;
const ac = () => { try { AC ||= new (window.AudioContext || webkitAudioContext)(); if (AC.state === 'suspended') AC.resume() } catch { } return AC };
function tone(f, t = .06, { type = 'sine', vol = .05, to = f, at = 0, lp = 0 } = {}) {
  if (!S.sounds || !unlocked || !ac()) return; const n = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t);
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vol, n + .004); g.gain.exponentialRampToValueAtTime(.0001, n + t);
  let e = o; if (lp) { const q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); e = q } e.connect(g).connect(AC.destination); o.start(n); o.stop(n + t + .02);
}
function hiss(t = .22, vol = .05, fq = 2400) {
  if (!S.sounds || !S.static || !unlocked || !ac()) return; const n = AC.sampleRate * t | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++)d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 1.6;
  const s = AC.createBufferSource(), g = AC.createGain(), q = AC.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = fq; q.Q.value = .5; g.gain.value = vol; s.buffer = b; s.connect(q).connect(g).connect(AC.destination); s.start();
}
const SND = {
  glas: { move: () => tone(1500, .035, { vol: .022 }), ok: () => { tone(620, .09, { vol: .04, to: 930 }) }, back: () => tone(700, .09, { vol: .035, to: 430 }) },
  aero: { move: () => tone(880, .07, { vol: .035, to: 1500 }), ok: () => { tone(660, .28, { vol: .045 }); tone(990, .34, { vol: .035, at: .06 }); tone(1320, .42, { vol: .022, at: .12 }) }, back: () => tone(1100, .12, { vol: .04, to: 520 }) },
  fantasy: { move: () => tone(170, .05, { type: 'triangle', vol: .09, to: 110 }), ok: () => { tone(98, .5, { type: 'triangle', vol: .12 }); tone(294, .7, { vol: .035, at: .01 }); tone(441, .5, { vol: .014, at: .01 }) }, back: () => tone(130, .16, { type: 'triangle', vol: .1, to: 65 }) }
};
const snd = k => SND[S.theme][k]();
const buzz = n => { try { navigator.vibrate?.(n) } catch { } };

/* ---------- Wiedergabe ---------- */
let cur = null, unlocked = APP, muted = store.get('muted', false), last = null, loadT = 0, dogT = 0, fails = 0, offline = false, hls = null;
function setCur(c, o = {}) {
  const now = Date.now();
  if (cur && cur.ch !== c) { last = cur.ch } if (!nOn || (cur && cur.ch !== c)) chooseFx();
  if (o.item) cur = { ch: c, it: o.item, live: false, start: o.start || 0, s: 0, e: 0, sk: o.sk };
  else { let a = onAir(c, now); if (o.begin && a.ad) { const b = blockAt(c, now); a = { ...b.list[b.list.length - 1], ad: 0 } } cur = o.begin ? { ch: c, it: a.it, live: false, start: 0, s: a.s, e: a.e } : { ch: c, it: a.it, live: true, s: a.s, e: a.e, off0: a.off - (now - a.s), sub: a.sub, ad: a.ad, parts: a.parts } }
  store.set('last', c.num); try { history.replaceState(null, '', '#' + c.num) } catch { }
  noise(true); $('#note').hidden = true; pPause(); v.pause(); clearTimeout(loadT); clearTimeout(dogT);
  loadT = setTimeout(load, o.fast || ready(cur.it) ? 0 : S.eco ? 480 : 260);    // schnelles Durchzappen lädt nur den letzten Sender
  paintNow(); markRow(); paintSkip(); rxTune();
}
const liveOff = () => (Date.now() - cur.s + (cur.off0 || 0)) / 1000;
function load() {
  const me = cur, u = srcUrl(me.it), st = noLive(me.it) ? 0 : me.live ? liveOff() : me.start; pMute(muted || !unlocked); v.volume = 1; if (hls) { hls.destroy(); hls = null }
  if (!WEB && /^yt/.test(me.it.k || '')) { unembed(); noise(true); note('This channel comes from YouTube.', 'YouTube doesn’t play inside a local file. Use the FTV app, or open the video directly.', false, me.it.u); return }
  if (isEmb(me.it)) { embed(me.it, st); dogT = setTimeout(() => me === cur && !E.ok && fail(), 25000); return } unembed();
  const pre = VID.some(x => x !== v && x._u === u && x.readyState > 2); take(u, me); me.tol = pre ? 64 : 20;
  if (me.it.k === 'hls' && !v.canPlayType('application/vnd.apple.mpegurl')) { hlsLib().then(H => { if (me !== cur) return; v._u = ''; hls = new H(); hls.on(H.Events.ERROR, (_, d) => d.fatal && me === cur && fail()); hls.loadSource(u); hls.attachMedia(v) }).catch(() => me === cur && fail()) } else if (v._u !== u || v.error) { v._u = u; v.src = u; v.load() }
  const meta = () => { if (me !== cur || E.on) return; const D = v.duration; if (!isFinite(D)) return; learn(D); const t = Math.min(noLive(me.it) ? 0 : me.live ? liveOff() : st, D - 2); if (Math.abs(v.currentTime - t) > (me.live ? me.tol : 1)) v.currentTime = Math.max(0, t) };
  v.onloadedmetadata = meta; if (v.readyState > 0) meta(); warmSoon();
  const p = v.play(); p && p.catch(e => { if (e.name === 'NotAllowedError' && me === cur) { v.muted = true; v.play().catch(() => { }); paintSound() } });
  clearTimeout(dogT); dogT = setTimeout(() => me === cur && fail(), 25000);
}
/* Vorheriger und nächster Sender laufen unsichtbar an, damit das Umschalten sofort geht */
let warmT = 0, warmBad = 0, zapDir = 1;
const ready = it => !isEmb(it) && VID.some(x => x !== v && x._u === srcUrl(it) && x.readyState > 2);
function take(u, me) {                            // Player mit diesem Band holen, sonst den entbehrlichsten nehmen
  const w = VID.find(x => x !== v && x._u === u && !x.error), n = CH.length, near = x => x._n == null ? 1e9 : Math.min((x._n - me.ch.i + n) % n, (me.ch.i - x._n + n) % n);
  const t = w || (v._u === u ? v : VID.filter(x => x !== v).sort((a, b) => near(b) - near(a))[0] || v); if (t !== v) { v.pause(); v.muted = true; v.onloadedmetadata = null; const m = v.style.transform; v.style.transform = ''; v = t; VID.forEach(x => x.classList.toggle('on', x === v)) }
  v._n = me.ch.i; v.volume = 1; pMute(muted || !unlocked);
}
const drop = x => { x._u = ''; x._n = null; x.onloadedmetadata = null; x.removeAttribute('src'); x.load() };
function cool() { clearTimeout(warmT); for (const x of VID) if (x !== v && x._u) drop(x) }
function warmSoon(ms = 1500) { clearTimeout(warmT); warmT = setTimeout(warm, ms) }
/* Reihenfolge: erst das sichtbare Bild, dann der nächste Sender, und erst wenn der fertig ist, der davor */
let warmPause = 0, hicc = [], dropQ = null;
const ahead = x => { const b = x.buffered, t = x.currentTime; for (let i = 0; i < b.length; i++) if (b.start(i) <= t + .5 && b.end(i) > t) return b.end(i) - t; return 0 };
const filled = (x, s) => x.readyState > 2 && (ahead(x) >= s || ahead(x) > 2 && (x.networkState === 1 || x.currentTime + ahead(x) > x.duration - 2));
function hiccup(why) {                            // Bild stockt: Vorladen sofort abbrechen, bei Wiederholung länger aussetzen
  const n = Date.now(); hicc = hicc.filter(t => n - t < 18e4).concat(n); cool(); warmPause = n + (hicc.length > 2 ? 18e5 : hicc.length > 1 ? 3e5 : 45e3); log('warm', `paused, ${why}, ${hicc.length}x`); warmSoon(warmPause - n + 500)
}
function warm() {
  const c = navigator.connection, now = Date.now(); if (!S.warm || warmBad > 5 || document.hidden || CH.length < 3 || c?.saveData || c?.type === 'cellular' || document.body.classList.contains('asleep')) return cool();
  if (now < warmPause) return warmSoon(warmPause - now + 500);
  if (!E.on) {
    if (v.paused || !filled(v, isTV ? 25 : 10)) return warmSoon(2000);
    const q = v.getVideoPlaybackQuality?.(); if (q) { const o = dropQ && dropQ.v === v ? dropQ : null, t = q.totalVideoFrames - (o?.t || 0), d = q.droppedVideoFrames - (o?.d || 0); dropQ = { v, t: q.totalVideoFrames, d: q.droppedVideoFrames }; if (o && t > 60 && d / t > .2 && VID.some(x => x !== v && x._u)) return hiccup('frames dropped') }
  }
  const N = CH.length, want = [zapDir, -zapDir].map(d => { const c = CH[(cur.ch.i + d + N) % N], a = onAir(c, now); return { c, a, u: srcUrl(a.it) } }).filter(w => !isEmb(w.a.it) && !w.a.it.k && !w.a.it.own);
  for (const x of VID) if (x !== v && x._u && !want.some(w => w.u === x._u)) drop(x);
  for (const w of want) {
    let x = VID.find(x => x !== v && x._u === w.u); const at = () => (Date.now() - w.a.s + w.a.off - (now - w.a.s)) / 1000 + 20;
    if (!x) { x = VID.find(x => x !== v && !x._u); if (!x) break; x._u = w.u; x._n = w.c.i; x._t = now; x.muted = true; x.preload = 'auto'; x.onloadedmetadata = () => { if (x !== v && x._u === w.u && isFinite(x.duration)) x.currentTime = clamp(at(), 0, Math.max(0, x.duration - 2)) }; x.src = w.u; x.load(); break }
    x._n = w.c.i; if (x.readyState > 0 && Math.abs(x.currentTime - at()) > 62) { x.currentTime = clamp(at(), 0, Math.max(0, x.duration - 2)); break }
    if (x.readyState < 3 && now - x._t < 40000) break;      // erst fertig laden, dann der andere
  }
  warmSoon(VID.filter(x => x !== v && x._u && x.readyState > 2).length >= want.length ? 8000 : 2000);
}
VID.forEach(x => x.addEventListener('error', () => { if (x !== v && x._u) { if (++warmBad === 6) log('warm', 'preloading switched off after 6 errors'); x._u = ''; x._n = null } }));
function fail() {
  if (offline) return; logVid(); if (!cur.it.own) fails++;
  if (fails >= 4) { noise(true); note('Can’t reach the Internet Archive.', 'Check your internet connection, then press Try again.', true); return }
  broken[keyOf(cur.it)] = Date.now(); store.set('broken', broken);
  if (cur.it.own && cur.ch.items.every(x => broken[keyOf(x)])) { noise(true); return note('This channel has nothing playable right now.', 'Check its links with Edit.', true) }
  if (cur.live) setCur(cur.ch, { fast: true }); else if (cur.sk) skipTo(cur.ch); else { toast('That video won’t load. Back to live.'); setCur(cur.ch, { fast: true }) }
}
document.addEventListener('securitypolicyviolation', e => { if (/media|default/.test(e.violatedDirective)) { offline = true; clearTimeout(dogT); note('Videos are blocked in this preview.', 'Open the file in a browser and the channels will play.') } });
onV('error', () => { if (v.getAttribute('src') && v._u) setTimeout(() => { if (!offline) fail() }, 50) });
onV('playing', () => {
  clearTimeout(dogT); fails = 0; offline = false; $('#note').hidden = true; noise(false); paintSound(); paintNow();
  if (cur.live && !noLive(cur.it) && Math.abs(v.currentTime - liveOff()) > (cur.ran ? 240 : Math.max(25, cur.tol || 0)) && liveOff() < v.duration) v.currentTime = liveOff() + 1; cur.ran = true;   // nach einem Hänger weiterspielen statt vorzuspringen
});
const logVid = why => { const i = cur.it, d = i.own ? 'own link at ' + (() => { try { return new URL(i.u).host } catch { return '?' } })() : (i.k ? i.k + ':' : 'ia:') + i.id + (i.k ? '' : '/' + i.f); log('video', `ch ${cur.ch.num} ${d} ${why || (E.on ? 'player ' + (window.ytErr ?? 'timeout') : v.error ? 'code ' + v.error.code + ' ' + (v.error.message || '') : 'timeout, ready ' + v.readyState + ' net ' + v.networkState)} at ${Math.round(cur.live ? liveOff() : cur.start || 0)}s`); window.ytErr = undefined };
let slowT; onV('waiting', () => { const me = cur, t = Date.now(); clearTimeout(slowT); slowT = setTimeout(() => { if (me === cur && !E.on && v.readyState < 3 && !v.paused) log('slow', `ch ${cur.ch.num} ia:${cur.it.own ? 'own' : cur.it.id} waiting over 8s`) }, 8000) });
onV('waiting', () => { if (cur.ran && !v.seeking) hiccup('buffering') });
let stallT; onV('waiting', () => { clearTimeout(stallT); stallT = setTimeout(() => { if (v.readyState < 3 && !v.paused) tv.classList.add('busy') }, 500) });
['playing', 'timeupdate'].forEach(e => onV(e, () => { clearTimeout(stallT); tv.classList.remove('busy') }));
/* Programm überspringen: spielt den nächsten angekündigten Titel sofort von vorn, danach geht es der Reihe nach weiter */
function nextUp(c) {
  let b, i = 0; const now = Date.now(); if (cur && c === cur.ch && cur.sk) ({ b, i } = cur.sk); else { b = blockAt(c, now); b.list.forEach((x, k) => { if (x.s <= now) i = k }) }
  for (let k = 0; k < 40; k++) { if (i + 1 < b.list.length) i++; else { b = blockAt(c, b.e + 1); i = 0 } if (!broken[keyOf(b.list[i].it)] && !b.list[i].ad) break }
  return { b, i };
}
const nextName = c => { if (c.uniq < 2 && c.items[0].k === 'ytl') return 'the next video in this playlist'; const n = nextUp(c); return n.b.list[n.i].it.t };
function skipTo(c) { if (cur.it.k === 'ytl' && c === cur.ch && E.on) return void ytCmd('nextVideo'); const n = nextUp(c); setCur(c, { item: n.b.list[n.i].it, fast: true, sk: n }) }
function paintSkip() {
  if (!cur) return; $('#oNext').textContent = (cur.ad ? 'Ad break. ' : '') + 'Next: ' + nextName(cur.ch); $('#osd [data-act=skip]').hidden = cur.ch.uniq < 2 && cur.it.k !== 'ytl';
  if (!full && acts.dataset.c) { const n = +acts.dataset.c, e = $(`.row[data-n="${n}"] .seg.now`); if (n === cur.ch.num) { $('#info').dataset.k = ''; info(e || { dataset: { c: n } }) } if (e && lst && cur.ch.num === n) $('small', e).textContent = cur.sk ? cur.it.t : blockTitle(blockAt(cur.ch, Date.now())) }
}
function ended() { if (cur.sk) return skipTo(cur.ch); if (!cur.live) toast('Back to live.'); else if (cur.it.own && cur.e - Date.now() > 4000 && !noLive(cur.it)) return setCur(cur.ch, { item: slotAt(cur.ch, cur.e + 1).it, fast: true }); setCur(cur.ch, { fast: true }) }
onV('ended', ended);
function pauseToggle() {
  if (pPaused()) { pPlay(); flash('play') } else { pPause(); if (cur.live) { cur.live = false; cur.start = pTime() } flash('pause') } paintNow(); osd(true)
}
function unlock() { if (unlocked) return; unlocked = true; ac(); if (!muted) pMute(false); paintSound() }
['pointerdown', 'keydown'].forEach(e => addEventListener(e, unlock, true));
function setMuted(m) { muted = m; store.set('muted', m); pMute(m || !unlocked); paintSound() }
function paintSound() { const q = v.muted || !unlocked; $$('[data-act=mute]').forEach(b => { b.classList.toggle('on', q); $('span', b) && ($('span', b).textContent = q ? 'Sound on' : 'Sound off') }); $('#unmute').classList.toggle('show', q && !muted && !unlocked) }
function zap(d) { const n = CH.length; zapDir = d < 0 ? -1 : 1; setCur(CH[((cur.ch.i + d) % n + n) % n]); hiss(); buzz(8); dial(zapDir); osd(true) }
/* Schnelle Tastendrücke bündeln: pro gezeichnetem Bild einmal rechnen, damit sich auf langsamen Geräten nichts aufstaut */
let navZ = 0, navY = 0, navX = [], navBusy = false, held = 0;
function nav(kind, d, rep) {
  held = rep ? held + 1 : 0; const step = held > 26 ? 3 : held > 9 ? 2 : 1;      // gedrückt halten wird schneller
  if (kind === 'zap') navZ += d; else if (d === 'U' || d === 'D') navY += (d === 'D' ? 1 : -1) * step; else if (navX.length < 4) navX.push(d); if (!navBusy) navRun()
}
function navRun() {
  navBusy = true; const z = navZ, y = navY, x = navX, inG = () => sel?.isConnected && grid.contains(sel) && sel.closest('.row'); navZ = navY = 0; navX = []; if (z && full) zap(z); if (y && inG()) gridMove(y < 0 ? 'U' : 'D', Math.abs(y)); for (const d of x) if (inG()) gridMove(d); if (y || x.length) snd('move');
  requestAnimationFrame(() => setTimeout(() => { navBusy = false; if (navZ || navY || navX.length) navRun() }, 0))
}

/* Bildrauschen */
const nc = $('#noise'), nx = nc.getContext('2d'); let nOn = false, nT = 0, nImg = nx.createImageData(nc.width, nc.height);
function noise(on) { if (on) nT = performance.now(); const go = () => { if (nOn && !on && S.static && !calm) { tv.classList.remove('settle'); void tv.offsetWidth; tv.classList.add('settle') } nOn = on; tv.classList.toggle('static', on); document.body.classList.toggle('nz', on) }; on ? go() : setTimeout(go, Math.max(0, (v.readyState > 2 && !E.on ? 240 : 380) - (performance.now() - nT))); }
const TINT = { glas: [.86, .94, 1], aero: [.75, .95, 1], fantasy: [.9, 1, .72] };
const snap = document.createElement('canvas'); snap.width = nc.width; snap.height = nc.height; const sx = snap.getContext('2d'); let fx = 'snow', lastFx = '', hasSnap = false;
function chooseFx() {                             // Meist kurzes Rauschen, ab und zu ein Receiver-Aussetzer
  if (S.eco) { hasSnap = false; fx = 'snow'; return }
  hasSnap = false; try { if (!E.on && v.readyState > 1) { sx.drawImage(v, 0, 0, snap.width, snap.height); hasSnap = true } } catch { }
  const r = Math.random(); let k = r < .58 ? 'snow' : r < .74 ? 'blocks' : r < .86 ? 'roll' : r < .95 ? 'blue' : 'line'; if (!hasSnap && k !== 'blue') k = 'snow'; if (k !== 'snow' && k === lastFx) k = 'snow'; fx = lastFx = k
}
const GLY = { 0: 31599, 1: 11415, 2: 29671, 3: 29647, 4: 23497, 5: 31183, 6: 31215, 7: 29257, 8: 31727, 9: 31695 };
function osdNum(n) { nx.fillStyle = '#3dff5e'; String(n).padStart(2, '0').split('').forEach((c, k, a) => { for (let i = 0; i < 15; i++)if (GLY[c] >> 14 - i & 1) nx.fillRect(nc.width - 7 - (a.length - k) * 4 + i % 3, 6 + (i / 3 | 0), 1, 1) }) }
function snow(t, k0 = 1) { const d = nImg.data, [r, g, b] = TINT[S.theme], bar = t * .05 % nc.height; for (let y = 0, i = 0; y < nc.height; y++) { const k = (Math.abs(y - bar) < 7 ? 1.35 : .8) * k0; for (let x = 0; x < nc.width; x++, i += 4) { const n = Math.random() ** 2 * 205 * k; d[i] = n * r; d[i + 1] = n * g; d[i + 2] = n * b; d[i + 3] = 255 } } nx.putImageData(nImg, 0, 0) }
let dT = 0; function drawNoise(t) {
  if (t - dT < (S.eco ? 60 : 30)) return; dT = t; const w = nc.width, h = nc.height, a = t - nT;
  if (!S.static) { nx.fillStyle = '#000'; nx.fillRect(0, 0, w, h); return }
  if (a < 620 && fx === 'blocks') { if (a < 60) nx.drawImage(snap, 0, 0); for (let i = 0; i < 26; i++) { const s = Math.random() < .3 ? 16 : 8, x = (Math.random() * w / 8 | 0) * 8, y = (Math.random() * h / 8 | 0) * 8; if (Math.random() < .72) nx.drawImage(snap, (Math.random() * w / 8 | 0) * 8, clamp(y + (Math.random() * 5 - 2 | 0) * 8, 0, h - 8), s, 8, x, y, s * (1 + (Math.random() * 3 | 0)), 8); else { nx.fillStyle = ['#0b8f4a', '#1a1a1a', '#c23fb0', '#7c7c7c'][Math.random() * 4 | 0]; nx.globalAlpha = .75; nx.fillRect(x, y, s, 8); nx.globalAlpha = 1 } } }
  else if (a < 520 && fx === 'roll') { const o = (a * .36 | 0) % h; for (let y = 0; y < h; y += 3) { const q = Math.sin(y * .16 + a * .03) * 7 * (a / 520) | 0; nx.drawImage(snap, 0, (y + o) % h, w, 3, q, y, w, 3) } nx.fillStyle = '#000'; nx.fillRect(0, (h - o + h) % h - 4, w, 8) }
  else if (a < 360 && fx === 'line') { const k = Math.max(.012, (1 - a / 150) ** 3), l = a > 200 ? Math.max(.02, 1 - (a - 200) / 160) : 1; nx.fillStyle = '#000'; nx.fillRect(0, 0, w, h); nx.drawImage(snap, w * (1 - l) / 2, h * (1 - k) / 2, w * l, Math.max(1, h * k)); nx.globalAlpha = Math.min(1, a / 150); nx.fillStyle = '#fff'; nx.fillRect(w * (1 - l) / 2, h / 2, w * l, 1); nx.globalAlpha = 1 }
  else if (fx === 'blue' && a < 5000) { nx.fillStyle = '#1426c8'; nx.fillRect(0, 0, w, h) }
  else snow(t, a > 1500 ? .5 : 1);
  if (cur) osdNum(cur.ch.num)
}

/* Umgebungslicht: das laufende Bild färbt die Oberfläche */
const am = $('#ambi'), ax = am.getContext('2d'), rf = $('#reflect'), rx = rf.getContext('2d'); let aT = 0;
function drawAmbi(t) {
  if (t - aT < (S.eco ? 5000 : 110) || S.eco && full) return; aT = t; const img = tv.classList.contains('static') ? null : v; if (!img || v.readyState < 2) return;
  try { ax.globalAlpha = S.eco ? .6 : .16; ax.drawImage(v, 0, 0, am.width, am.height); if (S.theme === 'aero' && !full) { rx.drawImage(v, 0, 0, rf.width, rf.height) } } catch { }
}

/* ---------- Programmübersicht ---------- */
const grid = $('#grid'), rowsEl = $('#rows'), ruler = $('#ruler'), glide = $('#glide');
let group = store.get('group', 'all'), view = 0, viewTo = 0, t0 = 0, sel = null, full = false, rows = [], compact = false, lst = false, cine = false, ppm = 5;   // lst: Senderliste statt Zeitleiste, cine: großes Bild mit Liste daneben
const HALF = 30 * MIN, chW = () => parseFloat(getComputedStyle(ruler).paddingLeft) || 0;
const list = () => group === 'all' ? CH : group === 'fav' ? CH.filter(c => favs.has(c.num)) : CH.filter(c => c.group === group);
const badge = c => `<span class="badge" style="--h:${TILE[c.num] ?? c.hue}"><img alt="" decoding="async" src="${PIXU[c.num] || PIXU[0]}"></span>`;
function nowView() { return Math.floor((Date.now() - 12 * MIN) / HALF) * HALF }
function chips() {
  const g = [['all', 'All channels', CH.length], ['fav', 'Favorites', favs.size], ...Object.entries(GROUPS).map(([k, n]) => [k, n, CH.filter(c => c.group === k).length])].filter(x => x[2] || x[0] === 'fav');
  if (OWN.length) g.splice(2, 0, ['own', 'My channels', CH.filter(c => c.group === 'own').length]); $('#chips').innerHTML = g.map(([k, n, c]) => `<button class="chip f" data-g="${k}" aria-pressed="${k === group}">${n}<small>${c}</small></button>`).join('') + `<button class="chip f add" data-act="own">${ico('plus')}New channel</button>`;
}
function build(keep) {
  compact = innerWidth < 760 || innerWidth < 1000 && innerHeight > innerWidth; document.body.classList.toggle('compact', compact); root.classList.toggle('cmp', compact); cine = !compact && S.lay !== 'time' && (S.lay === 'big' || !isTV) && innerWidth >= 900 && innerHeight >= 500; lst = compact || cine; root.classList.toggle('cine', cine); root.classList.toggle('wide-l', !lst); $$('[data-act=layout]').forEach(b => { b.hidden = compact || innerWidth < 900 || innerHeight < 500; $('span', b).textContent = cine ? 'Timeline' : 'Big picture' }); const L = list(); if (!view) view = viewTo = nowView(); t0 = viewTo - 2 * HALF * 2; VIS = clamp((grid.clientWidth - chW()) / (parseFloat(getComputedStyle(grid).fontSize) || 14) * 1.95, 75, 130); ppm = lst ? 0 : (grid.clientWidth - chW()) / VIS; const CS = getComputedStyle(document.body); tmx.font = `600 ${parseFloat(getComputedStyle(grid).fontSize)}px ${CS.fontFamily}`;
  const now = Date.now(); gEnd = viewTo + 5.5 * 60 * MIN;
  rowsEl.innerHTML = L.length ? L.map((c, r) => {
    let lane;
    if (lst) { const b = blockAt(c, now); lane = `<button class="seg f now" data-c="${c.num}" data-s="${b.s}"><b>${esc(c.name)}<em>${c.num}</em></b><small>${esc(cur?.sk && cur.ch === c ? cur.it.t : blockTitle(b))}</small><i class="bar"><i style="transform:scaleX(${(now - b.s) / (b.e - b.s)})"></i></i></button>` }
    else lane = '<div class="lane"><div class="in"></div></div>';
    return `<div class="row" data-r="${r}" data-n="${c.num}" style="--h:${c.hue}"><button class="chan f" data-c="${c.num}" aria-label="${c.num} ${esc(c.name)}"><em>${c.num}</em>${badge(c)}<span>${esc(c.name)}</span>${favs.has(c.num) ? '<svg class="fav" viewBox="0 0 24 24"><path d="M12 20S4 15 4 9.500A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.500C20 15 12 20 12 20z"/></svg>' : ''}</button>${lane}</div>`
  }).join('') : `<p class="empty">No favorites yet. Pick a channel and press F or the heart to keep it here.</p>`;
  rows = $$('.row', rowsEl); $('.in', ruler).innerHTML = lst ? '' : Array.from({ length: 16 }, (_, i) => t0 + i * HALF).map(t => `<time style="left:${(t - t0) / MIN * ppm}px">${hm(t)}</time>`).join('');
  markRow(); place(); if (!keep) grid.scrollTop = 0;
}
let VIS = 100, gEnd = 0; const tmx = document.createElement('canvas').getContext('2d'); function fill(r) {                  // Sendungen einer Zeile erst erzeugen, wenn sie sichtbar wird
  if (!r || lst || r._f) return r; r._f = 1; const c = byNum(+r.dataset.n), now = Date.now(); if (c) $('.lane .in', r).innerHTML = blocks(c, t0, gEnd).map(b => seg(c, b, now)).join(''); return r
}
const rowOf = n => fill(rows.find(x => +x.dataset.n === +n));
function seg(c, b, now) {
  const w = (b.e - b.s) / MIN * ppm, m = blockMore(b), y = b.list[0].it.y, on = b.s <= now && b.e > now;
  const t = blockTitle(b), two = tmx.measureText(t).width > w - 4 - parseFloat(tmx.font.slice(4)) * 1.5;      // passt der Titel nicht in eine Zeile, bekommt er zwei
  return `<button class="seg f${two ? ' two' : ''}${on ? ' now' : b.e <= now ? ' past' : ''}${remind.some(r => r.n === c.num && r.s === b.s) ? ' mem' : ''}${w < 46 ? ' tiny' : w < 84 ? ' slim' : ''}" data-c="${c.num}" data-s="${b.s}" style="left:${(b.s - t0) / MIN * ppm}px;width:${w - 4}px"><span><b>${esc(t)}</b><small>${m || (y ? y + ', ' : '') + dur(b.e - b.s)}</small></span></button>`
}
function place() {                                // Zeitachse verschieben
  if (lst) return; const x = -(view - t0) / MIN * ppm; rowsEl.style.setProperty('--x', x + 'px'); ruler.style.setProperty('--x', x + 'px');
  const nx = (Date.now() - view) / MIN * ppm, nl = $('#nowline'); nl.style.transform = `translateX(${nx}px)`; nl.style.opacity = nx >= 0 && nx < grid.clientWidth - chW() ? 1 : 0;
  const rh = rows[1] ? rows[1].offsetTop - rows[0].offsetTop : 60, r0 = Math.max(0, ((scrollTo ?? grid.scrollTop) / rh | 0) - 4), seen = rows.slice(r0, r0 + (grid.clientHeight / rh | 0) + 10); seen.forEach(fill);
  const gw = grid.clientWidth - chW(), pd = parseFloat(tmx.font.slice(4)) * 1.4;
  for (const s of seen.flatMap(r => $$('.seg', r))) { const l = s.offsetLeft + x, w = s.offsetWidth; const e = s.firstElementChild, off = l < 0 && l + w > 0 ? Math.min(-l, Math.max(0, w - 90)) : 0, room = Math.min(l + w, gw) - Math.max(l, 0) - pd, tr = off ? `translateX(${off}px)` : '', mw = l + w > 0 && l < gw && room < w - pd ? Math.max(40, room) + 'px' : ''; if (e.style.transform !== tr) e.style.transform = tr; if (e.style.maxWidth !== mw) e.style.maxWidth = mw; s._w ??= tmx.measureText(e.firstElementChild.textContent).width; const tw = s._w > Math.min(room, w - pd); if (tw !== s.classList.contains('two')) s.classList.toggle('two', tw) }
}
function shift(to) {
  if (lst) return;
  const lo = nowView(), hi = lo + 24 * 36e5; viewTo = clamp(to, lo, hi); grid.classList.remove('slide');
  if (viewTo - t0 < HALF || viewTo + 2.6 * 36e5 > t0 + 7 * 36e5 || viewTo === lo) { const k = sel && { c: sel.dataset.c, s: sel.dataset.s }, st = grid.scrollTop; build(true); grid.scrollTop = st; if (k) { rowOf(k.c); pick($(`.seg[data-c="${k.c}"][data-s="${k.s}"]`), true) } }
  if (!calm) { void rowsEl.offsetWidth; grid.classList.add('slide') } view = viewTo; place(); $('#jump').classList.toggle('show', viewTo > lo)
}
let plR = 0; const placeSoon = () => { plR ||= requestAnimationFrame(() => { plR = 0; place() }) };
let plT = 0; grid.addEventListener('scroll', () => { if (!lst && !plT) plT = setTimeout(() => { plT = 0; if (!full) place() }, 40) }, { passive: true });
function markRow() { rows.forEach(r => r.classList.toggle('tuned', cur && +r.dataset.n === cur.ch.num)) }

/* Fokus: ein einziger Lichtrahmen gleitet von Element zu Element */
let scrollTo = null;
let yA = null; function slideY(dy, h) {
  if (!dy || document.hidden) return; let off = 0; if (yA && yA.playState === 'running') { const m = /matrix\((.+)\)/.exec(getComputedStyle(rowsEl).transform); off = m ? +m[1].split(',')[5] : 0; yA.cancel() }
  yA = rowsEl.animate([{ transform: `translateY(${clamp(off + dy, -h * 3, h * 3)}px)` }, { transform: 'translateY(0)' }], { duration: held > 2 ? 130 : 190, easing: held > 2 ? 'linear' : 'cubic-bezier(.16,.84,.3,1)' })
}
let infoT = 0; function pick(el, quiet) {
  if (!el) return; if (sel && sel !== el) sel.classList.remove('sel'); sel = el; el.classList.add('sel'); el.focus({ preventScroll: true });
  const inGrid = grid.contains(el);
  if (inGrid) { const r = el.closest('.row'); if (r) { const top = r.offsetTop, h = r.offsetHeight, vh = grid.clientHeight, cs = scrollTo ?? grid.scrollTop, pad = h * .9; if (top - pad < cs) scrollTo = Math.max(0, top - pad); else if (top + h + pad + ruler.offsetHeight > cs + vh) scrollTo = Math.min(grid.scrollHeight - vh, top + h + pad + ruler.offsetHeight - vh); if (!compact && scrollTo != null) { const a = grid.scrollTop; grid.scrollTop = scrollTo; scrollTo = null; placeSoon(); if (!calm) slideY(grid.scrollTop - a, h) } } if (el.dataset.c) { clearTimeout(infoT); if (S.eco && !quiet) infoT = setTimeout(() => el.isConnected && info(el), 120); else info(el) } }
  else if (el.scrollIntoView && el.closest('#chips')) { const p = $('#chips'); p.scrollTo({ left: el.offsetLeft - p.clientWidth / 2 + el.offsetWidth / 2, behavior: calm || S.eco ? 'auto' : 'smooth' }) }
  if (!quiet && !navBusy) { snd('move') }
}
let g = { x: 0, y: 0, w: 0, h: 0, o: 0, vx: 0, vy: 0, vw: 0, vh: 0 }, kbd = isTV;
function glideTick(dt) {                          // Federbewegung, jederzeit unterbrechbar
  if (root._k !== kbd) root.classList.toggle('kbd', root._k = kbd); const sh = $('.sheet.open'), show = !S.eco && kbd && sel && sel.isConnected && !(grid.contains(sel) && !compact) && (!sh || sh.contains(sel)) && (!full || !!sel.closest('#osd,.sheet')); let T = null; if (!show && g.o < .01) { g.o = 0; if (glide.style.opacity !== '0') glide.style.opacity = 0; return }
  if (show) { const r = sel.getBoundingClientRect(); let l = r.left, w = r.width, t = r.top, b = r.bottom; if (sel.classList.contains('seg') && !compact) { const G = grid.getBoundingClientRect(), L = G.left + chW(); const rr = Math.min(r.right, G.right); l = Math.max(l, L); w = Math.max(24, rr - l) } if (w > 0) T = { x: l, y: t, w, h: b - t } }
  const k = calm ? 1 : 0; g.o += ((T ? 1 : 0) - g.o) * Math.min(1, dt * 14);
  if (T) { if (g.o < .05 || k) { Object.assign(g, T, { vx: 0, vy: 0, vw: 0, vh: 0 }) } else { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++)for (const p of ['x', 'y', 'w', 'h']) { const a = (T[p] - g[p]) * 620 - g['v' + p] * 42; g['v' + p] += a * h; g[p] += g['v' + p] * h } } }
  glide.style.opacity = g.o < .01 ? 0 : g.o; if (g.o > .01) { glide.style.transform = `translate(${g.x}px,${g.y}px)`; glide.style.width = Math.max(0, g.w) + 'px'; glide.style.height = Math.max(0, g.h) + 'px' }
}
const acts = $('#acts');
function info(el) {                               // Infobereich neben dem Bild
  if (cine && cur) el = { dataset: { c: cur.ch.num } };
  const c = byNum(+el.dataset.c), s = el.dataset.s ? +el.dataset.s : blockAt(c, Date.now()).s, b = blockAt(c, s + 1), now = Date.now(), live = b.s <= now && b.e > now, air = live ? (x => x.ad || x.part > 0 || x.parts > 1 ? { ...b.list[0], s: b.s, e: b.e } : x)(onAir(c, now)) : b.list[0];
  const sk = live && cur && cur.ch === c && cur.sk ? cur : null, air2 = sk ? { it: cur.it } : air, key = c.num + ':' + (sk ? keyOf(cur.it) : air.s); const I = $('#info'); I.style.setProperty('--h', c.hue);
  if (I.dataset.k !== key) { I.dataset.k = key; if (!calm && !S.eco) { $('#what').getAnimations().forEach(a => a.cancel()); $('#what').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
    $('#what').innerHTML = `<p class="who">${badge(c)}<span class="nm">${c.num}&ensp;${esc(c.name)}</span>${cur && cur.ch === c ? '<span class="see" hidden><i></i><span></span></span>' : ''}</p><h2>${esc(air2.it.t)}</h2><p class="when">${sk ? `Skipped ahead, ${dur(cur.it.d)}` : live ? `<span class="wide">Since ${hm(air.s)}, </span>${dur(air.e - now)} left` : `${new Date(b.s).toDateString() === new Date().toDateString() ? 'Today' : 'Tomorrow'} at ${hm(b.s)}, ${dur(b.e - b.s)}`}${air2.it.y ? `, from ${air2.it.y}` : ''}${air2.it.a ? '' : ', no sound'}${c.group !== 'own' && LANGS[air2.it.lg] && air2.it.lg !== 'x' ? `<span class="fl">${flag(air2.it.lg)}<span class="wide">${LANGS[air2.it.lg]}</span></span>` : ''}</p><i class="bar"><i style="transform:scaleX(${sk ? 0 : live ? clamp((now - air.s) / (air.e - air.s), 0, 1) : 0})"></i></i><p class="desc">${esc(c.desc)}${!sk && b.list.length > 1 ? ` Also in this block: ${b.list.slice(1, 4).map(x => esc(x.it.t)).join(', ')}${b.list.length > 4 ? ' and more.' : '.'}` : ''}</p>` }
  paintSeen(); const on = cur && cur.ch === c; acts.dataset.c = c.num; acts.dataset.s = b.s; $('[data-act=watch]', acts).innerHTML = live ? ico(on ? 'full' : 'play') + `<span>${on ? 'Full screen' : 'Tune in'}</span>` : ico('bell') + `<span>${remind.some(r => r.n === c.num && r.s === b.s) ? 'Cancel reminder' : 'Remind me'}</span>`; $('[data-act=begin]', acts).hidden = false; $('[data-act=fav]', acts).classList.toggle('on', favs.has(c.num)); $('[data-act=edit]', acts).hidden = c.group !== 'own';
  const nx = live ? nextUp(c) : { b: blockAt(c, b.e + 1), i: 0 }; $('#nText').textContent = 'Next: ' + (live ? nextName(c) : nx.b.list[nx.i].it.t); $('#nextRow [data-act=skip]').hidden = !live || c.uniq < 2 && c.items[0].k !== 'ytl'; $('#nextRow [data-act=live]').hidden = !(on && cur.sk);
}
const FLAGU = {}; for (const k in FLAGS) FLAGU[k] = URL.createObjectURL(new Blob([Uint8Array.from(atob(FLAGS[k]), x => x.charCodeAt(0))], { type: 'image/webp' }));   // eigene 3D-Flaggen
const flag = l => `<img class="flag" alt="" src="${FLAGU[l] || FLAGU.x}">`;
function langs() { $('#langs').classList.remove('open'); $('#langs').innerHTML = [['all', 'All languages', !lang.size], ...LSHOW.map(l => [l, LANGS[l], lang.has(l)])].map(([l, n, on]) => `<button class="lang f" data-lang="${l}" aria-pressed="${on}" aria-label="${n}" title="${n}">${flag(l)}</button>`).join('') }
function pickLang(l) {
  if (l === 'all') lang.clear(); else lang.has(l) ? lang.delete(l) : lang.add(l); store.set('lang', [...lang]); const n = cur.ch.num, it = cur.it; mount(); if (group !== 'all' && !list().length) group = 'all'; langs(); chips(); view = viewTo = nowView(); build();
  fixRemind(); cool(); const c = byNum(n); if (c && (langOK(it) || it.own || cur.ad)) { cur.ch = c; markRow() } else setCur(c || CH[0], { fast: true }); snd('ok'); toast(lang.size ? 'Language: ' + [...lang].map(x => LANGS[x]).join(', ') : 'All languages'); pick($(`.lang[data-lang=${l}]`), true); if (!calm) rows.slice(0, 9).forEach((r, i) => r.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 18, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }))
}
const ICO = { hand: '<path d="M9 11V5.500a1.500 1.500 0 013 0V10M12 10V8.500a1.500 1.500 0 013 0V11M15 11v-1a1.500 1.500 0 013 0v4.500A5.500 5.500 0 0112.500 20c-2.500 0-3.700-1-5-3l-2.300-3.600a1.400 1.400 0 012.200-1.700L9 13.500"/>', link: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>', skip: '<path d="M5 5l9 7-9 7zM18.500 5v14"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', play: '<path d="M7 4.500l12 7.500-12 7.500z"/>', pause: '<path d="M8 5v14M16 5v14"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.500 2h-15zM10 20.500h4"/>', start: '<path d="M4 5v5h5M4.500 10A8 8 0 1112 20"/>', heart: '<path d="M12 20S4 15 4 9.500A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.500C20 15 12 20 12 20z"/>', live: '<circle cx="12" cy="12" r="3"/><path d="M6 6a8.500 8.500 0 000 12M18 6a8.500 8.500 0 010 12"/>', guide: '<path d="M4 6h5M12 6h8M4 12h9M16 12h4M4 18h3M10 18h10"/>', mute: '<path d="M4 9.500v5h3.500l5 4.500V5l-5 4.500zM16 9l5 6M21 9l-5 6"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/>', moon: '<path d="M20 14.500A8.500 8.500 0 119.500 4 7 7 0 0020 14.500z"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/>', brush: '<path d="M20 4c-5 1-9 5-11 9l2 2c4-2 8-6 9-11zM8.500 14c-2.500 0-3.500 2-3.500 4.500L3.500 20c4 .5 7-1 7-4z"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500v.1M15.500 15.500v.1M12 12v.1"/>' };
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
$$('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', ico(e.dataset.i)));

/* ---------- Vollbild, Anzeige, Senderrad ---------- */
function slotRect() { const e = $('#slot'); let l = 0, t = 0, n = e; while (n && n !== document.body) { l += n.offsetLeft; t += n.offsetTop; n = n.offsetParent } return { left: l, top: t, width: e.offsetWidth, height: e.offsetHeight } }
function fit(anim) {                              // Bildfenster sitzt in seiner Lücke oder füllt alles
  const a = tv.getBoundingClientRect(), s = slotRect(), r = full ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : s;
  Object.assign(tv.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  if (anim && !calm && a.width && r.width) tv.animate([{ transform: `translate(${a.left - r.left}px,${a.top - r.top}px) scale(${a.width / r.width},${a.height / r.height})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.3,1)' });
}
$('#langs').addEventListener('click', e => { if (compact && !$('#langs').classList.contains('open')) { e.stopPropagation(); $('#langs').classList.add('open'); snd('move') } });
function setFull(f) { if (full === f) return; full = f; document.body.classList.toggle('full', f); fit(true); snd(f ? 'ok' : 'back'); if (f) { dial(0); osd(true) } else { document.body.classList.remove('mini'); osd(false); view = viewTo = nowView(); build(true); focusRow(cur.ch.num) } }
let osdT; function osd(on, hold) { clearTimeout(osdT); document.body.classList.toggle('osd', !!on && full); if (on && full) { paintNow(); if (!hold) osdT = setTimeout(() => { if (!pPaused() && !$('#osd').contains(document.activeElement)) osd(false); else osdT = setTimeout(() => osd(false), 5000) }, 4200) } else if (full) { sel = null; document.activeElement?.blur() } }
function dial(d) {
  const n = CH.length, D = $('#dial .in'); D.innerHTML = [-3, -2, -1, 0, 1, 2, 3].map(k => { const c = CH[(cur.ch.i + k + n * 2) % n]; return `<div class="${k ? '' : 'me'}" style="--h:${c.hue}">${badge(c)}<em>${c.num}</em><span>${esc(c.name)}</span></div>` }).join('');
  if (d && !calm && !S.eco) { D.getAnimations().forEach(a => a.cancel()); const h = D.firstElementChild.offsetHeight; D.animate([{ transform: `translateY(${d * h}px)` }, { transform: `translateY(${-d * 5}px)`, offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
}
function paintNow() {
  if (!cur) return; const { ch: c, it } = cur, now = Date.now(), O = $('#osd'); O.style.setProperty('--h', c.hue); document.body.classList.toggle('behind', !cur.live); document.body.style.setProperty('--h', c.hue);
  $('#oTitle').textContent = cur.ad ? 'Ad break: ' + it.t : it.t; $('#oWho').innerHTML = `${badge(c)}<em>${c.num}</em> ${esc(c.name)}`; $('#oNext').textContent = (cur.ad ? 'Ad break. ' : '') + 'Next: ' + nextName(c); $('#oSrc').href = it.u || 'https://archive.org/details/' + encodeURIComponent(it.id); paintBar(); document.title = `${c.num} ${c.name} – FTV`; $('#corner span').innerHTML = badge(c);
  $$('#osd [data-act=fav]').forEach(b => b.classList.toggle('on', favs.has(c.num))); const pb = $('#osd [data-act=pause]'); pb.innerHTML = ico(pPaused() && !nOn ? 'play' : 'pause') + `<span>${pPaused() && !nOn ? 'Play' : 'Pause'}</span>`;
}
function paintBar() { if (!cur) return; const D = !nOn && isFinite(pDur()) && pDur() || cur.it.d / 1000, t = tv.classList.contains('static') ? (cur.live ? liveOff() : cur.start) : pTime(); $('#oBar i').style.transform = `scaleX(${clamp(t / D, 0, 1)})`; $('#oLeft').textContent = `${clock(t)} / ${clock(D)}` }
const clock = s => { s = Math.max(0, s | 0); const h = s / 3600 | 0, m = (s / 60 | 0) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0') };
$('#oTrack').addEventListener('click', e => { const r = $('#oBar').getBoundingClientRect(), t = clamp((e.clientX - r.left) / r.width, 0, 1) * cur.it.d / 1000; seek(t) });
function seek(t) { if (nOn) return; cur.live = false; pSeek(clamp(t, 0, (pDur() || 1) - 1)); paintNow(); osd(true) }
function flash(k) { const f = $('#flash'); f.innerHTML = ico(k); f.getAnimations().forEach(a => a.cancel()); f.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .25 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.12)' }], { duration: 620, easing: 'ease-out' }) }
new MutationObserver(() => tv.classList.toggle('noted', !$('#note').hidden)).observe($('#note'), { attributes: true, attributeFilter: ['hidden'] });
let toastT; function toast(t, act) { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}</span>` + (act ? `<button class="btn f" id="tAct">${esc(act[0])}</button>` : ''); e.classList.add('show'); if (act) $('#tAct').onclick = () => { act[1](); e.classList.remove('show') }; clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), act ? 12000 : 3400) }
function note(h, p, retry, link) { const l = $('#noteLink'); l.hidden = !link; if (link) l.href = link; const n = $('#note'); n.hidden = false; $('b', n).textContent = h; $('p', n).textContent = p; $('button', n).hidden = !retry }
$('#note button').onclick = () => { fails = 0; broken = {}; store.set('broken', broken); $('#note').hidden = true; setCur(cur.ch, { fast: true }) };

/* ---------- Aktionen ---------- */
let sleep = { at: 0, i: 0 };
const A = {
  watch() { const c = byNum(+acts.dataset.c), s = +acts.dataset.s; choose(c, s) },
  begin() { const c = full ? cur.ch : byNum(+acts.dataset.c), s = +acts.dataset.s, now = Date.now(), b = !full && blockAt(c, s + 1); if (b && b.s > now) setCur(c, { item: b.list[0].it, fast: true }); else if (full && !cur.live) { pSeek(0); cur.start = 0 } else setCur(c, { begin: true, fast: true }); snd('ok'); toast('Playing from the start.'); if (!full && !compact) setFull(true) },
  skip() { const c = full ? cur.ch : byNum(+acts.dataset.c) || cur.ch; skipTo(c); snd('ok'); hiss(); buzz(10); if (full) osd(true); else { $('#info').dataset.k = ''; info({ dataset: { c: c.num } }) } },
  live() { setCur(cur.ch, { fast: true }); snd('ok'); osd(true) },
  pause: pauseToggle,
  fav() { const n = full ? cur.ch.num : +acts.dataset.c; favs.has(n) ? favs.delete(n) : favs.add(n); store.set('favs', [...favs]); snd('ok'); buzz(12); toast(`${byNum(n).name} ${favs.has(n) ? 'added to favorites.' : 'removed from favorites.'}`); $$('[data-act=fav]').forEach(b => { b.classList.toggle('on', favs.has(n)); if (!calm) $('svg', b).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.600,.5,1)' }) }); if (!full) { const k = sel?.dataset, st = grid.scrollTop, inG = grid.contains(sel); chips(); build(true); grid.scrollTop = st; if (inG) rowOf(k.c), pick($(`.${k.s ? 'seg' : 'chan'}[data-c="${k.c}"]${k.s ? `[data-s="${k.s}"]` : ''}`) || $('.chip'), true) } },
  mute() { unlocked = true; setMuted(!v.muted ? true : false); snd('ok') },
  thru() { thru(12000); osd(false); snd('ok'); toast('The player takes your taps for 12 seconds. After that, swiping changes channels again.') },
  guide() { setFull(false) }, full() { setFull(true) },
  native() { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => { }) },
  sleep() { const o = [0, 15, 30, 60, 90]; sleep.i = (sleep.i + 1) % o.length; sleep.at = o[sleep.i] ? Date.now() + o[sleep.i] * MIN : 0; $$('[data-act=sleep]').forEach(b => b.classList.toggle('on', !!sleep.at)); snd('ok'); toast(sleep.at ? `Turning off in ${o[sleep.i]} minutes.` : 'Sleep timer is off.') },
  random() { const c = CH[Math.random() * CH.length | 0]; setCur(c); hiss(); if (full) { dial(1); osd(true) } else focusRow(c.num) },
  own() { openOwn() }, edit() { openOwn(+acts.dataset.c) },
  log() { sheet(null); sheet('log') }, logcopy() { logCopy() }, logshare() { logShare() }, logclear() { LOG.length = 0; log('start', 'log cleared'); $('#logBox').value = logText(); snd('ok'); paintLog() },
  search() { sheet('search') }, settings() { sheet('settings') }, close() { sheet(null) },
  layout() { S.lay = cine ? 'time' : 'big'; save(); view = viewTo = nowView(); $('#jump').classList.remove('show'); build(true); fit(true); requestAnimationFrame(() => fit()); $('#info').dataset.k = ''; focusRow(cur.ch.num); info({ dataset: { c: cur.ch.num } }); snd('ok') },
  theme(b) { setTheme({ glas: 'aero', aero: 'fantasy', fantasy: 'glas' }[S.theme], b) },
  jump() { view = viewTo = nowView(); build(true); focusRow(cur.ch.num); $('#jump').classList.remove('show') }
};
function choose(c, s) {
  const now = Date.now(), b = s ? blockAt(c, s + 1) : null;
  if (b && b.s > now) { setRemind(c, b); const e = $(`.seg[data-c="${c.num}"][data-s="${b.s}"]`); e && info(e); return }
  if (b && b.e <= now) { setCur(c, { item: b.list[0].it, fast: true }); setFull(true); return }
  if (cur.ch === c && cur.live) return setFull(true);
  setCur(c, { fast: true }); hiss(); buzz(10); const e = sel && grid.contains(sel) ? sel : $(`.row[data-n="${c.num}"] .chan`); e && info(e);
}
function focusRow(n, quiet = true) { const r = fill(rows.find(x => +x.dataset.n === n) || rows[0]); if (r) { pick($('.seg.now', r) || $('.chan', r), quiet); if (scrollTo != null) { grid.scrollTop = scrollTo; scrollTo = null } } }
document.addEventListener('click', e => {
  const b = e.target.closest('button,a,[data-act]'); if (!b) return;
  if (b.dataset.act) { A[b.dataset.act](b); return }
  if (b.dataset.g && cine && !$('#chips').classList.contains('open') && b.dataset.g === group) { $('#chips').classList.add('open'); snd('move'); return }
  if (b.dataset.g) { $('#chips').classList.remove('open'); group = b.dataset.g; store.set('group', group); $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === b)); build(); snd('ok'); if (!calm) rows.slice(0, 9).forEach((r, i) => r.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 18, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' })); return }
  if (b.classList.contains('seg') || b.classList.contains('chan')) { if (e.detail) kbd = false; pick(b, true); choose(byNum(+b.dataset.c), +b.dataset.s || 0) }
  if (b.dataset.lang) { pickLang(b.dataset.lang); return }
  if (b.dataset.theme) setTheme(b.dataset.theme, b);
  if (b.dataset.opt) { S[b.dataset.opt] = !S[b.dataset.opt]; save(); applyS(); if (b.dataset.opt === 'react') rxSet(); if (b.dataset.opt === 'noads') window.MTV?.adblock?.(S.noads); if (b.dataset.opt === 'warm') { warmBad = 0; S.warm ? warmSoon(300) : cool() } if (b.dataset.opt === 'breaks') { mount(); build(true); if (cur.ad) setCur(byNum(cur.ch.num), { fast: true }); else cur.ch = byNum(cur.ch.num) || CH[0] } snd('ok') }
  if (b.dataset.hit) { const [n, i] = b.dataset.hit.split(':').map(Number), c = byNum(n); sheet(null); setCur(c, { item: c.items[i], fast: true }); setFull(true) }
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#chips')) $('#chips').classList.remove('open') });
rowsEl.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.seg,.chan'); if (b && b !== sel) { kbd = false; sel?.classList.remove('sel'); sel = b; b.classList.add('sel'); info(b) } });

/* ---------- Tastatur und Fernbedienung ---------- */
let digits = '', digT;
function digit(k) { digits = (digits + k).slice(-3); const e = $('#digits'); e.textContent = digits; e.classList.add('show'); clearTimeout(digT); digT = setTimeout(() => { const n = +digits; digits = ''; if (!n && last) { e.classList.remove('show'); setCur(last, { fast: true }); full ? (dial(0), osd(true)) : focusRow(last.num); return } e.classList.remove('show'); const c = byNum(n) || CH.reduce((a, b) => Math.abs(b.num - n) < Math.abs(a.num - n) ? b : a); setCur(c, { fast: true }); hiss(); full ? (dial(0), osd(true)) : focusRow(c.num) }, 1100); snd('move') }
const focusables = scope => $$('.f', scope).filter(e => !e.hidden && e.offsetParent !== null);
function spatial(dir, scope) {
  const c = document.activeElement && scope.contains(document.activeElement) ? document.activeElement : null, F = focusables(scope); if (!c) return pick(F[0]); const a = c.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9;
  for (const e of F) { if (e === c) continue; const r = e.getBoundingClientRect(), x = clamp(ax, r.left, r.right) - ax, y = clamp(ay, r.top, r.bottom) - ay, cx = r.left + r.width / 2 - ax, cy = r.top + r.height / 2 - ay; let m, o; if (dir === 'L') { if (r.right > a.left + 3) continue; m = a.left - r.right; o = Math.abs(y) } if (dir === 'R') { if (r.left < a.right - 3) continue; m = r.left - a.right; o = Math.abs(y) } if (dir === 'U') { if (r.bottom > a.top + 3) continue; m = a.top - r.bottom; o = Math.abs(x) } if (dir === 'D') { if (r.top < a.bottom - 3) continue; m = r.top - a.bottom; o = Math.abs(x) } const d = m + o * 2.5 + (Math.abs(cx) + Math.abs(cy)) * .02; if (d < bd) { bd = d; best = e } }
  if (best) pick(best); return best;
}
function gridMove(dir, by = 1) {
  const row = sel.closest('.row'), i = rows.indexOf(row);
  if (dir === 'U' || dir === 'D') {
    const n = fill(dir === 'D' ? i === rows.length - 1 ? null : rows[Math.min(rows.length - 1, i + by)] : i ? rows[Math.max(0, i - by)] : null); if (!n) { if (dir === 'U') pick($('.chip[aria-pressed=true]')); return }
    if (lst) return pick($('.seg', n)); if (sel.classList.contains('chan')) return pick($('.chan', n));
    const t = clamp(Math.max(+sel.dataset.s, viewTo) + MIN, Math.min(Date.now(), viewTo + VIS * .8 * MIN), 9e15), S2 = $$('.seg', n); return pick(S2.filter(x => +x.dataset.s <= t).pop() || S2[0])
  }
  if (cine && dir === 'L') return pick($('#acts .main')); if (lst) return; let n;
  if (dir === 'L') { if (sel.classList.contains('chan')) return; n = sel.previousElementSibling; if (!n || n.classList.contains('past') || sel.classList.contains('now')) { return pick($('.chan', row)) } }
  else n = sel.classList.contains('chan') ? $('.seg.now', row) || $('.seg:not(.past)', row) : sel.nextElementSibling;
  if (!n) return; pick(n); const s = +n.dataset.s; if (s > viewTo + VIS * .62 * MIN || s < viewTo) shift(Math.floor((s - 12 * MIN) / HALF) * HALF)
}
const DIR = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, inp = /INPUT|TEXTAREA/.test(document.activeElement?.tagName), sh = $('.sheet.open'); kbd = true; const d = DIR[k];
  if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack' || (k === 'Backspace' && !inp)) { e.preventDefault(); if (sh) sheet(null); else if (full) setFull(false); else if (viewTo > nowView()) A.jump(); return }
  if (inp && !/^q$/.test(document.activeElement.id)) { const ta = document.activeElement.tagName === 'TEXTAREA'; if (k === 'Tab') return; if (d && (!ta || !document.activeElement.value) && (d === 'U' || d === 'D')) { e.preventDefault(); spatial(d, sh) } return }
  if (inp) { if (k === 'ArrowDown') { e.preventDefault(); const h = $('#hits .f'); h && pick(h) } if (k === 'Enter') { $('#hits .f')?.click() } return }
  if (sh) { if (d) { e.preventDefault(); if (!spatial(d, sh) && d === 'U' && sh.id === 'search') $('#q').focus() } return }
  if (/^\d$/.test(k)) return digit(k);
  if (k === 'PageUp' || k === 'ChannelUp') { e.preventDefault(); return full ? nav('zap', 1) : (setCur(CH[(cur.ch.i + 1) % CH.length]), hiss(), focusRow(cur.ch.num)) }
  if (k === 'PageDown' || k === 'ChannelDown') { e.preventDefault(); return full ? nav('zap', -1) : (setCur(CH[(cur.ch.i - 1 + CH.length) % CH.length]), hiss(), focusRow(cur.ch.num)) }
  if (k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause' || (k === ' ' && full)) { e.preventDefault(); return pauseToggle() }
  if (k === 'MediaTrackNext') return A.skip(); if (k === 'MediaFastForward') return seek(pTime() + 30); if (k === 'MediaRewind') return seek(pTime() - 30);
  const L = k.toLowerCase(); const M = { m: 'mute', f: 'fav', l: 'live', s: 'sleep', '/': 'search', t: 'theme', v: 'begin', z: 'random', c: 'look', b: 'layout', n: 'skip', g: full ? 'guide' : 'full' }; if (M[L]) { e.preventDefault(); return A[M[L]]($(`[data-act=${M[L]}]`)) }
  if (full) {
    const inO = $('#osd').contains(document.activeElement) && document.body.classList.contains('osd');
    if (inO) { if (d === 'L' || d === 'R') { e.preventDefault(); spatial(d, $('#osd')); osd(true) } else if (d) { e.preventDefault(); document.activeElement.blur(); sel = null; nav('zap', d === 'U' ? 1 : -1, e.repeat) } else if (k === 'Enter') osd(true); return }
    if (d === 'U' || d === 'D') { e.preventDefault(); return nav('zap', d === 'U' ? 1 : -1, e.repeat) }
    if (d || k === 'Enter') { e.preventDefault(); osd(true); pick($('#osd .main')); return } return
  }
  if (d) { e.preventDefault(); if (!sel || !sel.isConnected) return focusRow(cur.ch.num, false); if (grid.contains(sel) && sel.closest('.row')) return nav('grid', d, e.repeat); if (!spatial(d, $('#app')) && d === 'D') focusRow(cur.ch.num, false) }
});
/* Eingebettete Player: nur auf Wunsch kurz direkt bedienbar (z. B. „Skip ad“), sonst gehört das ganze Bild dem Umschalten */
let thruT; function thru(ms) { clearTimeout(thruT); document.body.classList.toggle('thru', ms > 0); if (ms > 0 && ms < 1e9) thruT = setTimeout(() => document.body.classList.remove('thru'), ms) }
/* Handy: beim Blättern in der Senderliste wird das Bild klein */
function mini(on) { if (document.body.classList.contains('mini') === on) return; document.body.classList.toggle('mini', on); fit(true) }
let gy = null; grid.addEventListener('touchstart', e => { gy = e.touches[0].clientY }, { passive: true }); grid.addEventListener('touchmove', e => { if (!compact || gy == null) return; const d = e.touches[0].clientY - gy; if (d < -14) mini(true); else if (d > 30 && grid.scrollTop <= 0) mini(false) }, { passive: true });
$('#info').addEventListener('click', e => { if (document.body.classList.contains('mini')) { e.stopPropagation(); mini(false) } }, true);
/* Wischen im Vollbild schaltet um, Tippen zeigt die Bedienung */
let P = null; const hit = $('#hit');
hit.addEventListener('pointerdown', e => { P = { x: e.clientX, y: e.clientY, t: e.timeStamp } });
hit.addEventListener('pointermove', e => { if (P && full && e.pointerType !== 'mouse') { const y = e.clientY - P.y; v.style.transform = `translateY(${y * .35}px)` } else if (full && e.pointerType === 'mouse') osd(true) });
const pUp = e => { if (!P) return; const dy = e.clientY - P.y, dx = e.clientX - P.x; P = null; const z = v; z.style.transition = 'transform .3s cubic-bezier(.2,.9,.2,1)'; z.style.transform = ''; setTimeout(() => z.style.transition = '', 320); if (e.type === 'pointercancel') return; if (!full) return setFull(true); if (Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(dx)) return zap(dy < 0 ? 1 : -1); document.body.classList.contains('osd') && e.pointerType !== 'mouse' ? osd(false) : osd(true) };
/* auch auf der eingeblendeten Leiste wischen */
let oP = null, oSw = 0; $('#osd').addEventListener('touchstart', e => { oP = e.target.closest('#oTrack') ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY } }, { passive: true }); $('#osd').addEventListener('touchend', e => { if (!oP || !full) return; const t = e.changedTouches[0], dy = t.clientY - oP.y, dx = t.clientX - oP.x; oP = null; if (Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(dx)) { oSw = Date.now(); zap(dy < 0 ? 1 : -1) } }); $('#osd').addEventListener('click', e => { if (Date.now() - oSw < 400) { e.stopPropagation(); e.preventDefault() } }, true);
hit.addEventListener('pointerup', pUp); hit.addEventListener('pointercancel', pUp); hit.addEventListener('dblclick', A.native);
addEventListener('wheel', e => { if (full) { if (Math.abs(e.deltaY) > 20 && performance.now() - wT > 320) { wT = performance.now(); zap(e.deltaY < 0 ? 1 : -1) } } else if (grid.contains(e.target) && (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) && performance.now() - wT > 140) { wT = performance.now(); shift(viewTo + Math.sign(e.deltaX || e.deltaY) * HALF) } else scrollTo = null }, { passive: true }); let wT = 0;

/* ---------- Suche und Einstellungen ---------- */
function logText() {
  const M = performance.memory, c = cur; return [`FTV ${VER} log`, `Device: ${navigator.userAgent}`, `Screen: ${innerWidth}x${innerHeight} @${devicePixelRatio}, ${isTV ? 'TV' : compact ? 'phone' : 'wide'}, ${APP ? 'app' : 'browser'}, cores ${navigator.hardwareConcurrency}, memory ${navigator.deviceMemory || '?'} GB${M ? ', heap ' + Math.round(M.usedJSHeapSize / 1048576) + ' MB' : ''}`, `Options: ${Object.entries(S).map(([k, x]) => k + '=' + x).join(' ')}, languages ${[...lang].join('+') || 'all'}`, `Now: ch ${c?.ch.num} ${c?.it.own ? 'own link' : c?.it.id}, ${c?.live ? 'live' : 'not live'}, ready ${v.readyState}, reactions ${LINKS.filter(L => L.up).length}/${LINKS.length} connected`, `Broken videos: ${Object.keys(broken).length}, own channels: ${OWN.length}`, '', ...LOG.map(([t, k, m, n]) => `${new Date(t).toISOString().slice(5, 19).replace('T', ' ')} ${k}${n > 1 ? ' x' + n : ''}: ${m}`)].join('\n');
}
async function logCopy() {
  const t = logText(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true } catch { const a = $('#logBox'), o = a.value; a.value = t; a.focus(); a.select(); try { ok = document.execCommand('copy') } catch { } a.blur(); getSelection()?.removeAllRanges() }
  snd('ok'); toast(ok ? 'Log copied. Paste it into your chat.' : 'Copying failed. Select the text and copy it by hand.')
}
function logShare() { const t = logText(); if (window.MTV?.share) return MTV.share(t); if (navigator.share) return navigator.share({ title: 'FTV log', text: t }).catch(() => { }); logCopy() }
let sheetBack = null;
function sheet(id) {
  document.body.classList.toggle('lookopen', id === 'look');
  const o = $('.sheet.open'); if (o && !id) { o.classList.remove('open'); $('#shade').classList.remove('on'); snd('back'); sheetBack?.isConnected ? pick(sheetBack, true) : !full && focusRow(cur.ch.num); return } if (!id) return; sheetBack = sel; const s = $('#' + id); s.classList.add('open'); $('#shade').classList.add('on'); snd('ok');
  if (id === 'settings') { paintLog(); paintChanN(); paintAcc() } if (id === 'look') paintLook(); if (id === 'chans') paintChans(); if (id === 'log') { const b = $('#logBox'); b.value = logText(); setTimeout(() => { b.scrollTop = b.scrollHeight }, 80) }
  if (id === 'search') { $('#q').value = ''; hits(''); siteHits(''); webRun++; $('#web').hidden = $('#ia').hidden = true; setTimeout(() => $('#q').focus(), 60) } else if (id === 'own') setTimeout(() => isTV ? pick($('#oName')) : $('#oName').focus(), 80); else setTimeout(() => pick($('.f[aria-checked=true]', s) || $('.f', s), true), 60)
}
$('#shade').onclick = () => sheet(null);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let INDEX = null; const index = () => INDEX ||= CH.flatMap(c => c.items.slice(0, c.uniq || 1e9).map((it, i) => ({ c, it, i, k: norm(it.t + ' ' + c.name + ' ' + (it.y || '')) })));
function hits(q) {
  const w = norm(q).split(/\s+/).filter(Boolean), R = w.length ? index().filter(x => w.every(y => x.k.includes(y))) : []; $('#count').textContent = w.length ? `${R.length} results` : `${index().length.toLocaleString('en-US')} videos, ${Math.round(CH.reduce((s, c) => s + c.total, 0) / 36e5).toLocaleString('en-US')} hours`;
  $('#hits').innerHTML = R.slice(0, 12).map(x => `<button class="hit f" data-hit="${x.c.num}:${x.i}" style="--h:${x.c.hue}">${badge(x.c)}<span><b>${esc(x.it.t)}</b><small>${esc(x.c.name)}${x.it.y ? ', ' + x.it.y : ''}, ${dur(x.it.d)}</small></span></button>`).join('') || (w.length ? '<p class="empty">Not on FTV. Internet Archive results are below.</p>' : '<p class="empty">Type a title, a year or a topic, for example “1987” or “computer”. You can also paste a link to any website with videos.</p>')
}
$('#q').addEventListener('input', e => { const t = e.target.value; clearTimeout(iaT); siteHits(t); if (isUrl(t)) { hits(''); $('#hits').innerHTML = ''; $('#count').textContent = ''; $('#ia').hidden = true; iaRun++; iaT = setTimeout(() => webSearch(t), 700) } else { webRun++; $('#web').hidden = true; hits(t); iaT = setTimeout(() => iaSearch(t), 550) } });
/* Suche im ganzen Internet Archive */
let iaT, iaRun = 0, iaPage = 1, iaDocs = [], iaDe = store.get('iaDe', false);
const one = x => Array.isArray(x) ? x[0] : x || '';
async function iaSearch(q, more) {
  q = q.trim(); const B = $('#ia'), run = ++iaRun; if (q.length < 3) { B.hidden = true; return } B.hidden = false; if (!more) { iaPage = 1; iaDocs = []; $('#iaList').innerHTML = '<p class="empty">Searching…</p>' } $('#iaMore').hidden = true; $('#iaDe').setAttribute('aria-checked', iaDe);
  const w = q.replace(/[^\p{L}\p{N}\s.-]/gu, ' ').split(/\s+/).filter(Boolean).map(x => x.replace(/^[.-]+|[.-]+$/g, '')).filter(Boolean), m = w.map(x => `(title:"${x}" OR subject:"${x}")`).join(' AND ');
  const query = `${m} AND mediatype:movies AND -access-restricted-item:true AND -collection:(adultcontent OR no-preview)` + (iaDe ? ' AND (language:(ger OR German OR deu OR Deutsch) OR title:(deutsch OR german))' : '');
  try {
    const u = 'https://archive.org/advancedsearch.php?' + new URLSearchParams([['q', query], ['rows', 24], ['page', iaPage], ['output', 'json'], ['sort[]', 'downloads desc'], ...['identifier', 'title', 'year', 'language'].map(x => ['fl[]', x])]), r = (await jget(u, 25000)).response; if (run !== iaRun) return;
    iaDocs.push(...r.docs); $('#iaCount').textContent = `${r.numFound.toLocaleString('en-US')} entries`; $('#iaMore').hidden = iaDocs.length >= r.numFound;
    $('#iaList').innerHTML = iaDocs.map((d, i) => `<div class="iaRow"><button class="hit f" data-ia="${i}"><img loading="lazy" alt="" src="https://archive.org/services/img/${encodeURIComponent(d.identifier)}"><span><b>${esc(one(d.title))}</b><small>${[d.year, iaLang(one(d.language))].filter(Boolean).map(esc).join(', ') || 'No details'}</small></span></button><button class="btn f" data-iaadd="${i}" aria-label="Add to my channel">${ico('plus')}</button></div>`).join('') || '<p class="empty">The Internet Archive has nothing for that.</p>'
  } catch { if (run === iaRun) $('#iaList').innerHTML = '<p class="empty">The Internet Archive isn’t answering. Try again in a moment.</p>' }
}
async function iaGet(i, b) { const d = iaDocs[i]; b.classList.add('wait'); try { return await resolve('https://archive.org/details/' + d.identifier) } catch (e) { toast(typeof e === 'string' ? e : 'That entry won’t load.') } finally { b.classList.remove('wait') } }
let iaFiles = [];
function iaPlay(x) { sheet(null); setCur(cur.ch, { item: { id: 'own', own: -1, f: x.u, u: x.u, k: x.k, t: x.t, d: (x.d || 600) * 1000, a: 1, y: 0 }, fast: true }); setFull(true); toast('From the Internet Archive. Press Live to go back.') }
$('#search').addEventListener('click', async e => {
  const t = e.target, a = t.closest('[data-ia]'), p = t.closest('[data-iaadd]'), f = t.closest('[data-iaf]');
  if (a) { const L = await iaGet(+a.dataset.ia, a); if (!L) return; if (L.length === 1) return iaPlay(L[0]); iaFiles = L; $('#iaList').innerHTML = `<button class="btn f" id="iaBack">${ico('start')}<span>Back to results</span></button><p class="sub2">${esc(one(iaDocs[+a.dataset.ia].title))}: ${L.length} videos</p>` + L.map((x, i) => `<button class="hit f" data-iaf="${i}"><span><b>${esc(x.t)}</b><small>${dur(x.d * 1000)}</small></span></button>`).join(''); $('#iaMore').hidden = true; $('#iaBack').onclick = () => { iaPage--; iaDocs = []; iaPage = 1; iaSearch($('#q').value) }; $('#ia').scrollIntoView({ block: 'start', behavior: calm || S.eco ? 'auto' : 'smooth' }) }
  else if (p) { const L = await iaGet(+p.dataset.iaadd, p); if (!L) return; sheet(null); openOwn(OWN[OWN.length - 1]?.num); for (const x of L) if (!W.items.some(y => y.u === x.u)) W.items.push(x); $('#oMsg').textContent = `${L.length} ${L.length === 1 ? 'video' : 'videos'} added from the Internet Archive. Save when you’re done.`; paintOwn() }
  else if (f) iaPlay(iaFiles[+f.dataset.iaf])
});
$('#iaMore').onclick = () => { iaPage++; iaSearch($('#q').value, true) }; $('#iaDe').onclick = () => { iaDe = !iaDe; store.set('iaDe', iaDe); snd('ok'); iaSearch($('#q').value) };
function applyS() {
  root.dataset.theme = S.theme; root.classList.toggle('eco', S.eco); tv.classList.toggle('crt', S.crt); $$('[data-opt]').forEach(b => b.setAttribute('aria-checked', !!S[b.dataset.opt])); $$('.pick[data-theme]').forEach(b => b.setAttribute('aria-checked', b.dataset.theme === S.theme)); $('meta[name=theme-color]').content = { glas: '#0b1420', aero: '#2a9be0', fantasy: '#12140f' }[S.theme]; applyLook()
}
const NAMES = { glas: 'Glass', aero: 'Frutiger Aero', fantasy: 'Dark Fantasy' };
function setTheme(n, b) {
  if (n === S.theme) return; const go = () => { S.theme = n; save(); applyS(); fit(); build(true); if (!$('.sheet.open') && !full) focusRow(sel?.dataset?.c ? +sel.dataset.c : cur.ch.num) };
  const r = b?.getBoundingClientRect(), x = r?.width ? r.left + r.width / 2 : innerWidth / 2, y = r?.width ? r.top + r.height / 2 : 0;
  if (document.startViewTransition && !calm && !S.eco) { const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); document.startViewTransition(go).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { }) } else go();
  setTimeout(() => snd('ok'), 30); if (!$('.sheet.open')) toast('Theme: ' + NAMES[n])
}

/* ---------- Takt ---------- */
let pt = 0; function loop(t) {
  const dt = Math.min(.05, (t - pt) / 1000 || .016); pt = t; glideTick(dt); if (nOn) drawNoise(t); drawAmbi(t);
  if (scrollTo != null) { const d = scrollTo - grid.scrollTop; if (Math.abs(d) < 1) { grid.scrollTop = scrollTo; scrollTo = null } else grid.scrollTop += Math.sign(d) * Math.max(1, Math.abs(d) * Math.min(1, dt * 15)) }
  if (!lst && view !== viewTo) { view = viewTo; place() }
  if (S.eco && full && !nOn) setTimeout(() => requestAnimationFrame(loop), 300); else requestAnimationFrame(loop)
}
let minute = 0; function tick() {
  const n = Date.now(); $('#clock').textContent = hm(n); if (full && S.fsclock) $('#corner time').textContent = hm(n); if (full) paintBar();
  if (cur?.live && !noLive(cur.it) && n >= cur.e && !tv.classList.contains('static')) { if (cur.parts > 1 || cur.ad || pTime() > pDur() - 1 || n > cur.e + 20000 + clamp(liveOff() - pTime(), 0, 240) * 1000) setCur(cur.ch, { fast: true }) }
  for (const r of remind.slice()) if (n > r.s - 45000) { remind.splice(remind.indexOf(r), 1); saveRemind(); if (byNum(r.n) && n < r.s + 10 * MIN) { toast(`Coming up on ${byNum(r.n)?.name}: ${r.t}`, ['Switch', () => { setCur(byNum(r.n), { fast: true }); if (full) { dial(0); osd(true) } }]); snd('ok') } }
  if (sleep.at) { const L = sleep.at - n; if (L < 20000) pVol(clamp(L / 20000, 0, 1)); if (L <= 0) { sleep = { at: 0, i: 0 }; pPause(); document.body.classList.add('asleep'); $$('[data-act=sleep]').forEach(b => b.classList.remove('on')) } }
  const m = n / MIN | 0; if (m !== minute) { minute = m; if (!full && !$('.sheet.open')) { const k = sel && grid.contains(sel) ? { c: sel.dataset.c, s: sel.dataset.s } : null, st = grid.scrollTop, atNow = viewTo < nowView(); if (atNow) view = viewTo = nowView(); build(true); grid.scrollTop = st; if (k) { rowOf(k.c); const e = $(`.${k.s ? 'seg' : 'chan'}[data-c="${k.c}"]${k.s ? `[data-s="${k.s}"]` : ''}`) || $(`.row[data-n="${k.c}"] .now`); if (e) { $('#info').dataset.k = ''; pick(e, true) } } } }
}
$('#sleepy').onclick = wake; addEventListener('keydown', e => { if (document.body.classList.contains('asleep')) { e.stopImmediatePropagation(); wake() } }, true);
function wake() { document.body.classList.remove('asleep'); pVol(1); setCur(cur.ch, { fast: true }) }
let rsT; addEventListener('resize', () => { fit(); clearTimeout(rsT); rsT = setTimeout(() => { build(true); fit() }, 120) });
new ResizeObserver(() => fit()).observe($('#slot'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur?.live && !E.on && !noLive(cur.it) && !v.paused && Math.abs(v.currentTime - liveOff()) > 30) setCur(cur.ch, { fast: true }) });


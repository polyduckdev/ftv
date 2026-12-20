/* ---------- Erinnerungen ---------- */
const sameShow = (b, r) => r.id ? keyOf(b.list[0].it) === r.id : blockTitle(b) === r.t;
function fixRemind() {                            // Nach neuer Senderliste oder anderer Sprache: Sendung wiederfinden
  const now = Date.now(), o = []; for (const r of remind) {
    const c = byNum(r.n); if (!c || r.s < now - 10 * MIN) continue; let b = blockAt(c, r.s + 1); if (b.s !== r.s || !sameShow(b, r)) b = blocks(c, now, now + 3 * 864e5).find(x => x.s > now && sameShow(x, r)); if (b) o.push({ n: r.n, s: b.s, t: blockTitle(b), id: keyOf(b.list[0].it) })
  } remind = o; const q = syOff; syOff = true; try { saveRemind() } finally { syOff = q }   // kein eigener Änderungszeitpunkt für den Abgleich
}
function saveRemind() { remind.sort((a, b) => a.s - b.s); store.set('remind', remind); try { window.MTV?.reminders?.(JSON.stringify(remind.slice(0, 40).map(r => ({ n: r.n, s: r.s, t: r.t, c: byNum(r.n)?.name || '' })))) } catch { } }
function setRemind(c, b) {
  const i = remind.findIndex(r => r.n === c.num && r.s === b.s); if (i >= 0) remind.splice(i, 1); else { remind.push({ n: c.num, s: b.s, t: blockTitle(b), id: keyOf(b.list[0].it) }); if (!isTV) window.MTV?.askNotify?.() } saveRemind(); snd('ok'); buzz(10);
  toast(i >= 0 ? 'Reminder removed.' : `You’ll get a reminder at ${hm(b.s)}.`); $(`.seg[data-c="${c.num}"][data-s="${b.s}"]`)?.classList.toggle('mem', i < 0); return i < 0
}
let laterC = null;
function openLater(c) { laterC = c; paintLater(); sheet('later') }
const day = t => { const a = new Date(t).toDateString(); return a === new Date().toDateString() ? '' : a === new Date(Date.now() + 864e5).toDateString() ? 'Tomorrow ' : new Date(t).toLocaleDateString('en-GB', { weekday: 'short' }) + ' ' };
function paintLater() {
  const c = laterC, now = Date.now(), B = blocks(c, now, now + 24 * 36e5).filter(b => b.s > now).slice(0, 24), row = (c, b, t, on) => `<div class="hit"><span><b>${esc(t)}</b><small>${day(b.s)}${hm(b.s)}${c !== laterC ? ', ' + esc(c.name) : ', ' + dur(b.e - b.s)}</small></span><button class="btn f bell${on ? ' on' : ''}" data-rem="${c.num}:${b.s}" aria-pressed="${on}" aria-label="Remind me: ${esc(t)}">${ico('bell')}</button></div>`;
  $('#later h2').textContent = c.name; $('#laterMine').innerHTML = remind.length ? '<h3>Your reminders</h3>' + remind.map(r => { const x = byNum(r.n); return x ? row(x, blockAt(x, r.s + 1), r.t, true) : '' }).join('') : '';
  $('#laterList').innerHTML = '<h3>Coming up</h3>' + B.map(b => row(c, b, blockTitle(b), remind.some(r => r.n === c.num && r.s === b.s))).join('')
}
$('#later').addEventListener('click', e => { const b = e.target.closest('[data-rem]'); if (!b) return; const [n, s] = b.dataset.rem.split(':').map(Number), c = byNum(n); if (!c) return; setRemind(c, blockAt(c, s + 1)); const st = $('#later').scrollTop; paintLater(); $('#later').scrollTop = st; pick($(`[data-rem="${n}:${s}"]`) || $('#later .f'), true) });
window.nativeOpen = n => { const c = byNum(+n); if (c) { sheet(null); setCur(c, { fast: true }); setFull(true) } };

/* ---------- Übertragen: Favoriten, eigene Sender und Erinnerungen auf ein anderes Gerät ----------
   Der Empfänger zeigt einen Code. Der Inhalt ist Ende-zu-Ende verschlüsselt (ECDH + AES-GCM), der Code fließt in den Schlüssel ein. */
const PAL = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b64 = a => { let s = ''; for (const x of new Uint8Array(a)) s += String.fromCharCode(x); return btoa(s) }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pHash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc8(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const pKeys = () => crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
async function pKey(priv, pub, code) {
  const P = await crypto.subtle.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, false, []), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: P }, priv, 256), k = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc8(code), info: enc8('mtv-move') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
const pipe = async (a, T) => new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(T)).arrayBuffer());
let PR = null; const pBase = async code => 'mtv-7f3c9ae41d/p/' + (await pHash('move' + code)).slice(0, 28);
function pStop() { if (!PR) return; clearInterval(PR.t); clearTimeout(PR.end); TOP.delete(PR.a); TOP.delete(PR.b); LINKS.forEach(rxSub); PR = null; rxNeed = false; rxSet() }
const pSay = t => { $('#mMsg').textContent = t };
const myData = () => ({ v: 1, favs: [...favs], own: OWN, remind, sites: SITES });
async function moveReceive() {
  pStop(); const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), x => PAL[x % PAL.length]).join(''), me = PR = { code }; rxNeed = true; rxSet(); $('#mCode').textContent = code.slice(0, 3) + ' ' + code.slice(3); $('#mShow').hidden = false; $('#mSend').hidden = true; pSay('Waiting for the other device…');
  const K = await pKeys(), pub = b64(await crypto.subtle.exportKey('raw', K.publicKey)), base = await pBase(code); if (PR !== me) return; me.a = base + '/a'; me.b = base + '/b'; let parts = [], id = '', busy = false;
  TOP.set(me.a, async m => {
    const q = /^D\|(\w{1,12})\|(\d+)\|(\d+)\|([A-Za-z0-9+/=]{80,100})\|([A-Za-z0-9+/=]+)$/.exec(m); if (!q || busy || PR !== me) return; const [, i, k, n, pk, d] = q; if (+n > 400 || +k >= +n) return; if (i !== id) { id = i; parts = [] } parts[+k] = d; const have = parts.filter(Boolean).length; pSay(`Receiving… ${Math.round(have / n * 100)} %`); if (have < +n) return; busy = true;
    try { const all = un64(parts.join('')), key = await pKey(K.privateKey, un64(pk), code), raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12)), o = JSON.parse(new TextDecoder().decode(await pipe(raw, new DecompressionStream('gzip')))); mPub(me.b, 'OK'); setTimeout(() => mPub(me.b, 'OK'), 900); const c = clean(o); setTimeout(() => { if (PR === me) pStop() }, 2500); moveAsk(c) } catch (e) { busy = false; id = ''; pSay('That didn’t arrive in one piece. Trying again…') }
  }); LINKS.forEach(rxSub);
  me.t = setInterval(() => { if (!mPub(me.b, 'K|' + pub)) pSay('Connecting…'); else if (!parts.length) pSay('Waiting for the other device…') }, 2000); me.end = setTimeout(() => { if (PR === me) { pStop(); pSay('The code has expired. Start again for a new one.'); $('#mShow').hidden = true } }, 6e5)
}
async function moveSend() {
  const code = $('#mIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/0/g, 'Q').replace(/[IL1]/g, 'J'); if (code.length !== 6 || [...code].some(c => !PAL.includes(c))) return pSay('The code has 6 letters and numbers. Check it on the other device.');
  pStop(); const me = PR = { code }; rxNeed = true; rxSet(); pSay('Looking for the other device…'); const base = await pBase(code); if (PR !== me) return; me.a = base + '/a'; me.b = base + '/b'; let sent = false;
  TOP.set(me.b, async m => {
    if (PR !== me) return; if (m === 'OK') { pStop(); snd('ok'); buzz(20); return pSay('Done. Confirm it on the other device.') } const q = /^K\|([A-Za-z0-9+/=]{80,100})$/.exec(m); if (!q || sent) return; sent = true; pSay('Sending…');
    try {
      const K = await pKeys(), pub = b64(await crypto.subtle.exportKey('raw', K.publicKey)), key = await pKey(K.privateKey, un64(q[1]), code), iv = crypto.getRandomValues(new Uint8Array(12)), z = await pipe(enc8(JSON.stringify(myData())), new CompressionStream('gzip')), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, z)), all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
      const s = b64(all), P = s.match(/.{1,6000}/g); if (P.length > 400) { pStop(); return pSay('That’s too much for one transfer. Remove a few videos from your channels first.') } const id = Math.random().toString(36).slice(2, 10);
      for (let i = 0; i < P.length && PR === me; i++) { mPub(me.a, `D|${id}|${i}|${P.length}|${pub}|${P[i]}`); if (i % 8 === 7) await new Promise(r => setTimeout(r, 120)) } setTimeout(() => { if (PR === me) sent = false }, 5000)
    } catch { sent = false }
  }); LINKS.forEach(rxSub); me.end = setTimeout(() => { if (PR === me) { pStop(); pSay('No answer. Check the code and that both devices are online.') } }, 45000)
}
/* Alles, was von außen kommt, wird Feld für Feld geprüft */
const sUrl = u => typeof u === 'string' && u.length < 1500 && /^https?:\/\/[^\s"'<>]+$/i.test(u), sTxt = (t, n) => String(t ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const cleanItem = x => x && sUrl(x.u) && KIND[x.k] && (x.x == null || /^[\w=?&.%-]{0,90}$/.test(x.x)) ? { u: x.u, k: x.k, x: x.x, t: sTxt(x.t, 200) || 'Video', d: clamp(+x.d || 600, 5, 864e3), y: +x.y || 0 } : null;
function clean(o) {
  const A = x => Array.isArray(x) ? x : []; return {
    favs: A(o?.favs).filter(n => Number.isInteger(n) && n > 0 && n < 1000).slice(0, 400), own: A(o?.own).slice(0, 60).map(c => ({ num: c?.num, name: sTxt(c?.name, 32) || 'My channel', hue: clamp(+c?.hue || 0, 0, 359), mix: !!c?.mix, ...(/^[\w-]{10,60}$/.test(c?.yt || '') ? { yt: c.yt, at: 0 } : {}), items: A(c?.items).slice(0, 500).map(cleanItem).filter(Boolean) })).filter(c => Number.isInteger(c.num) && c.num >= 900 && c.num < 1000 && c.items.length),
    remind: A(o?.remind).filter(r => Number.isInteger(r?.n) && Number.isFinite(r.s) && r.s > Date.now()).slice(0, 40).map(r => ({ n: r.n, s: r.s, t: sTxt(r.t, 200), id: sTxt(r.id, 400) })), sites: A(o?.sites).slice(0, 30).map(s => ({ u: s?.u, name: sTxt(s?.name, 60), at: +s?.at || 0, items: A(s?.items).slice(0, 300).map(cleanItem).filter(Boolean) })).filter(s => sUrl(s.u))
  }
}
let moveD = null;
function moveAsk(d) {
  moveD = d; const n = (k, a, b) => `${k} ${k === 1 ? a : b}`; $('#mShow').hidden = true; $('#mGot').hidden = false; $('#mGot p').textContent = `Received ${n(d.favs.length, 'favorite', 'favorites')}, ${n(d.own.length, 'own channel', 'own channels')} and ${n(d.remind.length, 'reminder', 'reminders')}. They’ll be added to what’s already here.`; pSay(''); snd('ok'); pick($('#mAdd'), true)
}
function moveAdd() {
  const d = moveD; if (!d) return; moveD = null; const map = {};
  for (const c of d.own) { const same = OWN.find(o => c.yt ? o.yt === c.yt : o.name === c.name), old = c.num; if (same) c.num = same.num; else { let n = 900; while (OWN.some(o => o.num === n)) n++; c.num = n } map[old] = c.num; OWN = OWN.filter(o => o.num !== c.num).concat(c) }
  store.set('own', OWN); for (const n of d.favs) favs.add(map[n] ?? n); store.set('favs', [...favs]); for (const r of d.remind) { r.n = map[r.n] ?? r.n; if (!remind.some(x => x.n === r.n && x.s === r.s)) remind.push(r) }
  for (const s of d.sites) if (!SITES.some(x => x.u === s.u)) SITES.push(s); store.set('sites', SITES); const was = cur.ch.num; mountOwn(); cur.ch = byNum(was) || CH[0]; fixRemind(); chips(); build(true); $('#mGot').hidden = true; sheet(null); toast('Everything is here now.')
}
Object.assign(A, {
  later() { openLater(full ? cur.ch : byNum(+acts.dataset.c) || cur.ch) }, move() { pStop(); moveD = null; $('#mShow').hidden = $('#mGot').hidden = true; $('#mSend').hidden = false; $('#mIn').value = ''; pSay(''); sheet(null); sheet('move') },
  mrecv() { snd('ok'); moveReceive() }, msend() { moveSend() }, madd() { moveAdd() }, mno() { moveD = null; $('#mGot').hidden = true; $('#mSend').hidden = false; snd('back') }, about() { sheet(null); sheet('about') }
});
$('#mIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); moveSend() } });

/* ---------- Webseiten durchsuchen: Link einfügen, Videos der Seite finden ---------- */
let SITES = store.get('sites', []); const isUrl = t => /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(t.trim());
const page = async u => { if (APP) { const r = await fetch('/page?u=' + encodeURIComponent(u)); if (!r.ok) throw 0; return r.text() } const c = new AbortController(), h = setTimeout(() => c.abort(), 12000); try { const r = await fetch(u, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw 0; return (await r.text()).slice(0, 4e6) } finally { clearTimeout(h) } };
const VEXT = /\.(mp4|m4v|webm|ogv|m3u8)(?=$|[?#])/i;
function scan(html, base0) {                      // Videos und Unterseiten aus einer fremden Seite lesen (wird nie ausgeführt)
  const D = new DOMParser().parseFromString(html, 'text/html'), V = new Map(), L = new Map(), abs = u => { try { const x = new URL(u, base0); return /^https?:$/.test(x.protocol) ? x.href : null } catch { return null } }, T = sTxt((D.querySelector('meta[property="og:title"]')?.content || D.title || '').trim(), 160);
  const add = (u, t) => { u = u && abs(u); if (u && sUrl(u) && !V.has(u)) V.set(u, sTxt((t || '').replace(/\s+/g, ' ').trim(), 160)) };
  D.querySelectorAll('video[src],video source[src],audio source[src]').forEach(e => VEXT.test(e.getAttribute('src') || '') && add(e.getAttribute('src'), e.closest('video')?.title || T)); D.querySelectorAll('meta[property^="og:video"],meta[name="twitter:player:stream"]').forEach(e => VEXT.test(e.content || '') && add(e.content, T));
  D.querySelectorAll('iframe[src],iframe[data-src]').forEach(e => { const u = abs(e.getAttribute('src') || e.dataset.src); if (u && /youtube(-nocookie)?\.com\/embed\/[\w-]{11}|player\.vimeo\.com\/video\/\d+|dailymotion\.com\/embed\/video|archive\.org\/embed\//.test(u)) add(u.replace('youtube-nocookie', 'youtube').replace('player.vimeo.com/video', 'vimeo.com').replace('/embed/video', '/video'), e.title || T) });
  D.querySelectorAll('a[href]').forEach(e => { const u = abs(e.getAttribute('href')); if (!u) return; const t = (e.textContent || e.title || '').trim(); if (VEXT.test(u) || /youtube\.com\/watch\?v=|youtu\.be\/[\w-]{11}|vimeo\.com\/\d{6,}|archive\.org\/details\//.test(u)) add(u, t); else if (new URL(u).host === new URL(base0).host && !/\.(jpe?g|png|gif|pdf|zip|css|js|xml|svg|mp3)($|\?)|#|login|signup|privacy|impressum|datenschutz|cookie/i.test(u) && u.split('#')[0] !== base0.split('#')[0]) L.set(u.split('#')[0], t) });
  for (const m of html.matchAll(/https?:[\\/]+[^\s"'<>()]+?\.(?:mp4|webm|m3u8)(?:\?[^\s"'<>()]*)?/gi)) add(m[0].replace(/\\\//g, '/'), T); return { T, V, L }
}
const asItem = (u, t) => { const y = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/); return y ? { u: 'https://www.youtube.com/watch?v=' + y[1], k: 'yt', x: y[1], t: t || 'YouTube video', d: 1800 } : VEXT.test(u) ? { u, k: /m3u8/i.test(u) ? 'hls' : 'file', t: t && !/^(download|mp4|webm|video|play|watch)\b.{0,12}$/i.test(t) ? t : base(u), d: 1800 } : null };
let webL = [], webRun = 0, webSite = null;
async function webSearch(raw) {
  const run = ++webRun, B = $('#web'); let s = raw.trim(); if (!/^https?:/i.test(s)) s = 'https://' + s; B.hidden = false; $('#webT').textContent = new URL(s).host.replace(/^www\./, ''); $('#webSave').hidden = $('#webAll').hidden = true; const say = t => { if (run === webRun) $('#webList').innerHTML = `<p class="empty">${esc(t)}</p>` }; say('Looking for videos…'); let got = [], name = '', first = '';
  try { got = await resolve(s, true); name = got.length === 1 ? got[0].t : $('#webT').textContent } catch (e) { first = typeof e === 'string' ? e : '' } if (run !== webRun) return;
  if (!got.length) try {
    const P = scan(await page(s), s); if (run !== webRun) return; name = P.T; const V = new Map(P.V), Q = [...P.L.keys()].filter(u => !V.size || /video|watch|film|movie|episode|folge|clip|tape|vhs/i.test(u)).slice(0, APP ? 30 : 10); let done = 0;
    if (V.size < 40 && Q.length) await Promise.all(Array.from({ length: 4 }, async () => { while (Q.length && V.size < 300 && run === webRun) { const u = Q.shift(); try { const p = scan(await page(u), u); for (const [a, t] of p.V) if (!V.has(a)) V.set(a, t || p.T) } catch { } done++; say(`Looking for videos… ${done} pages read, ${V.size} found`) } }));
    for (const [u, t] of V) { const i = asItem(u, t); if (i) got.push(i); else if (got.length < 120) try { got.push(...(await resolve(u, true)).slice(0, 20)) } catch { } if (run !== webRun) return }
  } catch { if (!first || /No direct video/.test(first)) first = APP ? 'That page doesn’t answer.' : 'This website doesn’t let a browser read it. It works in the FTV app.' }
  if (!got.length && run === webRun) try { got = await resolve(s) } catch { }
  if (run !== webRun) return; const U = new Set(); webL = got.map(cleanItem).filter(x => x && !U.has(x.u) && U.add(x.u)).slice(0, 300); webSite = { u: s, name: sTxt(name || $('#webT').textContent, 60), at: Date.now(), items: webL };
  if (!webL.length) return say(first || 'No playable video found on that page.'); $('#webSave').hidden = SITES.some(x => x.u === s); $('#webAll').hidden = webL.length < 2; $('#webN').textContent = `${webL.length} ${webL.length === 1 ? 'video' : 'videos'}`; paintWeb(webL, '#webList', 'w')
}
const paintWeb = (L, q, k) => { $(q).innerHTML = L.slice(0, 80).map((x, i) => `<div class="iaRow"><button class="hit f" data-${k}="${i}"><span><b>${esc(x.t)}</b><small>${KIND[x.k]}, ${esc((() => { try { return new URL(x.u).host.replace(/^www\./, '') } catch { return '' } })())}</small></span></button><button class="btn f" data-${k}add="${i}" aria-label="Add to my channel: ${esc(x.t)}">${ico('plus')}</button></div>`).join('') };
let siteL = [];
function siteHits(q) {                            // gespeicherte Webseiten mitdurchsuchen
  const w = norm(q).split(/\s+/).filter(Boolean); siteL = w.length && !isUrl(q) ? SITES.flatMap(s => s.items.map(x => ({ ...x, s: s.name }))).filter(x => w.every(y => norm(x.t + ' ' + x.s).includes(y))).slice(0, 30) : []; $('#sites').hidden = !siteL.length && !(SITES.length && !w.length); if (siteL.length) return paintWeb(siteL, '#siteList', 's');
  $('#siteList').innerHTML = SITES.length && !w.length ? SITES.map((s, i) => `<div class="iaRow"><button class="hit f" data-open="${i}"><span><b>${esc(s.name)}</b><small>${s.items.length} videos, ${esc(new URL(s.u).host)}</small></span></button><button class="btn f" data-del="${i}" aria-label="Forget ${esc(s.name)}">${ico('close')}</button></div>`).join('') : ''
}
const webAdd = (L, name) => { sheet(null); openOwn(); $('#oName').value = sTxt(name, 32); for (const x of L) if (!W.items.some(y => y.u === x.u)) W.items.push({ ...x }); $('#oMsg').textContent = `${L.length} ${L.length === 1 ? 'video' : 'videos'} added. Save when you’re done.`; paintOwn() };
$('#search').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.w) webPlay(webL[+d.w]); else if (d.wadd) webAdd([webL[+d.wadd]], ''); else if (d.s) webPlay(siteL[+d.s]); else if (d.sadd) webAdd([siteL[+d.sadd]], ''); else if (b.id === 'webAll') webAdd(webL, webSite.name);
  else if (b.id === 'webSave') { SITES = SITES.filter(x => x.u !== webSite.u).concat(webSite).slice(-30); store.set('sites', SITES); b.hidden = true; snd('ok'); toast('Saved. Search now looks through this website too.') } else if (d.open) { const s = SITES[+d.open]; $('#q').value = s.u; webSite = s; webL = s.items; webRun++; $('#web').hidden = false; $('#webT').textContent = s.name; $('#webN').textContent = s.items.length + ' videos'; $('#webSave').hidden = true; $('#webAll').hidden = false; paintWeb(webL, '#webList', 'w'); $('#sites').hidden = true } else if (d.del) { SITES.splice(+d.del, 1); store.set('sites', SITES); siteHits(''); snd('back') }
});
function webPlay(x) { sheet(null); setCur(cur.ch, { item: { id: 'own', own: -1, f: x.u, u: x.u, k: x.k, x: x.x, t: x.t, d: (x.d || 1800) * 1000, a: 1, y: 0 }, fast: true }); setFull(true); toast('Press Live to go back to the channel.') }

/* ---------- Senderliste online aktualisieren ---------- */
const FEED = ['https://polyduckdev.github.io/ftv/', 'https://raw.githubusercontent.com/polyduckdev/ftv/main/docs/'];
function listOK(o) { try { return o && Number.isInteger(o.v) && o.v > 20261201 && Array.isArray(o.ch) && o.ch.length > 60 && o.ch.every(c => Number.isInteger(c[0]) && c[0] < 900 && /^\w+$/.test(c[1]) && typeof c[2] === 'string' && Number.isFinite(c[5])) && Object.values(o.lib).length > 60 && Object.values(o.lib).every(l => Array.isArray(l) && l.every(x => typeof x[0] === 'string' && typeof x[1] === 'string' && x[2] > 0 && typeof x[3] === 'string')) && Object.values(o.pix || {}).every(p => /^[A-Za-z0-9+/=]+$/.test(p)) } catch { return false } }
async function listSync(say) {
  if (!APP && /^http/.test(location.protocol)) return say && toast('This website always has the newest program.'); for (const f of FEED) try {
    const v = await jget(f + 'version.json?' + (Date.now() / 36e5 | 0)); if (!(v.v > LISTV)) { say && toast('Your program is up to date.'); return } const o = await jget(f + 'list.json?' + v.v, 60000); if (!listOK(o)) throw 0; localStorage.setItem('millenial.list', JSON.stringify(o)); log('list', `new program ${o.v} loaded`); toast('A new program is ready.', ['Use it now', () => location.reload()]); return
  } catch { } say && toast('The update server isn’t answering. Try again later.')
}
Object.assign(A, { update() { snd('ok'); listSync(true) } }); setTimeout(listSync, 20000);

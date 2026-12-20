/* ---------- Eigene Sender: Links werden zu Programm ---------- */
const E = { on: false, k: '', f: null, t: 0, d: 0, paused: false, at: 0, ok: false };   // eingebettete Player
const isEmb = it => it && /^(yt|ytl|vm|dm|tw|twl|gd)$/.test(it.k || '');
const pTime = () => E.on ? (E.paused || !E.ok || E.k === 'yt' || E.k === 'vm' ? E.t : E.t + (Date.now() - E.at) / 1000) : v.currentTime;
const pDur = () => E.on ? E.d || cur.it.d / 1000 : v.duration, pPaused = () => E.on ? E.paused : v.paused;
const ytCmd = (f, ...a) => E.f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: f, args: a }), '*');
const vmCmd = (m, x) => E.f?.contentWindow?.postMessage(JSON.stringify({ method: m, value: x }), '*');
function pPlay() { if (!E.on) return v.play().catch(() => { }); E.paused = false; E.at = Date.now(); E.k.startsWith('yt') ? ytCmd('playVideo') : E.k === 'vm' && vmCmd('play') }
function pPause() { if (!E.on) return v.pause(); E.t = pTime(); E.paused = true; E.k.startsWith('yt') ? ytCmd('pauseVideo') : E.k === 'vm' && vmCmd('pause') }
function pSeek(t) { if (!E.on) return void (v.currentTime = t); E.t = t; E.at = Date.now(); E.k.startsWith('yt') ? ytCmd('seekTo', t, true) : E.k === 'vm' ? vmCmd('setCurrentTime', t) : embed(cur.it, t) }
function pMute(m) { v.muted = m; if (E.on) E.k.startsWith('yt') ? ytCmd(m ? 'mute' : 'unMute') : E.k === 'vm' && vmCmd('setVolume', m ? 0 : 1) }
function pVol(x) { v.volume = x; if (E.on) E.k.startsWith('yt') ? ytCmd('setVolume', x * 100) : E.k === 'vm' && vmCmd('setVolume', x) }
function unembed() { E.on = false; E.ok = false; E.f?.remove(); E.f = null; document.body.classList.remove('embed') }
function embed(it, start) {
  unembed(); thru(it.k === 'gd' ? 1e9 : 0); const m = muted || !unlocked ? 1 : 0, s = Math.floor(start || 0), host = location.hostname, org = /^http/.test(location.protocol) ? '&origin=' + encodeURIComponent(location.origin) : '';
  const U = {
    yt: () => `https://www.youtube-nocookie.com/embed/${it.x}?autoplay=1&playsinline=1&rel=0&controls=0&iv_load_policy=3&disablekb=1&fs=0&modestbranding=1&enablejsapi=1&start=${s}&mute=${m}${org}`,
    ytl: () => `https://www.youtube-nocookie.com/embed/videoseries?list=${it.x}&index=${(Date.now() / 36e5 | 0) % 40}&autoplay=1&playsinline=1&rel=0&controls=0&iv_load_policy=3&disablekb=1&fs=0&modestbranding=1&enablejsapi=1&mute=${m}${org}`,
    vm: () => `https://player.vimeo.com/video/${it.x}?autoplay=1&muted=${m}&title=0&byline=0#t=${s}s`,
    dm: () => `https://geo.dailymotion.com/player.html?video=${it.x}&startTime=${s}&mute=${!!m}`,
    tw: () => `https://player.twitch.tv/?${it.x}&parent=${host}&autoplay=true&muted=${!!m}&time=${s}s`,
    twl: () => `https://player.twitch.tv/?${it.x}&parent=${host}&autoplay=true&muted=${!!m}`,
    gd: () => `https://drive.google.com/file/d/${it.x}/preview`
  };
  const f = document.createElement('iframe'); f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = it.t; f.src = U[it.k]();
  Object.assign(E, { on: true, k: it.k, f, t: start || 0, d: 0, paused: false, at: Date.now(), ok: false }); v.pause(); $('.screen').insertBefore(f, nc); warmSoon(4000); document.body.classList.add('embed');
  const me = cur; let n = 0; f.onload = () => {
    if (it.k.startsWith('yt')) { const h = setInterval(() => { if (E.f !== f || E.ok || n++ > 30) return clearInterval(h); f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*') }, 300) }
    else if (it.k !== 'vm') setTimeout(() => E.f === f && started(), 1500)
  };
  setTimeout(() => { if (cur === me && E.f === f && !E.ok) started() }, 7000);
}
function started() { if (E.ok) return; E.ok = true; embRow.n = 0; E.at = Date.now(); clearTimeout(dogT); fails = 0; $('#note').hidden = true; noise(false); paintSound(); paintNow(); if (E.k.startsWith('yt')) ytCmd('unloadModule', 'captions') }
addEventListener('message', e => {
  if (!E.on || e.source !== E.f?.contentWindow) return; let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d) } catch { return }
  if (E.k.startsWith('yt')) {
    if (d.event === 'onError' || d.info?.videoData?.errorCode || d.info?.playerError) { window.ytErr = d.info; return embFail(d.info === 100 ? 'That video is gone.' : 'YouTube blocks that video here. Trying the next one.') }
    const i = d.info; if (!i || typeof i !== 'object') return; if (i.duration) { E.d = i.duration; learn(i.duration) } if (i.currentTime != null) E.t = i.currentTime;
    if (i.playerState === 1) { E.paused = false; started() } if (i.playerState === 2) E.paused = true; if (i.playerState === 0 && E.ok && E.k === 'yt') ended()
  } else if (E.k === 'vm') {
    if (d.event === 'ready') ['timeupdate', 'ended', 'play', 'pause', 'error'].forEach(x => vmCmd('addEventListener', x));
    if (d.event === 'error') return embFail('Vimeo doesn’t allow that video here.'); if (d.event === 'timeupdate') { E.t = d.data.seconds; E.d = d.data.duration; learn(E.d); started() } if (d.event === 'pause') E.paused = true; if (d.event === 'play') E.paused = false; if (d.event === 'ended') ended()
  }
});
let embRow = { n: 0, c: 0 };
function embFail(t) {                             // gesperrte Videos überspringen, aber nicht endlos
  const it = cur.it, c = cur.ch; embRow = embRow.c === c.num ? { n: embRow.n + 1, c: c.num } : { n: 1, c: c.num }; broken[keyOf(it)] = Date.now(); store.set('broken', broken);
  if (embRow.n >= 4 || c.items.every(x => broken[keyOf(x)])) { noise(true); unembed(); embRow.n = 0; for (const x of c.items) delete broken[keyOf(x)]; store.set('broken', broken); clearTimeout(dogT); return note('This channel is blocked here.', 'The provider doesn’t release these videos in your country or outside its own site.', true) }
  if (embRow.n === 1) toast(t); setCur(c, { fast: true })
}
/* Klickt man in einen fremden Player, holen wir die Tasten kurz danach zurück */
addEventListener('blur', () => setTimeout(() => { if (E.on && document.activeElement === E.f) { E.f.blur(); window.focus() } }, 1500));
function learn(sec) { const it = cur?.it; if (!it?.own || !isFinite(sec) || sec < 2 || Math.abs(it.d / 1000 - sec) < 4) return; it.d = sec * 1000; const o = OWN.find(o => o.num === it.own), q = o?.items.find(x => x.u === it.u); if (q) { q.d = Math.round(sec); store.set('own', OWN) } }

let OWN = store.get('own', []);
const STAR = '<path d="M16 3l3.900 8.300 9.100 1.100-6.700 6.300 1.800 9L16 23.200 7.900 27.700l1.800-9L3 12.400l9.100-1.100z" fill="#ffd447"/><path d="M13.500 12l6.500 4-6.500 4z" fill="#ef4b3f"/>';
function mountOwn() {
  for (let i = CH.length - 1; i >= 0; i--)if (CH[i].group === 'own') CH.splice(i, 1);
  for (const o of OWN) { if (!o.items.length) continue; let a = o.items.map(x => ({ id: 'own', lg: 'own', f: x.u, u: x.u, k: x.k, x: x.x, t: x.t, d: Math.max(5, x.d || 600) * 1000, y: x.y || 0, a: 1, own: o.num })); const q = { num: o.num, key: 'own' + o.num, name: o.name, desc: `Your own channel with ${o.items.length} ${o.items.length === 1 ? 'video' : 'videos'}.`, group: 'own', hue: o.hue, icon: STAR, items: a, seq: !o.mix, lg: 'en' }; prep(q); CH.push(q) }
  CH.sort((a, b) => a.num - b.num); CH.forEach((c, i) => c.i = i); INDEX = null
}
const base = u => { try { return decodeURIComponent(new URL(u).pathname.split('/').pop()).replace(/\.\w{2,5}$/, '').replace(/[_+]|(?<=\w)\.(?=\w)/g, ' ').trim() } catch { return u } };
const jget = async (u, ms = 12000) => { const c = new AbortController(), h = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal, referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; return await r.json() } finally { clearTimeout(h) } };
let hlsP; const hlsLib = () => hlsP ||= new Promise((ok, no) => { if (window.Hls) return ok(Hls); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js'; s.onload = () => ok(window.Hls); s.onerror = no; document.head.append(s) });
function probe(u, ms = 15000) { return new Promise((ok, no) => { const x = document.createElement('video'); x.preload = 'metadata'; x.muted = true; const end = (f, a) => { clearTimeout(h); x.onerror = x.onloadedmetadata = null; x.removeAttribute('src'); x.load(); f(a) }, h = setTimeout(() => end(no), ms); x.onloadedmetadata = () => end(ok, x.duration); x.onerror = () => end(no); x.src = u }) }
/* YouTube-Listen: die App fragt YouTube ohne Anmeldung, deshalb klappt das mit öffentlichen und nicht gelisteten Playlists */
const ytApi = (ep, q) => jget(`/yt/${ep}?q=${encodeURIComponent(JSON.stringify(q))}`, 25000);
const walk = (o, f) => { if (o && typeof o === 'object') { f(o); for (const k in o) walk(o[k], f) } };
const runs = t => t?.simpleText || t?.content || (t?.runs || []).map(r => r.text).join('') || '', secs = l => String(l).split(':').reduce((a, b) => a * 60 + +b, 0);
function ytParse(d) {
  const o = { v: [], p: [], title: '', next: null };
  walk(d, x => {
    const a = x.playlistVideoRenderer, b = x.lockupViewModel; if (a?.videoId && a.isPlayable !== false) o.v.push({ x: a.videoId, t: runs(a.title), d: +a.lengthSeconds || 600 });
    if (b?.contentId) { const t = runs(b.metadata?.lockupMetadataViewModel?.title); let n = ''; walk(b.contentImage, y => { if (y.thumbnailBadgeViewModel?.text) n ||= y.thumbnailBadgeViewModel.text }); if (/PLAYLIST|PODCAST/.test(b.contentType || '') || /^(PL|OL|FL)/.test(b.contentId)) o.p.push({ id: b.contentId, t, n }); else if (/^\d+(:\d\d)+$/.test(n)) o.v.push({ x: b.contentId, t, d: secs(n) }) }
    if (x.playlistMetadataRenderer?.title) o.title = x.playlistMetadataRenderer.title; if (x.channelMetadataRenderer?.title) o.title = x.channelMetadataRenderer.title;
    const k = x.continuationItemRenderer; if (k) walk(k, y => { if (y.continuationCommand?.token) o.next = y.continuationCommand.token })
  }); return o
}
async function ytList(id) {                       // alle Videos einer Playlist, höchstens 500
  const r = ytParse(await ytApi('browse', { browseId: 'VL' + id })); let n = r.next;
  for (let i = 0; n && i < 4; i++) try { const m = ytParse(await ytApi('browse', { continuation: n })); r.v.push(...m.v); n = m.v.length ? m.next : null } catch { break }
  if (!r.v.length) throw 'That playlist is empty or private. Set it to unlisted or public on YouTube.'; const S = new Set(); r.v = r.v.filter(v => !S.has(v.x) && S.add(v.x)); return r
}
const ytItems = (r, id) => r.v.map(v => ({ u: 'https://www.youtube.com/watch?v=' + v.x, k: 'yt', x: v.x, t: v.t, d: v.d }));
async function ytChannel(name) {                  // @Name oder Kanal-Link -> Kanal-ID
  const u = /^https?:/.test(name) ? name : 'https://www.youtube.com/' + (/^@/.test(name) ? name : '@' + name); let id = (u.match(/\/channel\/(UC[\w-]{22})/) || [])[1];
  if (!id) walk(await ytApi('resolve', { url: u.split('?')[0].replace(/\/(playlists|videos|featured|streams)\/?$/, '') }), x => { if (/^UC/.test(x.browseEndpoint?.browseId || '')) id ||= x.browseEndpoint.browseId }); if (!id) throw 'YouTube doesn’t know that name. Check the spelling, with the @.'; return id
}
async function ytAir(id, name) {                  // Playlist wird sofort ein Sender
  const r = await ytList(id); let o = OWN.find(x => x.yt === id); if (!o) { let n = 900; while (OWN.some(x => x.num === n)) n++; o = { num: n, hue: Math.random() * 360 | 0, mix: false, yt: id }; OWN.push(o) }
  o.name = name || r.title || 'YouTube playlist'; o.items = ytItems(r, id); o.at = Date.now(); syOff = true; try { store.set('own', OWN) } finally { syOff = false } afterOwn(o.num); toast(`${o.name} is on air at number ${o.num}.`); return o
}
async function ytSync() {                         // einmal am Tag neue Videos nachladen
  if (!APP) return; for (const o of OWN) if (o.yt && Date.now() - (o.at || 0) > 864e5) try { const r = await ytList(o.yt); o.items = ytItems(r, o.yt); o.at = Date.now(); store.set('own', OWN); if (cur.ch.num !== o.num) { const was = cur.ch.num; mountOwn(); cur.ch = byNum(was) || cur.ch } } catch { }
}
async function ytFind() {
  const n = $('#ytName').value.trim(), L = $('#ytList'), b = $('#ytGo'); if (!n) return; b.disabled = true; L.innerHTML = '<p class="fine">Looking on YouTube…</p>';
  try {
    const li = (n.match(/[?&]list=([\w-]+)/) || [])[1]; if (li) { await ytAir(li); return }
    const id = await ytChannel(n), r = ytParse(await ytApi('browse', { browseId: id, params: 'EglwbGF5bGlzdHPyBgQKAkIA' })); store.set('ytname', n); const S = new Set(), P = [{ id: 'UU' + id.slice(2), t: `All uploads${r.title ? ' from ' + r.title : ''}`, n: '' }, ...r.p.filter(x => !S.has(x.id) && S.add(x.id))];
    L.innerHTML = P.map(x => `<div class="hit"><span><b>${esc(x.t)}</b><small>${esc(x.n || 'Newest videos')}</small></span><button class="btn f" data-yt="${esc(x.id)}" aria-label="Add as channel: ${esc(x.t)}">${ico(OWN.some(o => o.yt === x.id) ? 'live' : 'plus')}</button></div>`).join('') + (P.length < 2 ? '<p class="fine">No public playlists here. Private ones stay hidden, so set them to public, or share an unlisted playlist to FTV.</p>' : '')
  } catch (e) { L.innerHTML = `<p class="fine">${esc(typeof e === 'string' ? e : 'YouTube isn’t answering. Try again in a moment.')}</p>` } finally { b.disabled = false }
}
window.nativeShare = async t => {                 // „Teilen“ aus YouTube oder dem Browser
  const u = (String(t).match(/https?:\/\/\S+/) || [])[0]; if (!u) return; toast('Got your link. One moment…');
  try { const li = (u.match(/[?&]list=([\w-]+)/) || [])[1]; if (li && !/^RD/.test(li) && /youtu/.test(u)) return void await ytAir(li); if (/youtube\.com\/(@|channel\/|c\/|user\/)/.test(u)) return void await ytAir('UU' + (await ytChannel(u)).slice(2)) } catch (e) { return toast(typeof e === 'string' ? e : 'YouTube isn’t answering. Try again in a moment.') }
  openOwn(); $('#oLinks').value = u; addLinks()
};
async function resolve(raw, quick) {                     // ein Link -> ein oder mehrere Videos
  let s = raw.trim(); if (!/^https?:\/\//i.test(s)) s = 'https://' + s; let U; try { U = new URL(s) } catch { throw 'That isn’t a valid link.' }
  const h = U.hostname.replace(/^(www|m)\./, ''), p = U.pathname, q = U.searchParams, ext = (p.match(/\.(\w{2,5})$/) || [])[1]?.toLowerCase(); let m;
  if (!APP && location.protocol === 'https:' && U.protocol === 'http:') s = s.replace(/^http:/, 'https:');
  if (h === 'archive.org' && (m = p.match(/^\/(details|download|embed)\/([^/]+)\/?(.*)/))) {
    const d = await jget('https://archive.org/metadata/' + m[2]), want = decodeURIComponent(m[3] || ''), G = {}; const sec = l => String(l).split(':').reduce((a, b) => a * 60 + +b, 0);
    for (const f of d.files || []) if (/\.(mp4|webm|ogv)$/i.test(f.name)) { const r = f.name.replace(/(\.ia|_512kb)?\.\w+$/i, ''), b = f.size * 8 / (sec(f.length) || 1e9), g = G[r]; if (!g || (/mp4$/i.test(f.name) && (b < 5e6) && (+f.height || 0) > (+g.height || 0)) || (g.size * 8 / sec(g.length) > 5e6 && b < 5e6)) G[r] = f }
    let L = Object.values(G); if (want) L = L.filter(f => f.name.replace(/(\.ia|_512kb)?\.\w+$/i, '') === want.replace(/(\.ia|_512kb)?\.\w+$/i, '')); if (!L.length) throw 'That archive entry has no playable video.';
    const T = [].concat(d.metadata?.title || m[2])[0]; return L.slice(0, 200).map(f => ({ u: `https://archive.org/download/${m[2]}/${f.name.split('/').map(encodeURIComponent).join('/')}`, k: 'file', t: L.length > 1 ? base('https://x/' + encodeURIComponent(f.name.split('/').pop())) : T, d: Math.round(sec(f.length)) || 600 }))
  }
  if (/^(youtube\.com|youtube-nocookie\.com|music\.youtube\.com|youtu\.be)$/.test(h)) {
    const id = h === 'youtu.be' ? p.slice(1).split('/')[0] : q.get('v') || (p.match(/^\/(shorts|embed|live|v)\/([\w-]{6,})/) || [])[2], li = q.get('list');
    if (id && id !== 'videoseries' && /^[\w-]{6,}$/.test(id)) { let t = 'YouTube video'; try { t = (await jget('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), 6000)).title || t } catch { } return [{ u: 'https://www.youtube.com/watch?v=' + id, k: 'yt', x: id, t, d: 600 }] }
    if (APP && li && /^[\w-]+$/.test(li)) return ytItems(await ytList(li), li); if (APP && /^\/(@|channel\/|c\/|user\/)/.test(p)) { const c = 'UU' + (await ytChannel(s)).slice(2); return ytItems(await ytList(c), c) }
    if (li && /^[\w-]+$/.test(li)) return [{ u: 'https://www.youtube.com/playlist?list=' + li, k: 'ytl', x: li, t: 'YouTube playlist', d: 7200 }]; throw 'There’s no video in that YouTube link.'
  }
  if (/(^|\.)vimeo\.com$/.test(h) && (m = p.match(/(\d{6,})(?:\/(\w+))?/))) { let t = 'Vimeo video', d = 600; try { const o = await jget('https://vimeo.com/api/oembed.json?url=' + encodeURIComponent(s)); t = o.title || t; d = o.duration || d } catch { } return [{ u: s, k: 'vm', x: m[1] + (m[2] ? '?h=' + m[2] : ''), t, d }] }
  if (/^(dailymotion\.com|dai\.ly)$/.test(h) && (m = p.match(/(?:video\/)?([a-z0-9]{5,})$/i))) { let t = 'Dailymotion video', d = 600; try { const o = await jget(`https://api.dailymotion.com/video/${m[1]}?fields=title,duration`); t = o.title || t; d = o.duration || d } catch { } return [{ u: s, k: 'dm', x: m[1], t, d }] }
  if (/(^|\.)twitch\.tv$/.test(h)) { if (m = p.match(/videos\/(\d+)/)) return [{ u: s, k: 'tw', x: 'video=v' + m[1], t: 'Twitch recording', d: 7200 }]; if (m = p.match(/^\/(\w{3,})\/?$/)) return [{ u: s, k: 'twl', x: 'channel=' + m[1], t: m[1] + ' on Twitch', d: 7200 }] }
  if (h === 'drive.google.com' && (m = p.match(/\/d\/([\w-]+)/) || [0, q.get('id')]) && m[1]) return [{ u: s, k: 'gd', x: m[1], t: 'Google Drive video', d: 1800 }];
  if (h === 'media.ccc.de' && (m = p.match(/\/v\/([^/]+)/))) { const o = await jget('https://api.media.ccc.de/public/events/' + m[1].replace(/#.*/, '')), r = (o.recordings || []).filter(x => /mp4/.test(x.mime_type)).sort((a, b) => Math.abs(a.height - 720) - Math.abs(b.height - 720))[0]; if (!r) throw 'No MP4 found on media.ccc.de.'; return [{ u: r.recording_url, k: 'file', t: o.title, d: o.length || 3600 }] }
  if (/(commons\.wikimedia|wikipedia)\.org$/.test(h) && (m = p.match(/\/wiki\/(File|Datei):(.+)/))) { const o = await jget(`https://commons.wikimedia.org/w/api.php?action=query&titles=File:${m[2]}&prop=imageinfo&iiprop=url|size&format=json&origin=*`), i = Object.values(o.query.pages)[0].imageinfo?.[0]; if (!i) throw 'File not found.'; return [{ u: i.url, k: 'file', t: base(i.url), d: Math.round(i.duration || 600) }] }
  if (/dropbox\.com$/.test(h)) { U.searchParams.delete('dl'); U.searchParams.set('raw', '1'); s = U.href }
  if (ext === 'm3u' || (ext === 'txt')) { const t = await (await fetch(s)).text().catch(() => { throw 'That list can’t be loaded from here.' }), L = t.split(/\r?\n/).filter(x => x && !x.startsWith('#')).slice(0, 150), o = []; for (const x of L) try { o.push(...await resolve(new URL(x, s).href)) } catch { } if (!o.length) throw 'Nothing playable in that list.'; return o }
  if (ext === 'm3u8') return [{ u: s, k: 'hls', t: base(s) || h, d: 7200 }];
  if (!ext && (m = p.match(/^\/(?:w|videos\/watch)\/([\w-]{8,})/))) try { const o = await jget(`https://${U.host}/api/v1/videos/${m[1]}`), F = [...(o.files || []), ...(o.streamingPlaylists || []).flatMap(x => x.files || [])].filter(f => f.fileUrl).sort((a, b) => Math.abs(a.resolution.id - 720) - Math.abs(b.resolution.id - 720)); if (F[0]) return [{ u: F[0].fileUrl, k: 'file', t: o.name, d: o.duration }] } catch { }
  if (quick && !ext) throw 'No direct video here.';
  try { const d = await probe(s); return [{ u: s, k: 'file', t: base(s) || h, d: isFinite(d) ? Math.round(d) : 7200 }] }
  catch { throw /^(mkv|avi|wmv|flv|mov|mpg|mpeg|ts)$/.test(ext || '') ? 'This format won’t play. MP4 and WebM work.' : ext ? 'The website doesn’t deliver that video.' : 'No direct video here. Use the link to the video file, for example ending in .mp4.' }
}
/* Sender-Werkstatt */
let W = null; const KIND = { file: 'File, no ads', hls: 'Stream', yt: 'YouTube', ytl: 'YouTube playlist', vm: 'Vimeo', dm: 'Dailymotion', tw: 'Twitch', twl: 'Twitch live', gd: 'Google Drive' };
function openOwn(num) {
  const o = OWN.find(x => x.num === num); let n = 900; while (OWN.some(x => x.num === n)) n++; W = o ? JSON.parse(JSON.stringify(o)) : { num: n, name: '', hue: Math.random() * 360 | 0, mix: true, items: [] };
  $('#oName').value = W.name; $('#oLinks').value = ''; $('#own h2').textContent = o ? 'Edit channel' : 'New channel'; $('#oDel').hidden = !o; $('#oMsg').textContent = ''; paintOwn(); $('#yt').hidden = !APP || !!o; $('#ytList').innerHTML = ''; $('#ytName').value = store.get('ytname', ''); sheet('own')
}
function paintOwn() { $('#oMix').setAttribute('aria-checked', W.mix); $('#oHue').value = W.hue; $('#own').style.setProperty('--h', W.hue); $('#oList').innerHTML = W.items.map((x, i) => `<div class="hit"><span><b>${esc(x.t)}</b><small>${KIND[x.k]}${/^(ytl|twl|hls)$/.test(x.k) ? '' : ', ' + dur((x.d || 600) * 1000)}</small></span><button class="btn f" data-rm="${i}" aria-label="${esc(x.t)}: remove">${ico('close')}</button></div>`).join(''); $('#oSave').disabled = !W.items.length }
async function addLinks() {
  const L = $('#oLinks').value.split(/[\s,]+/).filter(x => x.includes('.')); if (!L.length) { $('#oMsg').textContent = 'Paste at least one link, one per line.'; return } const me = W, bad = [], b = $('#oAdd'); b.disabled = true; let done = 0;
  const Q = L.slice(0, 200), res = []; await Promise.all(Array.from({ length: 4 }, async () => { while (Q.length) { const i = L.length - Q.length, x = Q.shift(); try { res[i] = await resolve(x) } catch (e) { bad.push([x, typeof e === 'string' ? e : 'The link doesn’t answer.']) } $('#oMsg').textContent = `Checked ${++done} of ${L.length}` } }));
  b.disabled = false; if (W !== me) return; let n = 0; for (const x of res.flat().filter(Boolean)) if (!W.items.some(y => y.u === x.u)) { W.items.push(x); n++ } $('#oLinks').value = bad.map(x => x[0]).join('\n'); $('#oMsg').innerHTML = `${n} ${n === 1 ? 'video' : 'videos'} added.${bad.map(x => `<br><b>${esc(x[0].slice(0, 70))}</b> ${esc(x[1])}`).join('')}`; snd(n ? 'ok' : 'back'); paintOwn()
}
function saveOwn() { W.name = $('#oName').value.trim() || 'My channel'; OWN = OWN.filter(x => x.num !== W.num).concat(W); store.set('own', OWN); for (const x of W.items) delete broken['own/' + x.u]; const n = W.num; afterOwn(n); toast(`${W.name} is on air at number ${n}.`) }
function afterOwn(n) { const was = cur.ch.num; mountOwn(); group = n && CH.some(c => c.num === n) ? 'own' : 'all'; store.set('group', group); chips(); sheet(null); const c = byNum(n) || byNum(was) || CH[0]; setCur(c, { fast: true }); build(); focusRow(c.num) }
$('#own').addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { W.items.splice(+r.dataset.rm, 1); paintOwn(); snd('back') } });
$('#oAdd').onclick = addLinks; $('#oSave').onclick = saveOwn; $('#oMix').onclick = () => { W.mix = !W.mix; paintOwn(); snd('ok') }; $('#oHue').oninput = e => { W.hue = +e.target.value; $('#own').style.setProperty('--h', W.hue) };
$('#oDel').onclick = () => { const b = $('#oDel'); if (!b.classList.contains('sure')) { b.classList.add('sure'); $('span', b).textContent = 'Really delete?'; setTimeout(() => { b.classList.remove('sure'); $('span', b).textContent = 'Delete channel' }, 3500); return } OWN = OWN.filter(x => x.num !== W.num); store.set('own', OWN); favs.delete(W.num); store.set('favs', [...favs]); afterOwn(0); toast('Channel deleted.') };
$('#ytGo').onclick = ytFind; $('#ytName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ytFind() } });
$('#ytList').addEventListener('click', async e => { const b = e.target.closest('[data-yt]'); if (!b) return; b.disabled = true; try { await ytAir(b.dataset.yt) } catch (x) { toast(typeof x === 'string' ? x : 'YouTube isn’t answering. Try again in a moment.'); b.disabled = false } });
setTimeout(ytSync, 12000);

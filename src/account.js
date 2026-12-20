/* ---------- Konto: Favoriten, eigene Sender, Erinnerungen und Webseiten auf allen Geräten ---------- */
const SB = 'https://ouwzavtawrdpuqdrsfan.supabase.co', SBK = 'sb_publishable__MRntnxpmSX-IowMnXoaXg_OoPOUoBM', SYNC = ['favs', 'own', 'remind', 'sites', 'hide'];
let ses = store.get('session', null), SY = store.get('sync', {}), syT = 0, syBusy = false, syOff = false, link = null;
const sbf = async (p, o = {}) => { const c = new AbortController(), h = setTimeout(() => c.abort(), 20000); try { const r = await fetch(SB + p, { method: o.m || 'GET', signal: c.signal, headers: { apikey: SBK, 'Content-Type': 'application/json', ...(o.t ? { Authorization: 'Bearer ' + o.t } : {}), ...(o.h || {}) }, body: o.b ? JSON.stringify(o.b) : undefined, credentials: 'omit' }), t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null } catch { } return { ok: r.ok, s: r.status, j } } finally { clearTimeout(h) } };
const acc = (b, t) => sbf('/functions/v1/account', { m: 'POST', b, t });
function setSes(j, name) { ses = { ...(ses || {}), a: j.access_token, r: j.refresh_token, e: Date.now() + (j.expires_in || 3600) * 1000, id: j.user?.id || ses?.id, n: name || j.user?.user_metadata?.name || ses?.n || '' }; store.set('session', ses) }
let renew = null; async function token() {
  if (!ses) return null; if (ses.e - Date.now() > 60000) return ses.a;
  return renew ||= (async () => { try { const s = ses, r = await sbf('/auth/v1/token?grant_type=refresh_token', { m: 'POST', b: { refresh_token: s.r } }); if (ses !== s) return ses?.a || null; if (r.ok) { setSes(r.j); return ses.a } if (r.s >= 400 && r.s < 429 && r.s !== 408) { ses = null; store.set('session', null); toast('You’ve been signed out. Sign in again to sync.'); paintAcc() } return null } finally { renew = null } })()
}
const LOCAL = { favs: () => [...favs].sort((a, b) => a - b), own: () => OWN, remind: () => remind, sites: () => SITES, hide: () => [...hide].sort((a, b) => a - b) };
/* Jede Änderung merkt sich ihre Uhrzeit, beim Abgleich gewinnt je Bereich die neuere */
const put0 = store.set; store.set = (k, x) => { const s = SYNC.includes(k) && !syOff, was = s ? localStorage.getItem('millenial.' + k) : 0; put0(k, x); if (s && was !== localStorage.getItem('millenial.' + k) && !(was == null && !x?.length)) { SY[k] = Math.max(Date.now(), (SY[k] || 0) + 1); put0('sync', SY); if (ses) syncSoon() } };
const syncSoon = (ms = 2500) => { clearTimeout(syT); syT = setTimeout(() => sync(), ms) };
function unpack(d) { const c = clean({ favs: d.favs?.v, own: d.own?.v, remind: d.remind?.v, sites: d.sites?.v }); c.hide = (Array.isArray(d.hide?.v) ? d.hide.v : []).filter(n => Number.isInteger(n) && n > 0 && n < 1000); return c }
function putIn(v) {                               // übernommene Bereiche einsetzen, ohne sie als eigene Änderung zu zählen
  syOff = true; try {
    if (v.favs) { favs = new Set(v.favs); store.set('favs', LOCAL.favs()) } if (v.own) { OWN = v.own; store.set('own', OWN) } if (v.sites) { SITES = v.sites; store.set('sites', SITES) } if (v.hide) { hide = new Set(v.hide); store.set('hide', LOCAL.hide()) } if (v.remind) remind = v.remind;
    const busy = $('.sheet.open')?.id === 'own'; if (!busy) { const was = cur.ch, keep = cur; mount(); cur.ch = byNum(was.num) || was; if (!byNum(was.num)) { if (keep.it.own) cur.ch = was; else setCur(CH[0], { fast: true }) } if (group !== 'all' && !list().length) group = 'all'; chips(); $('#total').textContent = CH.length; const st = grid.scrollTop; build(true); grid.scrollTop = st; paintNow() } fixRemind()
  } finally { syOff = false }
}
const uni = (a, b, k) => { const s = new Set(a.map(k)); return a.concat(b.filter(x => !s.has(k(x)))) };
async function sync(tries = 0) {
  if (!ses || syBusy) return syBusy && syncSoon(); syBusy = true; const me = ses.id, first = !!ses.first; let again = false; try {
    const t = await token(); if (!t) return; const g = await sbf('/rest/v1/saves?select=data,rev', { t }); if (!g.ok) throw g.s; if (ses?.id !== me) return; const row = g.j?.[0], d = row?.data || {}, c = unpack(d), take = {}, next = { ...d }; let up = !row;
    for (const k of SYNC) {
      const R = d[k], l = LOCAL[k](), rt = +R?.t || 0, lt = SY[k] || 0;
      if (first && R && l.length) {               // erste Anmeldung auf diesem Gerät: beides zusammenführen
        let m; if (k === 'own') { m = c.own.slice(); for (const o of l) { if (m.some(x => x.name === o.name)) continue; let n = o.num; while (m.some(x => x.num === n)) n++; m.push({ ...o, num: n }) } } else m = k === 'favs' || k === 'hide' ? [...new Set(c[k].concat(l))] : uni(c[k], l, k === 'sites' ? x => x.u : x => x.n + ':' + x.s);
        take[k] = m; if (m.length !== c[k].length) { SY[k] = Math.max(Date.now(), rt + 1); next[k] = { t: SY[k], v: m }; up = true } else SY[k] = rt
      } else if (R && (rt > lt || first)) { if (JSON.stringify(c[k]) !== JSON.stringify(l)) take[k] = c[k]; SY[k] = rt } else if (lt > rt || !R) { SY[k] = lt || Date.now(); next[k] = { t: SY[k], v: l }; up = true }
    }
    if (Object.keys(take).length) putIn(take); put0('sync', SY);
    if (up) { const b = { data: next, rev: (row?.rev || 0) + 1, updated_at: new Date().toISOString() }, r = row ? await sbf('/rest/v1/saves?user_id=eq.' + ses.id + '&rev=eq.' + row.rev, { m: 'PATCH', t, b, h: { Prefer: 'return=representation' } }) : await sbf('/rest/v1/saves', { m: 'POST', t, b: { user_id: ses.id, ...b }, h: { Prefer: 'return=representation' } }); if (r.ok ? !r.j?.length : r.s === 409) again = true; else if (!r.ok) throw r.s }
    if (!again && ses) { ses.at = Date.now(); delete ses.first; delete ses.bad; put0('session', ses) }
  } catch (e) { if (ses) ses.bad = e === 400 || e === 413 ? 'Too much to sync. Remove a few videos from your own channels.' : 'Sync isn’t reachable. It’ll try again on its own.'; log('sync', String(e?.message || e)) } finally { syBusy = false; paintAcc() } if (again && tries < 4) return sync(tries + 1)
}
/* Oberfläche */
const aSay = (t, bad) => { const e = $('#aMsg'); e.textContent = t || ''; e.classList.toggle('bad', !!bad) };
let aMode = 'in';
function paintAcc() {
  $('#accN').textContent = ses ? 'Signed in as ' + ses.n : 'Favorites and own channels on all your devices'; const on = !!ses; $('#aOut').hidden = on || !!link || aMode === 'code'; $('#aIn').hidden = !on || aMode === 'code'; $('#aTv').hidden = !link; $('#aCode').hidden = aMode !== 'code'; if (on) { $('#aName').textContent = ses.n; $('#aWhen').textContent = ses.bad || (syBusy ? 'Syncing…' : ses.at ? 'Last synced at ' + hm(ses.at) : '') }
  const T = { in: ['Sign in', 'current-password'], new: ['Create account', 'new-password'], rec: ['Set new password', 'new-password'] }[aMode] || ['Sign in', 'current-password']; $('#aGo span').textContent = T[0]; $('#aPass').autocomplete = T[1]; $('#aRecL').hidden = aMode !== 'rec'; $('#aPassT').textContent = aMode === 'rec' ? 'New password' : 'Password'; $('#aHint').hidden = aMode === 'in'; $$('#aOut [data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === aMode))
}
async function signIn(n, p) { const r = await sbf('/auth/v1/token?grant_type=password', { m: 'POST', b: { email: n + '@users.ftv.invalid', password: p } }); if (!r.ok) throw r.s === 429 ? 'Too many attempts. Try again later.' : r.s < 500 ? 'Name or password is wrong.' : 'The sign-in isn’t answering. Try again later.'; await signedIn(r.j) }
async function signedIn(j, name) { ses = { first: true }; setSes(j, name); link = null; $('#aPass').value = ''; clearTimeout(syT); await sync() }
async function accGo() {
  const n = $('#aUser').value.trim().toLowerCase(), p = $('#aPass').value, b = $('#aGo'); if (!/^[a-z0-9][a-z0-9_-]{2,19}$/.test(n)) return aSay('Names have 3 to 20 letters, numbers, - or _.', 1); if (p.length < 8) return aSay(aMode === 'in' ? 'Name or password is wrong.' : 'The password needs at least 8 characters.', 1); b.disabled = true; aSay('One moment…');
  try {
    let rec = ''; if (aMode !== 'in') { const r = await acc(aMode === 'new' ? { do: 'create', name: n, pass: p } : { do: 'recover', name: n, pass: p, recovery: $('#aRec').value }); if (!r.ok) throw r.j?.error || 'That didn’t work. Try again later.'; rec = r.j.recovery }
    await signIn(n, p); aSay(''); snd('ok'); if (rec) { aMode = 'code'; $('#aCodeV').textContent = rec.replace(/(.{4})(?=.)/g, '$1 ') } else aMode = 'in'; $('#aRec').value = ''; paintAcc(); if (!rec) toast('Signed in. Everything is synced.'); pick($(rec ? '#aKept' : '#aIn .f'), true)
  } catch (e) { aSay(typeof e === 'string' ? e : 'No connection. Check your internet.', 1); snd('back') } finally { b.disabled = false }
}
async function tvLink() {                         // Fernseher zeigt Code, Handy bestätigt
  aSay('One moment…'); try { const r = await acc({ do: 'link' }); if (!r.ok) throw r.j?.error; const me = link = { s: r.j.secret }; aSay(''); $('#aTvCode').textContent = r.j.code.slice(0, 4) + ' ' + r.j.code.slice(4); paintAcc(); pick($('#aTvStop'), true); const end = Date.now() + 6e5;
    while (link === me && Date.now() < end) { await new Promise(r => setTimeout(r, 3000)); if (link !== me) return; let q; try { q = await acc({ do: 'poll', secret: me.s }) } catch { continue } if (link !== me) return; if (q.j?.expired) break; if (q.j?.token) { let w = await sbf('/auth/v1/verify', { m: 'POST', b: { type: 'magiclink', token_hash: q.j.token } }); if (!w.j?.access_token) w = await sbf('/auth/v1/verify', { m: 'POST', b: { type: 'email', token_hash: q.j.token } }); if (!w.j?.access_token) break; await signedIn(w.j, q.j.name); snd('ok'); toast(`Signed in as ${ses?.n}.`); paintAcc(); pick($('#aIn .f'), true); return } }
    if (link === me) { link = null; paintAcc(); aSay('The code has expired. Get a new one.', 1) }
  } catch (e) { link = null; paintAcc(); aSay(typeof e === 'string' ? e : 'No connection. Check your internet.', 1) }
}
async function tvOk() { const c = $('#aTvIn').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8) return aSay('The code has 8 letters and numbers.', 1); const t = await token().catch(() => null); if (!t) return aSay('No connection. Check your internet.', 1); try { const r = await acc({ do: 'approve', code: c }, t); if (!r.ok) throw r.j?.error; $('#aTvIn').value = ''; snd('ok'); aSay('Done. Your TV signs in within a few seconds.') } catch (e) { aSay(typeof e === 'string' ? e : 'No connection. Check your internet.', 1) } }
async function accOut(del) {
  if (del) { const t = await token().catch(() => null), r = t && await acc({ do: 'delete' }, t).catch(() => null); if (!r?.ok) return aSay('Deleting didn’t work. Try again later.', 1) } else { const t = ses?.a; t && sbf('/auth/v1/logout?scope=local', { m: 'POST', t }).catch(() => { }) }
  ses = null; put0('session', null); SY = {}; put0('sync', SY); clearTimeout(syT); aMode = 'in'; paintAcc(); snd('back'); aSay(del ? 'Your account and everything stored with it is deleted. This device keeps its favorites.' : 'Signed out. This device keeps its favorites.'); pick($('#aOut .f'), true)
}
$('#acct').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.mode) { aMode = b.dataset.mode; aSay(''); paintAcc(); snd('move'); return } const sure = () => { if (b.classList.contains('sure')) return true; b.classList.add('sure'); const s = $('span', b), t = s.textContent; s.textContent = 'Tap again to delete'; setTimeout(() => { b.classList.remove('sure'); s.textContent = t }, 4000) };
  ({ aGo: accGo, aTvGo: tvLink, aTvStop() { link = null; paintAcc(); snd('back') }, aTvOk: tvOk, aNow() { snd('ok'); if (!syBusy) { sync(); paintAcc() } }, aLeave() { accOut() }, aDel() { sure() && accOut(true) }, aKept() { aMode = 'in'; $('#aCodeV').textContent = ''; paintAcc(); toast('You’re signed in. Everything is synced.'); pick($('#aIn .f'), true) }, async aCopy() { try { await navigator.clipboard.writeText($('#aCodeV').textContent); toast('Copied.') } catch { toast('Copying failed. Write it down.') } } })[b.id]?.()
});
$('#acct').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); e.target.id === 'aTvIn' ? tvOk() : accGo() });
Object.assign(A, { acct() { aSay(''); if (aMode !== 'code') aMode = 'in'; paintAcc(); sheet(null); sheet('acct') } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ses && Date.now() - (ses.at || 0) > 60000) syncSoon(800) }); setInterval(() => { if (ses && !document.hidden) sync() }, 6e5);

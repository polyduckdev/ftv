/* ---------- Anpassen ---------- */
const CHEV = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const ACCS = [[null, 'Theme color'], [4, 'Red'], [24, 'Orange'], [46, 'Yellow'], [100, 'Green'], [172, 'Turquoise'], [208, 'Blue'], [262, 'Violet'], [325, 'Pink']];
const SETS = [
  ['lay', 'Layout', [['big', 'Big picture'], ['time', 'Timeline']], 'For wide screens. Big picture shows the channel list on the right'],
  ['zoom', 'Text size', [[.9, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger']]],
  ['dens', 'Channel list', [[.86, 'Compact'], [1, 'Normal'], [1.2, 'Roomy']]],
  ['corner', 'Corners', [['', 'Theme'], ['sq', 'Square'], ['ro', 'Round']]],
  ['bg', 'Background', [['', 'Theme'], ['glow', 'Picture glow'], ['plain', 'Plain'], ['own', 'Own photo']]],
  ['pic', 'TV picture', [['contain', 'Original'], ['cover', 'Fill screen'], ['fill', 'Stretch']], 'Not for YouTube channels'],
  ['first', 'Start with', [['last', 'Last channel'], ['fav', 'First favorite'], ['random', 'Surprise'], ['this', '']]],
  ['h12', 'Clock', [[false, '24 hours'], [true, '12 hours']]],
  ['live', 'Moving background', null, 'Bubbles in Frutiger Aero, torchlight in Dark Fantasy'],
  ['bug', 'Channel logo in the picture', null, 'Top right in full screen, like real TV'],
  ['fsclock', 'Clock in full screen', null, 'Top right'],
  ['fullstart', 'Start in full screen', null, 'Skips the guide when you open FTV']
];
const LOOK0 = { zoom: 1, dens: 1, corner: '', acc: null, bg: '', live: true, pic: 'contain', bug: false, fsclock: false, h12: false, first: 'last', fullstart: false, lay: '' };
function applyLook() {
  const R = root.style, own = S.bg === 'own' && store.get('photo', ''); R.setProperty('--z', S.zoom); R.setProperty('--rd', S.dens * Math.max(1, S.zoom)); root.classList.toggle('acc', S.acc != null); if (S.acc != null) R.setProperty('--ac', S.acc);
  for (const [k, c] of [['sq', S.corner === 'sq'], ['ro', S.corner === 'ro'], ['nolive', !S.live], ['bgglow', S.bg === 'glow'], ['bgplain', S.bg === 'plain'], ['bgown', !!own], ['bug', S.bug], ['fsclock', S.fsclock]]) root.classList.toggle(k, c);
  own ? R.setProperty('--photo', `url(${own})`) : R.removeProperty('--photo'); R.setProperty('--pic', S.pic)
}
function paintLook() {
  $('#accs').innerHTML = ACCS.map(([h, n]) => `<button class="sw f${h == null ? ' no' : ''}" data-acc="${h ?? ''}" aria-pressed="${S.acc === h}" aria-label="${n}" title="${n}" style="--c:${h ?? 0}"></button>`).join('') + `<input id="accR" class="f hue" type="range" min="0" max="359" aria-label="Any color" value="${S.acc ?? 208}" style="--h:${S.acc ?? 208}">`;
  const c = cur?.ch, fix = +S.first ? byNum(+S.first) : c;
  $('#sets').innerHTML = SETS.filter(s => s[0] !== 'lay' || !compact).map(([k, n, o, d]) => o ? `<div class="set"><b>${n}</b>${d ? `<small>${d}</small>` : ''}<div class="pillrow" role="group" aria-label="${n}">${o.map(([x, t]) => k === 'bg' && x === 'own' && isTV ? '' : `<button class="btn f" data-set="${k}" data-val='${JSON.stringify(x)}' aria-pressed="${x === 'this' ? !!+S.first : (k === 'lay' ? (cine ? 'big' : 'time') === x : S[k] === x)}"><span>${esc(t || (fix ? fix.num + ' ' + fix.name : ''))}</span></button>`).join('')}</div></div>` : `<button class="opt f" data-set="${k}" role="switch" aria-checked="${!!S[k]}"><span><b>${n}</b><small>${d}</small></span><i></i></button>`).join('')
}
function redraw(keep) { save(); applyS(); fit(); build(true); if (cur) { $('#info').dataset.k = ''; const e = rowOf(cur.ch.num) && $(`.row[data-n="${cur.ch.num}"] .now`); e && info(e) } tick(); requestAnimationFrame(() => fit()); if (keep) { paintLook(); const e = $(keep); e && pick(e, true) } }
$('#look').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('acc' in b.dataset) { S.acc = b.dataset.acc === '' ? null : +b.dataset.acc; snd('ok'); return redraw(`.sw[data-acc="${b.dataset.acc}"]`) }
  if (b.id === 'lookReset') { if (!b.classList.contains('sure')) { b.classList.add('sure'); $('span', b).textContent = 'Tap again to reset'; return setTimeout(() => { b.classList.remove('sure'); $('span', b).textContent = 'Reset to default' }, 4000) } Object.assign(S, LOOK0); store.set('photo', ''); snd('ok'); return redraw('#lookReset') }
  const k = b.dataset.set; if (!k) return; let x = 'val' in b.dataset ? JSON.parse(b.dataset.val) : !S[k];
  if (x === 'own' && !(S.bg !== 'own' && store.get('photo', ''))) return $('#bgFile').click(); if (x === 'this') x = cur.ch.num;
  S[k] = x; snd('ok'); redraw(`[data-set="${k}"]${'val' in b.dataset ? `[data-val='${b.dataset.val}']` : ''}`)
});
$('#look').addEventListener('input', e => { if (e.target.id !== 'accR') return; S.acc = +e.target.value; e.target.style.setProperty('--h', S.acc); $$('.sw').forEach(b => b.setAttribute('aria-pressed', b.dataset.acc === String(S.acc))); applyLook(); save() });
$('#bgFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f), i = new Image();
  try { i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k | 0; c.height = i.height * k | 0; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', .8); localStorage.setItem('millenial.photo', JSON.stringify(d)); S.bg = 'own'; snd('ok'); redraw(`[data-val='"own"']`) } catch { toast('That picture can’t be used. Try a JPG or PNG.') } finally { URL.revokeObjectURL(u) }
});
/* Sender ein- und ausblenden */
function paintChanN() { $('#chanN').textContent = hide.size ? `${hide.size} hidden, ${BASE.length - hide.size} on` : `All ${BASE.length} are on` }
function paintChans() {
  const G = {}; BASE.forEach(c => (G[c.group] ||= []).push(c));
  $('#chanList').innerHTML = Object.entries(GROUPS).filter(([g]) => G[g]).map(([g, n]) => `<h3>${esc(n)}</h3>` + G[g].map(c => `<button class="opt f" data-hide="${c.num}" role="switch" aria-checked="${!hide.has(c.num)}">${badge(c)}<span><b>${esc(c.name)}</b><small>${c.num}, ${esc(c.desc || '')}</small></span><i></i></button>`).join('')).join('')
}
let hideT; function hideSave() { store.set('hide', [...hide]); clearTimeout(hideT); hideT = setTimeout(remount, 500) }
function remount() { const n = cur.ch.num, it = cur.it; mount(); if (group !== 'all' && !list().length) group = 'all'; chips(); $('#total').textContent = CH.length; view = viewTo = nowView(); build(); fixRemind(); cool(); const c = byNum(n); if (c) { cur.ch = c; markRow(); warmSoon() } else setCur(CH.reduce((a, b) => Math.abs(b.num - n) < Math.abs(a.num - n) ? b : a), { fast: true }) }
$('#chans').addEventListener('click', e => {
  const b = e.target.closest('[data-hide]'); if (e.target.closest('#chAll')) { hide.clear(); paintChans(); snd('ok'); return hideSave() } if (!b) return; const n = +b.dataset.hide;
  if (!hide.has(n) && BASE.length - hide.size <= 3) return toast('Keep at least three channels.'); hide.has(n) ? hide.delete(n) : hide.add(n); b.setAttribute('aria-checked', !hide.has(n)); snd('ok'); hideSave()
});
Object.assign(A, { look() { sheet(null); sheet('look') }, chans() { sheet(null); sheet('chans') } });

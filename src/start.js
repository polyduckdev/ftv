for (const k in broken) if (Date.now() - broken[k] > 3 * 864e5) delete broken[k];

mount(); if (group !== 'all' && !list().length) group = 'all'; applyS(); langs(); chips(); minute = Date.now() / MIN | 0; $('#total').textContent = CH.length; tick(); setInterval(tick, 1000);
setCur(byNum(+location.hash.slice(1)) || (S.first === 'random' ? CH[Math.random() * CH.length | 0] : S.first === 'fav' && CH.find(c => favs.has(c.num)) || +S.first && byNum(+S.first)) || byNum(store.get('last', 0)) || byNum(88) || byNum(70) || CH[0], { fast: true });
build(); focusRow(cur.ch.num); fit(); document.fonts?.ready.then(() => { fit(); place(); requestAnimationFrame(() => { fit(); if (!full) focusRow(cur.ch.num) }) }); requestAnimationFrame(loop);
addEventListener('hashchange', () => { const c = byNum(+location.hash.slice(1)); if (c && c !== cur.ch) setCur(c, { fast: true }) });

fixRemind(); window.MTV?.adblock?.(S.noads); try { localStorage.removeItem('millenial.listTry') } catch { }
rxSet(); log('start', `version ${VER}, ${APP ? 'app' : 'browser'}, ch ${cur.ch.num}`); if (window.MTV?.crashes) { const n = MTV.crashes(); n && log('crash', `the web view crashed or ran out of memory ${n}x since the last start`) }

/* ---------- Android-App: Zurück, Fernbedienung, Pause im Hintergrund, Drehen ---------- */
const mob = matchMedia('(pointer:coarse)').matches && !isTV && Math.min(screen.width, screen.height) < 600;
if (APP) document.body.classList.add('app');
window.nativeBack = () => {
  if (document.body.classList.contains('asleep')) { wake(); return true } if (document.fullscreenElement) { document.exitFullscreen(); return true }
  if ($('.sheet.open')) { sheet(null); return true } if (full) { setFull(false); return true } if (viewTo > nowView()) { A.jump(); return true } return false
};
window.nativeKey = k => { const t = document.activeElement || document.body; if (k === 'Menu') return $('.sheet.open') ? sheet(null) : A.settings(); t.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })) };
let bg = null; window.nativePause = () => { if (bg) return; cool(); bg = { p: pPaused(), live: cur.live }; pPause() };
window.nativeResume = () => { const b = bg; bg = null; if (!b || b.p) return; b.live ? setCur(cur.ch, { fast: true }) : pPlay(); warmSoon(4000) };
if (mob) { let was = innerWidth > innerHeight; const turn = () => { const q = innerWidth > innerHeight; if (q === was || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; was = q; if (!$('.sheet.open')) setFull(q) }; addEventListener('resize', turn); if (was) setFull(true) }
if (window.MTV) new MutationObserver(() => { MTV.state(full, document.body.classList.contains('asleep')) }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
if (S.fullstart && !full) setTimeout(() => setFull(true), 60);
if (ses) syncSoon(1500);

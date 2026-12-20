/* ---------- Reaktionen: Emojis, die alle auf demselben Sender sehen ----------
   Läuft über zwei offene MQTT-Vermittler. Verschickt werden nur Sendernummer, Emoji-Nummer und eine Zufallskennung. */
const RXN = ['Love', 'Haha', 'Wow', 'Sad', 'Scary', 'Dead', 'Popcorn'], RXT = 'mtv-7f3c9ae41d/1/';
const RXB = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'], rxMe = Math.random().toString(36).slice(2, 10);
$('#react').innerHTML = RXN.map((n, i) => `<button class="rb f" data-rx="${i}" aria-label="${n}" title="${n}"><img alt="" src="${PIXU['r' + i]}"></button>`).join('');
const enc8 = s => new TextEncoder().encode(s), mStr = s => { const b = enc8(s); return [b.length >> 8, b.length & 255, ...b] };
const mPkt = (h, body) => { const l = []; let n = body.length; do { let b = n % 128; n = n / 128 | 0; if (n) b |= 128; l.push(b) } while (n); return new Uint8Array([h, ...l, ...body]) };
let rxOn = false, rxTopic = '', rxN = 0, rxSent = 0, rxGot = [], rxTold = false; const rxSeen = new Set(), LINKS = RXB.map(u => ({ u, ws: null, up: false, wait: 3000, t: 0, p: 0, subs: new Set() }));
const TOP = new Map();                            // Thema -> Empfänger
const mPub = (t, m) => { const p = mPkt(0x30, [...mStr(t), ...enc8(m)]), up = LINKS.filter(L => L.up); up.forEach(L => L.ws.send(p)); return up.length };
function rxOpen(L) {
  if (L.ws || !rxOn) return; let buf = new Uint8Array(0), ws; try { ws = L.ws = new WebSocket(L.u, 'mqtt') } catch { return } ws.binaryType = 'arraybuffer';
  ws.onopen = () => ws.send(mPkt(0x10, [...mStr('MQTT'), 4, 2, 0, 60, ...mStr('mtv' + rxMe + (Math.random() * 1e6 | 0))]));
  ws.onmessage = e => {
    const a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b; if (buf.length > 524288) return ws.close();
    for (; ;) {
      let n = 0, m = 1, i = 1, x; do { if (i >= buf.length) return; x = buf[i++]; n += (x & 127) * m; m *= 128 } while (x & 128 && i < 5); if (buf.length < i + n) return;
      const h = buf[0] >> 4, d = buf.slice(i, i + n); buf = buf.slice(i + n);
      if (h === 2) { if (d[1]) return ws.close(); L.up = true; L.wait = 3000; log('react', L.u.split('/')[2] + ' connected'); L.subs = new Set(); rxSub(L); clearInterval(L.p); L.p = setInterval(() => ws.readyState === 1 && ws.send(new Uint8Array([0xC0, 0])), 45000) }
      if (h === 3 && d.length > 2) { const l = d[0] << 8 | d[1], T = new TextDecoder(); const tp = T.decode(d.slice(2, 2 + l)); TOP.get(tp)?.(T.decode(d.slice(2 + l)), tp) }
    }
  };
  ws.onclose = e => { if (L.ws !== ws) return; clearInterval(L.p); if (L.up || !L.told) { L.told = !L.up; log('react', `${L.u.split('/')[2]} ${L.up ? 'lost' : 'not reachable'} ${e.code}`) } L.ws = null; L.up = false; clearTimeout(L.t); if (rxOn) { L.t = setTimeout(() => rxOpen(L), L.wait); L.wait = Math.min(L.wait * 2, 120000) } };
}
function rxSub(L) { if (!L.up) return; for (const t of L.subs) if (!TOP.has(t)) { L.ws.send(mPkt(0xA2, [0, 2, ...mStr(t)])); L.subs.delete(t) } for (const t of TOP.keys()) if (!L.subs.has(t)) { L.ws.send(mPkt(0x82, [0, 1, ...mStr(t), 0])); L.subs.add(t) } }
function rxIn(m, topic = rxTopic) {                         // Nur bekannte Emoji-Nummern annehmen, Fluten abfangen
  if (topic !== rxTopic || m.length > 40) return; const q = /^([a-z0-9]{1,12})\.(\d{1,6})\.([0-6])$/.exec(m); if (!q || q[1] === rxMe) return; const id = q[1] + '.' + q[2]; if (rxSeen.has(id)) return; rxSeen.add(id); if (rxSeen.size > 400) rxSeen.delete(rxSeen.values().next().value);
  const n = Date.now(); rxGot = rxGot.filter(t => n - t < 1000); if (rxGot.length >= 10) return; rxGot.push(n); rxFly(+q[3]);
}
function rxFly(i, mine) {
  const B = $('#rx'); if (document.hidden || document.body.classList.contains('asleep') || B.childElementCount > 26) return; const e = new Image(), H = B.clientHeight, s = clamp(H * .13, 30, 84) * (mine ? 1.15 : .85 + Math.random() * .3), W = B.clientWidth, m = s * 1.5 / W * 100, x = full && W > 700 ? 66 + Math.random() * (34 - m) : 8 + Math.random() * (92 - m), w = Math.random() * s * .5; e.src = PIXU['r' + i]; e.alt = ''; Object.assign(e.style, { width: s + 'px', left: x + '%' }); B.append(e);
  const k = calm ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 0 }].map(o => ({ ...o, transform: `translateY(${-H * .4}px)` }))
    : [{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { transform: `translate(${w * .3}px,${-H * .16}px) scale(1.18)`, opacity: 1, offset: .12 }, { transform: `translate(${-w * .6}px,${-H * .42}px) scale(1) rotate(${w / s * 12}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${w}px,${-H * .86}px) scale(.92) rotate(${-w / s * 12}deg)`, opacity: 0 }];
  e.animate(k, { duration: 2600 + Math.random() * 900, easing: 'cubic-bezier(.25,.6,.4,1)' }).onfinish = () => e.remove();
}
function rxSend(i, b) {
  const n = Date.now(); if (n - rxSent < 180) return; rxSent = n; rxFly(i, true); snd('ok'); buzz(8); if (b && !calm) b.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const up = LINKS.filter(L => L.up), m = mPkt(0x30, [...mStr(rxTopic || 'x'), ...enc8(`${rxMe}.${++rxN % 1e6}.${i}`)]); if (rxTopic) up.forEach(L => L.ws.send(m));
  if (!rxTold && (!rxTopic || !up.length)) { rxTold = true; toast(rxTopic ? 'Not connected yet. Only you can see this one.' : 'On your own channels only you see reactions.') }
}
let rxT; function rxTune() { const c = cur?.ch; clearTimeout(rxT); leave(); rxTopic = ''; rxT = setTimeout(() => { rxTold = false; rxTopic = S.react && c && c.group !== 'own' && !(cur.it.own === -1) ? RXT + c.num : ''; for (const t of TOP.keys()) if (t.startsWith(RXT)) TOP.delete(t); if (rxTopic) { TOP.set(rxTopic, rxIn); TOP.set(rxTopic + '/w', seeIn) } LINKS.forEach(rxSub); seeT = 0; setTimeout(() => beat('j'), 500) }, 600) }

/* Zuschauer auf demselben Sender: jedes Gerät meldet sich alle 30 Sekunden mit seiner Zufallskennung */
let seen = new Map(), seeT = 0, seeA = 0;
function beat(k = 'b') { if (rxTopic) mPub(rxTopic + '/w', rxMe + '.' + k) }
function leave() { beat('x'); seen.clear(); paintSeen() }
function seeIn(m) {
  const q = /^([a-z0-9]{1,12})\.([bjx])$/.exec(m); if (!q || q[1] === rxMe) return; if (q[2] === 'x') seen.delete(q[1]); else if (seen.size < 999 || seen.has(q[1])) seen.set(q[1], Date.now());
  if (q[2] === 'j' && Date.now() - seeA > 4000) { seeA = Date.now(); setTimeout(beat, Math.random() * 1200) } paintSeen()
}
function paintSeen() { const n = rxTopic && S.react ? seen.size + 1 : 0; $$('.see').forEach(e => { e.hidden = n < 2; e.lastElementChild.textContent = n + ' watching' }) }
setInterval(() => { const n = Date.now(); for (const [k, t] of seen) if (n - t > 75000) seen.delete(k); if (n - seeT > 30000) { seeT = n; beat() } paintSeen() }, 5000);
addEventListener('pagehide', () => beat('x'));
let rxNeed = false; function rxSet() { const on = (S.react || rxNeed) && !document.hidden; document.body.classList.toggle('noreact', !S.react); if (on === rxOn) return rxTune(); if (!on) leave(); rxOn = on; LINKS.forEach(L => { clearTimeout(L.t); if (on) { L.wait = 3000; rxOpen(L) } else { const w = L.ws; L.ws = null; L.up = false; clearInterval(L.p); w?.close() } }); rxTune() }
document.addEventListener('visibilitychange', rxSet);
$('#react').addEventListener('click', e => { const b = e.target.closest('.rb'); if (b) { rxSend(+b.dataset.rx, b); osd(true) } });

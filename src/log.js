/* ---------- Fehlerprotokoll: bleibt auf dem Gerät, bis man es selbst kopiert oder teilt ---------- */
const LOG = (() => { try { return JSON.parse(localStorage.getItem('millenial.log')) || [] } catch { return [] } })(); let logT = 0, logW = [];
function log(k, m) {
  m = String(m).replace(/\s+/g, ' ').slice(0, 300); const n = Date.now(), l = LOG[LOG.length - 1]; if (l && l[1] === k && l[2] === m) { l[0] = n; l[3] = (l[3] || 1) + 1 } else LOG.push([n, k, m]); if (LOG.length > 300) LOG.splice(0, LOG.length - 300);
  clearTimeout(logT); logT = setTimeout(() => { try { localStorage.setItem('millenial.log', JSON.stringify(LOG)) } catch { } }, 400); if (k === 'error') paintLog()
}
const logCount = () => LOG.filter(x => /^(error|video|crash)$/.test(x[1])).reduce((s, x) => s + (x[3] || 1), 0);
function paintLog() { const e = document.querySelector('#logN'); if (e) { const n = logCount(); e.textContent = n ? `${n} ${n === 1 ? 'problem' : 'problems'} noted` : 'Nothing has gone wrong so far' } }
addEventListener('error', e => { if (e.message) log('error', `${e.message} @${e.lineno}:${e.colno} ${(e.error?.stack || '').split('\n').slice(1, 4).map(x => x.trim().replace(/https?:\S*\/|blob:\S*\//g, '')).join(' < ')}`) });
addEventListener('unhandledrejection', e => { const r = e.reason; if (r?.name === 'AbortError' || r?.name === 'NotAllowedError') return; log('error', 'promise: ' + (r?.message || r) + ' ' + (r?.stack || '').split('\n').slice(1, 3).map(x => x.trim().replace(/https?:\S*\//g, '')).join(' < ')) });
addEventListener('offline', () => log('net', 'offline')); addEventListener('online', () => log('net', 'online'));

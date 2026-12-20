/* Neuere Senderliste aus dem letzten Online-Abgleich übernehmen. Startet die App damit nicht, gilt wieder die eingebaute. */
try {
  const L = localStorage, raw = !/^http/.test(location.protocol) || / FTV(-TV)?\//.test(navigator.userAgent) ? L.getItem('millenial.list') : null;
  if (raw) { if (L.getItem('millenial.listTry')) { L.removeItem('millenial.list'); L.removeItem('millenial.listTry') } else { const o = JSON.parse(raw); if (o.v > LISTV) { L.setItem('millenial.listTry', '1'); LIB = o.lib; Object.assign(PIX, o.pix); TILE = o.tile || TILE; GROUPS = o.groups || GROUPS; CHANNELS = o.ch.map(([num, key, name, desc, group, hue]) => ({ num, key, name, desc, group, hue })); LISTV = o.v } else L.removeItem('millenial.list') } }
} catch (e) { try { localStorage.removeItem('millenial.list'); localStorage.removeItem('millenial.listTry') } catch { } }

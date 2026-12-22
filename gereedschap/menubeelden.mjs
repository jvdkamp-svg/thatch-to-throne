// Maakt de menubeelden opnieuw uit gereedschap/schilder.js. Alleen nodig als het tafereel of de titel verandert.
import fs from 'node:fs';
import { start, server } from './browser.mjs';
const s = await server(new URL('..', import.meta.url).pathname), b = await start(), p = await b.newPage(); p.on('pageerror', (e) => console.log('FOUT', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
fs.writeFileSync('assets/_leeg.html', '<!doctype html><title>x</title>'); await p.goto(s.adres + 'assets/_leeg.html'); const wil = process.argv[2]?.split(',');
const TAAK = { 'tafereel-staand': [900, 1950, { brandpunt: 1380, pitch: -0.08, zon: [-0.115, 0.335], kasteel: 0.2, breedte: 3.4 }], 'tafereel-liggend': [1800, 860, { brandpunt: 1020, pitch: 0.2, zon: [-0.2, 0.345], kasteel: 0.5, breedte: 8.2 }], titel: null };
for (const [naam, t] of Object.entries(TAAK)) {
  if (wil && !wil.includes(naam)) continue;
  const d = await p.evaluate(async (t) => { const S = await import('/gereedschap/schilder.js'); const c = t ? S.schilderTafereel(document.createElement('canvas'), ...t) : S.schilderTitel(); return c.toDataURL('image/webp', t ? 0.76 : 0.86).split(',')[1]; }, t);
  fs.writeFileSync(`assets/${naam}.webp`, Buffer.from(d, 'base64')); console.log(naam, Math.round(d.length * 0.75 / 1024) + ' kB');
}
fs.unlinkSync('assets/_leeg.html'); await b.close(); s.close();

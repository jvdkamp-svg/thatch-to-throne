// Maakt de app-iconen opnieuw uit src/ui/embleem.js (alleen nodig als het embleem verandert).
import fs from 'node:fs';
import { start, server } from './browser.mjs';
const s = await server(new URL('..', import.meta.url).pathname), b = await start(), p = await b.newPage();
fs.writeFileSync('assets/_leeg.html', '<!doctype html><title>x</title>');
await p.goto(s.adres + 'assets/_leeg.html');
for (const [naam, maat, veilig] of [['icoon-512', 512, 1], ['icoon-192', 192, 1], ['icoon-180', 180, 1], ['icoon-maskeer-512', 512, 0.8]]) {
  const d = await p.evaluate(async ([maat, veilig]) => {
    const { tekenEmbleem } = await import('/src/ui/embleem.js'); const c = document.createElement('canvas'); c.width = c.height = maat;
    tekenEmbleem(c.getContext('2d'), maat, { veilig }); return c.toDataURL('image/png').split(',')[1];
  }, [maat, veilig]);
  fs.writeFileSync(`assets/${naam}.png`, Buffer.from(d, 'base64'));
}
fs.unlinkSync('assets/_leeg.html'); await b.close(); s.close(); console.log('iconen klaar');

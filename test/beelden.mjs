// Schermafbeeldingen op telefoonformaat, bediend met echte aanrakingen. Resultaat in beelden/.
import fs from 'node:fs';
import { start, server } from '../gereedschap/browser.mjs';
fs.mkdirSync('beelden', { recursive: true });
const s = await server(new URL('../docs', import.meta.url).pathname), b = await start(), fouten = [];
const FORMATEN = { staand: [390, 844], liggend: [844, 390], klein: [360, 640], tablet: [820, 1180] };
const wil = process.argv[2]?.split(',');
for (const [naam, [w, h]] of Object.entries(FORMATEN)) {
  if (wil && !wil.includes(naam)) continue;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: naam === 'tablet' ? 1 : 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => fouten.push(naam + ': ' + e.message)); p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels|blocked by Playwright/.test(m.text())) fouten.push(naam + ': ' + m.text()); });
  await p.addInitScript(() => localStorage.setItem('thatch-to-throne/instellingen', JSON.stringify({ kwaliteit: 'mooi', grootte: 'klein' })));
  await p.goto(s.adres); await p.waitForFunction(() => window.__spel, null, { timeout: 120000 });
  const stil = () => p.evaluate(() => { __spel.pauze(true); });
  const foto = async (n) => { await p.evaluate(() => { for (let i = 0; i < 3; i++) __spel.stap(0.3); }); await p.screenshot({ path: `beelden/${naam}-${n}.png` }); };
  await stil(); await p.evaluate(() => { __spel.wereld(7); }); await p.waitForTimeout(700); await foto('1-start');
  await p.tap('#naarInstellingen'); await foto('2-instellingen'); await p.tap('#sluitMenu');
  await p.tap('#verken'); await p.evaluate(() => __spel.wereld(7)); await foto('3-hof');
  await p.evaluate(() => { const s = __spel; s.cam.x = s.kaart.N / 2; s.cam.z = s.kaart.N / 2; s.cam.afstand = 21; s.stap(0.1); });
  await p.touchscreen.tap(w / 2, h * 0.36); await foto('4-rivier');
  await p.evaluate(() => { __spel.cam.afstand = 13; __spel.cam.x -= 9; }); await foto('5-dichtbij');
  await p.evaluate(() => { __spel.cam.afstand = 52; }); await foto('6-ver');
  await p.tap('#menuknop'); await foto('7-menu');
  // Elke zichtbare knop moet groot genoeg zijn en bovenop liggen.
  for (const m of await p.evaluate(() => [...document.querySelectorAll('button')].filter((k) => k.offsetParent && !k.closest('[hidden]')).map((k) => { const r = k.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const dekt = document.querySelector('#menu').hidden || k.closest('#menu'); return { n: k.id || k.textContent, w: r.width, h: r.height, vrij: !dekt || k.contains(o), in: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; })))
    if (m.w < 44 || m.h < 44 || !m.vrij || !m.in) fouten.push(`${naam}: knop ${JSON.stringify(m)}`);
  console.log(naam, 'klaar'); await c.close();
}
await b.close(); s.close();
if (fouten.length) { console.log([...new Set(fouten)].slice(0, 20).join('\n')); process.exit(1); } console.log('geen fouten');

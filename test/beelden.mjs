// Schermafbeeldingen op telefoonformaat, bediend met echte aanrakingen. Resultaat in beelden/.
import fs from 'node:fs';
import { start, server } from '../gereedschap/browser.mjs';
fs.mkdirSync('beelden', { recursive: true });
const s = await server(new URL('../docs', import.meta.url).pathname), b = await start(), fouten = [];
const FORMATEN = { staand: [390, 844], liggend: [844, 390], klein: [360, 640], tablet: [820, 1180] }, wil = process.argv[2]?.split(',');
for (const [naam, [w, h]] of Object.entries(FORMATEN)) {
  if (wil && !wil.includes(naam)) continue;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: naam === 'tablet' ? 1 : 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => fouten.push(naam + ': ' + e.message)); p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels|blocked by Playwright/.test(m.text())) fouten.push(naam + ': ' + m.text()); });
  await p.addInitScript(() => localStorage.setItem('thatch-to-throne/instellingen', JSON.stringify({ kwaliteit: 'mooi', grootte: 'klein' })));
  await p.goto(s.adres); await p.waitForFunction(() => window.__spel, null, { timeout: 120000 }); await p.evaluate(() => __spel.pauze(true)); await p.waitForTimeout(700);
  const foto = async (n) => { await p.evaluate(() => { for (let i = 0; i < 3; i++) __spel.stap(0.06); }); await p.screenshot({ path: `beelden/${naam}-${n}.png` }); await knoppen(n); };
  // Elke zichtbare knop moet groot genoeg zijn, in beeld vallen en bovenop liggen.
  const knoppen = async (n) => { for (const m of await p.evaluate(() => [...document.querySelectorAll('button')].filter((k) => k.offsetParent && !k.closest('[hidden]')).map((k) => { const r = k.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), geldt = document.querySelector('#menu').hidden || k.closest('#menu'); return { n: k.id || k.getAttribute('aria-label') || k.textContent, w: Math.round(r.width), h: Math.round(r.height), vrij: !geldt || k.contains(o) || k.disabled, in: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, past: k.scrollWidth <= k.clientWidth + 1 }; }))) if (m.w < 44 || m.h < 44 || !m.vrij || !m.in || (!m.past && m.n !== 'werkloos')) fouten.push(`${naam} ${n}: knop ${JSON.stringify(m)}`); };
  const sim = (sec) => p.evaluate((n) => { for (let i = 0; i < n * 20; i++) __spel.spel.stap(); }, sec);
  const plek = (x, z, y = 0.5) => p.evaluate(([x, z, y]) => { const s = __spel; s.cam.werkBij(); return s.cam.naarScherm(x, s.bed.y(x, z) + y, z); }, [x, z, y]);
  const kijk = (x, z, a) => p.evaluate(([x, z, a]) => { const c = __spel.cam; c.x = x; c.z = z; c.afstand = a; c.y = undefined; c.werkBij(); }, [x, z, a]);
  await foto('1-start');
  await p.tap('#nieuw'); await p.evaluate(() => __spel.begin(7)); await foto('2-nieuw');
  // Dorpeling aantikken, dan een huis laten bouwen.
  const e = await p.evaluate(() => { const q = [...__spel.spel.eenheden.values()][1]; return [q.x, q.z]; }); let t = await plek(...e); await p.touchscreen.tap(t.x, t.y); await foto('3-dorpeling');
  if (!(await p.evaluate(() => __spel.bed.wie.size))) fouten.push(naam + ': dorpeling niet gekozen');
  await p.tap('[aria-label="Huis"]'); await foto('4-plaatsen'); await p.tap('#bouwJa'); await sim(13); await foto('5-aanbouw');
  if (!(await p.evaluate(() => [...__spel.spel.gebouwen.values()].some((g) => g.soort === 'huis')))) fouten.push(naam + ': huis niet geplaatst');
  // Een gegroeid dorp.
  await p.evaluate(() => { const S = __spel.spel, P = S.spelers[0]; P.voorraad.hout = 1200; P.voorraad.voedsel = 900; const w = [...S.eenheden.values()], h = [...S.gebouwen.values()].find((g) => g.soort === 'hof'), st = (n, soort) => { const e = w[n], r = S.dichtsteBron(e, [soort], e.x, e.z, 30); if (r != null) S.opdracht({ doe: 'verzamel', wie: [e.id], doel: r }); return S.bron(r); };
    for (let i = 0; i < 9; i++) w.push(S.zetEenheid('dorpeling', 0, h.x + 2.5 + (i % 3) * 0.5, h.z + 3 + ((i / 3) | 0) * 0.5)); const z = (soort, x, y, van) => { const m = { akker: 3 }[soort] || 2; for (let r = van; r < 14; r += 0.5) for (let a = 0; a < 20; a++) { const i = Math.round(x + Math.cos(a / 20 * 6.283) * r - m / 2), j = Math.round(y + Math.sin(a / 20 * 6.283) * r - m / 2); if (S.toets(soort, i, j).ok) { const g = S.zetGebouw(soort, 0, i, j, true); return g; } } };
    const boom = st(0, 'boom'), zil = st(4, 'zilver'), bes = st(6, 'bes'); st(1, 'boom'); st(5, 'zilver'); st(7, 'bes'); st(3, 'steen'); st(2, 'schaap'); st(12, 'boom'); z('houtloods', boom.x, boom.z, 1.5); z('mijnhut', zil.x, zil.z, 2); z('molen', h.x + 5, h.z + 2, 0); z('huis', h.x + 4, h.z - 3, 0); z('huis', h.x + 7, h.z - 3, 0); for (const n of [8, 9]) { const g = z('akker', h.x + 1, h.z + 5, 0); S.opdracht({ doe: 'verzamel', wie: [w[n].id], doel: 'a' + g.id }); } S.opdracht({ doe: 'plaats', gebouw: 'huis', ...(() => { for (let r = 5; r < 12; r++) for (let a = 0; a < 20; a++) { const i = Math.round(h.x + Math.cos(a) * r), j = Math.round(h.z + Math.sin(a) * r); if (S.toets('huis', i, j).ok) return { i, j }; } })(), wie: [w[10].id, w[11].id] }); __spel.bed.wis(); });
  await sim(14); await foto('6-dorp');
  const hof = await p.evaluate(() => { const h = [...__spel.spel.gebouwen.values()].find((g) => g.soort === 'hof'); return [h.x, h.z]; }); await kijk(hof[0] + 1, hof[1] + 1.5, 23); t = await plek(hof[0], hof[1], 0.9); await p.touchscreen.tap(t.x, t.y); await p.evaluate(() => { __spel.stap(0.05); });
  await p.tap('[aria-label="Dorpeling"]'); await p.evaluate(() => __spel.stap(0.2)); await p.tap('[aria-label="Dorpeling"]'); await sim(6); await foto('7-hof'); if ((await p.evaluate(() => [...__spel.spel.gebouwen.values()].find((g) => g.soort === 'hof').rij.length)) !== 2) fouten.push(naam + ': trainen via knop werkt niet');
  // Lang drukken op een knop toont uitleg.
  const k = await (await p.$('[aria-label="Dorpeling"]')).boundingBox(), cdp = await c.newCDPSession(p), raak = (type, ...pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt.map(([x, y], id) => ({ x, y, id })) });
  await raak('touchStart', [k.x + 20, k.y + 20]); await p.waitForTimeout(500); await foto('8-uitleg'); await raak('touchEnd');
  // Kader slepen.
  await p.evaluate(() => { __spel.bed.wis(); __spel.stap(0.2); }); await p.tap('#kaderknop'); await kijk(hof[0] + 1, hof[1] + 3, 30); await raak('touchStart', [20, 70]); for (let i = 1; i < 9; i++) await raak('touchMove', [20 + i * (w - 90) / 8, 70 + i * (h * 0.45) / 8]); await foto('9-kader'); await raak('touchEnd'); await p.waitForTimeout(100); await foto('10-groep'); if (!(await p.evaluate(() => __spel.bed.wie.size > 1))) fouten.push(naam + ': kader kiest geen groep');
  await kijk(hof[0] + 2, hof[1] + 3, 44); await p.evaluate(() => __spel.bed.wis()); await foto('11-ver'); await p.tap('#menuknop'); await foto('12-menu');
  console.log(naam, 'klaar'); await c.close();
}
await b.close(); s.close();
if (fouten.length) { console.log([...new Set(fouten)].slice(0, 24).join('\n')); process.exit(1); } console.log('geen fouten');

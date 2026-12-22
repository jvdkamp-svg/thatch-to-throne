// Browser zonder beeldscherm voor tests en iconen. Playwright is alleen hiervoor nodig, niet voor het bouwen.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const req = createRequire(import.meta.url);
let pw; for (const p of ['playwright', '/opt/npm-tools/node_modules/playwright']) { try { pw = req(p); break; } catch { /* volgende */ } }
if (!pw) throw new Error('Playwright ontbreekt: npm i -D playwright');
export const start = () => pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp' };
// Kleine server die, net als GitHub Pages, bestanden tien minuten laat bewaren.
export function server(map) {
  const s = http.createServer((q, a) => {
    if (s.uit) { q.socket.destroy(); return; }
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const f = path.join(s.map, path.normalize(u));
    if (!fs.existsSync(f)) { a.writeHead(404); a.end(); return; }
    a.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }); a.end(fs.readFileSync(f));
  });
  s.map = map; s.uit = false;
  return new Promise((r) => s.listen(0, '127.0.0.1', () => { s.adres = `http://127.0.0.1:${s.address().port}/`; r(s); }));
}

// Test van de app zelf: aanraking, offline spelen, en of een update na herladen echt binnenkomt.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { start, server } from '../gereedschap/browser.mjs';
const wortel = new URL('..', import.meta.url).pathname, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kea-'));
const bouw = (v) => { const d = path.join(tmp, v); execFileSync('node', [path.join(wortel, 'bouw.mjs'), '--uit', d, '--versie', v], { stdio: 'ignore' }); return d; };
const A = bouw('9.0.0'), B = bouw('9.0.1');
const s = await server(A), b = await start(), c = await b.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true }), p = await c.newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(e.message));
const op = () => p.waitForFunction(() => window.__spel?.toestand === 'start', null, { timeout: 120000 });
const versie = () => p.evaluate(() => [__spel.versie, document.querySelector('.versie').textContent]);
const offlineKlaar = () => p.waitForFunction(() => document.querySelector('#status').textContent === 'Offline klaar', null, { timeout: 60000 });
const ok = (t) => console.log('ok  ' + t);

await p.goto(s.adres); await op(); await offlineKlaar(); assert.deepEqual(await versie(), ['9.0.0', '9.0.0']); ok('app start en is offline klaar');

// Slepen en knijpen via echte aanraakgebeurtenissen.
await p.tap('#verken'); const cdp = await c.newCDPSession(p);
const raak = (type, ...pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt.map(([x, y], id) => ({ x, y, id })) });
const cam = () => p.evaluate(() => ({ x: __spel.cam.x, z: __spel.cam.z, a: __spel.cam.afstand, onder: __spel.cam.opVlak(195, 300) }));
const c0 = await cam(); await raak('touchStart', [195, 300]); for (let i = 1; i <= 8; i++) await raak('touchMove', [195 - i * 12, 300 - i * 6]);
await p.waitForTimeout(150); const c1 = await cam(); await raak('touchEnd'); assert.ok(Math.hypot(c1.x - c0.x, c1.z - c0.z) > 1.5); ok('slepen schuift de kaart');
await p.waitForTimeout(500); const c2 = await cam(); await raak('touchStart', [150, 300], [240, 300]); for (let i = 1; i <= 8; i++) await raak('touchMove', [150 - i * 8, 300], [240 + i * 8, 300]);
await p.waitForTimeout(100); const c3 = await cam(); await raak('touchEnd');
assert.ok(c3.a < c2.a * 0.75, `zoom ${c2.a} naar ${c3.a}`); assert.ok(Math.hypot(c3.onder.x - c2.onder.x, c3.onder.z - c2.onder.z) < 1.2, 'punt onder vingers verschoof'); ok('knijpen zoomt rond de vingers');
await p.tap('#minikaart'); const m = await cam(); const N = await p.evaluate(() => __spel.kaart.N); assert.ok(Math.abs(m.x - N / 2) < 3 && Math.abs(m.z - N / 2) < 3); ok('tik op de minikaart verplaatst het beeld');

s.uit = true; await p.reload(); await op(); assert.equal((await versie())[0], '9.0.0'); ok('offline herladen werkt');
s.uit = false; s.map = B; await p.reload(); await op(); assert.deepEqual(await versie(), ['9.0.1', '9.0.1']); ok('update is na EEN keer herladen zichtbaar');
await offlineKlaar(); await p.waitForFunction(async () => (await caches.keys()).join() === 'thatch-to-throne-9.0.1', null, { timeout: 30000 }); ok('oude opslag is opgeruimd');
const ic = await p.evaluate(async () => { const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(); return m.icons.map((i) => i.src); });
assert.ok(ic.every((i) => i.includes('9.0.1'))); ok('manifest verwijst naar het nieuwe icoon');
s.uit = true; await p.reload(); await op(); assert.equal((await versie())[0], '9.0.1'); ok('nieuwe versie werkt ook offline'); s.uit = false;

// Update terwijl de app openstaat: er komt een melding met een knop.
s.map = A; await p.reload(); await op(); await offlineKlaar(); s.map = B; await p.tap('#naarInstellingen'); await p.tap('#zoekUpdate');
await p.waitForSelector('#update:not([hidden])'); await p.tap('#vernieuw'); await p.waitForFunction(() => window.__spel?.versie === '9.0.1', null, { timeout: 120000 }); await op(); ok('melding en knop Vernieuw werken');

// Een ander spel op hetzelfde adres wist alle opslag: de app moet zich herstellen.
await offlineKlaar(); await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); await caches.open('ander-spel'); });
await p.reload(); await op(); await offlineKlaar(); s.uit = true; await p.reload(); await op(); ok('offline-opslag herstelt zich na wissen door een ander spel');
assert.ok(await p.evaluate(() => caches.has('ander-spel'))); ok('opslag van andere spellen blijft staan');
assert.deepEqual(fouten, []); await b.close(); s.close(); fs.rmSync(tmp, { recursive: true }); console.log('apptests geslaagd');

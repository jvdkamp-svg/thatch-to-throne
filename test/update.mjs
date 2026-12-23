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
const op = async () => { await p.waitForFunction(() => window.__spel?.toestand === 'titel', null, { timeout: 120000 }); await p.waitForTimeout(700); await p.tap('#tik'); await p.waitForFunction(() => __spel.toestand === 'start'); };
const versie = () => p.evaluate(() => [__spel.versie, document.querySelector('.versie').textContent]);
const offlineKlaar = () => p.waitForFunction(() => document.querySelector('#status').textContent === 'Offline klaar', null, { timeout: 60000 });
const ok = (t) => console.log('ok  ' + t);

await p.goto(s.adres); await op(); await offlineKlaar(); await p.waitForFunction(() => __spel.geluid.ctx?.state === 'running' && __spel.geluid.wil === 'titel' && __spel.geluid.stukNu.noten.length > 0, null, { timeout: 30000 }); ok('geluid start na de eerste aanraking, met de titelmuziek'); assert.deepEqual(await versie(), ['9.0.0', '9.0.0']); ok('app start en is offline klaar');

// Slepen en knijpen via echte aanraakgebeurtenissen.
await p.tap('#nieuw'); await p.tap('#begin'); const cdp = await c.newCDPSession(p);
const raak = (type, ...pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt.map(([x, y], id) => ({ x, y, id })) });
const cam = () => p.evaluate(() => ({ x: __spel.cam.x, z: __spel.cam.z, a: __spel.cam.afstand, onder: __spel.cam.opVlak(195, 300) }));
const c0 = await cam(); await raak('touchStart', [195, 300]); for (let i = 1; i <= 8; i++) await raak('touchMove', [195 - i * 12, 300 - i * 6]);
await p.waitForTimeout(150); const c1 = await cam(); await raak('touchEnd'); assert.ok(Math.hypot(c1.x - c0.x, c1.z - c0.z) > 1.5); ok('slepen schuift de kaart');
await p.waitForTimeout(500); const c2 = await cam(); await raak('touchStart', [150, 300], [240, 300]); for (let i = 1; i <= 8; i++) await raak('touchMove', [150 - i * 8, 300], [240 + i * 8, 300]);
await p.waitForTimeout(100); const c3 = await cam(); await raak('touchEnd');
assert.ok(c3.a < c2.a * 0.75, `zoom ${c2.a} naar ${c3.a}`); assert.ok(Math.hypot(c3.onder.x - c2.onder.x, c3.onder.z - c2.onder.z) < 1.2, 'punt onder vingers verschoof'); ok('knijpen zoomt rond de vingers');
// Echt spelen: een schaap laten slachten met twee tikken, en het dorp overleeft herladen.
const punt = (f) => p.evaluate(f), midden = async (x, z) => { await p.evaluate(([x, z]) => { __spel.cam.x = x; __spel.cam.z = z; __spel.cam.afstand = 23; __spel.cam.werkBij(); }, [x, z]); await p.waitForTimeout(250); };
const st = await punt(() => { const q = __spel.spel, e = [...q.eenheden.values()][0], b = [...q.bronnen.values()].filter((o) => o.soort === 'bes').sort((a, c) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(c.x - e.x, c.z - e.z))[0]; return { e: [e.x, e.z], b: [b.x, b.z] }; });
const opScherm = (x, z, h) => p.evaluate(([x, z, h]) => __spel.cam.naarScherm(x, __spel.bed.y(x, z) + h, z), [x, z, h]);
await midden(...st.e); let q = await opScherm(...st.e, 0.5); await p.touchscreen.tap(q.x, q.y); assert.equal(await punt(() => __spel.bed.wie.size), 1); ok('tik kiest een dorpeling');
await midden(...st.b); q = await opScherm(...st.b, 0.25); await p.waitForTimeout(400); await p.touchscreen.tap(q.x, q.y); assert.equal(await punt(() => [...__spel.spel.eenheden.values()].find((e) => __spel.bed.wie.has(e.id)).taak?.bij), 'bes'); ok('tweede tik stuurt hem aan het werk');
await punt(() => { for (let i = 0; i < 1200; i++) __spel.spel.stap(); }); const oogst = await punt(() => __spel.spel.spelers[0].verzameld.voedsel); assert.ok(oogst >= 10);
await p.reload(); await op(); await p.tap('#doorgaan'); assert.equal(await punt(() => __spel.spel.spelers[0].verzameld.voedsel), oogst); ok('dorp is na sluiten en openen terug');
// Opslagplekken: opslaan, nieuw spel, en het oude spel blijft als 'vorig' en op zijn plek te openen, ook na herladen.
await p.tap('#menuknop'); await p.tap('#menuOpslaan'); await p.tap('[data-plek=plek3]'); await p.tap('#doePlek'); assert.ok(await punt(() => document.querySelector('#plekdetail img').src.length > 1000), 'plaatje ontbreekt'); await p.tap('#sluitOpslag'); await p.tap('#naarStart'); await p.tap('#nieuw'); await p.tap('#begin'); assert.equal(await punt(() => __spel.spel.spelers[0].verzameld.voedsel), 0); await p.reload(); await op(); await p.tap('#naarLaden'); assert.equal(await punt(() => document.querySelectorAll('.plekrij').length), 3); await p.tap('[data-plek=vorig]'); await p.tap('#doePlek'); assert.equal(await punt(() => __spel.spel.spelers[0].verzameld.voedsel), oogst); await p.tap('#menuknop'); await p.tap('#menuLaden'); await p.tap('[data-plek=plek3]'); await p.tap('#doePlek'); assert.equal(await punt(() => __spel.spel.spelers[0].verzameld.voedsel), oogst); ok('opslaan en laden op eigen plekken; een nieuw spel wist het oude niet');
// Een spel van voor versie 0.6 heeft geen gegevensblad en moet gewoon te openen zijn.
await p.reload(); await op(); await p.evaluate((t) => { localStorage.setItem('thatch-to-throne/opslag', JSON.stringify(t)); localStorage.removeItem('thatch-to-throne/opslag-blad'); }, fs.readFileSync(path.join(wortel, 'test/opslag-v050.json'), 'utf8')); await p.reload(); await op(); await p.tap('#doorgaan'); assert.equal(await punt(() => __spel.toestand), 'spel'); assert.ok(await punt(() => __spel.spel.tik >= 10800)); ok('automatisch bewaard spel uit 0.5 opent in de nieuwe versie');
// Een heel potje in de echte app: opgeven, eindscherm, terug naar start. Eerst een los potje zodat het dorp hierboven blijft staan.
await p.tap('#menuknop'); await p.tap('#geefOp'); await p.tap('#geefOp'); await p.waitForSelector('#einde:not([hidden])', { timeout: 60000 }); assert.equal(await punt(() => document.querySelector('#eindTitel').textContent), 'Verslagen'); assert.ok(await punt(() => document.querySelectorAll('#stand tbody tr').length) === 7); await p.tap('#eindStart'); assert.ok(await punt(() => document.querySelector('#doorgaan').hidden)); await p.tap('#naarLaden'); assert.ok(await punt(() => !document.querySelector('[data-plek=opslag]') && document.querySelector('[data-plek=plek3]'))); await p.tap('#sluitOpslag'); assert.ok(await punt(() => ['winst', 'verlies'].includes(__spel.geluid.slotstuk) || __spel.geluid.wil === 'titel')); ok('opgeven, eindscherm en terug naar het startscherm');
await p.tap('#nieuw'); await p.tap('#begin');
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
assert.ok(await p.evaluate(() => document.querySelector('#titel').naturalWidth > 0), 'titelbeeld ontbreekt offline'); assert.deepEqual(fouten, []); await b.close(); s.close(); fs.rmSync(tmp, { recursive: true }); console.log('apptests geslaagd');

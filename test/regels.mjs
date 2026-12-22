// Automatische tests van de spelregels. Draait zonder browser; elke fase voegt hier tests toe.
import assert from 'node:assert/strict';
import { BALANS } from '../src/balans.js';
import { maakKaart, tegelVan, bereikbaar, hoogteOpKaart, GROND } from '../src/sim/kaart.js';
let n = 0; const test = (naam, f) => { try { f(); n++; } catch (e) { console.error('FOUT  ' + naam + '\n  ' + e.message); process.exitCode = 1; } };

const kaarten = []; for (const g of BALANS.kaartgroottes) for (let k = 1; k <= (g.tegels > 130 ? 4 : 12); k++) kaarten.push(maakKaart({ kiem: k * 7919, tegels: g.tegels }));

test('zelfde kiem geeft dezelfde wereld', () => {
  const a = maakKaart({ kiem: 42 }), b = maakKaart({ kiem: 42 }), c = maakKaart({ kiem: 43 });
  assert.deepEqual(a.hoogte, b.hoogte); assert.deepEqual(a.bomen, b.bomen); assert.notDeepEqual(a.hoogte, c.hoogte);
});
test('beide startplaatsen zijn exact gelijk (gespiegeld land)', () => {
  for (const k of kaarten) for (let t = 0; t < k.N * k.N; t++) { const s = k.N * k.N - 1 - t; assert.equal(k.grond[t], k.grond[s], `kiem ${k.kiem} tegel ${t}`); assert.equal(k.vrij[t], k.vrij[s], `kiem ${k.kiem} vrij ${t}`); }
});
test('je kunt te voet van hof naar hof', () => {
  for (const k of kaarten) assert.equal(bereikbaar(k, k.starts[0].x, k.starts[0].z)[tegelVan(k, k.starts[1].x, k.starts[1].z)], 1, `kiem ${k.kiem} maat ${k.N}`);
});
test('startterrein is vrij, droog en vlak', () => {
  for (const k of kaarten) for (const s of k.starts) for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) {
    const h = hoogteOpKaart(k, s.x + x, s.z + z); assert.ok(h > 0.3, `kiem ${k.kiem} hoogte ${h}`);
    assert.ok(k.vrij[tegelVan(k, s.x + x, s.z + z)], `kiem ${k.kiem} geblokkeerd`);
  }
});
test('genoeg bos, en bomen staan nooit in diep water', () => {
  for (const k of kaarten) { const d = k.bomen.length / (k.N * k.N); assert.ok(d > 0.08 && d < 0.5, `kiem ${k.kiem} bosdeel ${d.toFixed(2)}`); for (const b of k.bomen) assert.notEqual(k.grond[tegelVan(k, b.x, b.z)], GROND.DIEP); }
});
console.log(`${n} regeltests geslaagd op ${kaarten.length} werelden`);

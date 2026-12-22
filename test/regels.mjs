// Automatische tests van de spelregels. Draait zonder browser; elke fase voegt hier tests toe.
import assert from 'node:assert/strict';
import { BALANS } from '../src/balans.js';
import { maakKaart, tegelVan, bereikbaar, hoogteOpKaart, GROND } from '../src/sim/kaart.js';
import { Spel } from '../src/sim/spel.js';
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

// ---------- Fase 1 ----------
const loop = (s, sec) => { for (let i = 0; i < sec * BALANS.tikkenPerSeconde; i++) s.stap(); };
const eerste = (s, soort) => [...s.gebouwen.values()].find((g) => g.soort === soort);
const mensen = (s) => [...s.eenheden.values()];
const plekVoor = (s, soort, x, z, van = 0, max = 20) => { const m = BALANS.gebouwen[soort].maat; for (let r = van; r < max; r++) for (let a = 0; a < 24; a++) { const i = Math.round(x + Math.cos(a / 24 * 6.283) * r - m / 2), j = Math.round(z + Math.sin(a / 24 * 6.283) * r - m / 2); if (s.toets(soort, i, j).ok) return [i, j]; } return null; };
const bronVan = (s, e, soort) => s.dichtsteBron(e, [soort], e.x, e.z, 40);

test('rond elk hof liggen genoeg bessen, schapen, steen, zilver en bomen', () => {
  for (const k of kaarten) for (const st of k.starts) {
    const bij = (soort, r) => k.bronnen.filter((b) => b.soort === soort && Math.hypot(b.x - st.x, b.z - st.z) < r).length, bomen = k.bomen.filter((b) => Math.hypot(b.x - st.x, b.z - st.z) < 17).length;
    assert.ok(bij('bes', 16) >= 6 && bij('schaap', 14) >= 6 && bij('zilver', 19) >= 5 && bij('steen', 19) >= 4, `kiem ${k.kiem} maat ${k.N}: bes ${bij('bes', 16)} schaap ${bij('schaap', 14)} zilver ${bij('zilver', 19)} steen ${bij('steen', 19)}`);
    assert.ok(bomen >= 25, `kiem ${k.kiem} bomen ${bomen}`);
  }
});
test('bronnen en bomen staan niet op elkaar', () => { for (const k of kaarten) { const g = new Set(); for (const b of [...k.bronnen, ...k.bomen]) { const t = tegelVan(k, b.x, b.z); assert.ok(!g.has(t), `kiem ${k.kiem} dubbel op ${t}`); g.add(t); } } });

for (const soort of ['boom', 'bes', 'schaap', 'steen', 'zilver']) test('verzamelen en inleveren: ' + soort, () => {
  for (const kiem of [3, 11, 29]) {
    const s = new Spel({ kiem }), e = mensen(s)[0], stof = BALANS.bronnen[soort].stof, voor = s.spelers[0].voorraad[stof];
    const r = bronVan(s, e, soort); assert.ok(r != null, 'geen bron'); s.opdracht({ doe: 'verzamel', wie: [e.id], doel: r }); loop(s, 150);
    assert.ok(s.spelers[0].voorraad[stof] >= voor + 20, `kiem ${kiem}: ${voor} naar ${s.spelers[0].voorraad[stof]}`);
  }
});
test('bouwen kost grondstoffen, meer bouwers zijn sneller, huis geeft woonruimte', () => {
  const tijd = (aantal) => { const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'), w = mensen(s).slice(0, aantal).map((e) => e.id), [i, j] = plekVoor(s, 'huis', h.x, h.z, 4), r = s.opdracht({ doe: 'plaats', gebouw: 'huis', i, j, wie: w }); assert.ok(r.gebouw); assert.equal(s.spelers[0].voorraad.hout, BALANS.begin.hout - 30); let t = 0; while (r.gebouw.bouw < 1 && t < 2000) { s.stap(); t++; } assert.equal(r.gebouw.bouw, 1); assert.equal(s.spelers[0].ruimte, 13); return t; };
  assert.ok(tijd(3) < tijd(1) * 0.75);
});
test('niet bouwen op water, bomen, gebouwen of zonder geld', () => {
  const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'), b = s.kaart.bomen[0], d = s.kaart.grond.indexOf(GROND.DIEP);
  assert.ok(!s.toets('huis', h.i, h.j).ok); assert.ok(!s.toets('huis', Math.floor(b.x), Math.floor(b.z)).ok); assert.ok(!s.toets('huis', d % s.N, (d / s.N) | 0).ok);
  s.spelers[0].voorraad.hout = 5; const [i, j] = plekVoor(s, 'huis', h.x, h.z, 4); assert.match(s.opdracht({ doe: 'plaats', gebouw: 'huis', i, j, wie: [] }).fout, /hout/);
});
test('trainen: kosten, wachtrij, annuleren en stoppen bij woonruimte', () => {
  const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'); s.spelers[0].voorraad.voedsel = 500;
  for (let i = 0; i < 5; i++) assert.ok(!s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' }).fout); assert.ok(s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' }).fout);
  assert.equal(s.spelers[0].voorraad.voedsel, 250); s.opdracht({ doe: 'annuleer', gebouw: h.id, plek: 0 }); assert.equal(s.spelers[0].voorraad.voedsel, 300); s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' });
  loop(s, 100); assert.equal(s.spelers[0].bevolking, 8); assert.ok(s.meldingen.some((m) => /huis/.test(m.tekst)));
});
test('verzamelpunt op een bron zet nieuwe dorpelingen direct aan het werk', () => { const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'), r = bronVan(s, mensen(s)[0], 'bes'), b = s.bron(r); s.opdracht({ doe: 'punt', gebouw: h.id, x: b.x, z: b.z, doel: r }); s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' }); loop(s, 20); assert.equal(mensen(s)[4].taak?.soort, 'verzamel'); });
test('akker: bouwer wordt boer en zaait opnieuw in', () => {
  const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'), [i, j] = plekVoor(s, 'akker', h.x, h.z, 4), g = s.opdracht({ doe: 'plaats', gebouw: 'akker', i, j, wie: [mensen(s)[0].id] }).gebouw; loop(s, 30); assert.equal(s.boerVan(g), mensen(s)[0]);
  g.rest = 3; const hout = s.spelers[0].voorraad.hout; loop(s, 30); assert.ok(g.rest > 200); assert.equal(s.spelers[0].voorraad.hout, hout - 30); assert.ok(s.spelers[0].verzameld.voedsel >= 10);
});
test('gekapte boom verdwijnt, tegel komt vrij, houthakker gaat door met de volgende', () => {
  const s = new Spel({ kiem: 5 }), e = mensen(s)[0], r = bronVan(s, e, 'boom'), n = +r.slice(1), b = s.kaart.bomen[n]; s.boomHout[n] = 4; s.opdracht({ doe: 'verzamel', wie: [e.id], doel: r }); loop(s, 60);
  assert.equal(s.boomHout[n], 0); assert.ok(s.vrij(tegelVan(s.kaart, b.x, b.z))); assert.equal(e.taak?.soort, 'verzamel'); assert.notEqual(e.taak.doel, r);
});
test('grote groep loopt over de voorde zonder vast te lopen', () => {
  for (const kiem of [2, 8, 21, 34]) { const s = new Spel({ kiem }), st = s.kaart.starts[0], d = s.kaart.starts[1]; for (let i = 0; i < 36; i++) s.zetEenheid('dorpeling', 0, st.x + 3 + (i % 6) * 0.4, st.z + 3 + ((i / 6) | 0) * 0.4); s.opdracht({ doe: 'loop', wie: mensen(s).map((e) => e.id), x: d.x, z: d.z }); loop(s, 110);
    for (const e of mensen(s)) { assert.ok(Math.hypot(e.x - d.x, e.z - d.z) < 8, `kiem ${kiem} eenheid ${e.id} op ${e.x.toFixed(1)},${e.z.toFixed(1)}`); assert.ok(s.vrij(tegelVan(s.kaart, e.x, e.z))); } }
});
test('opslaan en laden geeft hetzelfde dorp terug en speelt door', () => {
  const s = new Spel({ kiem: 9 }), w = mensen(s); s.opdracht({ doe: 'verzamel', wie: [w[0].id, w[1].id], doel: bronVan(s, w[0], 'boom') }); s.opdracht({ doe: 'verzamel', wie: [w[2].id], doel: bronVan(s, w[2], 'schaap') }); s.opdracht({ doe: 'train', gebouw: eerste(s, 'hof').id, soort: 'dorpeling' }); loop(s, 70);
  const t = s.bewaar(), l = Spel.laad(t); assert.equal(l.bewaar().length, t.length); assert.deepEqual(l.spelers, s.spelers); assert.deepEqual([...l.op], [...s.op]); assert.deepEqual([...l.kaart.vrij], [...s.kaart.vrij]);
  const h = l.spelers[0].verzameld.hout; loop(l, 60); assert.ok(l.spelers[0].verzameld.hout > h); assert.ok(t.length < 200000);
});
test('zelfde opdrachten geven exact hetzelfde verloop', () => { const doe = () => { const s = new Spel({ kiem: 12 }), w = mensen(s); s.opdracht({ doe: 'verzamel', wie: w.map((e) => e.id), doel: bronVan(s, w[0], 'bes') }); loop(s, 90); return s.bewaar(); }; assert.equal(doe(), doe()); });

// Een heel dorp, een half uur lang, bestuurd door een simpele speler.
export function speelDorp(kiem, minuten, tegels = 96) {
  const s = new Spel({ kiem, tegels }), p = s.spelers[0], h = eerste(s, 'hof'), stil = new Map(); let ergste = 0, langst = 0, vast = 0;
  const tel = (soort) => [...s.gebouwen.values()].filter((g) => g.soort === soort).length;
  for (let sec = 0; sec < minuten * 60; sec++) {
    if (sec % 2 === 0) {
      const w = mensen(s), vrij = w.filter((e) => !e.taak), doel = { boom: 0.38, voedsel: 0.42, zilver: 0.1, steen: 0.1 };
      const nu = { boom: 0, voedsel: 0, zilver: 0, steen: 0 }; for (const e of w) if (e.taak?.soort === 'verzamel') nu[{ bes: 'voedsel', schaap: 'voedsel', akker: 'voedsel' }[e.taak.bij] || e.taak.bij]++;
      const bouw = (soort, x, z, van, wie) => { const q = plekVoor(s, soort, x, z, van); return q && !s.opdracht({ doe: 'plaats', gebouw: soort, i: q[0], j: q[1], wie: [wie.id] }).fout; };
      const bz = [...s.gebouwen.values()].some((g) => g.bouw < 1), wk = w.find((e) => e.taak?.bij === 'boom') || w[0];
      if (!bz && p.ruimte - p.bevolking < 4 && p.voorraad.hout >= 30) bouw('huis', h.x, h.z, 5, wk);
      else if (!bz && p.bevolking > 7 && tel('houtloods') < 1 + p.bevolking / 22 && p.voorraad.hout > 110) { const r = bronVan(s, wk, 'boom'); if (r) { const b = s.bron(r); bouw('houtloods', b.x, b.z, 1, wk); } }
      else if (!bz && p.bevolking > 11 && tel('mijnhut') < 1 && p.voorraad.hout > 110) { const r = bronVan(s, wk, 'zilver'); if (r) { const b = s.bron(r); bouw('mijnhut', b.x, b.z, 1, wk); } }
      for (const e of vrij) { const k = Object.keys(doel).sort((a, b) => nu[a] / doel[a] - nu[b] / doel[b])[0]; let r = k === 'voedsel' ? (bronVan(s, e, 'bes') ?? bronVan(s, e, 'schaap') ?? s.dichtsteBron(e, ['akker'], h.x, h.z, 30)) : bronVan(s, e, k); if (k === 'voedsel' && r == null && p.voorraad.hout >= 50) { if (bouw('akker', h.x, h.z, 4, e)) continue; } r ??= bronVan(s, e, 'boom'); if (r != null) s.opdracht({ doe: 'verzamel', wie: [e.id], doel: r }); nu[k]++; }
      if (h.rij.length < 2 && p.bevolking < 60) s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' });
    }
    const t0 = performance.now(); for (let i = 0; i < 20; i++) { const a = performance.now(); s.stap(); ergste = Math.max(ergste, performance.now() - a); } langst += performance.now() - t0;
    for (const e of s.eenheden.values()) { const q = stil.get(e.id); if (!q || Math.hypot(q.x - e.x, q.z - e.z) > 0.3 || e.werk || !e.taak || e.wacht > 0) stil.set(e.id, { x: e.x, z: e.z, t: sec }); else if (sec - q.t === 12) { vast++; console.log('vast', JSON.stringify(e), sec); } }
    s.gebeurtenissen.length = 0;
  }
  return { s, ergste, gem: langst / (minuten * 1200), vast };
}
test('een dorp groeit een half uur door zonder vastlopers', () => {
  for (const [kiem, tegels] of [[1, 96], [17, 96], [6, 192]]) { const { s, ergste, gem, vast } = speelDorp(kiem, 30, tegels); console.log(`  dorp ${kiem}/${tegels}: ${s.spelers[0].bevolking} inwoners, ${s.gebouwen.size} gebouwen, verzameld ${JSON.stringify(s.spelers[0].verzameld)}, tik ${gem.toFixed(2)} ms (piek ${ergste.toFixed(0)})`); assert.ok(s.spelers[0].bevolking >= 40, `kiem ${kiem}: ${s.spelers[0].bevolking} inwoners`); assert.equal(vast, 0, `kiem ${kiem}: ${vast} keer vastgelopen`); }
});
console.log(`${n} regeltests geslaagd op ${kaarten.length} werelden`);

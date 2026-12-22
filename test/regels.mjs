// Automatische tests van de spelregels. Draait zonder browser; elke fase voegt hier tests toe.
import assert from 'node:assert/strict';
import { BALANS } from '../src/balans.js';
import { maakKaart, tegelVan, bereikbaar, hoogteOpKaart, GROND } from '../src/sim/kaart.js';
import fs from 'node:fs';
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

test('rond elk hof liggen genoeg bessen, schapen, steen, goud en bomen', () => {
  for (const k of kaarten) for (const st of k.starts) {
    const bij = (soort, r) => k.bronnen.filter((b) => b.soort === soort && Math.hypot(b.x - st.x, b.z - st.z) < r).length, bomen = k.bomen.filter((b) => Math.hypot(b.x - st.x, b.z - st.z) < 17).length;
    assert.ok(bij('bes', 16) >= 6 && bij('schaap', 14) >= 6 && bij('goud', 19) >= 5 && bij('steen', 19) >= 4, `kiem ${k.kiem} maat ${k.N}: bes ${bij('bes', 16)} schaap ${bij('schaap', 14)} goud ${bij('goud', 19)} steen ${bij('steen', 19)}`);
    assert.ok(bomen >= 25, `kiem ${k.kiem} bomen ${bomen}`);
  }
});
test('bronnen en bomen staan niet op elkaar', () => { for (const k of kaarten) { const g = new Set(); for (const b of [...k.bronnen, ...k.bomen]) { const t = tegelVan(k, b.x, b.z); assert.ok(!g.has(t), `kiem ${k.kiem} dubbel op ${t}`); g.add(t); } } });

for (const soort of ['boom', 'bes', 'schaap', 'steen', 'goud']) test('verzamelen en inleveren: ' + soort, () => {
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
      const w = mensen(s), vrij = w.filter((e) => !e.taak), doel = { boom: 0.38, voedsel: 0.42, goud: 0.1, steen: 0.1 };
      const nu = { boom: 0, voedsel: 0, goud: 0, steen: 0 }; for (const e of w) if (e.taak?.soort === 'verzamel') nu[{ bes: 'voedsel', schaap: 'voedsel', akker: 'voedsel' }[e.taak.bij] || e.taak.bij]++;
      const bouw = (soort, x, z, van, wie) => { const q = plekVoor(s, soort, x, z, van); return q && !s.opdracht({ doe: 'plaats', gebouw: soort, i: q[0], j: q[1], wie: [wie.id] }).fout; };
      const bz = [...s.gebouwen.values()].some((g) => g.bouw < 1), wk = w.find((e) => e.taak?.bij === 'boom') || w[0];
      if (!bz && p.ruimte - p.bevolking < 4 && p.voorraad.hout >= 30) bouw('huis', h.x, h.z, 5, wk);
      else if (!bz && p.bevolking > 7 && tel('houtloods') < 1 + p.bevolking / 22 && p.voorraad.hout > 110) { const r = bronVan(s, wk, 'boom'); if (r) { const b = s.bron(r); bouw('houtloods', b.x, b.z, 1, wk); } }
      else if (!bz && p.bevolking > 11 && tel('mijnhut') < 1 && p.voorraad.hout > 110) { const r = bronVan(s, wk, 'goud'); if (r) { const b = s.bron(r); bouw('mijnhut', b.x, b.z, 1, wk); } }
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

// ---------- Fase 2 ----------
const veld = (kiem = 5) => { const s = new Spel({ kiem, tegenstander: 'makkelijk' }); s.ai = null; return s; };
const strijd = (a, na, b, nb, kiem = 5) => { const s = veld(kiem), st = s.kaart.starts[0]; s.eenheden.clear(); for (const g of [...s.gebouwen.values()]) if (g.speler === 0) s.gebouwen.delete(g.id); s.op.fill(0); s.bronnen.clear(); s.pv.gebiedOud = true;
  for (let i = 0; i < na; i++) s.zetEenheid(a, 0, st.x - 4, st.z - 2 + i * 0.6); for (let i = 0; i < nb; i++) s.zetEenheid(b, 1, st.x + 4, st.z - 2 + i * 0.6); s.opdracht({ doe: 'opruk', wie: mensen(s).filter((e) => !e.speler).map((e) => e.id), x: st.x + 4, z: st.z }); s.opdracht({ speler: 1, doe: 'opruk', wie: mensen(s).filter((e) => e.speler).map((e) => e.id), x: st.x - 4, z: st.z }); loop(s, 90); return [0, 1].map((p) => mensen(s).filter((e) => e.speler === p).length); };
const wint = (a, na, b, nb) => { let w = 0; for (const k of [3, 5, 8]) { const [x, y] = strijd(a, na, b, nb, k); assert.ok(x === 0 || y === 0, `${a} tegen ${b} blijft onbeslist: ${x}-${y}`); if (x > y) w++; } return w >= 2; };

test('oud dorp met zilver opent als goud en speelt door', () => { const oud = fs.readFileSync(new URL('./opslag-v1.json', import.meta.url), 'utf8'), z = JSON.parse(oud).spelers[0].voorraad.zilver, s = Spel.laad(oud); assert.equal(s.spelers[0].voorraad.goud, z); assert.equal(s.spelers[0].voorraad.zilver, undefined); loop(s, 60); assert.ok(s.spelers[0].voorraad.goud > z); assert.ok(!s.uitslag); });
test('tegensysteem: knuppel wint van speer, boog van knuppel, speer van boog', () => { assert.ok(wint('knuppelaar', 8, 'speerdrager', 8)); assert.ok(wint('boogschutter', 9, 'knuppelaar', 8)); assert.ok(wint('speerdrager', 9, 'boogschutter', 8)); });
test('soldaten zien vijanden vanzelf, vallen aan en keren terug naar hun post', () => { const s = veld(), h = eerste(s, 'hof'), e = s.zetEenheid('knuppelaar', 0, h.x + 4, h.z + 4), t = s.dichtsteVrij(h.x + 7, h.z + 7), v = s.zetEenheid('dorpeling', 1, t % s.N + 0.5, ((t / s.N) | 0) + 0.5); loop(s, 40); assert.ok(!s.eenheden.has(v.id)); assert.ok(Math.hypot(e.x - h.x - 4, e.z - h.z - 4) < 2.5); assert.equal(s.spelers[0].telling.verslagen, 1); assert.equal(s.spelers[1].bevolking, 4); });
test('gebouw verwoesten geeft tegels vrij en kost woonruimte', () => { const s = veld(), h = eerste(s, 'hof'), [i, j] = plekVoor(s, 'huis', h.x, h.z, 12), g = s.zetGebouw('huis', 1, i, j, true), r = s.spelers[1].ruimte, w = []; for (let k = 0; k < 5; k++) w.push(s.zetEenheid('knuppelaar', 0, g.x + 3, g.z + k * 0.5).id); s.opdracht({ doe: 'val', wie: w, doel: g.id }); loop(s, 60); assert.ok(!s.gebouwen.has(g.id)); assert.equal(s.spelers[1].ruimte, r - 5); assert.ok(s.vrij(j * s.N + i)); });
test('hof en toren schieten op vijanden', () => { const s = veld(), h = eerste(s, 'hof'), v = s.zetEenheid('knuppelaar', 1, h.x + 6, h.z + 1); s.geefTaak(v, { soort: 'loop', x: h.x + 6, z: h.z + 1 }); loop(s, 6); assert.ok(v.leven < 45); const [i, j] = plekVoor(s, 'toren', h.x, h.z, 14), t = s.zetGebouw('toren', 0, i, j, true), u = s.zetEenheid('dorpeling', 1, t.x + 6, t.z); loop(s, 12); assert.ok(!s.eenheden.has(u.id) || u.leven < 25); });
test('beschadigd gebouw herstellen kost grondstoffen', () => { const s = veld(), h = eerste(s, 'hof'), [i, j] = plekVoor(s, 'huis', h.x, h.z, 4), g = s.zetGebouw('huis', 0, i, j, true), hout = s.spelers[0].voorraad.hout; g.leven = 30; s.opdracht({ doe: 'bouw', wie: [mensen(s)[0].id], doel: g.id }); loop(s, 40); assert.equal(g.leven, 300); const k = hout - s.spelers[0].voorraad.hout; assert.ok(k >= 11 && k <= 16, 'kosten ' + k); });
test('nevel: vijand is onzichtbaar tot iemand hem ziet, en bouwen kan alleen op verkend land', () => { const s = new Spel({ kiem: 5, tegenstander: 'makkelijk', mist: true }); s.ai = null; const v = mensen(s).find((e) => e.speler === 1), g = [...s.gebouwen.values()].find((q) => q.speler === 1); assert.ok(!s.zietDing(0, v) && !s.zietDing(0, g)); assert.match(s.toets('huis', g.i + 6, g.j).reden, /nog niet geweest/); s.opdracht({ doe: 'val', wie: [mensen(s)[0].id], doel: g.id }); assert.equal(mensen(s)[0].taak, null); s.zetEenheid('knuppelaar', 0, v.x + 3, v.z); s.werkZichtBij(); assert.ok(s.zietDing(0, v)); });
test('verliezen: zonder hof en zonder leger is het voorbij; opgeven kan ook', () => { const s = veld(), h = [...s.gebouwen.values()].find((g) => g.speler === 1); s.haalWeg(h, true); const k = s.zetEenheid('knuppelaar', 1, h.x, h.z); loop(s, 2); assert.equal(s.uitslag, null); s.sterf(k); loop(s, 2); assert.equal(s.uitslag.winnaar, 0); const t = veld(); t.opdracht({ doe: 'geefOp' }); assert.equal(t.uitslag.winnaar, 1); });

// Hele potjes: de computer (speler 1) tegen niemand, en tegen een tweede computer.
import { Tegenstander } from '../src/sim/tegenstander.js';
export function potje(kiem, n0, n1, minuten, tegels = 96) { const s = new Spel({ kiem, tegels, tegenstander: n1, mist: true }); if (n0) { const a = new Tegenstander(s, 0, n0), oud = s.ai; s.ai = { stap() { a.stap(); oud.stap(); }, g: oud.g }; } let piek = 0; for (let i = 0; i < minuten * 1200 && !s.uitslag; i++) { const t = performance.now(); s.stap(); piek = Math.max(piek, performance.now() - t); if (i % 200 === 0) s.gebeurtenissen.length = 0; } return { s, min: s.tik / 1200, piek }; }
const regel = (s) => s.spelers.map((p) => `volk ${p.bevolking} (top ${p.telling.top}), getraind ${p.telling.getraind}, gevallen ${p.telling.gevallen}, verwoest ${p.telling.verwoest}`).join(' | ');
test('de computer verslaat een speler die niets doet, ook op makkelijk', () => { for (const [k, n] of [[4, 'makkelijk'], [13, 'gewoon']]) { const { s, min, piek } = potje(k, null, n, 45); console.log(`  ${n} tegen niemand (${k}): ${s.uitslag ? 'gewonnen na ' + min.toFixed(1) + ' min' : 'ONBESLIST'}; ${regel(s)}; piek ${piek.toFixed(0)} ms`); assert.equal(s.uitslag?.winnaar, 1); } });
test('computer tegen computer: volledige potjes, gewoon wint van makkelijk', () => { let w = 0; for (const k of [2, 6, 21]) { const { s, min } = potje(k, 'gewoon', 'makkelijk', 70); console.log(`  gewoon tegen makkelijk (${k}): ${s.uitslag ? 'speler ' + s.uitslag.winnaar + ' na ' + min.toFixed(1) + ' min' : 'ONBESLIST'}; ${regel(s)}`); if (s.uitslag?.winnaar === 0) w++; } assert.ok(w >= 2, w + ' van 3'); });
test('opslaan midden in een gevecht en doorspelen', () => { const { s } = potje(6, 'gewoon', 'gewoon', 10); const t = s.bewaar(), l = Spel.laad(t); assert.equal(l.eenheden.size, s.eenheden.size); assert.equal(l.bewaar(), Spel.laad(l.bewaar()).bewaar()); loop(l, 120); assert.ok(t.length < 400000, 'grootte ' + t.length); });
console.log(`${n} regeltests geslaagd op ${kaarten.length} werelden`);

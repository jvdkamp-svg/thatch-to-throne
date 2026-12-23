// Automatische tests van de spelregels. Draait zonder browser; elke fase voegt hier tests toe.
import assert from 'node:assert/strict';
import { BALANS } from '../src/balans.js';
import { maakKaart } from '../src/sim/wereldkaart.js';
import { tegelVan, bereikbaar, hoogteOpKaart, GROND } from '../src/sim/kaart.js';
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
  const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'); s.spelers[0].voorraad.voedsel = 250 + BALANS.wachtrij * 50;
  for (let i = 0; i < BALANS.wachtrij; i++) assert.ok(!s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' }).fout); assert.ok(s.opdracht({ doe: 'train', gebouw: h.id, soort: 'dorpeling' }).fout);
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

// ---------- Fase 3 ----------
const rijk = (s, p = 0) => { s.spelers[p].voorraad = { voedsel: 9000, hout: 9000, steen: 9000, goud: 9000 }; };
const zet = (s, soort, van = 4, sp = 0) => { const h = [...s.gebouwen.values()].find((g) => g.soort === 'hof' && g.speler === sp), [i, j] = plekVoor(s, soort, h.x, h.z, van, 26); return s.zetGebouw(soort, sp, i, j, true); };
const leer = (s, id, p = 0) => s.leer(p, id);
const naarT = (s, n, p = 0) => { while (s.spelers[p].tijdperk < n) s.leer(p, 'tijdperk'); };

test('elk tijdperk is bereikbaar: vereisten, kosten, tijd en grens op gebouwen', () => {
  const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'); s.spelers[0].voorraad = { voedsel: 5000, hout: 5000, steen: 5000, goud: 5000 };
  const plan = [['houtloods', 'molen'], ['stal', 'smederij'], ['werkplaats', 'burcht']];
  plan.forEach((l, n) => {
    assert.match(s.opdracht({ doe: 'onderzoek', gebouw: h.id, id: 'tijdperk' }).fout, /Bouw eerst/); assert.match(s.opdracht({ doe: 'plaats', gebouw: n < 2 ? plan[n + 1][0] : 'kathedraal', i: 1, j: 1 }).fout, /Vanaf de/);
    if (n === 2) { /* smederij en stal tellen ook mee, dus er mist niets meer */ }
    for (const k of l) zet(s, k); const v = s.spelers[0].voorraad.voedsel; assert.ok(!s.opdracht({ doe: 'onderzoek', gebouw: h.id, id: 'tijdperk' }).fout); assert.equal(s.spelers[0].voorraad.voedsel, v - BALANS.tijdperken[n + 1].kosten.voedsel); loop(s, BALANS.tijdperken[n + 1].tijd + 1); assert.equal(s.spelers[0].tijdperk, n + 1);
    if (n === 1) for (const k of ['stal', 'smederij']) s.haalWeg(eerste(s, k));
  });
  assert.equal(s.volgendTijdperk(0), null); assert.equal(s.eig(h).leven, 1800);
});
test('tijdperk annuleren geeft alles terug', () => { const s = new Spel({ kiem: 5 }), h = eerste(s, 'hof'); rijk(s); zet(s, 'molen'); zet(s, 'kazerne'); s.opdracht({ doe: 'onderzoek', gebouw: h.id, id: 'tijdperk' }); assert.equal(s.spelers[0].voorraad.voedsel, 8600); s.opdracht({ doe: 'annuleer', gebouw: h.id, plek: 0 }); assert.equal(s.spelers[0].voorraad.voedsel, 9000); });
test('elk onderzoek is te doen en verandert echt iets', () => {
  for (const [id, O] of Object.entries(BALANS.onderzoek)) {
    const zee = O.gebouw === 'haven', s = new Spel({ kiem: 5, soort: zee ? 'eilanden' : 'beekdal' }); if (!zee) s.bronnen.clear(); rijk(s); naarT(s, 3); const reeks = []; for (let q = O.na; q; q = BALANS.onderzoek[q].na) reeks.unshift(q); for (const q of reeks) leer(s, q);
    const g = O.gebouw === 'hof' ? eerste(s, 'hof') : zet(s, O.gebouw), foto = () => JSON.stringify([s.eigS[0], s.eigG[0], s.eigW[0], Object.keys(BALANS.eenheden).map((k) => s.vorm(0, k))]), voor = foto(), ander = JSON.stringify(s.eigS[1]);
    assert.ok(s.onderzoekVan(g).some((o) => o.id === id), id + ' niet aangeboden'); assert.ok(!s.opdracht({ doe: 'onderzoek', gebouw: g.id, id }).fout, id); assert.ok(s.opdracht({ doe: 'onderzoek', gebouw: g.id, id }).fout, id + ' dubbel'); loop(s, O.tijd + 1); assert.ok(s.heeft(0, id), id); assert.notEqual(foto(), voor, id + ' heeft geen effect'); assert.equal(JSON.stringify(s.eigS[1]), ander);
  }
});
test('onderzoek werkt door in het spel: sneller hakken, meer dragen, groter akker, meer leven', () => {
  const hak = (l) => { const s = new Spel({ kiem: 5 }), e = mensen(s)[0]; for (const q of l) leer(s, q); s.opdracht({ doe: 'verzamel', wie: [e.id], doel: bronVan(s, e, 'boom') }); loop(s, 200); return s.spelers[0].verzameld.hout; };
  const a = hak([]), b = hak(['bijlen']), c = hak(['bijlen', 'zagen', 'kruiwagen', 'handkar']); assert.ok(b >= a * 1.1 && c >= b * 1.1, `${a} ${b} ${c}`);
  const s = new Spel({ kiem: 5 }), e = mensen(s)[0]; e.leven = 10; leer(s, 'linnen'); assert.equal(e.leven, 25); const h = zet(s, 'huis'); h.leven = 150; naarT(s, 1); assert.ok(Math.abs(h.leven / s.eig(h).leven - 0.5) < 0.01);
});
test('promotie: knuppelaars worden zwaardvechters en daarna keurlingen, ook in de wachtrij', () => { const s = veld(); rijk(s); naarT(s, 3); const k = zet(s, 'kazerne'), e = s.zetEenheid('knuppelaar', 0, k.x + 3, k.z + 3); s.opdracht({ doe: 'train', gebouw: k.id, soort: 'knuppelaar' }); e.leven = 20; leer(s, 'zwaarden'); assert.equal(e.soort, 'zwaardvechter'); assert.equal(e.leven, 40); assert.equal(k.rij[0].soort, 'zwaardvechter'); leer(s, 'keur'); assert.equal(e.soort, 'keurling'); assert.ok(!s.opdracht({ doe: 'train', gebouw: k.id, soort: 'knuppelaar' }).fout); assert.equal(k.rij[1].soort, 'keurling'); });
test('tegensysteem compleet: elke groep wint van wat hij hoort te verslaan bij gelijke kosten', () => {
  const G = BALANS.eenheden, prijs = (k) => Object.values(G[k].kosten).reduce((a, b) => a + b, 0), fout = [];
  for (const [a, b] of [['speerdrager', 'ruiter'], ['piekenier', 'ridder'], ['ruiter', 'boogschutter'], ['ridder', 'kruisboogschutter'], ['boogschutter', 'knuppelaar'], ['kruisboogschutter', 'zwaardvechter'], ['zwaardvechter', 'piekenier'], ['ridder', 'zwaardvechter'], ['ruiter', 'blijde'], ['knuppelaar', 'stormram']]) { const nb = Math.max(4, Math.round(520 / prijs(b))), na = Math.round(nb * prijs(b) / prijs(a)); if (!wint(a, na, b, nb)) fout.push(`${na} ${a} verliest van ${nb} ${b}: ${strijd(a, na, b, nb)}`); }
  assert.deepEqual(fout, []);
});
test('blijde raakt van ver en in een kring, schiet niet dichtbij; ram gaat voor gebouwen', () => {
  const s = veld(); naarT(s, 2); const g = zet(s, 'huis', 12, 1), t = s.dichtsteVrij(g.x + 9, g.z + 1), b = s.zetEenheid('blijde', 0, t % s.N + 0.5, ((t / s.N) | 0) + 0.5), L = g.leven; s.opdracht({ doe: 'val', wie: [b.id], doel: g.id }); loop(s, 25); assert.ok(!s.gebouwen.has(g.id) || g.leven < L * 0.6);
  const r = s.zetEenheid('stormram', 0, b.x, b.z), v = s.zetEenheid('dorpeling', 1, b.x + 1, b.z); s.opdracht({ doe: 'val', wie: [r.id], doel: v.id }); assert.equal(r.taak, null);
});
// Een ring van muur om het hof, met een poort erin.
const ring = (s, soort, sp = 0, R = 8) => { const h = [...s.gebouwen.values()].find((g) => g.soort === 'hof' && g.speler === sp), ci = Math.floor(h.x), cj = Math.floor(h.z), l = []; for (const [t, x] of s.kaart.bomen.entries()) if (Math.hypot(x.x - h.x, x.z - h.z) < R + 6) { s.boomHout[t] = 0; const q = tegelVan(s.kaart, x.x, x.z); s.kaart.vrij[q] = 1; s.kaart.boomOp[q] = -1; } for (const b of [...s.bronnen.values()]) if (Math.hypot(b.x - h.x, b.z - h.z) < R + 6) { s.bronnen.delete(b.id); if (b.soort !== 'schaap') s.op[tegelVan(s.kaart, b.x, b.z)] = 0; }
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (Math.max(Math.abs(a), Math.abs(b)) === R) l.push([ci + a, cj + b]); for (const [i, j] of l) { s.kaart.vrij[j * s.N + i] = 1; s.zetGebouw(soort, sp, i, j, true); } s.pv.gebiedOud = true; return { h, ci, cj, R }; };
test('muur: lijn bouwen kost per vak en bouwers maken hem af', () => { const s = new Spel({ kiem: 5 }); rijk(s); naarT(s, 1); const h = eerste(s, 'hof'), j = h.j + 6, l = Array.from({ length: 9 }, (_, n) => [h.i - 2 + n, j]), ok = l.filter(([i, q]) => s.toets('palissade', i, q).ok).length, hout = s.spelers[0].voorraad.hout; s.opdracht({ doe: 'muur', soort: 'palissade', tegels: l, wie: mensen(s).map((e) => e.id) }); assert.ok(ok >= 5); assert.equal(s.spelers[0].voorraad.hout, hout - ok * 4); loop(s, 60); assert.equal([...s.gebouwen.values()].filter((g) => g.soort === 'palissade' && g.bouw >= 1).length, ok); });
test('poort: eigen mensen lopen er in een grote groep doorheen, vijanden niet', () => {
  const s = veld(); rijk(s); naarT(s, 1); const { h, ci, cj, R } = ring(s, 'palissade'); assert.match(s.toets('poort', ci + 2, cj + 5).reden, /eigen muur/); const r = s.opdracht({ doe: 'plaats', gebouw: 'poort', i: ci, j: cj + R }); assert.ok(r.gebouw, r.fout); s.gebouwKlaar(r.gebouw); assert.equal(s.poortStand(ci, cj + R, 0), 0);
  const w = []; for (let i = 0; i < 30; i++) w.push(s.zetEenheid(i % 3 ? 'knuppelaar' : 'ruiter', 0, h.x - 3 + (i % 6), h.z + 3 + ((i / 6) | 0) * 0.5)); s.opdracht({ doe: 'loop', wie: w.map((e) => e.id), x: ci + 0.5, z: cj + R + 5 }); loop(s, 40); for (const e of w) assert.ok(e.z > cj + R + 1, `eenheid ${e.id} bleef binnen op ${e.x.toFixed(1)},${e.z.toFixed(1)}`);
  for (const e of w) s.sterf(e); const v = s.zetEenheid('dorpeling', 1, ci + 0.5, cj + R + 4); s.geefTaak(v, { soort: 'loop', x: h.x, z: h.z + 4 }); loop(s, 15); assert.ok(v.z > cj + R + 1, 'vijand liep door de poort'); });
test('vijand buiten de muur slaat zelf een bres en valt daarna het dorp aan', () => { for (const [muur, wie] of [['palissade', 'knuppelaar'], ['stadsmuur', 'stormram']]) { const s = veld(); naarT(s, 2); const { h, ci, cj, R } = ring(s, muur); for (const e of mensen(s)) if (!e.speler) s.sterf(e); const n = s.gebouwen.size, w = []; for (let i = 0; i < 12; i++) w.push(s.zetEenheid(i < 3 ? wie : 'knuppelaar', 1, ci - 2 + (i % 4), cj + R + 4 + ((i / 4) | 0)).id); s.opdracht({ speler: 1, doe: 'opruk', wie: w, x: h.x, z: h.z }); loop(s, 160); assert.ok(s.gebouwen.size < n, muur + ' staat nog heel'); assert.ok(h.leven < s.eig(h).leven * 0.95 || !s.gebouwen.has(h.id), muur + ': hof niet bereikt'); } });
test('stadsmuur vervangt een palissade', () => { const s = new Spel({ kiem: 5 }); rijk(s); naarT(s, 2); const h = eerste(s, 'hof'), [i, j] = plekVoor(s, 'palissade', h.x, h.z, 6); s.zetGebouw('palissade', 0, i, j, true); assert.ok(!s.opdracht({ doe: 'muur', soort: 'stadsmuur', tegels: [[i, j]], wie: [] }).fout); const l = [...s.gebouwen.values()].filter((g) => g.i === i && g.j === j); assert.equal(l.length, 1); assert.equal(l[0].soort, 'stadsmuur'); });
test('kathedraal wint na tien minuten, en niet als hij verwoest wordt', () => { const s = veld(); naarT(s, 3); const k = zet(s, 'kathedraal', 8); s.eenheden.forEach((e) => { e.taak = null; }); s.tik += 599 * 20; assert.equal(s.kathedraalRest().speler, 0); loop(s, 3); assert.equal(s.uitslag?.reden, 'kathedraal'); assert.equal(s.uitslag.winnaar, 0); const t = veld(); naarT(t, 3); const q = zet(t, 'kathedraal', 8); t.haalWeg(q, true); t.tik += 700 * 20; loop(t, 2); assert.equal(t.uitslag, null); assert.ok(k); });
test('opslaan bewaart tijdperk, onderzoek, wachtrij en poorten; een spel uit 0.3 opent gewoon', () => { const s = veld(); rijk(s); naarT(s, 2); leer(s, 'langbogen'); const { ci, cj, R } = ring(s, 'stadsmuur'); s.gebouwKlaar(s.opdracht({ doe: 'plaats', gebouw: 'stadspoort', i: ci, j: cj + R }).gebouw); s.opdracht({ doe: 'onderzoek', gebouw: zet(s, 'smederij', 3).id, id: 'klingen' }); const l = Spel.laad(s.bewaar()); assert.deepEqual(l.eigS, s.eigS); assert.deepEqual([...l.poort], [...s.poort]); loop(l, 40); assert.ok(l.heeft(0, 'klingen')); const o = JSON.parse(new Spel({ kiem: 5, tegenstander: 'gewoon' }).bewaar()); for (const p of o.spelers) { delete p.tijdperk; delete p.kennis; } const z = Spel.laad(JSON.stringify(o)); loop(z, 5); assert.equal(z.spelers[0].tijdperk, 0); });

// ---------- Fase 4 ----------
test('jacht: herten vluchten, worden geschoten en leveren voedsel; de kudde is voor beide spelers gelijk', () => { let ok = 0; for (const kiem of [3, 5, 11, 29]) { const s = new Spel({ kiem }), H = [...s.bronnen.values()].filter((b) => b.soort === 'hert'); assert.ok(H.length >= 8 && H.length % 2 === 0, `kiem ${kiem}: ${H.length} herten`); const h = H[0]; s.wiens = 0; const thuis = s.gebiedVan(tegelVan(s.kaart, h.x, h.z)); let t = -1; for (let a = 0; a < 40 && t < 0; a++) { const q = tegelVan(s.kaart, h.x + Math.cos(a) * 7, h.z + Math.sin(a) * 7); if (q >= 0 && s.vrij(q) && s.gebiedVan(q) === thuis) t = q; } const e = s.zetEenheid('dorpeling', 0, t % s.N + 0.5, ((t / s.N) | 0) + 0.5), v = s.spelers[0].voorraad.voedsel; const x0 = h.x, z0 = h.z; s.opdracht({ doe: 'verzamel', wie: [e.id], doel: h.id }); let ver = 0; for (let i = 0; i < 60 * 20; i++) { s.stap(); ver = Math.max(ver, Math.hypot(h.x - x0, h.z - z0)); } if (!h.levend && ver > 1) ok++; loop(s, 150); assert.ok(s.spelers[0].voorraad.voedsel > v, `kiem ${kiem}: geen vlees`); } assert.ok(ok >= 3, ok + ' van 4 geslaagde jachten'); });
import { STUKKEN, speelDeel, lees, maakNoot, basisnoot, INSTRUMENT, hz } from '../src/geluid/muziek.js';
import { NAMEN, LUSSEN, maakEffect } from '../src/geluid/effecten.js';
import { SR } from '../src/geluid/golf.js';
test('muziek: elke maat klopt, noten liggen binnen het bereik en elk tijdperk heeft een eigen stuk', () => { for (const [k, S] of Object.entries(STUKKEN)) { for (const [w, [t, a]] of Object.entries(S.wijs)) { const m = t.split('|').map((q) => lees(q).lang); assert.ok(m.every((l) => l === S.maat), `${k} ${w}: ${m}`); assert.equal(a.split(' ').length, m.length); } S.delen.forEach((_, n) => { for (const q of speelDeel(k, n, Math.random).noten) { if (INSTRUMENT[q.i]) assert.ok(q.m >= INSTRUMENT[q.i].van - 3 && q.m <= INSTRUMENT[q.i].tot + 3, `${k} ${q.i} ${q.m}`); assert.ok(q.t >= 0 && q.l > 0); } }); } for (const k of ['titel', 'hoeve', 'burcht', 'steden', 'hertogen', 'gevecht']) assert.ok(STUKKEN[k]); });
test('elk geluid is berekend, hoorbaar en niet overstuurd; instrumenten zijn zuiver', () => { for (const n of [...NAMEN, ...LUSSEN]) { const x = maakEffect(n); let p = 0, e = 0; for (const v of x) { assert.ok(Number.isFinite(v), n); p = Math.max(p, Math.abs(v)); e += v * v; } assert.ok(p > 0.5 && p <= 1 && Math.sqrt(e / x.length) > 0.03, n + ' piek ' + p); } for (const n of Object.keys(INSTRUMENT)) { const m = 62, x = maakNoot(n, m), s = SR >> 1, P = SR / hz(m); let b = -1, bp = 0; for (let p = P * 0.96; p < P * 1.04; p += P * 0.001) { let c = 0, a = 0, d = 0; for (let i = 0; i < 6000; i += 3) { const q = s + i + p * 4, j = q | 0, v = x[j] + (x[j + 1] - x[j]) * (q - j); c += x[s + i] * v; a += x[s + i] ** 2; d += v * v; } c /= Math.sqrt(a * d) || 1; if (c > b) { b = c; bp = p; } } assert.ok(Math.abs(1200 * Math.log2(P / bp)) < 12, `${n} ${(1200 * Math.log2(P / bp)).toFixed(0)} cent`); assert.ok(basisnoot(n, m) >= INSTRUMENT[n].van); } });

// ---------- Fase 5 ----------
const leeg = (kiem = 5) => { const s = veld(kiem); s.kaart.bomen.forEach((b, n) => { const t = tegelVan(s.kaart, b.x, b.z); s.boomHout[n] = 0; s.kaart.vrij[t] = 1; s.kaart.boomOp[t] = -1; }); s.pv.gebiedOud = true; return s; };
const leger = (s, lijst, x, z, sp = 0) => lijst.map((k, i) => s.zetEenheid(k, sp, x + (i % 5) * 0.6, z + ((i / 5) | 0) * 0.6)), nr = (l) => l.map((e) => e.id);
test('opdrachten achter elkaar: eerst vracht inleveren, dan twee gebouwen, dan weer hakken', () => { const s = leeg(); rijk(s); const n = Object.keys(s.boomHout).find((i) => Math.hypot(s.kaart.bomen[i].x - eerste(s, 'hof').x, s.kaart.bomen[i].z - eerste(s, 'hof').z) < 14); s.boomHout[n] = 100; const T = tegelVan(s.kaart, s.kaart.bomen[n].x, s.kaart.bomen[n].z); s.kaart.vrij[T] = 0; s.kaart.boomOp[T] = +n; s.pv.gebiedOud = true;
  const e = mensen(s)[0], h = eerste(s, 'hof'), hout0 = s.spelers[0].verzameld.hout; s.opdracht({ doe: 'verzamel', wie: [e.id], doel: 'b' + n }); loop(s, 1); const b = []; for (const k of ['huis', 'houtloods']) { const [i, j] = plekVoor(s, k, h.x, h.z, 5); b.push(s.opdracht({ doe: 'plaats', gebouw: k, i, j, wie: [e.id], erbij: true }).gebouw); } s.opdracht({ doe: 'verzamel', wie: [e.id], doel: 'b' + n, erbij: true });
  assert.equal(e.rij.length, 3); const l = Spel.laad(s.bewaar()); for (const q of [s, l]) { loop(q, 110); const w = q.eenheden.get(e.id); assert.ok(q.spelers[0].verzameld.hout - hout0 >= 10); for (const g of b) assert.equal(q.gebouwen.get(g.id).bouw, 1); assert.equal(w.taak?.bij, 'boom'); assert.ok(!w.rij?.length); } s.opdracht({ doe: 'loop', wie: [e.id], x: h.x, z: h.z + 6, erbij: true }); assert.equal(e.rij.length, 1); s.opdracht({ doe: 'stop', wie: [e.id] }); loop(s, 1); assert.ok(!e.taak && !e.rij); });
test('muur in de wachtrij: de bouwer maakt de hele lijn af voordat hij verdergaat', () => { const s = leeg(); rijk(s); naarT(s, 1); const h = eerste(s, 'hof'), e = mensen(s)[0]; s.opdracht({ doe: 'loop', wie: [e.id], x: h.x, z: h.z + 5 }); const m = s.opdracht({ doe: 'muur', soort: 'palissade', tegels: [0, 1, 2, 3, 4].map((i) => [Math.floor(h.x) - 2 + i, Math.floor(h.z) + 7]), wie: [e.id], erbij: true }).muur; assert.ok(m.length > 2); s.opdracht({ doe: 'loop', wie: [e.id], x: h.x, z: h.z + 4, erbij: true }); loop(s, 90); assert.ok(m.every((g) => g.bouw === 1)); assert.ok(!e.taak && Math.hypot(e.x - h.x, e.z - h.z - 4) < 1.5); });
test('formaties: ieder een eigen plek, voetvolk voor de schutters, en samen aankomen', () => { for (const vorm of ['linie', 'blok', 'verspreid']) { const s = leeg(), st = s.kaart.starts[0], L = leger(s, [...Array(9).fill('knuppelaar'), ...Array(6).fill('boogschutter'), 'ruiter', 'ruiter', 'blijde'], st.x + 5, st.z - 8); s.opdracht({ doe: 'formatie', wie: nr(L), vorm }); loop(s, 12); const x = st.x + 7, z = st.z + 8; s.opdracht({ doe: 'loop', wie: nr(L), x, z }); const T = L.map((e) => [e.taak.x, e.taak.z]); for (let a = 0; a < T.length; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(T[a][0] - T[b][0], T[a][1] - T[b][1]) > 0.6, vorm + ' plekken te dicht'); const er = new Map(); for (let t = 0; t < 1200; t++) { s.stap(); for (const e of L) if (!e.taak && !er.has(e.id)) er.set(e.id, t); } assert.equal(er.size, L.length); const ts = [...er.values()]; assert.ok(Math.max(...ts) - Math.min(...ts) < 200, `${vorm} komt ${Math.max(...ts) - Math.min(...ts)} tikken uit elkaar aan`);
    const mid = (k) => { const l = L.filter((e) => e.soort === k); return [l.reduce((a, e) => a + e.x, 0) / l.length, l.reduce((a, e) => a + e.z, 0) / l.length]; }, k = mid('knuppelaar'), b = mid('boogschutter'), kijk = L[0].kijk, voor = (p) => p[0] * Math.sin(kijk) + p[1] * Math.cos(kijk); if (vorm === 'linie') assert.ok(voor(k) > voor(b) + 0.5, 'schutters staan niet achter'); const af = (q) => Math.max(...L.filter((e) => e.soort === q).map((e) => Math.hypot(e.x - x, e.z - z))); if (vorm === 'blok') assert.ok(af('boogschutter') < af('knuppelaar')); if (vorm === 'verspreid') { const l = L.filter((e) => e.soort === 'knuppelaar'); assert.ok(Math.min(...l.flatMap((p) => l.filter((q) => q !== p).map((q) => Math.hypot(p.x - q.x, p.z - q.z)))) > 1.1); } } });
test('een grote groep in formatie komt ook over de voorde, tussen bos en water door', () => { for (const [kiem, vorm] of [[2, 'linie'], [8, 'blok'], [21, 'verspreid']]) { const s = veld(kiem), a = s.kaart.starts[0], d = s.kaart.starts[1], L = leger(s, Array.from({ length: 40 }, (_, i) => ['knuppelaar', 'boogschutter', 'ruiter', 'speerdrager'][i % 4]), a.x + 3, a.z + 3); for (const g of [...s.gebouwen.values()]) if (g.speler) s.haalWeg(g); for (const e of mensen(s)) if (e.speler) s.sterf(e); s.opdracht({ doe: 'formatie', wie: nr(L), vorm }); s.opdracht({ doe: 'loop', wie: nr(L), x: d.x, z: d.z }); loop(s, 130); for (const e of L) assert.ok(Math.hypot(e.x - d.x, e.z - d.z) < 13 && !e.taak, `${vorm} ${e.soort} op ${e.x.toFixed(1)},${e.z.toFixed(1)}`); } });
test('houding: aanvallend jaagt ver, verdedigend keert terug, standhouden blijft staan', () => { const ver = {}; for (const h of ['aanval', 'verdedig', 'stand']) { const s = leeg(), st = s.kaart.starts[0], [e] = leger(s, ['zwaardvechter'], st.x + 6, st.z + 9), x = e.x, z = e.z, v = s.zetEenheid('ruiter', 1, x + 4, z); v.leven = 9999; s.opdracht({ doe: 'houding', wie: [e.id], houding: h }); ver[h] = 0; s.opdracht({ speler: 1, doe: 'loop', wie: [v.id], x: x + 4, z: z + 0.2 }); for (let t = 0; t < 500; t++) { if (t % 40 === 0) s.opdracht({ speler: 1, doe: 'loop', wie: [v.id], x: x + Math.min(24, 4 + t / 20), z }); s.stap(); ver[h] = Math.max(ver[h], Math.hypot(e.x - x, e.z - z)); } loop(s, 15); assert.ok(Math.hypot(e.x - x, e.z - z) < 1.8 || h === 'aanval', h + ' kwam niet terug'); } assert.ok(ver.aanval > ver.verdedig + 1 && ver.verdedig > ver.stand + 1 && ver.stand < 1.4, JSON.stringify(ver)); });
test('standhouden vecht wel terug met wie naast hem staat, en een aanvalsbevel gaat voor', () => { const s = leeg(), st = s.kaart.starts[0], [e] = leger(s, ['zwaardvechter'], st.x + 6, st.z + 9), v = s.zetEenheid('knuppelaar', 1, e.x + 0.7, e.z); s.opdracht({ doe: 'houding', wie: [e.id], houding: 'stand' }); loop(s, 40); assert.ok(!s.eenheden.has(v.id)); const w = s.zetEenheid('dorpeling', 1, e.x + 8, e.z); s.opdracht({ doe: 'val', wie: [e.id], doel: w.id }); loop(s, 40); assert.ok(!s.eenheden.has(w.id)); });
test('patrouille loopt heen en weer, vecht onderweg en stopt bij een nieuwe opdracht', () => { const s = leeg(), st = s.kaart.starts[0], L = leger(s, Array(6).fill('zwaardvechter'), st.x + 5, st.z + 7), x = L[0].x, z = L[0].z; s.opdracht({ doe: 'patrouille', wie: nr(L), x: x + 11, z }); let heen = 0, bij = false; for (let t = 0; t < 1500; t++) { s.stap(); const d = L[0].x - x; if (!bij && d > 9) { bij = true; heen++; } if (bij && d < 2) { bij = false; heen++; } } assert.ok(heen >= 4, 'maar ' + heen); const v = s.zetEenheid('knuppelaar', 1, x + 6, z + 2); loop(s, 45); assert.ok(!s.eenheden.has(v.id)); const l = Spel.laad(s.bewaar()); assert.ok([...l.eenheden.values()].filter((e) => e.ronde).length === 6); s.opdracht({ doe: 'stop', wie: nr(L) }); loop(s, 5); assert.ok(L.every((e) => !e.taak && !e.ronde)); });
test('vaste groepen blijven bewaard en een eenheid zit in één groep', () => { const s = leeg(), L = leger(s, Array(6).fill('speerdrager'), 30, 30); s.opdracht({ doe: 'groep', nr: 1, wie: nr(L) }); s.opdracht({ doe: 'groep', nr: 2, wie: nr(L.slice(0, 2)) }); const tel = (q, n) => mensen(q).filter((e) => e.vast === n).length, l = Spel.laad(s.bewaar()); for (const q of [s, l]) { assert.equal(tel(q, 1), 4); assert.equal(tel(q, 2), 2); } s.opdracht({ doe: 'groep', nr: 2, wie: [] }); assert.equal(tel(s, 2), 0); });
test('nieuw spel met eigen instellingen geldt voor beide spelers', () => { const s = new Spel({ kiem: 5, tegenstander: 'gewoon', mist: true, voorraad: 'rijk', tijdperk: 2, verkend: true, kleur: 1 }), [a, b] = s.spelers; assert.deepEqual(a.voorraad, b.voorraad); assert.equal(a.voorraad.voedsel, 1500); assert.ok(a.tijdperk === 2 && b.tijdperk === 2); assert.ok(a.kleur !== b.kleur); assert.ok(a.zicht.every((v) => v > 0)); const h = eerste(s, 'hof'); assert.equal(h.leven, s.eig(h).leven); assert.ok(!s.opdracht({ doe: 'plaats', gebouw: 'stal', ...(() => { const [i, j] = plekVoor(s, 'stal', h.x, h.z, 5); return { i, j }; })() }).fout); for (const t of [1, 3]) { const p = new Spel({ kiem: 7 + t, tegenstander: 'gewoon', mist: true, tijdperk: t, voorraad: 'ruim' }); loop(p, 900); assert.ok(p.spelers[1].bevolking > 25 || p.uitslag, `begin in tijdperk ${t}: ${p.spelers[1].bevolking}`); } });
test('een spel uit 0.5 opent en speelt door', () => { const s = Spel.laad(fs.readFileSync(new URL('./opslag-v050.json', import.meta.url), 'utf8')), n = s.spelers[1].verzameld.hout; assert.equal(s.spelers[0].kleur, 0); assert.equal(s.spelers[0].formatie, 'linie'); loop(s, 120); assert.ok(s.spelers[1].verzameld.hout > n || s.uitslag); });

// Hele potjes: de computer (speler 1) tegen niemand, en tegen een tweede computer.
import { Tegenstander } from '../src/sim/tegenstander.js';
export function potje(kiem, n0, n1, minuten, tegels = 96) { const s = new Spel({ kiem, tegels, tegenstander: n1, mist: true }); if (n0) { const a = new Tegenstander(s, 0, n0), oud = s.ai; s.ai = { stap() { a.stap(); oud.stap(); }, g: oud.g }; } let piek = 0; for (let i = 0; i < minuten * 1200 && !s.uitslag; i++) { const t = performance.now(); s.stap(); piek = Math.max(piek, performance.now() - t); if (i % 200 === 0) s.gebeurtenissen.length = 0; } return { s, min: s.tik / 1200, piek }; }
const regel = (s) => s.spelers.map((p) => `volk ${p.bevolking} (top ${p.telling.top}), getraind ${p.telling.getraind}, gevallen ${p.telling.gevallen}, verwoest ${p.telling.verwoest}`).join(' | ');
test('de computer verslaat een speler die niets doet, ook op makkelijk', () => { for (const [k, n] of [[4, 'makkelijk'], [13, 'gewoon']]) { const { s, min, piek } = potje(k, null, n, 45); console.log(`  ${n} tegen niemand (${k}): ${s.uitslag ? 'gewonnen na ' + min.toFixed(1) + ' min' : 'ONBESLIST'}; ${regel(s)}; piek ${piek.toFixed(0)} ms`); assert.equal(s.uitslag?.winnaar, 1); } });
test('de computer bereikt op Gewoon alle tijdperken als hij met rust gelaten wordt', () => { const s = new Spel({ kiem: 12, tegenstander: 'gewoon', mist: true }); s.ai.krijg = () => {}; for (let i = 0; i < 45 * 1200 && s.spelers[1].tijdperk < 3; i++) { s.stap(); if (i % 200 === 0) { s.gebeurtenissen.length = 0; s.meldingen.length = 0; } } console.log(`  gewoon bereikt tijdperk ${s.spelers[1].tijdperk} na ${(s.tik / 1200).toFixed(1)} min, ${s.spelers[1].kennis.length} onderzoeken`); assert.equal(s.spelers[1].tijdperk, 3); });
test('de computer blijft nergens steken: ook op volle kaarten bereikt hij de Stedentijd', () => { for (const [k, N] of [[11, 192], [25, 160], [77, 160], [90, 128], [44, 96]]) { const s = new Spel({ kiem: k, tegels: N, tegenstander: 'gewoon', mist: true }), oud = new Map(); s.ai.krijg = () => {}; let lang = 0; for (let i = 0; i < 27 * 1200 && s.spelers[1].tijdperk < 2; i++) { s.stap(); if (i % 200 === 0) { s.gebeurtenissen.length = 0; s.meldingen.length = 0; } if (i % 2400 === 0) for (const g of s.gebouwen.values()) if (g.speler && g.bouw < 1) { if (oud.get(g.id) === g.bouw) lang++; oud.set(g.id, g.bouw); } } assert.equal(s.spelers[1].tijdperk, 2, `kiem ${k}: bleef in tijdperk ${s.spelers[1].tijdperk}`); assert.equal(lang, 0, `kiem ${k}: bouwplaats blijft liggen`); } });
test('computer tegen computer: volledige potjes, gewoon wint van makkelijk', () => { let w = 0; for (const k of [2, 6, 21]) { const { s, min } = potje(k, 'gewoon', 'makkelijk', 70); console.log(`  gewoon tegen makkelijk (${k}): ${s.uitslag ? 'speler ' + s.uitslag.winnaar + ' na ' + min.toFixed(1) + ' min' : 'ONBESLIST'}; ${regel(s)}`); if (s.uitslag?.winnaar === 0) w++; } assert.ok(w >= 2, w + ' van 3'); });
test('opslaan midden in een gevecht en doorspelen', () => { const { s } = potje(6, 'gewoon', 'gewoon', 10); const t = s.bewaar(), l = Spel.laad(t); assert.equal(l.eenheden.size, s.eenheden.size); assert.equal(l.bewaar(), Spel.laad(l.bewaar()).bewaar()); loop(l, 120); assert.ok(t.length < 400000, 'grootte ' + t.length); });
console.log(`${n} regeltests geslaagd op ${kaarten.length} werelden`);

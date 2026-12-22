// De computertegenstander. Hij ziet alleen wat zijn eigen mensen zien en geeft dezelfde opdrachten als een speler.
import { BALANS } from '../balans.js';

export class Tegenstander {
  constructor(spel, nr, niveau) { Object.assign(this, { spel, nr, niveau, B: BALANS.niveaus[niveau] }); this.g = { golf: 0, laatste: 0, geduld: {} }; }
  mijn(m) { return [...m.values()].filter((o) => o.speler === this.nr); }
  doe(o) { return this.spel.opdracht({ speler: this.nr, ...o }); }

  stap() {
    const s = this.spel; if (s.uitslag || s.tik % Math.round(this.B.denk * BALANS.tikkenPerSeconde)) return;
    const w = this.mijn(s.eenheden), geb = this.mijn(s.gebouwen), hof = geb.find((g) => g.soort === 'hof' && g.bouw >= 1), P = s.spelers[this.nr], tijd = s.tik / BALANS.tikkenPerSeconde;
    const dorp = w.filter((e) => e.soort === 'dorpeling'), leger = w.filter((e) => BALANS.eenheden[e.soort].leger), midden = hof || geb.find((g) => g.soort !== 'akker') || s.kaart.starts[this.nr];
    this.economie(dorp, geb, midden, P, tijd); this.training(dorp, leger, geb, hof, P, tijd); this.krijg(leger, geb, midden, tijd, dorp);
  }

  // Zoekt een bouwplek in kringen rond een punt, met ruimte ertussen voor paden.
  plek(soort, x, z, van, max = 17) {
    const s = this.spel, m = BALANS.gebouwen[soort].maat, ruim = BALANS.gebouwen[soort].plat ? 0 : 1;
    for (let r = van; r < max; r += 0.9) { const a0 = (s.tik % 97) / 97 * 6.283; for (let a = 0; a < 20; a++) {
      const h = a0 + a / 20 * 6.283, i = Math.round(x + Math.cos(h) * r - m / 2), j = Math.round(z + Math.sin(h) * r - m / 2); if (!s.toets(soort, i, j, this.nr).ok) continue; let ok = true;
      // Houd een vrije ring rond elk gebouw, zodat niemand wordt ingesloten. Inleverpunten mogen tegen bos of rots staan.
      if (ruim) { let dicht = 0; for (let b = -1; b <= m; b++) for (let c = -1; c <= m; c++) { const q = (j + b) * s.N + i + c; if (b < 0 || c < 0 || b === m || c === m) { if (s.gebouwen.has(s.op[q])) dicht += 9; else if (!s.vrij(q)) dicht++; } } ok = dicht <= (BALANS.gebouwen[soort].werkt ? 4 : 0); } if (ok) return { i, j };
    } } return null;
  }
  bouw(soort, x, z, van, wie, max) { if (!this.spel.kanBetalen(this.nr, BALANS.gebouwen[soort].kosten)) return false; const p = this.plek(soort, x, z, van, max); return !!p && !this.doe({ doe: 'plaats', gebouw: soort, ...p, wie }).fout; }
  bron(e, soorten, x = e.x, z = e.z, r = 34) { return this.spel.dichtsteBron(e, soorten, x, z, r); }

  economie(dorp, geb, hof, P, tijd) {
    if (!dorp.length) return; const s = this.spel, B = this.B, tel = (q) => geb.filter((g) => g.soort === q).length, v = P.voorraad, soort = { bes: 'voedsel', schaap: 'voedsel', akker: 'voedsel', boom: 'hout', goud: 'goud', steen: 'steen' };
    const nu = { voedsel: 0, hout: 0, goud: 0, steen: 0 }; for (const e of dorp) if (e.taak?.soort === 'verzamel') nu[soort[e.taak.bij]]++;
    // Ingesloten geraakt? Dan gaat het dichtstbijzijnde huis tegen de vlakte.
    const opgesloten = dorp.filter((e) => !e.taak && e.stil > 25); if (opgesloten.length > 1) { const e = opgesloten[0], h = geb.filter((g) => g.soort !== 'hof' && g.soort !== 'akker').sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0]; if (h && Math.hypot(h.x - e.x, h.z - e.z) < 6) { this.doe({ doe: 'sloop', gebouw: h.id }); return; } }
    const doel = tijd < 150 ? { voedsel: 0.55, hout: 0.45, goud: 0, steen: 0 } : { voedsel: 0.44, hout: 0.32, goud: 0.19, steen: B.torens ? 0.05 : 0 };
    const nood = () => Object.keys(doel).filter((k) => doel[k]).sort((a, b) => nu[a] / doel[a] - nu[b] / doel[b])[0];
    // Onaf werk eerst: wat begonnen is, wordt afgebouwd of hersteld.
    const vrij = dorp.filter((e) => !e.taak), dichtbij = (x, z) => [...dorp].filter((e) => e.taak?.soort !== 'bouw' && e.taak?.soort !== 'val').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    const bezig = geb.filter((g) => g.bouw < 1); for (const g of [...bezig, ...geb.filter((q) => q.bouw >= 1 && q.leven < BALANS.gebouwen[q.soort].leven * 0.7 && s.tik - (q.geraakt || 0) > 200)]) if (!dorp.some((e) => e.taak?.soort === 'bouw' && e.taak.doel === g.id)) { const e = dichtbij(g.x, g.z)[0]; if (e) this.doe({ doe: 'bouw', wie: [e.id], doel: g.id }); }
    const w = (x, z, n = 1) => dichtbij(x, z).slice(0, n).map((e) => e.id);
    if (!bezig.length) {
      const kz = tel('kazerne'), sb = tel('schietbaan'), n = dorp.length;
      if (!tel('hof')) { if (this.bouw('hof', hof.x, hof.z, 0, w(hof.x, hof.z, 4))) return; }
      if (P.ruimte - P.bevolking < 4 + kz * 2 && P.ruimte < BALANS.begin.maxBevolking && this.bouw('huis', hof.x, hof.z, 5, w(hof.x, hof.z))) return;
      const bij = (g, k, r) => { const e = dichtbij(hof.x, hof.z)[0]; if (!e) return false; const ref = this.bron(e, k, hof.x, hof.z, r), b = ref != null && s.bron(ref); if (!b || geb.some((q) => (q.soort === g || q.soort === 'hof') && Math.hypot(q.x - b.x, q.z - b.z) < 6)) return false; return this.bouw(g, b.x, b.z, 1.5, w(b.x, b.z), 5); };
      if (n >= 6 && tel('houtloods') < 1 + n / 16 && bij('houtloods', ['boom'], 26)) return;
      if (n >= 9 && tijd > 140 && tel('mijnhut') < 2 && bij('mijnhut', ['goud'], 26)) return;
      if (n >= 9 && !tel('molen') && bij('molen', ['bes'], 22)) return;
      if (n >= 9 && !kz && this.bouw('kazerne', hof.x, hof.z, 6, w(hof.x, hof.z, 2))) return;
      if (n >= 13 && kz && !sb && tijd > 240 && this.bouw('schietbaan', hof.x, hof.z, 6, w(hof.x, hof.z, 2))) return;
      if (tel('toren') < B.torens && tijd > 420 && v.hout > 200 && this.bouw('toren', hof.x + (s.N / 2 - hof.x) * 0.12, hof.z + (s.N / 2 - hof.z) * 0.12, 3, w(hof.x, hof.z, 2))) return;
      if (kz < B.kazernes && v.hout > 230 && n > 18 && this.bouw('kazerne', hof.x, hof.z, 6, w(hof.x, hof.z, 2))) return;
    }
    const werk = (e, k) => {
      let r = k === 'voedsel' ? this.bron(e, ['bes', 'schaap'], hof.x, hof.z, 17) ?? this.bron(e, ['akker'], hof.x, hof.z, 24) : this.bron(e, [k === 'hout' ? 'boom' : k], hof.x, hof.z, 30);
      if (k === 'voedsel' && r == null) { if (v.hout >= 50 && this.bouw('akker', hof.x, hof.z, 3.5, [e.id], 13)) { nu.voedsel++; return; } if (v.hout < 50) r = this.bron(e, ['boom'], hof.x, hof.z, 30); }
      r ??= this.bron(e, ['boom'], hof.x, hof.z, 40) ?? this.bron(e, ['bes', 'schaap', 'goud', 'steen'], e.x, e.z, 60); if (r != null) { this.doe({ doe: 'verzamel', wie: [e.id], doel: r }); nu[k]++; }
    };
    for (const e of vrij) werk(e, nood());
    // Af en toe wisselt een dorpeling van werk om in balans te blijven.
    if (!vrij.length && dorp.length > 6) { const op = Object.keys(doel).sort((a, b) => nu[b] / (doel[b] || 0.001) - nu[a] / (doel[a] || 0.001))[0], k = nood(); if (nu[op] - doel[op] * dorp.length > 1.5 && k !== op) { const e = dorp.find((q) => q.taak?.soort === 'verzamel' && soort[q.taak.bij] === op && !q.lading); if (e) { nu[op]--; werk(e, k); } } }
  }

  training(dorp, leger, geb, hof, P, tijd) {
    const B = this.B, klaar = geb.filter((g) => g.bouw >= 1);
    if (hof && dorp.length + hof.rij.length < B.dorpelingen && hof.rij.length < 2) this.doe({ doe: 'train', gebouw: hof.id, soort: 'dorpeling' });
    if (tijd < 170 || leger.length >= B.legerMax || (dorp.length < 9 && tijd < 400)) return;
    for (const g of klaar) {
      if (g.rij.length >= 2) continue;
      if (g.soort === 'kazerne') { const kn = leger.filter((e) => e.soort === 'knuppelaar').length, sp = leger.filter((e) => e.soort === 'speerdrager').length; const eerst = kn <= sp * 1.5 ? 'knuppelaar' : 'speerdrager'; if (this.doe({ doe: 'train', gebouw: g.id, soort: eerst }).fout && P.voorraad.goud < 20) this.doe({ doe: 'train', gebouw: g.id, soort: 'speerdrager' }); }
      else if (g.soort === 'schietbaan') this.doe({ doe: 'train', gebouw: g.id, soort: 'boogschutter' });
    }
  }

  krijg(leger, geb, hof, tijd, dorp) {
    const s = this.spel, B = this.B, M = this.g;
    // Verdedigen gaat voor: vijanden dicht bij eigen gebouwen.
    let v = null; for (const e of s.eenheden.values()) if (e.speler !== this.nr && s.ziet(this.nr, e.x, e.z) === 2 && geb.some((g) => Math.hypot(g.x - e.x, g.z - e.z) < 9)) { if (!v || BALANS.eenheden[e.soort].leger) v = e; }
    if (v) { for (const e of leger) if (!e.taak || (e.taak.soort === 'opruk' && Math.hypot(e.x - hof.x, e.z - hof.z) < 25) || e.taak.soort === 'loop') this.doe({ doe: 'opruk', wie: [e.id], x: v.x, z: v.z }); if (leger.length < 3 && dorp.length > 4) for (const e of dorp.filter((q) => q.taak?.soort !== 'val' && Math.hypot(q.x - v.x, q.z - v.z) < 7).slice(0, 5)) this.doe({ doe: 'val', wie: [e.id], doel: v.id }); return; }
    const thuis = leger.filter((e) => !e.taak), nodig = Math.min(B.golf + M.golf * B.groei, B.legerMax - 1);
    if (tijd >= B.eersteAanval && tijd - M.laatste >= B.pauze && thuis.length >= nodig) { M.golf++; M.laatste = tijd; const d = this.doelwit(hof), f = Math.max(0.4, 1 - 20 / Math.hypot(d.x - hof.x, d.z - hof.z)), t = s.dichtsteVrij(hof.x + (d.x - hof.x) * f, hof.z + (d.z - hof.z) * f, 30);
      // Eerst samenkomen op enige afstand, dan samen aanvallen.
      M.mars = { x: t % s.N + 0.5, z: ((t / s.N) | 0) + 0.5, wie: thuis.map((e) => e.id), tot: tijd + 75, dx: d.x, dz: d.z }; this.doe({ doe: 'opruk', wie: M.mars.wie, x: M.mars.x, z: M.mars.z }); return; }
    if (M.mars) { const w = leger.filter((e) => M.mars.wie.includes(e.id)), er = w.filter((e) => Math.hypot(e.x - M.mars.x, e.z - M.mars.z) < 5); if (!w.length) M.mars = null; else if (er.length >= w.length * 0.85 || tijd > M.mars.tot) { this.doe({ doe: 'opruk', wie: w.map((e) => e.id), x: M.mars.dx, z: M.mars.dz }); M.mars = null; } return; }
    // Wie ver weg stilstaat, zoekt verder of komt naar huis.
    const ver = thuis.filter((e) => Math.hypot(e.x - hof.x, e.z - hof.z) > 22); if (ver.length) { if (ver.length >= 3) { const d = this.doelwit(ver[0]); this.doe({ doe: 'opruk', wie: ver.map((e) => e.id), x: d.x, z: d.z }); } else this.doe({ doe: 'loop', wie: ver.map((e) => e.id), x: hof.x + 4, z: hof.z + 4 }); }
  }
  // Bekende vijandelijke gebouwen eerst; anders de plek waar de ander volgens de kaart moet wonen, daarna rondzoeken.
  doelwit(bij) {
    const s = this.spel; let b = null, bd = 1e9; for (const g of s.gebouwen.values()) if (g.speler !== this.nr && s.zietDing(this.nr, g)) { const d = Math.hypot(g.x - bij.x, g.z - bij.z) + (g.soort === 'hof' ? -8 : g.soort === 'akker' ? 12 : 0); if (d < bd) { bd = d; b = g; } } if (b) return b;
    const st = s.kaart.starts[1 - this.nr]; if (!s.ziet(this.nr, st.x, st.z)) return st; const N = s.N; for (let p = 0; p < 40; p++) { const x = 4 + s.rng() * (N - 8), z = 4 + s.rng() * (N - 8), t = Math.floor(z) * N + Math.floor(x); if (s.vrij(t) && (p > 25 || !s.spelers[this.nr].zicht[t])) return { x, z }; } return st;
  }
}

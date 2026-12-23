// Vertaalt aanrakingen naar keuzes en opdrachten: selecteren, sturen, kader trekken en gebouwen plaatsen.
import { BALANS } from './balans.js';
import { hoogteOpKaart, tegelVan } from './sim/kaart.js';
import { klem } from './kern/rng.js';

const GOUD = [1, 0.86, 0.45], GROEN = [0.5, 1, 0.45], ROOD = [1, 0.25, 0.15];

export class Bediening {
  constructor(cam, wereld, kaderVak, meld, zeg = meld) { Object.assign(this, { cam, wereld, kaderVak, meld, zeg }); this.spel = null; this.wis(); this.kaderModus = false; }
  wis() { this.wie = new Set(); this.gebouw = null; this.gebouwen = []; this.bron = null; this.plaats = null; this.modus = null; this.erna = false; this.info = false; this.tab = 0; this.sloopZeker = false; this.versie = (this.versie || 0) + 1; }
  // modus: de volgende tik op de kaart is een verzamelpunt ('punt'), 'opruk' of 'patrouille'. erna: opdrachten achter elkaar.
  zetModus(m, uitleg) { this.modus = this.modus === m ? null : m; this.versie++; if (this.modus) this.zeg(uitleg); }
  kies({ wie, gebouw = null, gebouwen, bron = null }) { this.wis(); if (wie) this.wie = new Set(wie); this.gebouw = gebouw ?? gebouwen?.[0] ?? null; this.gebouwen = gebouwen || (gebouw != null ? [gebouw] : []); this.bron = bron; const o = wie?.length ? this.soldaten()[0] || this.eenheden()[0] : gebouw && this.spel.gebouwen.get(gebouw); if (o) this.geluid?.kies(o); }
  doelVan(t) { if (t.x !== undefined) return [t.x, t.z]; const d = t.soort === 'verzamel' ? this.spel.bron(t.doel) : this.spel.doelwit(t.doel); return d ? [d.x, d.z] : null; }
  y(x, z) { return Math.max(-0.2, hoogteOpKaart(this.spel.kaart, x, z)); }
  eenheden() { return [...this.wie].map((id) => this.spel.eenheden.get(id)).filter(Boolean); }

  // ---------- Wat ligt er onder de vinger? ----------
  soldaten() { return this.eenheden().filter((e) => BALANS.eenheden[e.soort].leger); }
  vissers() { return this.eenheden().filter((e) => e.soort === 'vissersboot'); }
  landvolk() { return this.eenheden().filter((e) => !this.spel.vaart(e)); }
  beladen() { return this.eenheden().filter((e) => e.aanBoord?.length); }
  dorpelingen() { return this.eenheden().filter((e) => e.soort === 'dorpeling'); }
  eenheidBij(p, r, vijand = false) { let b = null, bd = r; for (const e of this.spel.eenheden.values()) { if (vijand ? !this.spel.vijand(0, e.speler) || !this.spel.zietDing(0, e) : e.speler !== 0) continue; const ruim = this.spel.vaart(e) ? 1.8 : 1; const s = this.cam.naarScherm(e.x, this.y(e.x, e.z) + 0.5, e.z), d = Math.hypot(s.x - p.x, (s.y - p.y) * 0.8) / ruim; if (d < bd) { bd = d; b = e; } } return b; }
  gebouwBij(p) {
    const o = this.cam.oog, r = this.cam.straal(p.x, p.y); let best = null, bt = 1e9;
    for (const g of this.spel.gebouwen.values()) {
      if (g.speler && !this.spel.zietDing(0, g)) continue;
      const y = this.y(g.x, g.z), h = BALANS.gebouwen[g.soort].plat ? 0.15 : g.maat > 2 ? 1.7 : 1.15, a = [g.i, y - 0.4, g.j], b = [g.i + g.maat, y + h, g.j + g.maat]; let t0 = 0, t1 = 1e9;
      for (let k = 0; k < 3; k++) { const q = 1 / (r[k] || 1e-9); let u = (a[k] - o[k]) * q, v = (b[k] - o[k]) * q; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); }
      if (t0 <= t1 && t0 < bt) { bt = t0; best = g; }
    }
    return best;
  }
  bronBij(p, grond) {
    const o = this.cam.oog, r = this.cam.straal(p.x, p.y), K = this.spel.kaart, N = K.N; let best = null, bs = 1;
    const kijk = (ref, x, z, h, m) => { const c = [x - o[0], this.y(x, z) + h - o[1], z - o[2]], t = c[0] * r[0] + c[1] * r[1] + c[2] * r[2], d = Math.sqrt(Math.max(0, c[0] ** 2 + c[1] ** 2 + c[2] ** 2 - t * t)) / m + t * 0.004; if (d < bs) { bs = d; best = ref; } };
    if (grond) { const ci = Math.floor(grond.x), cj = Math.floor(grond.z); for (let j = Math.max(0, cj - 1); j <= Math.min(N - 1, cj + 3); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(N - 1, ci + 3); i++) { const n = K.boomOp[j * N + i]; if (n >= 0 && this.spel.boomHout[n] > 0) { const b = K.bomen[n]; kijk('b' + n, b.x, b.z, 1.35 * b.maat, 0.85); } } }
    for (const b of this.spel.bronnen.values()) kijk(b.id, b.x, b.z, 0.25, 0.62); return best;
  }

  // ---------- Aanrakingen ----------
  tik(p) {
    const s = this.spel, grond = this.cam.prik(p.x, p.y); if (this.plaats) { if (grond) this.zetSpook(grond.x, grond.z); return; }
    const mark = (x, z, kl) => { this.wereld.markering = { x, z, kl }; this.wereld.markT = 1; this.geluid?.speel(kl === ROOD ? 'aanval' : 'bevel'); };
    if (this.modus === 'punt' && this.gebouw) {
      const ref = this.bronBij(p, grond); this.modus = null; this.versie++; if (!grond) return; const b = ref != null && s.bron(ref);
      for (const id of this.gebouwen) s.opdracht({ doe: 'punt', gebouw: id, x: b ? b.x : grond.x, z: b ? b.z : grond.z, doel: b ? ref : null }); mark(b ? b.x : grond.x, b ? b.z : grond.z, GROEN); return;
    }
    if (this.modus === 'patrouille') { this.modus = null; this.versie++; const w = this.soldaten().map((e) => e.id); if (grond && w.length) { s.opdracht({ doe: 'patrouille', wie: w, x: grond.x, z: grond.z }); mark(grond.x, grond.z, GOUD); } return; }
    if (this.modus === 'los') { this.modus = null; this.versie++; if (grond) this.los(grond, mark); return; }
    const erbij = this.erna; if (this.modus === 'opruk') { if (!erbij) this.modus = null; this.versie++; const w = this.soldaten().map((e) => e.id); if (grond && w.length) { const v = this.eenheidBij(p, 26, true); s.opdracht(v ? { doe: 'val', wie: w, doel: v.id, erbij } : { doe: 'opruk', wie: w, x: grond.x, z: grond.z, erbij }); mark(grond.x, grond.z, ROOD); } return; }
    const vijand = this.wie.size ? this.eenheidBij(p, 30, true) : null; if (vijand) { s.opdracht({ doe: 'val', wie: [...this.wie], doel: vijand.id, erbij }); return mark(vijand.x, vijand.z, ROOD); }
    const mijn = !(erbij && this.wie.size) && this.eenheidBij(p, this.wie.size ? 21 : 32); /* bij opdrachten achter elkaar wijst elke tik een plek aan */ if (mijn) { // met een groep op je eigen veerschip tikken: aan boord
      const L = BALANS.eenheden[mijn.soort].laadruim && !this.wie.has(mijn.id) ? this.landvolk() : []; if (!L.length) return this.kies({ wie: [mijn.id] });
      const r = s.opdracht({ doe: 'instap', wie: L.map((e) => e.id), doel: mijn.id, erbij }); if (r.fout) this.meld(r.fout); if (r.fout && !L.some((e) => e.taak?.soort === 'instap')) return; return mark(mijn.x, mijn.z, GROEN);
    }
    const g = this.gebouwBij(p), ref = this.bronBij(p, grond), wie = [...this.wie];
    if (wie.length) {
      if (g && g.speler !== 0 && !s.vijand(0, g.speler)) return this.kies({ gebouw: g.id });
      if (g && g.speler !== 0) { s.opdracht({ doe: 'val', wie, doel: g.id, erbij }); return mark(g.x, g.z, ROOD); }
      const burgers = this.dorpelingen().length, vissers = this.vissers().length;
      if (g && !burgers && !(vissers && BALANS.gebouwen[g.soort].inlever?.includes('voedsel'))) { if (BALANS.gebouwen[g.soort].plat && grond) { s.opdracht({ doe: 'loop', wie, x: grond.x, z: grond.z, erbij }); return mark(grond.x, grond.z, GOUD); } return this.kies({ gebouw: g.id }); }
      if (g) {
        if (burgers && (g.bouw < 1 || g.leven < s.eig(g).leven - 1)) { s.opdracht({ doe: 'bouw', wie, doel: g.id, erbij }); return mark(g.x, g.z, GROEN); }
        if (g.soort === 'akker') { if (!s.boerVan(g) || wie.includes(s.boerVan(g).id)) { s.opdracht({ doe: 'verzamel', wie: wie.slice(0, 1), doel: 'a' + g.id, erbij }); mark(g.x, g.z, GROEN); const rest = wie.slice(1); if (rest.length) this.meld('Op een akker werkt één boer'); return; } this.meld('Hier werkt al een boer'); return; }
        const in_ = BALANS.gebouwen[g.soort].inlever, brengers = this.eenheden().filter((e) => e.lading && in_?.includes(e.lading.soort)); if (brengers.length) { s.opdracht({ doe: 'lever', wie: brengers.map((e) => e.id), doel: g.id, erbij }); return mark(g.x, g.z, GROEN); }
        return this.kies({ gebouw: g.id });
      }
      if (ref != null && (s.bron(ref)?.soort === 'vis' ? vissers : burgers)) { const b = s.bron(ref); s.opdracht({ doe: 'verzamel', wie, doel: ref, erbij }); return mark(b.x, b.z, GROEN); }
      if (grond && this.beladen().length && s.kaart.vrij[tegelVan(s.kaart, grond.x, grond.z)]) return this.los(grond, mark, erbij);
      if (grond && tegelVan(s.kaart, grond.x, grond.z) >= 0) { s.opdracht({ doe: 'loop', wie, x: grond.x, z: grond.z, erbij }); mark(grond.x, grond.z, GOUD); } return;
    }
    if (g) return this.kies({ gebouw: g.id }); if (ref != null) return this.kies({ bron: ref }); this.wis();
  }
  los(q, mark, erbij = false) { const l = this.beladen(); if (!l.length) return; this.spel.opdracht({ doe: 'los', wie: l.map((e) => e.id), x: q.x, z: q.z, erbij }); mark(q.x, q.z, GROEN); }
  dubbel(p) { // dubbeltik kiest alles van dezelfde soort in beeld, ook gebouwen
    const e = !this.plaats && !this.modus && this.eenheidBij(p, 34), g = !e && !this.plaats && !this.modus && !this.erna && this.gebouwBij(p);
    if (g && g.speler === 0 && g.bouw >= 1 && (!this.wie.size || !this.dorpelingen().length)) { const l = [...this.spel.gebouwen.values()].filter((q) => { if (q.speler || q.soort !== g.soort || q.bouw < 1) return false; const s = this.cam.naarScherm(q.x, this.y(q.x, q.z), q.z); return s.x > 0 && s.y > 0 && s.x < this.cam.b && s.y < this.cam.h; }).map((q) => q.id); return this.kies({ gebouwen: [g.id, ...l.filter((id) => id !== g.id)] }); }
    if (!e) return this.tik(p);
    this.kies({ wie: [...this.spel.eenheden.values()].filter((q) => { if (q.speler !== 0 || q.soort !== e.soort) return false; const s = this.cam.naarScherm(q.x, this.y(q.x, q.z), q.z); return s.x > 0 && s.y > 0 && s.x < this.cam.b && s.y < this.cam.h; }).map((q) => q.id) });
  }
  grijp(p) {
    if (this.plaats?.lijn) { // een muur trek je met één vinger; vlak bij een eind pak je dat eind op
      const P = this.plaats, q = this.cam.opVlak(p.x, p.y), oud = [P.a, P.b], v = (t) => (t ? Math.hypot(t[0] + 0.5 - q.x, t[1] + 0.5 - q.z) : 99), van = v(P.b) < 1.4 ? P.a : v(P.a) < 1.4 ? P.b : [Math.floor(q.x), Math.floor(q.z)];
      return { sleep: (t) => { const w = this.cam.opVlak(t.x, t.y); this.trekLijn(van, [Math.floor(w.x), Math.floor(w.z)]); }, los: () => { this.versie++; }, breek: () => { this.trekLijn(...oud); } };
    }
    if (this.plaats) { const q = this.cam.opVlak(p.x, p.y), B = this.plaats, m = BALANS.gebouwen[B.soort].maat, r = Math.max(m / 2 + 0.8, 1.6); if (Math.hypot(q.x - B.i - m / 2, q.z - B.j - m / 2) > r) return null; const dx = B.i + m / 2 - q.x, dz = B.j + m / 2 - q.z; return { sleep: (t) => { const w = this.cam.opVlak(t.x, t.y); this.zetSpook(w.x + dx, w.z + dz); }, los() {}, breek() {} }; }
    return this.kaderModus ? this.kader(p) : null;
  }
  lang(p) { if (this.plaats) return null; navigator.vibrate?.(12); return this.kader(p); }
  kader(a) {
    const k = this.kaderVak, toon = (p) => { k.hidden = false; Object.assign(k.style, { left: Math.min(a.x, p.x) + 'px', top: Math.min(a.y, p.y) + 'px', width: Math.abs(a.x - p.x) + 'px', height: Math.abs(a.y - p.y) + 'px' }); }, weg = () => { k.hidden = true; this.kaderModus = false; this.versie++; }; toon({ x: a.x + 1, y: a.y + 1 });
    return { sleep: toon, breek: weg, los: (p) => { weg(); const x0 = Math.min(a.x, p.x), x1 = Math.max(a.x, p.x), y0 = Math.min(a.y, p.y), y1 = Math.max(a.y, p.y); let w = [...this.spel.eenheden.values()].filter((e) => { if (e.speler !== 0) return false; const s = this.cam.naarScherm(e.x, this.y(e.x, e.z) + 0.4, e.z); return s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; }); const L = w.filter((e) => BALANS.eenheden[e.soort].leger); if (L.length) w = L; /* soldaten gaan voor */ if (w.length) this.kies({ wie: w.map((e) => e.id) }); } };
  }

  // ---------- Gebouw plaatsen ----------
  beginPlaats(soort) { const B = BALANS.gebouwen[soort]; this.plaats = { soort, i: 0, j: 0, ok: false, ...(B.muur && !B.poort ? { lijn: [], a: null, b: null } : {}) }; const c = this.cam.opVlak(this.cam.b / 2, this.cam.h * 0.42); this.zetSpook(c.x, c.z, true); this.versie++; }
  // Muurlijn van vak a naar vak b; wat er al staat wordt overgeslagen.
  trekLijn(a, b) {
    const P = this.plaats; if (!a || !b) return; const N = this.spel.N, k = (v) => klem(v, 1, N - 2); a = a.map(k); b = b.map(k); let n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); if (n > 40) { b = [Math.round(a[0] + (b[0] - a[0]) * 40 / n), Math.round(a[1] + (b[1] - a[1]) * 40 / n)]; n = 40; }
    P.a = a; P.b = b; P.lijn = []; for (let q = 0; q <= n; q++) { const t = n ? q / n : 0, i = Math.round(a[0] + (b[0] - a[0]) * t), j = Math.round(a[1] + (b[1] - a[1]) * t); P.lijn.push({ i, j }); } this.toetsSpook();
  }
  zetSpook(x, z, zoek = false) {
    const P0 = this.plaats; if (P0.lijn) { const t = [Math.floor(x), Math.floor(z)]; this.trekLijn(t, t); return; }
    if (BALANS.gebouwen[P0.soort].poort) { // springt naar het dichtstbijzijnde stuk eigen muur
      let b = null, bd = zoek ? 14 : 3.5; for (const g of this.spel.gebouwen.values()) if (g.speler === 0 && BALANS.gebouwen[g.soort].muur && !BALANS.gebouwen[g.soort].poort) { const d = Math.hypot(g.x - x, g.z - z); if (d < bd) { bd = d; b = g; } }
      if (b) { P0.i = b.i; P0.j = b.j; const nu = b.soort === 'stadsmuur' ? 'stadspoort' : 'poort'; if (P0.soort !== nu) { P0.soort = nu; this.versie++; } } else { P0.i = klem(Math.floor(x), 0, this.spel.N - 1); P0.j = klem(Math.floor(z), 0, this.spel.N - 1); } this.toetsSpook(); return;
    }
    const P = this.plaats, m = BALANS.gebouwen[P.soort].maat, N = this.spel.N; let i = klem(Math.round(x - m / 2), 0, N - m), j = klem(Math.round(z - m / 2), 0, N - m);
    if (zoek) { // dichtstbijzijnde goede plek, liefst voor de andere gebouwen in plaats van erachter
      let bd = 1e9, bi = i, bj = j; const G = [...this.spel.gebouwen.values()].filter((g) => !BALANS.gebouwen[g.soort].plat);
      const ver = BALANS.gebouwen[P.soort].water ? 18 : 9; for (let b = -ver; b <= ver; b++) for (let a = -ver; a <= ver; a++) { let d = Math.hypot(a, b); if (d >= bd || !this.spel.toets(P.soort, i + a, j + b).ok) continue; const x = i + a + m / 2, z = j + b + m / 2; for (const g of G) { const v = g.x + g.z - x - z, w = Math.abs(g.x - g.z - x + z); if (v > 0 && v < g.maat * 1.5 + 3 && w < g.maat + m) d += 6; } if (d < bd) { bd = d; bi = i + a; bj = j + b; } }
      i = bi; j = bj;
    }
    P.i = i; P.j = j; this.toetsSpook();
  }
  toetsSpook() { const P = this.plaats; if (P?.lijn) { let n = 0, fout = ''; for (const q of P.lijn) { const t = this.spel.toets(P.soort, q.i, q.j); q.ok = t.ok; if (t.ok) n++; else fout = t.reden; } P.ok = n > 0; P.aantal = n; P.reden = P.lijn.length ? fout : 'Sleep een lijn over de grond'; } else if (P) { const t = this.spel.toets(P.soort, P.i, P.j); P.ok = t.ok; P.reden = t.reden; P.tegels = t.tegels; } }
  bevestig() {
    if (this.plaats.lijn) { const P = this.plaats, r = this.spel.opdracht({ doe: 'muur', soort: P.soort, tegels: P.lijn.filter((q) => q.ok).map((q) => [q.i, q.j]), wie: [...this.wie], erbij: this.erna }); if (r.fout) { this.meld(r.fout); return; } P.lijn = []; P.a = null; this.toetsSpook(); this.versie++; return; }
    const P = this.plaats, r = this.spel.opdracht({ doe: 'plaats', gebouw: P.soort, i: P.i, j: P.j, wie: [...this.wie], erbij: this.erna }); if (r.fout) { this.meld(r.fout); return; }
    if (this.erna && !BALANS.gebouwen[P.soort].poort) this.zetSpook(r.gebouw.x, r.gebouw.z, true); else this.plaats = null; this.versie++; // achter elkaar: meteen de volgende neerzetten
  }

  // ---------- Vaste groepen ----------
  vasteGroep(nr) { return [...this.spel.eenheden.values()].filter((e) => e.speler === 0 && e.vast === nr); }
  gelijkeGroep() { for (let n = 1; n <= BALANS.vasteGroepen; n++) { const l = this.vasteGroep(n); if (l.length && l.length === this.wie.size && l.every((e) => this.wie.has(e.id))) return n; } return 0; }
  vrijeGroep() { for (let n = 1; n <= BALANS.vasteGroepen; n++) if (!this.vasteGroep(n).length) return n; return 0; }
  maakGroep(nr) { const w = [...this.wie]; this.spel.opdracht({ doe: 'groep', nr, wie: w }); this.versie++; this.zeg(w.length ? `Groep ${nr} staat klaar. Houd de knop vast om hem te vervangen.` : `Groep ${nr} is opgeheven`); }

  // ---------- Per beeld: ringen en voorbeeld ----------
  werkBij(alfa) {
    const s = this.spel, R = [], vlag = []; if (!s) return;
    for (const id of this.wie) { const e = s.eenheden.get(id); if (!e) { this.wie.delete(id); this.versie++; continue; } R.push({ x: e.px + (e.x - e.px) * alfa, z: e.pz + (e.z - e.pz) * alfa, r: { ruiter: 0.62, beleg: 0.95, schip: BALANS.eenheden[e.soort].dik * 0.8 }[BALANS.eenheden[e.soort].groep] || 0.4, vorm: 1, kl: GOUD }); }
    if (this.gebouw) { const g = s.gebouwen.get(this.gebouw); if (!g) this.wis(); else for (const id of this.gebouwen) { const q = s.gebouwen.get(id); if (!q) { this.gebouwen = this.gebouwen.filter((v) => v !== id); this.versie++; continue; } R.push({ x: q.x, z: q.z, r: q.maat / 2 + 0.22, vorm: 2, kl: GOUD }); if (q.punt) { R.push({ x: q.punt.x, z: q.punt.z, r: 0.42, vorm: 1, kl: GROEN }); vlag.push(q.punt); } } }
    // De route van wie opdrachten achter elkaar heeft: een spoor van stippen naar elk punt.
    // Wie dezelfde kant op gaat, deelt één spoor door het midden van de groep.
    const routes = []; for (const e of this.eenheden()) { const l = e.ronde ? e.ronde : e.rij?.length ? [e.taak && this.doelVan(e.taak), ...e.rij.map((t) => this.doelVan(t))].filter(Boolean) : []; if (!l.length) continue; const p = [e.ronde ? l[0] : [e.x, e.z], ...l], r = routes.find((q) => q.p.length === p.length && q.p.every((v, n) => !n || Math.hypot(v[0] - p[n][0], v[1] - p[n][1]) < 9)); if (r) { r.n++; p.forEach((v, n) => { r.som[n][0] += v[0]; r.som[n][1] += v[1]; }); } else if (routes.length < 4) routes.push({ p, n: 1, som: p.map((v) => [...v]) }); }
    for (const { n: aantal, som } of routes) { let [x, z] = som[0].map((v) => v / aantal); for (const q of som.slice(1)) { const [a, b] = q.map((v) => v / aantal), d = Math.hypot(a - x, b - z), n = Math.min(30, Math.floor(d / 0.9)); for (let i = 1; i < n && R.length < 320; i++) R.push({ x: x + (a - x) * i / n, z: z + (b - z) * i / n, r: 0.15, vorm: 4, kl: GOUD }); R.push({ x: a, z: b, r: 0.45, vorm: 0, kl: GOUD }); x = a; z = b; } }
    if (this.bron != null) { const b = s.bron(this.bron); if (!b) this.wis(); else R.push({ x: b.ding && BALANS.bronnen[b.soort].dier ? b.ding.x : b.x, z: b.ding && BALANS.bronnen[b.soort].dier ? b.ding.z : b.z, r: 0.62, vorm: 1, kl: GOUD }); }
    if (this.plaats) { const P = this.plaats, m = BALANS.gebouwen[P.soort].maat; this.toetsSpook(); if (P.lijn) for (const q of P.lijn) { if (q.ok) R.push({ x: q.i + 0.5, z: q.j + 0.5, r: 0.5, vorm: 3, kl: GROEN }); } else P.tegels.forEach((ok, n) => R.push({ x: P.i + n % m + 0.5, z: P.j + ((n / m) | 0) + 0.5, r: 0.5, vorm: 3, kl: ok ? GROEN : ROOD })); }
    this.wereld.levend.gekozen = this.wie; this.wereld.ringen = R; this.wereld.levend.vlaggen = vlag; this.wereld.levend.spook = this.plaats;
  }
}

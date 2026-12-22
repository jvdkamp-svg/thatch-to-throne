// Vertaalt aanrakingen naar keuzes en opdrachten: selecteren, sturen, kader trekken en gebouwen plaatsen.
import { BALANS } from './balans.js';
import { hoogteOpKaart, tegelVan } from './sim/kaart.js';
import { klem } from './kern/rng.js';

const GOUD = [1, 0.86, 0.45], GROEN = [0.5, 1, 0.45], ROOD = [1, 0.25, 0.15];

export class Bediening {
  constructor(cam, wereld, kaderVak, meld) { Object.assign(this, { cam, wereld, kaderVak, meld }); this.spel = null; this.wis(); this.kaderModus = false; }
  wis() { this.wie = new Set(); this.gebouw = null; this.bron = null; this.plaats = null; this.puntModus = false; this.oprukModus = false; this.krijgTab = false; this.sloopZeker = false; this.versie = (this.versie || 0) + 1; }
  kies({ wie, gebouw = null, bron = null }) { this.wis(); if (wie) this.wie = new Set(wie); this.gebouw = gebouw; this.bron = bron; }
  y(x, z) { return Math.max(-0.2, hoogteOpKaart(this.spel.kaart, x, z)); }
  eenheden() { return [...this.wie].map((id) => this.spel.eenheden.get(id)).filter(Boolean); }

  // ---------- Wat ligt er onder de vinger? ----------
  soldaten() { return this.eenheden().filter((e) => BALANS.eenheden[e.soort].leger); }
  dorpelingen() { return this.eenheden().filter((e) => e.soort === 'dorpeling'); }
  eenheidBij(p, r, vijand = false) { let b = null, bd = r; for (const e of this.spel.eenheden.values()) { if (vijand ? e.speler === 0 || !this.spel.zietDing(0, e) : e.speler !== 0) continue; const s = this.cam.naarScherm(e.x, this.y(e.x, e.z) + 0.5, e.z), d = Math.hypot(s.x - p.x, (s.y - p.y) * 0.8); if (d < bd) { bd = d; b = e; } } return b; }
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
    const mark = (x, z, kl) => { this.wereld.markering = { x, z, kl }; this.wereld.markT = 1; };
    if (this.puntModus && this.gebouw) {
      const g = s.gebouwen.get(this.gebouw), ref = this.bronBij(p, grond); this.puntModus = false; this.versie++; if (!grond || !g) return; const b = ref != null && s.bron(ref);
      s.opdracht({ doe: 'punt', gebouw: g.id, x: b ? b.x : grond.x, z: b ? b.z : grond.z, doel: b ? ref : null }); mark(b ? b.x : grond.x, b ? b.z : grond.z, GROEN); return;
    }
    if (this.oprukModus) { this.oprukModus = false; this.versie++; const w = this.soldaten().map((e) => e.id); if (grond && w.length) { const v = this.eenheidBij(p, 26, true); s.opdracht(v ? { doe: 'val', wie: w, doel: v.id } : { doe: 'opruk', wie: w, x: grond.x, z: grond.z }); mark(grond.x, grond.z, ROOD); } return; }
    const vijand = this.wie.size ? this.eenheidBij(p, 30, true) : null; if (vijand) { s.opdracht({ doe: 'val', wie: [...this.wie], doel: vijand.id }); return mark(vijand.x, vijand.z, ROOD); }
    const mijn = this.eenheidBij(p, this.wie.size ? 21 : 32); if (mijn) return this.kies({ wie: [mijn.id] });
    const g = this.gebouwBij(p), ref = this.bronBij(p, grond), wie = [...this.wie];
    if (wie.length) {
      if (g && g.speler !== 0) { s.opdracht({ doe: 'val', wie, doel: g.id }); return mark(g.x, g.z, ROOD); }
      const burgers = this.dorpelingen().length;
      if (g && !burgers) { if (BALANS.gebouwen[g.soort].plat && grond) { s.opdracht({ doe: 'loop', wie, x: grond.x, z: grond.z }); return mark(grond.x, grond.z, GOUD); } return this.kies({ gebouw: g.id }); }
      if (g) {
        if (g.bouw < 1 || g.leven < BALANS.gebouwen[g.soort].leven - 1) { s.opdracht({ doe: 'bouw', wie, doel: g.id }); return mark(g.x, g.z, GROEN); }
        if (g.soort === 'akker') { if (!s.boerVan(g) || wie.includes(s.boerVan(g).id)) { s.opdracht({ doe: 'verzamel', wie: wie.slice(0, 1), doel: 'a' + g.id }); mark(g.x, g.z, GROEN); const rest = wie.slice(1); if (rest.length) this.meld('Op een akker werkt één boer'); return; } this.meld('Hier werkt al een boer'); return; }
        const in_ = BALANS.gebouwen[g.soort].inlever, brengers = this.eenheden().filter((e) => e.lading && in_?.includes(e.lading.soort)); if (brengers.length) { s.opdracht({ doe: 'lever', wie: brengers.map((e) => e.id), doel: g.id }); return mark(g.x, g.z, GROEN); }
        return this.kies({ gebouw: g.id });
      }
      if (ref != null && burgers) { const b = s.bron(ref); s.opdracht({ doe: 'verzamel', wie, doel: ref }); return mark(b.x, b.z, GROEN); }
      if (grond && tegelVan(s.kaart, grond.x, grond.z) >= 0) { s.opdracht({ doe: 'loop', wie, x: grond.x, z: grond.z }); mark(grond.x, grond.z, GOUD); } return;
    }
    if (g) return this.kies({ gebouw: g.id }); if (ref != null) return this.kies({ bron: ref }); this.wis();
  }
  dubbel(p) { // dubbeltik kiest alle dorpelingen in beeld
    const e = !this.plaats && this.eenheidBij(p, 34); if (!e) return this.tik(p);
    this.kies({ wie: [...this.spel.eenheden.values()].filter((q) => { if (q.speler !== 0 || q.soort !== e.soort) return false; const s = this.cam.naarScherm(q.x, this.y(q.x, q.z), q.z); return s.x > 0 && s.y > 0 && s.x < this.cam.b && s.y < this.cam.h; }).map((q) => q.id) });
  }
  grijp(p) {
    if (this.plaats) { const q = this.cam.opVlak(p.x, p.y), B = this.plaats, m = BALANS.gebouwen[B.soort].maat, r = Math.max(m / 2 + 0.8, 1.6); if (Math.hypot(q.x - B.i - m / 2, q.z - B.j - m / 2) > r) return null; const dx = B.i + m / 2 - q.x, dz = B.j + m / 2 - q.z; return { sleep: (t) => { const w = this.cam.opVlak(t.x, t.y); this.zetSpook(w.x + dx, w.z + dz); }, los() {}, breek() {} }; }
    return this.kaderModus ? this.kader(p) : null;
  }
  lang(p) { if (this.plaats) return null; navigator.vibrate?.(12); return this.kader(p); }
  kader(a) {
    const k = this.kaderVak, toon = (p) => { k.hidden = false; Object.assign(k.style, { left: Math.min(a.x, p.x) + 'px', top: Math.min(a.y, p.y) + 'px', width: Math.abs(a.x - p.x) + 'px', height: Math.abs(a.y - p.y) + 'px' }); }, weg = () => { k.hidden = true; this.kaderModus = false; this.versie++; }; toon({ x: a.x + 1, y: a.y + 1 });
    return { sleep: toon, breek: weg, los: (p) => { weg(); const x0 = Math.min(a.x, p.x), x1 = Math.max(a.x, p.x), y0 = Math.min(a.y, p.y), y1 = Math.max(a.y, p.y); let w = [...this.spel.eenheden.values()].filter((e) => { if (e.speler !== 0) return false; const s = this.cam.naarScherm(e.x, this.y(e.x, e.z) + 0.4, e.z); return s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; }); const L = w.filter((e) => BALANS.eenheden[e.soort].leger); if (L.length) w = L; /* soldaten gaan voor */ if (w.length) this.kies({ wie: w.map((e) => e.id) }); } };
  }

  // ---------- Gebouw plaatsen ----------
  beginPlaats(soort) { this.plaats = { soort, i: 0, j: 0, ok: false }; const c = this.cam.opVlak(this.cam.b / 2, this.cam.h * 0.42); this.zetSpook(c.x, c.z, true); this.versie++; }
  zetSpook(x, z, zoek = false) {
    const P = this.plaats, m = BALANS.gebouwen[P.soort].maat, N = this.spel.N; let i = klem(Math.round(x - m / 2), 0, N - m), j = klem(Math.round(z - m / 2), 0, N - m);
    if (zoek) { // dichtstbijzijnde goede plek, liefst voor de andere gebouwen in plaats van erachter
      let bd = 1e9, bi = i, bj = j; const G = [...this.spel.gebouwen.values()].filter((g) => !BALANS.gebouwen[g.soort].plat);
      for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { let d = Math.hypot(a, b); if (d >= bd || !this.spel.toets(P.soort, i + a, j + b).ok) continue; const x = i + a + m / 2, z = j + b + m / 2; for (const g of G) { const v = g.x + g.z - x - z, w = Math.abs(g.x - g.z - x + z); if (v > 0 && v < g.maat * 1.5 + 3 && w < g.maat + m) d += 6; } if (d < bd) { bd = d; bi = i + a; bj = j + b; } }
      i = bi; j = bj;
    }
    P.i = i; P.j = j; this.toetsSpook();
  }
  toetsSpook() { const P = this.plaats; if (P) { const t = this.spel.toets(P.soort, P.i, P.j); P.ok = t.ok; P.reden = t.reden; P.tegels = t.tegels; } }
  bevestig() {
    const P = this.plaats, r = this.spel.opdracht({ doe: 'plaats', gebouw: P.soort, i: P.i, j: P.j, wie: [...this.wie] }); if (r.fout) { this.meld(r.fout); return; }
    this.plaats = null; this.versie++;
  }

  // ---------- Per beeld: ringen en voorbeeld ----------
  werkBij(alfa) {
    const s = this.spel, R = []; if (!s) return;
    for (const id of this.wie) { const e = s.eenheden.get(id); if (!e) { this.wie.delete(id); this.versie++; continue; } R.push({ x: e.px + (e.x - e.px) * alfa, z: e.pz + (e.z - e.pz) * alfa, r: 0.4, vorm: 1, kl: GOUD }); }
    if (this.gebouw) { const g = s.gebouwen.get(this.gebouw); if (!g) this.wis(); else { R.push({ x: g.x, z: g.z, r: g.maat / 2 + 0.22, vorm: 2, kl: GOUD }); if (g.punt) R.push({ x: g.punt.x, z: g.punt.z, r: 0.5, vorm: 0, kl: GROEN }); } }
    if (this.bron != null) { const b = s.bron(this.bron); if (!b) this.wis(); else R.push({ x: b.ding && b.soort === 'schaap' ? b.ding.x : b.x, z: b.ding && b.soort === 'schaap' ? b.ding.z : b.z, r: 0.62, vorm: 1, kl: GOUD }); }
    if (this.plaats) { const P = this.plaats, m = BALANS.gebouwen[P.soort].maat; this.toetsSpook(); P.tegels.forEach((ok, n) => R.push({ x: P.i + n % m + 0.5, z: P.j + ((n / m) | 0) + 0.5, r: 0.5, vorm: 3, kl: ok ? GROEN : ROOD })); }
    this.wereld.levend.gekozen = this.wie; this.wereld.ringen = R; this.wereld.levend.spook = this.plaats;
  }
}

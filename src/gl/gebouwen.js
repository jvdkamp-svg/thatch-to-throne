// Gebouwen van de Hoevetijd, bronnen en bouwsteigers. Alles in tegels, midden van het grondvlak is (0,0,0).
import { STOF as S } from './texturen.js';
import { V3 } from './wiskunde.js';
import { maakRng } from '../kern/rng.js';
import { Bouwer, bladkroon } from './modellen.js';

const W = [1, 1, 1], EIK = [1.15, 1.05, 0.95], LICHT = [1.3, 1.2, 1.05], DONKER = [0.8, 0.74, 0.68], KALK = [1.12, 1.1, 1.04];

class Timmer extends Bouwer {
  vier(a, b, c, d, stof, k, uv, ao = [1, 1, 1, 1], nor) {
    const n = nor || V3.norm(V3.kruis(V3.min(b, a), V3.min(d, a))), q = [a, b, c, d].map((p, i) => this.punt(p, n, uv[i][0], uv[i][1], stof, 0, k, ao[i])); this.vlak(q[0], q[1], q[2], q[3]);
  }
  drie(a, b, c, stof, k, uv, ao = [1, 1, 1]) { const n = V3.norm(V3.kruis(V3.min(b, a), V3.min(c, a))), q = [a, b, c].map((p, i) => this.punt(p, n, uv[i][0], uv[i][1], stof, 0, k, ao[i])); this.i.push(q[0], q[1], q[2]); }
  // Blok; sta = nerf rechtop.
  blok(x0, y0, z0, x1, y1, z1, stof, k = W, { uv = 1, ao0 = 0.62, ao1 = 1, sta = false } = {}) {
    const V = (u, v) => (sta ? [v * uv, u * uv] : [u * uv, v * uv]), A = [ao0, ao0, ao1, ao1];
    this.vier([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], stof, k, [V(x0, y0), V(x1, y0), V(x1, y1), V(x0, y1)], A, [0, 0, 1]);
    this.vier([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], stof, k, [V(x1, y0), V(x0, y0), V(x0, y1), V(x1, y1)], A, [0, 0, -1]);
    this.vier([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], stof, k, [V(z1, y0), V(z0, y0), V(z0, y1), V(z1, y1)], A, [1, 0, 0]);
    this.vier([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], stof, k, [V(z0, y0), V(z1, y0), V(z1, y1), V(z0, y1)], A, [-1, 0, 0]);
    this.vier([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], stof, k, [[x0 * uv, z1 * uv], [x1 * uv, z1 * uv], [x1 * uv, z0 * uv], [x0 * uv, z0 * uv]], [1, 1, 1, 1], [0, 1, 0]);
  }
  paal(a, b, r = 0.045, stof = S.BALK, k = EIK, zij = 6) { this.buis(a, b, r, r, zij, stof, k, { ao0: 0.8, uvh: 2 }); this.kop(b, V3.norm(V3.min(b, a)), r, k, zij); }
  kop(m, as, r, k, zij = 8, stof = S.KOPS) {
    const h = Math.abs(as[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V3.norm(V3.kruis(h, as)), y = V3.kruis(as, x), c = this.punt(m, as, 0.5, 0.5, stof, 0, k, 1), e = [];
    for (let i = 0; i <= zij; i++) { const t = i / zij * Math.PI * 2; e.push(this.punt(V3.plus(m, V3.plus(V3.maal(x, Math.cos(t) * r), V3.maal(y, Math.sin(t) * r))), as, 0.5 + Math.cos(t) * 0.48, 0.5 + Math.sin(t) * 0.48, stof, 0, k, 1)); }
    for (let i = 0; i < zij; i++) this.i.push(c, e[i], e[i + 1]);
  }
  stam(a, b, r, k = [1.25, 1.12, 1]) { this.buis(a, b, r, r, 8, S.SCHORS, k, { uvh: 2 }); const d = V3.norm(V3.min(b, a)); this.kop(b, d, r, [1.1, 1.05, 1]); this.kop(a, V3.maal(d, -1), r, [1.1, 1.05, 1]); }
  // Dik dak met nok langs l; schild = hoeveel de nok korter is aan de kopse kanten.
  dak(as, l0, l1, b0, b1, y0, y1, { stof = S.RIET, k = [0.93, 0.87, 0.77], dik = 0.13, s0 = 0, s1 = 0, uv = 0.8, door = 0.05 } = {}) {
    const P = (l, y, b) => (as === 'x' ? [l, y, b] : [b, y, l]), bm = (b0 + b1) / 2, bl = Math.hypot(y1 - y0, bm - b0), N = 6, nk = [];
    for (let i = 0; i <= N; i++) { const t = i / N; nk.push([l0 + s0 + (l1 - s1 - l0 - s0) * t, y1 - Math.sin(t * Math.PI) * door]); }
    for (const [b, t] of [[b0, -1], [b1, 1]]) {
      for (let i = 0; i < N; i++) {
        const g0 = l0 + (l1 - l0) * i / N, g1 = l0 + (l1 - l0) * (i + 1) / N, n = P(0, (bm - b0), t * (y1 - y0)); const no = V3.norm(as === 'x' ? n : n);
        this.vier(P(g0, y0, b), P(g1, y0, b), P(nk[i + 1][0], nk[i + 1][1], bm), P(nk[i][0], nk[i][1], bm), stof, k, [[g0 * uv, 0], [g1 * uv, 0], [nk[i + 1][0] * uv, bl * uv], [nk[i][0] * uv, bl * uv]], [0.9, 0.9, 1, 1], no);
        const D = DONKER; this.vier(P(g0, y0 - dik, b - t * 0.05), P(g1, y0 - dik, b - t * 0.05), P(g1, y0, b), P(g0, y0, b), stof, D, [[g0 * uv, 0], [g1 * uv, 0], [g1 * uv, 0.14], [g0 * uv, 0.14]], [0.55, 0.55, 0.95, 0.95], P(0, -0.2, t));
        this.vier(P(g0, y0 - dik, b - t * 0.05), P(g1, y0 - dik, b - t * 0.05), P(nk[i + 1][0], nk[i + 1][1] - dik, bm), P(nk[i][0], nk[i][1] - dik, bm), stof, [0.4, 0.36, 0.3], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.6, 0.6, 0.5, 0.5], P(0, -1, 0));
      }
    }
    for (const [l, i, t, sc] of [[l0, 0, -1, s0], [l1, N, 1, s1]]) {
      const nn = P(t, 0, 0), a = P(l, y0, b0), b = P(l, y0, b1), c = P(nk[i][0], nk[i][1], bm);
      if (sc > 0) { const no = V3.norm(P(t * (y1 - y0), sc, 0)); const q = [a, b, c].map((p, j) => this.punt(p, no, [b0, b1, bm][j] * uv, j === 2 ? Math.hypot(sc, y1 - y0) * uv : 0, stof, 0, k, j === 2 ? 1 : 0.9)); this.i.push(q[0], q[1], q[2]); this.vier(P(l - t * 0.05, y0 - dik, b0), P(l - t * 0.05, y0 - dik, b1), b, a, stof, DONKER, [[b0 * uv, 0], [b1 * uv, 0], [b1 * uv, 0.14], [b0 * uv, 0.14]], [0.55, 0.55, 0.95, 0.95], nn); }
      else for (const bb of [b0, b1]) this.vier(P(l, y0 - dik, bb), P(l, y0, bb), c, P(nk[i][0], nk[i][1] - dik, bm), stof, [0.86, 0.8, 0.7], [[0, 0], [0, 0.14], [bl * uv, 0.14], [bl * uv, 0]], [0.7, 1, 1, 0.8], nn);
    }
    if (stof === S.RIET) for (let i = 0; i < N; i++) this.buis(P(nk[i][0], nk[i][1] - 0.01, bm), P(nk[i + 1][0], nk[i + 1][1] - 0.01, bm), 0.075, 0.075, 7, S.VLECHT, [0.88, 0.8, 0.64], { uvh: 1 });
  }
  gevel(as, l, b0, b1, y0, y1, t, stof, k) { const P = (y, b) => (as === 'x' ? [l, y, b] : [b, y, l]), bm = (b0 + b1) / 2, n = as === 'x' ? [t, 0, 0] : [0, 0, t], q = [[y0, b0], [y0, b1], [y1, bm]].map(([y, b], i) => this.punt(P(y, b), n, b, y, stof, 0, k, i === 2 ? 0.75 : 1)); this.i.push(q[0], q[1], q[2]); }
  doek(a, b, c, d) { this.vier(a, b, c, d, S.DOEK, W, [[0, 0], [1, 0], [1, 1], [0, 1]]); } // spelerskleur
  vat(x, y, z, r = 0.09, h = 0.22) { this.buis([x, y, z], [x, y + h, z], r, r, 9, S.PLANK, LICHT, { ao0: 0.6 }); this.kop([x, y + h, z], [0, 1, 0], r, LICHT, 9, S.PLANK); for (const q of [0.2, 0.8]) this.buis([x, y + h * q - 0.012, z], [x, y + h * q + 0.012, z], r + 0.006, r + 0.006, 9, S.WIT, [0.34, 0.32, 0.32]); }
  zak(x, y, z, r = 0.09) { this.buis([x, y, z], [x, y + r * 1.5, z], r, r * 0.86, 8, S.LEEM, [1.05, 1, 0.9], { ao0: 0.55 }); this.buis([x, y + r * 1.5, z], [x, y + r * 2.1, z], r * 0.86, r * 0.25, 8, S.LEEM, [1.05, 1, 0.9]); this.buis([x, y + r * 2.05, z], [x, y + r * 2.5, z], r * 0.22, r * 0.42, 6, S.LEEM, [1.05, 1, 0.9]); }
  kei(x, y, z, r, stof, k, rng) { // hoekige steen
    const h = 0.7 + rng() * 0.3, d = rng() * 6.28, n = 6, top = [], voet = [];
    for (let i = 0; i < n; i++) { const a = d + i / n * 6.283, q = r * (0.82 + rng() * 0.32); voet.push([x + Math.cos(a) * q, y, z + Math.sin(a) * q]); top.push([x + Math.cos(a) * q * 0.72, y + r * h * (0.75 + rng() * 0.4), z + Math.sin(a) * q * 0.72]); }
    const c = [x, y + r * h * 1.12, z], T = (p) => [p[0] * 1.6 + p[1], p[2] * 1.6 + p[1] * 0.7];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.vier(voet[j], voet[i], top[i], top[j], stof, k, [T(voet[j]), T(voet[i]), T(top[i]), T(top[j])], [0.5, 0.5, 1, 1]); this.drie(top[j], top[i], c, stof, k, [T(top[j]), T(top[i]), T(c)]); }
  }
  // Muur van leem met houten stijlen ervoor.
  leemhuis(x0, z0, x1, z1, y0, y1, vakken, k = KALK) {
    this.blok(x0, y0, z0, x1, y1, z1, S.LEEM, k, { ao0: 0.7 }); const r = 0.035;
    const lijn = (a, b, n) => { for (let i = 0; i <= n; i++) { const p = V3.plus(a, V3.maal(V3.min(b, a), i / n)); this.paal([p[0], y0, p[2]], [p[0], y1, p[2]], r); } this.paal([a[0], y1 - 0.02, a[2]], [b[0], y1 - 0.02, b[2]], r); this.paal([a[0], y0 + 0.03, a[2]], [b[0], y0 + 0.03, b[2]], r); };
    lijn([x0, 0, z1], [x1, 0, z1], vakken[0]); lijn([x1, 0, z0], [x1, 0, z1], vakken[1]); lijn([x0, 0, z0], [x1, 0, z0], vakken[0]); lijn([x0, 0, z0], [x0, 0, z1], vakken[1]);
  }
  deur(as, l, m, b, h, y = 0) { const e = 0.03, z = (p, q, r, s, d, stof, k) => (as === 'x' ? this.blok(l - 0.01, y + q, m + p, l + d, y + s, m + r, stof, k, { sta: true, uv: 2 }) : this.blok(m + p, y + q, l - 0.01, m + r, y + s, l + d, stof, k, { sta: true, uv: 2 })); z(-b / 2 - 0.05, 0, b / 2 + 0.05, h + 0.06, e, S.BALK, EIK); z(-b / 2, 0, b / 2, h, e + 0.015, S.PLANK, [0.78, 0.66, 0.54]); }
  raam(as, l, m, y, b = 0.16, h = 0.15) { const z = (p, q, r, s, d, stof, k) => (as === 'x' ? this.blok(l - 0.01, q, m + p, l + d, s, m + r, stof, k) : this.blok(m + p, q, l - 0.01, m + r, s, l + d, stof, k)); z(-b / 2 - 0.03, y - 0.03, b / 2 + 0.03, y + h + 0.03, 0.035, S.BALK, EIK); z(-b / 2, y, b / 2, y + h, 0.045, S.WIT, [0.2, 0.15, 0.12]); }
}

function voet(B, x0, z0, x1, z1, y = 0.12) { B.blok(x0, -0.95, z0, x1, y, z1, S.STEEN, [0.98, 0.95, 0.9], { ao0: 0.5, uv: 1.1 }); }
function vlag(B, x, y, z, h) { // mast met lange banier
  B.paal([x, y, z], [x, y + h, z], 0.026); B.kop([x, y + h + 0.03, z], [0, 1, 0], 0.045, [1, 0.8, 0.3], 8, S.WIT); B.buis([x, y + h, z], [x, y + h + 0.03, z], 0.045, 0.045, 8, S.WIT, [1, 0.8, 0.3]);
  const N = 5, t = y + h - 0.04; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, L = 0.78, g = (q) => Math.sin(q * 5) * 0.06 * q, hh = (q) => 0.4 * (1 - q * 0.45); const p = (q, o) => [x + 0.02 + q * L * 0.75, t - o - q * 0.05, z + g(q) - q * L * 0.5]; B.doek(p(a, hh(a)), p(b, hh(b)), p(b, 0), p(a, 0)); }
}

function hof() {
  const B = new Timmer(), r = maakRng(3);
  voet(B, -1.82, -1.02, 1.82, 0.92, 0.2); voet(B, 0.32, 0.8, 1.62, 1.82, 0.2);
  B.leemhuis(-1.72, -0.92, 1.72, 0.82, 0.2, 0.86, [7, 4]); B.leemhuis(0.42, 0.7, 1.52, 1.68, 0.2, 0.98, [3, 2]);
  B.dak('x', -1.98, 1.98, -1.24, 1.14, 0.88, 2.12, { s0: 0.5, s1: 0.5, dik: 0.16 });
  B.gevel('z', 1.66, 0.42, 1.52, 0.98, 1.66, 1, S.PLANK, [1.05, 0.95, 0.85]);
  B.dak('z', -0.1, 1.94, 0.16, 1.78, 0.9, 1.84, { dik: 0.15 });
  // Gekruiste gevelplanken boven de ingang.
  for (const s of [-1, 1]) B.paal([0.97 + s * 0.88, 0.8, 1.95], [0.97 - s * 0.2, 2.1, 1.95], 0.035, S.BALK, LICHT);
  B.deur('z', 1.69, 0.97, 0.4, 0.58, 0.2); B.blok(0.66, -0.4, 1.7, 1.28, 0.1, 1.95, S.STEEN, W, { uv: 1.2 });
  B.doek([0.5, 0.42, 1.735], [0.68, 0.42, 1.735], [0.68, 0.92, 1.735], [0.5, 0.92, 1.735]); B.doek([1.26, 0.42, 1.735], [1.44, 0.42, 1.735], [1.44, 0.92, 1.735], [1.26, 0.92, 1.735]);
  B.raam('z', 0.83, -0.4, 0.46); B.raam('z', 0.83, -1.2, 0.46); B.raam('x', 1.73, -0.1, 0.46); B.raam('x', 1.53, 1.2, 0.5);
  // Uitkijktoren achter de zaal: het hoogste punt van het dorp.
  const tx = -1.2, tz = -1.32, q = 0.36; voet(B, tx - q - 0.08, tz - q - 0.08, tx + q + 0.08, tz + q + 0.08, 0.3);
  B.blok(tx - q, 0.3, tz - q, tx + q, 2.25, tz + q, S.PLANK, [1.0, 0.92, 0.82], { sta: true }); for (const a of [-q, q]) for (const b of [-q, q]) B.paal([tx + a, 0.2, tz + b], [tx + a, 2.86, tz + b], 0.05);
  B.blok(tx - q - 0.12, 2.2, tz - q - 0.12, tx + q + 0.12, 2.3, tz + q + 0.12, S.PLANK, EIK); for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, -1, 1, 1], [-1, -1, 1, -1], [-1, -1, -1, 1]]) { const e = q + 0.1; for (const y of [2.42, 2.56]) B.paal([tx + a * e, y, tz + b * e], [tx + c * e, y, tz + d * e], 0.022); }
  B.doek([tx - 0.2, 2.0, tz + q + 0.125], [tx + 0.2, 2.0, tz + q + 0.125], [tx + 0.2, 2.5, tz + q + 0.125], [tx - 0.2, 2.5, tz + q + 0.125]); B.doek([tx + q + 0.125, 2.0, tz + 0.2], [tx + q + 0.125, 2.0, tz - 0.2], [tx + q + 0.125, 2.5, tz - 0.2], [tx + q + 0.125, 2.5, tz + 0.2]);
  B.dak('x', tx - 0.62, tx + 0.62, tz - 0.62, tz + 0.62, 2.84, 3.42, { s0: 0.52, s1: 0.52, dik: 0.1, door: 0 });
  vlag(B, tx, 3.38, tz, 0.72);
  // Erf: stapelhout, tonnen, zakken, put.
  for (let i = 0; i < 9; i++) B.stam([-1.75 + (i % 5 + (i > 4 ? 0.5 : 0)) * 0.13, 0.08 + (i > 4 ? 0.11 : 0), 1.02], [-1.75 + (i % 5 + (i > 4 ? 0.5 : 0)) * 0.13, 0.08 + (i > 4 ? 0.11 : 0), 1.55], 0.062);
  B.vat(1.78, 0, 1.15); B.vat(1.82, 0, 0.93, 0.075, 0.19); B.zak(-0.02, 0.0, 1.1); B.zak(0.13, 0, 1.22, 0.08);
  const px = -0.62, pz = 1.45; B.buis([px, -0.3, pz], [px, 0.24, pz], 0.24, 0.24, 12, S.STEEN, W, { ao0: 0.6 }); B.buis([px, 0.24, pz], [px, 0.02, pz], 0.18, 0.18, 12, S.STEEN, DONKER, { ao0: 0.7, ao1: 0.2 }); B.kop([px, 0.05, pz], [0, 1, 0], 0.18, [0.1, 0.16, 0.18], 12, S.WIT);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, P = (t, s) => [px + Math.cos(t) * s, 0.24, pz + Math.sin(t) * s]; B.vier(P(a, 0.24), P(b, 0.24), P(b, 0.18), P(a, 0.18), S.STEEN, W, [[a, 0], [b, 0], [b, 0.1], [a, 0.1]], undefined, [0, 1, 0]); }
  for (const s of [-1, 1]) B.paal([px + s * 0.22, 0.1, pz], [px + s * 0.22, 0.66, pz], 0.026); B.paal([px - 0.27, 0.54, pz], [px + 0.27, 0.54, pz], 0.022); B.dak('x', px - 0.33, px + 0.33, pz - 0.24, pz + 0.24, 0.62, 0.86, { stof: S.PLANK, k: EIK, dik: 0.03, door: 0, uv: 1.4 });
  void r; return { g: B.klaar(), hoogte: 4.1, rook: [[-0.4, 2.1, -0.05]] };
}
function huis() {
  const B = new Timmer(); voet(B, -0.78, -0.62, 0.68, 0.52, 0.12); B.leemhuis(-0.7, -0.54, 0.6, 0.44, 0.12, 0.62, [4, 2]);
  B.gevel('x', 0.59, -0.54, 0.44, 0.62, 1.18, 1, S.PLANK, [1.05, 0.95, 0.85]); B.gevel('x', -0.69, -0.54, 0.44, 0.62, 1.18, -1, S.PLANK, W);
  B.dak('x', -0.88, 0.8, -0.78, 0.68, 0.56, 1.36, { dik: 0.13, s0: 0.24 });
  B.deur('z', 0.45, 0.16, 0.24, 0.4, 0.12); B.raam('z', 0.45, -0.34, 0.32, 0.14, 0.13); B.raam('x', 0.61, -0.05, 0.36, 0.14, 0.13);
  B.doek([0.02, 0.4, 0.66], [0.3, 0.4, 0.66], [0.3, 0.56, 0.5], [0.02, 0.56, 0.5]); for (const x of [0.02, 0.3]) B.paal([x, 0.06, 0.65], [x, 0.41, 0.65], 0.013); // luifel
  B.blok(-0.44, 0.9, -0.24, -0.26, 1.58, -0.06, S.STEEN, [0.95, 0.9, 0.86], { uv: 1.6, ao0: 0.8 });
  // Tuintje met vlechthek en kolen.
  const h = [[-0.9, 0.62], [-0.9, 0.92], [-0.1, 0.92]]; for (let i = 0; i < 2; i++) { const [a, b] = h[i], [c, d] = h[i + 1]; B.vier([a, 0, b], [c, 0, d], [c, 0.17, d], [a, 0.17, b], S.VLECHT, W, [[0, 0], [2, 0], [2, 0.6], [0, 0.6]]); } for (const [a, b] of [...h, [-0.5, 0.92]]) B.paal([a, -0.1, b], [a, 0.23, b], 0.016);
  for (let i = 0; i < 5; i++) for (const f of [1, 0.6]) B.buis([-0.78 + i * 0.14, 0, 0.76], [-0.78 + i * 0.14, 0.09 * f + 0.02, 0.76], 0.055 * f, 0.02, 6, S.WIT, [0.42, 0.6, 0.28], { ao0: 0.7 });
  B.vat(0.74, 0, 0.32, 0.07, 0.18); for (let i = 0; i < 5; i++) B.stam([0.7, 0.05 + (i > 2 ? 0.08 : 0), -0.52 + (i % 3 + (i > 2 ? 0.5 : 0)) * 0.1], [0.95, 0.05 + (i > 2 ? 0.08 : 0), -0.52 + (i % 3 + (i > 2 ? 0.5 : 0)) * 0.1], 0.046);
  return { g: B.klaar(), hoogte: 1.65, rook: [[-0.35, 1.6, -0.15]] };
}
function houtloods() { // open loods vol stammen, met zaagbok en hakblok
  const B = new Timmer(); voet(B, -0.9, -0.86, 0.5, 0.1, 0.05);
  for (const x of [-0.8, -0.2, 0.4]) { B.paal([x, 0, -0.76], [x, 1.12, -0.76], 0.05); B.paal([x, 0, 0.0], [x, 0.78, 0.0], 0.05); B.paal([x, 0.74, 0.04], [x, 1.14, -0.82], 0.032); }
  B.paal([-0.88, 0.78, 0.0], [0.48, 0.78, 0.0], 0.04); B.paal([-0.88, 1.12, -0.76], [0.48, 1.12, -0.76], 0.04); B.blok(-0.8, 0.05, -0.8, 0.4, 0.96, -0.75, S.PLANK, W, { uv: 1.2 });
  const n = V3.norm([0, 0.98, 0.42]); B.vier([-1.0, 0.72, 0.2], [0.6, 0.72, 0.2], [0.6, 1.22, -0.98], [-1.0, 1.22, -0.98], S.PLANK, [1.12, 1.02, 0.9], [[0, 0], [0, 2], [1.7, 2], [1.7, 0]], undefined, n); B.vier([-1.0, 0.67, 0.2], [0.6, 0.67, 0.2], [0.6, 0.72, 0.2], [-1.0, 0.72, 0.2], S.PLANK, EIK, [[0, 0], [1.6, 0], [1.6, 0.1], [0, 0.1]], undefined, [0, 0, 1]); B.vier([0.6, 0.67, 0.2], [0.6, 1.17, -0.98], [0.6, 1.22, -0.98], [0.6, 0.72, 0.2], S.PLANK, EIK, [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], undefined, [1, 0, 0]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) B.stam([-0.74, 0.13 + j * 0.13, -0.66 + (i + j * 0.5) * 0.15], [0.34, 0.13 + j * 0.13, -0.66 + (i + j * 0.5) * 0.15], 0.073);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) B.stam([0.62 + (i + j * 0.5) * 0.125 - 0.02, 0.07 + j * 0.108, -0.5], [0.62 + (i + j * 0.5) * 0.125 - 0.02, 0.07 + j * 0.108, 0.3], 0.06);
  for (const x of [-0.6, -0.12]) for (const s of [-1, 1]) B.paal([x, 0, 0.62 - s * 0.14], [x, 0.36, 0.62 + s * 0.12], 0.024); B.stam([-0.86, 0.29, 0.62], [0.16, 0.29, 0.62], 0.075);
  B.stam([0.62, -0.1, 0.72], [0.62, 0.2, 0.72], 0.12); B.paal([0.62, 0.2, 0.72], [0.82, 0.48, 0.78], 0.016, S.BALK, LICHT); B.blok(0.57, 0.18, 0.66, 0.67, 0.27, 0.71, S.WIT, [0.82, 0.84, 0.88]);
  B.paal([-0.88, 0, 0.12], [-0.88, 1.32, 0.12], 0.026); B.doek([-0.86, 0.94, 0.13], [-0.52, 0.98, 0.17], [-0.52, 1.24, 0.17], [-0.86, 1.28, 0.13]);
  return { g: B.klaar(), hoogte: 1.4, rook: [] };
}
function molen() { // standerdmolen; de wieken zijn een los, draaiend deel
  const B = new Timmer(), y0 = 0.62; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { B.paal([a * 0.68, 0.1, b * 0.68], [0, 0.95, 0], 0.05, S.BALK, EIK); B.blok(a * 0.68 - 0.13, -0.8, b * 0.68 - 0.13, a * 0.68 + 0.13, 0.14, b * 0.68 + 0.13, S.STEEN, W, { uv: 1.6 }); }
  B.paal([-0.72, 0.13, 0], [0.72, 0.13, 0], 0.045); B.paal([0, 0.13, -0.72], [0, 0.13, 0.72], 0.045); B.paal([0, -0.2, 0], [0, y0, 0], 0.09);
  B.blok(-0.44, y0, -0.52, 0.44, 1.72, 0.48, S.PLANK, [1.18, 1.06, 0.92], { sta: true, uv: 1.2, ao0: 0.75 }); for (const x of [-0.44, 0.44]) for (const z of [-0.52, 0.48]) B.paal([x, y0 - 0.04, z], [x, 1.74, z], 0.036);
  B.paal([-0.46, y0, 0.48], [0.46, y0, 0.48], 0.04); B.paal([0.44, y0, -0.54], [0.44, y0, 0.5], 0.04);
  B.gevel('z', 0.475, -0.44, 0.44, 1.72, 2.2, 1, S.PLANK, [1.1, 1, 0.88]); B.gevel('z', -0.515, -0.44, 0.44, 1.72, 2.2, -1, S.PLANK, [1.1, 1, 0.88]);
  B.dak('z', -0.68, 0.6, -0.58, 0.58, 1.66, 2.36, { stof: S.RIET, dik: 0.1 }); B.raam('x', 0.45, 0.0, 1.2, 0.15, 0.16);
  B.doek([0.455, 1.0, -0.2], [0.455, 1.0, -0.42], [0.455, 1.5, -0.42], [0.455, 1.5, -0.2]);
  // Trap en staart aan de achterkant, zakken meel vooraan.
  for (const x of [-0.14, 0.14]) B.paal([x, 0, -0.98], [x, y0 + 0.05, -0.52], 0.024); for (let i = 0; i < 6; i++) B.blok(-0.14, 0.08 + i * 0.105, -0.95 + i * 0.075, 0.14, 0.1 + i * 0.105, -0.87 + i * 0.075, S.PLANK, W);
  for (const [x, z, q] of [[0.62, 0.62, 0.1], [0.8, 0.5, 0.09], [0.76, 0.74, 0.085], [-0.72, 0.6, 0.1]]) B.zak(x, 0, z, q); B.vat(-0.76, 0, 0.36, 0.08, 0.2);
  return { g: B.klaar(), hoogte: 2.6, rook: [], wieken: [0, 1.66, 0.64] };
}
function mijnhut() {
  const B = new Timmer(), r = maakRng(9); voet(B, -0.92, -0.9, 0.3, 0.12, 0.08);
  B.blok(-0.84, 0.08, -0.82, 0.22, 0.7, 0.04, S.PLANK, [0.98, 0.9, 0.82], { sta: true, uv: 1.1 }); for (const x of [-0.84, -0.31, 0.22]) for (const z of [-0.82, 0.04]) B.paal([x, 0, z], [x, 0.76, z], 0.045);
  B.gevel('x', 0.215, -0.82, 0.04, 0.7, 1.12, 1, S.PLANK, W); B.gevel('x', -0.835, -0.82, 0.04, 0.7, 1.12, -1, S.PLANK, W); B.dak('x', -1.0, 0.38, -1.0, 0.22, 0.66, 1.24, { stof: S.PLANK, k: [0.86, 0.8, 0.74], dik: 0.05, door: 0.02, uv: 1 });
  B.deur('x', 0.23, -0.4, 0.34, 0.48, 0.08); B.blok(-0.62, 0.3, 0.05, -0.36, 0.52, 0.07, S.WIT, [0.18, 0.14, 0.12]);
  // Hijsdriepoot met emmer erts.
  const t = [0.52, 1.24, 0.42]; for (const [x, z] of [[0.1, 0.62], [0.9, 0.62], [0.56, -0.14]]) B.paal([x, 0, z], t, 0.032); B.paal([0.52, 0.48, 0.42], [0.52, 1.2, 0.42], 0.009, S.VLECHT, LICHT); B.buis([0.52, 0.32, 0.42], [0.52, 0.5, 0.42], 0.085, 0.11, 9, S.PLANK, EIK); for (let i = 0; i < 4; i++) B.kei(0.52 + (r() - 0.5) * 0.1, 0.45, 0.42 + (r() - 0.5) * 0.1, 0.055, S.ERTS, [1.4, 1.3, 1.15], r);
  for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = r() * 0.26; B.kei(-0.5 + Math.cos(a) * d, (0.26 - d) * 0.6 - 0.02, 0.58 + Math.sin(a) * d * 0.85, 0.09 + r() * 0.05, S.ROTS, [1.2, 1.17, 1.12], r); } for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.17; B.kei(0.74 + Math.cos(a) * d, (0.17 - d) * 0.6 - 0.02, 0.82 + Math.sin(a) * d * 0.6, 0.07 + r() * 0.04, S.ERTS, [1.4, 1.3, 1.15], r); }
  B.paal([-0.92, 0, 0.16], [-0.92, 1.36, 0.16], 0.026); B.doek([-0.9, 0.98, 0.17], [-0.56, 1.02, 0.21], [-0.56, 1.28, 0.21], [-0.9, 1.32, 0.17]);
  return { g: B.klaar(), hoogte: 1.45, rook: [] };
}
// Akker: een lap grond die het terrein volgt, met daarop rijen graan.
function akker() {
  const B = new Timmer(), n = 9, m = 1.44; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const P = (a, b) => [(a / n * 2 - 1) * m, 0.045, (b / n * 2 - 1) * m], U = (p) => [p[0] * 0.66, p[2] * 0.66], q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]; B.vier(...q, S.VOREN, [1.12, 1.05, 0.98], q.map(U), undefined, [0, 1, 0]); }
  for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 4; i++) { const f = (t) => [(a + (c - a) * t) * 1.45, 0, (b + (d - b) * t) * 1.45], p = f(i / 4), q = f((i + 1) / 4); B.vier([p[0], -0.05, p[2]], [q[0], -0.05, q[2]], [q[0], 0.1, q[2]], [p[0], 0.1, p[2]], S.VLECHT, W, [[0, 0], [1.4, 0], [1.4, 0.4], [0, 0.4]]); B.paal([p[0], -0.1, p[2]], [p[0], 0.17, p[2]], 0.017); }
  B.paal([-1.32, 0, -1.32], [-1.32, 0.62, -1.32], 0.02); B.doek([-1.31, 0.38, -1.31], [-1.04, 0.4, -1.28], [-1.04, 0.58, -1.28], [-1.31, 0.6, -1.31]);
  return { g: B.klaar(), hoogte: 0.7, rook: [] };
}
function graan() {
  const B = new Bouwer(), r = maakRng(4);
  for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) { const x = -1.26 + i * 0.25 + (r() - 0.5) * 0.08, z = -1.29 + j * 0.198, f = 0.88 + r() * 0.24, h = 0.14 + r() * 0.04; B.kaart([x, 0.03, z], [0.19, 0, (r() - 0.5) * 0.12], [0, h, 0.03], S.GRAAN, [f, f, f], [0, 1, 0], { voet: true, zwaai: 1.1, zw0: 0, ao0: 0.45 }); if (i % 2 === j % 2) B.kaart([x + 0.1, 0.03, z], [(r() - 0.5) * 0.1, 0, 0.17], [0, h, 0], S.GRAAN, [f, f, f], [0, 1, 0], { voet: true, zwaai: 1.1, zw0: 0, ao0: 0.45 }); }
  return B.klaar();
}
function schild(B, as, l, m, y, r) { // rond schild tegen een muur
  const n = 12, P = (a, d, u) => (as === 'x' ? [l + u, y + Math.cos(a) * d, m - Math.sin(a) * d] : [m + Math.sin(a) * d, y + Math.cos(a) * d, l + u]), nn = as === 'x' ? [1, 0, 0] : [0, 0, 1], c = B.punt(P(0, 0, 0.05), nn, 0.5, 0.5, S.DOEK, 0, W, 1), e = []; for (let i = 0; i <= n; i++) e.push(B.punt(P(i / n * 6.283, r, 0.02), nn, 0.5, 0.5, S.DOEK, 0, W, 0.9)); for (let i = 0; i < n; i++) B.i.push(c, e[i], e[i + 1]);
  for (let i = 0; i < n; i++) B.buis(P(i / n * 6.283, r, 0.02), P((i + 1) / n * 6.283, r, 0.02), 0.012, 0.012, 4, S.WIT, [0.7, 0.72, 0.76]); B.buis(P(0, 0, 0.03), P(0, 0, 0.09), 0.04, 0.012, 7, S.WIT, [0.7, 0.72, 0.76]);
}
function pop(B, x, z) { B.paal([x, -0.1, z], [x, 0.74, z], 0.028); B.paal([x - 0.2, 0.5, z], [x + 0.2, 0.5, z], 0.022); B.buis([x, 0.26, z], [x, 0.56, z], 0.07, 0.095, 8, S.RIET, [1.05, 0.95, 0.8]); B.buis([x, 0.62, z], [x, 0.78, z], 0.055, 0.05, 7, S.RIET, [1.05, 0.95, 0.8]); }
function kazerne() { // langhuis aan een oefenplaats, met schilden, wapenrek en stropoppen
  const B = new Timmer(); voet(B, -1.38, -1.38, 1.1, -0.2, 0.14); B.leemhuis(-1.3, -1.3, 1.02, -0.28, 0.14, 0.76, [6, 3]); B.gevel('x', 1.01, -1.3, -0.28, 0.76, 1.42, 1, S.PLANK, [1.05, 0.95, 0.85]);
  B.dak('x', -1.5, 1.24, -1.52, -0.06, 0.7, 1.62, { dik: 0.14, s0: 0.3 }); B.deur('z', -0.27, 0.42, 0.34, 0.5, 0.14); for (const s of [-1, 1]) B.paal([1.26, 0.62, -0.79 + s * 0.78], [1.26, 1.86, -0.79 - s * 0.16], 0.032, S.BALK, LICHT);
  for (const x of [-1.02, -0.62, -0.22, 0.82]) schild(B, 'z', -0.27, x, 0.45, 0.13); schild(B, 'x', 1.03, -0.98, 0.45, 0.13); schild(B, 'x', 1.03, -0.6, 0.45, 0.13);
  // Aangestampte plaats met hek van palen
  for (let i = 0; i < 11; i++) { const h = 0.34 + (i % 3) * 0.03; B.paal([-1.4, -0.1, -0.02 + i * 0.138], [-1.4, h, -0.02 + i * 0.138], 0.045, S.SCHORS, LICHT); if (i < 7) B.paal([-1.4 + i * 0.138, -0.1, 1.4], [-1.4 + i * 0.138, h, 1.4], 0.045, S.SCHORS, LICHT); }
  pop(B, -0.85, 0.72); pop(B, -0.15, 0.98);
  for (const x of [0.62, 1.28]) B.paal([x, 0, 0.42], [x, 0.56, 0.42], 0.03); B.paal([0.56, 0.5, 0.42], [1.34, 0.5, 0.42], 0.022); B.paal([0.56, 0.16, 0.46], [1.34, 0.16, 0.46], 0.02);
  for (let i = 0; i < 5; i++) { const x = 0.7 + i * 0.13; B.paal([x, 0.02, 0.58], [x, 1.06, 0.4], 0.011, S.BALK, LICHT); B.buis([x, 1.06, 0.4], [x, 1.2, 0.376], 0.024, 0.002, 4, S.WIT, [0.82, 0.85, 0.9]); }
  B.vat(1.24, 0, 0.98); B.vat(1.05, 0, 1.16, 0.08, 0.2); vlag(B, 1.28, 0, 0.02, 1.95); return { g: B.klaar(), hoogte: 2.4, rook: [[-0.5, 1.6, -0.79]] };
}
function doelschijf(B, x, z) { // strobaal met geverfde ringen, schuin naar de schutter (+z) gekeerd
  for (const s of [-1, 1]) B.paal([x + s * 0.2, 0, z - 0.03], [x + s * 0.05, 0.86, z - 0.12], 0.022); B.paal([x, 0, z - 0.42], [x, 0.8, z - 0.12], 0.02); const c = [x, 0.5, z], as = V3.norm([0, 0.22, 1]); B.buis(V3.plus(c, V3.maal(as, -0.1)), c, 0.27, 0.27, 14, S.VLECHT, [1.3, 1.15, 0.85]);
  for (const [r, k, d] of [[0.27, [1.25, 1.1, 0.8], 0], [0.21, [0.98, 0.95, 0.88], 0.004], [0.145, [0.72, 0.16, 0.12], 0.008], [0.08, [0.98, 0.95, 0.88], 0.012], [0.038, [0.72, 0.16, 0.12], 0.016]]) B.kop(V3.plus(c, V3.maal(as, d)), as, r, k, 14, r > 0.25 ? S.VLECHT : S.LEEM);
  for (const [a, b] of [[0.03, 0.05], [-0.08, -0.02], [0.1, -0.09]]) { const p = V3.plus(c, [a, b, 0.0]); B.buis(p, V3.plus(p, [0.03, 0.08, 0.26]), 0.008, 0.008, 4, S.BALK, LICHT); B.buis(V3.plus(p, [0.027, 0.07, 0.22]), V3.plus(p, [0.03, 0.08, 0.28]), 0.022, 0.018, 3, S.WIT, [0.95, 0.92, 0.86]); }
}
function schietbaan() { // open schuur, lange baan en drie schijven
  const B = new Timmer(); voet(B, -1.38, -1.38, -0.42, 1.2, 0.08); B.blok(-1.32, 0.08, -1.3, -1.24, 0.95, 1.12, S.PLANK, W, { uv: 1.1 }); for (const z of [-1.3, -0.5, 0.31, 1.12]) { B.paal([-0.5, 0, z], [-0.5, 0.84, z], 0.045); B.paal([-1.28, 0, z], [-1.28, 0.95, z], 0.045); } B.paal([-0.5, 0.82, -1.36], [-0.5, 0.82, 1.18], 0.038);
  B.gevel('z', 1.12, -1.3, -0.48, 0.84, 1.4, 1, S.PLANK, [1.05, 0.95, 0.85]); B.dak('z', -1.52, 1.34, -1.5, -0.28, 0.78, 1.5, { dik: 0.12, s0: 0.22 });
  for (let i = 0; i < 3; i++) { const z = -0.9 + i * 0.75; B.paal([-1.2, 0.5, z], [-1.2, 0.5, z + 0.5], 0.016); for (let k = 0; k < 3; k++) { const q = z + 0.1 + k * 0.15; for (let j = 0; j < 6; j++) { const y = (t) => 0.2 + t * 0.62, x = (t) => -1.14 + Math.sin(t * 3.14) * 0.12; B.buis([x(j / 6), y(j / 6), q], [x((j + 1) / 6), y((j + 1) / 6), q], 0.012, 0.012, 4, S.BALK, LICHT); } } }
  doelschijf(B, -0.02, -1.0); doelschijf(B, 0.62, -1.0); doelschijf(B, 1.22, -1.0);
  B.paal([-0.3, 0.3, 0.98], [1.36, 0.3, 0.98], 0.022); for (const x of [-0.28, 0.54, 1.34]) B.paal([x, -0.1, 0.98], [x, 0.36, 0.98], 0.03); for (const x of [0.2, 0.95]) { B.buis([x, 0, 1.2], [x, 0.24, 1.2], 0.075, 0.09, 8, S.VLECHT, W); for (let i = 0; i < 7; i++) { const a = i * 0.9; B.buis([x + Math.cos(a) * 0.04, 0.1, 1.2 + Math.sin(a) * 0.04], [x + Math.cos(a) * 0.07, 0.42, 1.2 + Math.sin(a) * 0.07], 0.007, 0.014, 4, S.WIT, [0.95, 0.92, 0.86]); } }
  B.doek([-0.46, 0.4, 0.8], [-0.46, 0.4, 0.45], [-0.46, 0.8, 0.45], [-0.46, 0.8, 0.8]); vlag(B, -0.24, 0, 1.3, 1.8); return { g: B.klaar(), hoogte: 2.2, rook: [] };
}
function toren() {
  const B = new Timmer(), q = 0.46; voet(B, -0.7, -0.7, 0.7, 0.7, 0.34); B.blok(-0.62, 0.34, -0.62, 0.62, 0.9, 0.62, S.STEEN, W, { uv: 1.1, ao0: 0.8 }); B.blok(-q, 0.9, -q, q, 2.34, q, S.PLANK, [1.0, 0.92, 0.82], { sta: true }); for (const a of [-q, q]) for (const b of [-q, q]) B.paal([a, 0.85, b], [a, 3.0, b], 0.055);
  for (const y of [1.35, 1.85]) for (const [a, b, c, d] of [[-q, q, q, q], [q, -q, q, q]]) B.paal([a, y, b], [c, y, d], 0.032); B.deur('z', 0.63, 0, 0.3, 0.46, 0.34); B.raam('x', 0.47, 0, 1.5, 0.09, 0.24); B.raam('z', 0.47, 0, 1.5, 0.09, 0.24);
  const e = q + 0.18; B.blok(-e, 2.3, -e, e, 2.4, e, S.PLANK, EIK); for (const [a, b, c, d] of [[-e, e, e, e], [e, -e, e, e], [-e, -e, e, -e], [-e, -e, -e, e]]) { for (let i = 0; i <= 5; i++) B.paal([a + (c - a) * i / 5, 2.36, b + (d - b) * i / 5], [a + (c - a) * i / 5, 2.68, b + (d - b) * i / 5], 0.024); B.paal([a, 2.68, b], [c, 2.68, d], 0.028); }
  B.doek([-0.24, 1.95, e + 0.02], [0.24, 1.95, e + 0.02], [0.24, 2.6, e + 0.02], [-0.24, 2.6, e + 0.02]); B.doek([e + 0.02, 1.95, 0.24], [e + 0.02, 1.95, -0.24], [e + 0.02, 2.6, -0.24], [e + 0.02, 2.6, 0.24]);
  B.dak('x', -0.82, 0.82, -0.82, 0.82, 2.98, 3.7, { s0: 0.72, s1: 0.72, dik: 0.12, door: 0 }); vlag(B, 0, 3.66, 0, 0.62); return { g: B.klaar(), hoogte: 4.3, rook: [] };
}
function puin(m) {
  const B = new Timmer(), r = maakRng(m * 7), R = m / 2 - 0.15; for (let i = 0; i < m * 9; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; B.kei(Math.cos(a) * d, -0.06, Math.sin(a) * d, 0.08 + r() * 0.13, r() < 0.5 ? S.STEEN : S.LEEM, [0.72, 0.68, 0.64], r); }
  for (let i = 0; i < m * 6; i++) { const a = r() * 6.28, d = r() * R, h = r() * 3.14, l = 0.25 + r() * 0.35, p = [Math.cos(a) * d, 0.1 + r() * 0.15, Math.sin(a) * d]; B.paal([p[0] - Math.cos(h) * l, p[1] - 0.05, p[2] - Math.sin(h) * l], [p[0] + Math.cos(h) * l, p[1] + r() * 0.25, p[2] + Math.sin(h) * l], 0.035, S.BALK, [0.5, 0.42, 0.36]); }
  for (let i = 0; i < m * 3; i++) { const a = r() * 6.28, d = r() * R * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.25 + r() * 0.25, h = r() * 6.28, c = Math.cos(h) * s, q = Math.sin(h) * s, y = 0.1 + r() * 0.12; B.vier([x - c, y, z - q], [x + q, y + 0.05, z - c], [x + c, y + 0.1, z + q], [x - q, y + 0.03, z + c], S.RIET, [0.62, 0.54, 0.44], [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], undefined, [0, 1, 0]); }
  return B.klaar();
}
function steiger(m, h) {
  const B = new Timmer(), e = m / 2 - 0.03, n = m > 2 ? 3 : 2; const rand = [];
  for (let i = 0; i <= n; i++) for (const [x, z] of [[-e + i / n * 2 * e, e], [e, -e + i / n * 2 * e]]) { rand.push([x, z]); B.paal([x, -0.5, z], [x, h, z], 0.026, S.BALK, LICHT); }
  for (let y = 0.55; y < h; y += 0.6) { B.paal([-e - 0.08, y, e], [e + 0.08, y, e], 0.02, S.BALK, LICHT); B.paal([e, y, -e - 0.08], [e, y, e + 0.08], 0.02, S.BALK, LICHT); B.blok(-e, y, e - 0.2, e, y + 0.03, e - 0.02, S.PLANK, LICHT); B.blok(e - 0.2, y, -e, e - 0.02, y + 0.03, e, S.PLANK, LICHT); }
  B.paal([-e, 0, e], [-e + 0.9, Math.min(h, 1.1), e], 0.018, S.BALK, LICHT);
  for (let i = 0; i < 5; i++) B.stam([-e + 0.05, 0.05 + (i > 2 ? 0.08 : 0), -e + 0.1 + (i % 3 + (i > 2 ? 0.5 : 0)) * 0.1], [-e + 0.7, 0.05 + (i > 2 ? 0.08 : 0), -e + 0.1 + (i % 3 + (i > 2 ? 0.5 : 0)) * 0.1], 0.045);
  return B.klaar();
}
function groeve(stof, k, kiem, blokken) {
  const B = new Timmer(), r = maakRng(kiem); B.kei(0.02, -0.12, -0.05, 0.42, stof, k, r); B.kei(-0.28, -0.08, 0.2, 0.25, stof, k, r); B.kei(0.27, -0.08, 0.2, 0.24, stof, k, r); B.kei(0.22, -0.08, -0.28, 0.22, stof, k, r); B.kei(-0.27, -0.06, -0.24, 0.2, stof, k, r);
  for (let i = 0; i < 5; i++) { const a = r() * 6.28; B.kei(Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42, 0.07 + r() * 0.04, stof, k, r); }
  if (blokken) { B.blok(-0.12, 0.0, 0.3, 0.1, 0.13, 0.44, S.ROTS, [1.5, 1.44, 1.34]); B.blok(0.0, 0.13, 0.31, 0.17, 0.24, 0.43, S.ROTS, [1.5, 1.44, 1.34]); } return B.klaar();
}
function struik() { const B = new Bouwer(), r = maakRng(6); bladkroon(B, r, [[0, 0.24, 0, 0.3], [0.2, 0.18, 0.12, 0.2], [-0.18, 0.18, 0.14, 0.2], [0.02, 0.18, -0.2, 0.2]], S.BES, [1.08, 1.05, 1], 34, 0.17); return B.klaar(); }
function stronk() { const B = new Timmer(); B.stam([0, -0.2, 0], [0.01, 0.15, 0], 0.14); for (let i = 0; i < 5; i++) { const a = i * 1.3; B.buis([Math.cos(a) * 0.08, 0.08, Math.sin(a) * 0.08], [Math.cos(a) * 0.26, -0.04, Math.sin(a) * 0.26], 0.05, 0.02, 5, S.SCHORS, [1.1, 1, 0.9]); } return B.klaar(); }

function stapel() { const B = new Timmer(); for (const [y, n] of [[0, 3], [0.19, 2], [0.37, 1]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.225; B.stam([x, y, -0.36], [x, y, 0.36], 0.112, [1.4, 1.25, 1.1]); } return B.klaar(); }

export function gebouwModellen() {
  return { gebouwen: { hof: hof(), huis: huis(), houtloods: houtloods(), molen: molen(), mijnhut: mijnhut(), akker: akker(), kazerne: kazerne(), schietbaan: schietbaan(), toren: toren() }, graan: graan(), steiger: { 2: steiger(2, 1.7), 3: steiger(3, 1.8), 4: steiger(4, 2.4) }, puin: { 2: puin(2), 3: puin(3), 4: puin(4) },
    bes: struik(), steen: groeve(S.ROTS, [1.42, 1.36, 1.26], 14, true), goud: groeve(S.ERTS, [1.36, 1.28, 1.16], 21, false), stronk: stronk(), stapel: stapel() };
}

// Gebouwen in de stijl van elk tijdperk, muren, bronnen en bouwsteigers. Alles in tegels, midden van het grondvlak is (0,0,0).
import { STOF as S } from './texturen.js';
import { V3 } from './wiskunde.js';
import { maakRng } from '../kern/rng.js';
import { Bouwer, bladkroon, VELDEN } from './modellen.js';

const W = [1, 1, 1], EIK = [1.15, 1.05, 0.95], LICHT = [1.3, 1.2, 1.05], DONKER = [0.8, 0.74, 0.68], KALK = [1.12, 1.1, 1.04];

// Stijl per tijdperk: 0 leem en riet, 1 vakwerk en dakspanen, 2 baksteen en pannen, 3 zandsteen en leien.
const HELLING = [1, 1.06, 1.2, 1.36], DAK = [[S.RIET, [0.93, 0.87, 0.77]], [S.SPAAN, [1.04, 1, 0.95]], [S.PAN, [1.02, 0.97, 0.95]], [S.LEI, [1.02, 1.02, 1.04]]];
const STEENWERK = [[S.STEEN, W], [S.STEEN, [1.02, 1, 0.96]], [S.BAKSTEEN, W], [S.ZAND, W]], ZANDK = [1.02, 1, 0.96], DONKERHOUT = [0.78, 0.66, 0.56], GLAS = [0.3, 0.38, 0.46], GOUDVERF = [1, 0.8, 0.3];

export class Timmer extends Bouwer {
  constructor(t = 0) { super(); this.t = t; }
  get muur() { return STEENWERK[this.t]; }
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
  dak(as, l0, l1, b0, b1, y0, y1, { stof, k, dik = 0.13, s0 = 0, s1 = 0, uv = 0.8, door = 0.05, e0, e1, vast = false } = {}) {
    if (this.t && !vast) { [stof, k] = DAK[this.t]; y1 = y0 + (y1 - y0) * HELLING[this.t]; dik = Math.min(dik, 0.08); door = this.t === 1 ? door * 0.5 : 0; if (this.t > 1) { if (e0 !== undefined) { l0 = e0; s0 = 0; } if (e1 !== undefined) { l1 = e1; s1 = 0; } } }
    stof ??= S.RIET; k ??= [0.93, 0.87, 0.77];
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
    if (stof !== S.RIET && stof !== S.PLANK) this.buis(P(nk[0][0], nk[0][1] + 0.005, bm), P(nk[N][0], nk[N][1] + 0.005, bm), 0.036, 0.036, 6, S.WIT, { [S.PAN]: [0.8, 0.5, 0.38], [S.LEI]: [0.58, 0.6, 0.66] }[stof] || [0.5, 0.42, 0.34]);
    if (stof === S.RIET) for (let i = 0; i < N; i++) this.buis(P(nk[i][0], nk[i][1] - 0.01, bm), P(nk[i + 1][0], nk[i + 1][1] - 0.01, bm), 0.075, 0.075, 7, S.VLECHT, [0.88, 0.8, 0.64], { uvh: 1 });
  }
  // Topgevel. Vanaf de Stedentijd een trapgevel, in de Hertogentijd een spitse gevel met kruisbloem.
  gevel(as, l, b0, b1, y0, y1, t, stof, k) {
    if (this.t > 1) return this.pronkgevel(as, l, b0, b1, y0, y0 + (y1 - y0) * HELLING[this.t], t); if (this.t === 1) { stof = S.LEEM; k = [1.3, 1.27, 1.2]; y1 = y0 + (y1 - y0) * HELLING[1]; const Q = (y, b) => (as === 'x' ? [l + t * 0.012, y, b] : [b, y, l + t * 0.012]), m = (b0 + b1) / 2, h = y1 - y0; for (const [a, b] of [[Q(y0, b0), Q(y0, b1)], [Q(y0, m), Q(y1 - 0.04, m)], [Q(y0 + h * 0.45, b0 + (m - b0) * 0.45), Q(y0 + h * 0.45, b1 - (b1 - m) * 0.45)], [Q(y0, m), Q(y0 + h * 0.45, b0 + (m - b0) * 0.45)], [Q(y0, m), Q(y0 + h * 0.45, b1 - (b1 - m) * 0.45)]]) this.paal(a, b, 0.03, S.BALK, DONKERHOUT); } const P = (y, b) => (as === 'x' ? [l, y, b] : [b, y, l]), bm = (b0 + b1) / 2, n = as === 'x' ? [t, 0, 0] : [0, 0, t], q = [[y0, b0], [y0, b1], [y1, bm]].map(([y, b], i) => this.punt(P(y, b), n, b, y, stof, 0, k, i === 2 ? 0.75 : 1)); this.i.push(q[0], q[1], q[2]); }
  as_(as, l0, l1, b0, b1, y0, y1, stof, k, o) { return as === 'x' ? this.blok(l0, y0, b0, l1, y1, b1, stof, k, o) : this.blok(b0, y0, l0, b1, y1, l1, stof, k, o); }
  pronkgevel(as, l, b0, b1, y0, y1, t) {
    const [stof, k] = this.muur, m = (b0 + b1) / 2, H = (b1 - b0) / 2 + 0.1, h = y1 - y0, P = (y, b, u = 0) => (as === 'x' ? [l + u * t, y, b] : [b, y, l + u * t]);
    if (this.t === 2) { const n = Math.max(3, Math.round(h * 4.2)); for (let i = 0; i < n; i++) { const w = H * (1 - i / n), a = y0 - 0.02 + i * h / n, b = y0 + (i + 1) * h / n + 0.07; this.as_(as, l - 0.055, l + 0.055, m - w, m + w, a, b, stof, k, { uv: 1.1, ao0: 1 }); for (const s of [-1, 1]) this.as_(as, l - 0.075, l + 0.075, m + s * w - (s > 0 ? H / n + 0.02 : 0.02), m + s * w + (s > 0 ? 0.02 : H / n + 0.02), b, b + 0.03, S.ZAND, ZANDK, { ao0: 1 }); } const y = y1 + 0.1; this.as_(as, l - 0.05, l + 0.05, m - 0.05, m + 0.05, y, y + 0.14, S.ZAND, ZANDK); }
    else { for (const s of [-1, 1]) { this.buis(P(y0 - 0.03, m + s * H), P(y1 + 0.07, m), 0.06, 0.05, 4, S.ZAND, ZANDK); this.pinakel(...P(y0 - 0.1, m + s * (H - 0.02)), 0.055, 0.4); } const f = this.punt(P(y0 - 0.02, m - H, 0.03), as === 'x' ? [t, 0, 0] : [0, 0, t], 0, 0, stof, 0, k, 1), n = as === 'x' ? [t, 0, 0] : [0, 0, t], a = this.punt(P(y0 - 0.02, m + H, 0.03), n, H * 2, 0, stof, 0, k, 1), c = this.punt(P(y1 + 0.03, m, 0.03), n, H, h, stof, 0, k, 1); this.i.push(f, a, c); this.pinakel(...P(y1, m), 0.035, 0.26); const o = P(y0 + h * 0.34, m, 0.035), r = Math.min(0.17, h * 0.17); this.kop(o, n, r + 0.035, ZANDK, 14, S.ZAND); this.kop(V3.plus(o, V3.maal(n, 0.008)), n, r, GLAS, 12, S.WIT); for (let i = 0; i < 3; i++) { const g = i * 1.047, d = (z) => (as === 'x' ? [0.014 * t, Math.cos(g) * r * z, Math.sin(g) * r * z] : [Math.sin(g) * r * z, Math.cos(g) * r * z, 0.014 * t]); this.buis(V3.plus(o, d(-1)), V3.plus(o, d(1)), 0.011, 0.011, 4, S.ZAND, ZANDK); } }
    if (this.t === 2 && h > 0.5) { this.raam(as, l + 0.055 * t, m, y0 + h * 0.2, 0.12, 0.17); }
  }
  pinakel(x, y, z, r, h) { const [stof, k] = [S.ZAND, ZANDK]; this.blok(x - r, y, z - r, x + r, y + h * 0.5, z + r, stof, k, { uv: 1.6 }); this.buis([x, y + h * 0.5, z], [x, y + h * 1.15, z], r * 1.25, 0.006, 4, stof, k); }
  kantelen(x0, z0, x1, z1, y, h = 0.13, b = 0.13, stof = this.muur[0], k = this.muur[1], dik = 0.07) {
    for (const [as, l, a, c] of [['z', z1 - dik / 2, x0, x1], ['x', x1 - dik / 2, z0, z1], ['z', z0 + dik / 2, x0, x1], ['x', x0 + dik / 2, z0, z1]]) { const n = Math.max(2, Math.round((c - a) / (b * 1.9))), s = (c - a - b) / (n - 1); for (let i = 0; i < n; i++) this.as_(as, l - dik / 2, l + dik / 2, a + i * s, a + i * s + b, y, y + h, stof, k, { ao0: 0.9 }); }
  }
  rondKant(x, y, z, r, h = 0.13, n = 8, stof = this.muur[0], k = this.muur[1]) { for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a) * r, s = Math.sin(a) * r; this.blok(x + c - 0.055, y, z + s - 0.055, x + c + 0.055, y + h, z + s + 0.055, stof, k, { ao0: 0.9 }); } }
  rondtoren(x, z, r, y0, y1, { spits = 0, kant = true } = {}) { // ronde stenen toren, met of zonder spits dak
    const [stof, k] = this.muur; this.buis([x, y0, z], [x, y1, z], r * 1.06, r, 14, stof, k, { ao0: 0.55, uvh: (y1 - y0) * 1.0, uvr: Math.max(2, Math.round(r * 6.3)) }); this.buis([x, y1 - 0.1, z], [x, y1, z], r, r * 1.16, 14, S.ZAND, ZANDK); this.buis([x, y1, z], [x, y1 + 0.05, z], r * 1.16, r * 1.16, 14, stof, k); this.kop([x, y1 + 0.05, z], [0, 1, 0], r * 1.16, [0.8, 0.76, 0.7], 14, S.STEEN);
    if (kant) this.rondKant(x, y1 + 0.05, z, r * 1.05, 0.12, Math.max(6, Math.round(r * 22))); if (spits) this.spits(x, y1 + (kant ? 0.12 : 0.04), z, r * (kant ? 0.86 : 1.3), spits);
    for (const a of [0.4, 1.4]) { const c = Math.cos(a), s = Math.sin(a), y = y0 + (y1 - y0) * 0.6; this.blok(x + c * r - 0.018, y, z + s * r - 0.018, x + c * r + 0.02, y + 0.16, z + s * r + 0.02, S.WIT, [0.12, 0.1, 0.1]); }
  }
  spits(x, y, z, r, h, zij = 12) { const [stof, k] = DAK[Math.max(1, this.t)]; this.buis([x, y, z], [x, y + h, z], r, 0.012, zij, stof, k, { uvh: Math.max(0.7, Math.round(h * 9) / 10), uvr: Math.max(1, Math.round(r * 5)) }); this.buis([x, y - 0.02, z], [x, y + 0.01, z], r, r, zij, S.WIT, [0.36, 0.3, 0.26]); this.buis([x, y + h - 0.03, z], [x, y + h + 0.1, z], 0.013, 0.01, 5, S.WIT, GOUDVERF); }
  piramide(x, z, r, y, h) { const [stof, k] = DAK[this.t]; for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) { const p = [x + a * r, y, z + b * r], q = [x + c * r, y, z + d * r]; this.drie(p, q, [x, y + h, z], stof, k, [[0, 0], [r * 1.7, 0], [r * 0.85, Math.hypot(h, r) * 0.85]], [0.9, 0.9, 1]); } this.blok(x - r, y - 0.05, z - r, x + r, y, z + r, S.WIT, [0.4, 0.34, 0.3]); }
  kapel(x, y, z, b = 0.13) { // dakkapel, kijkt naar +z
    const [stof, k] = this.t === 1 ? [S.LEEM, [1.3, 1.27, 1.2]] : this.muur; this.blok(x - b, y - 0.15, z - 0.35, x + b, y + 0.2, z, stof, k, { ao0: 1, uv: 1.2 }); this.raam('z', z, x, y + 0.02, 0.1, 0.12); this.dak('z', z - 0.5, z + 0.05, x - b - 0.05, x + b + 0.05, y + 0.18, y + 0.34, { dik: 0.03 });
  }
  schoorsteen(x, z, y0, y1, b = 0.09) { const [stof, k] = this.t === 3 ? [S.ZAND, ZANDK] : this.t === 2 ? [S.BAKSTEEN, W] : [S.STEEN, [0.95, 0.9, 0.86]]; this.blok(x - b, y0, z - b, x + b, y1, z + b, stof, k, { uv: 1.6, ao0: 0.8 }); if (this.t) { this.blok(x - b - 0.02, y1 - 0.06, z - b - 0.02, x + b + 0.02, y1, z + b + 0.02, S.ZAND, ZANDK); this.buis([x, y1, z], [x, y1 + 0.1, z], b * 0.5, b * 0.42, 7, S.WIT, [0.66, 0.36, 0.26]); } }
  doek(a, b, c, d, z0 = 0, z1 = 0) { const n = V3.norm(V3.kruis(V3.min(b, a), V3.min(d, a))), q = [a, b, c, d].map((p, i) => this.punt(p, n, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, S.DOEK, i === 1 || i === 2 ? z1 : z0, W, 1)); this.vlak(q[0], q[1], q[2], q[3]); } // spelerskleur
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
    if (this.t > 1) return this.steenhuis(x0, z0, x1, z1, y0, y1, vakken); if (this.t === 1) { this.vakwerk(x0, z0, x1, z1, y0, y1, vakken); return; }
    this.blok(x0, y0, z0, x1, y1, z1, S.LEEM, k, { ao0: 0.7 }); const r = 0.035;
    const lijn = (a, b, n) => { for (let i = 0; i <= n; i++) { const p = V3.plus(a, V3.maal(V3.min(b, a), i / n)); this.paal([p[0], y0, p[2]], [p[0], y1, p[2]], r); } this.paal([a[0], y1 - 0.02, a[2]], [b[0], y1 - 0.02, b[2]], r); this.paal([a[0], y0 + 0.03, a[2]], [b[0], y0 + 0.03, b[2]], r); };
    lijn([x0, 0, z1], [x1, 0, z1], vakken[0]); lijn([x1, 0, z0], [x1, 0, z1], vakken[1]); lijn([x0, 0, z0], [x1, 0, z0], vakken[0]); lijn([x0, 0, z0], [x0, 0, z1], vakken[1]);
  }
  vakwerk(x0, z0, x1, z1, y0, y1, vakken) {
    this.blok(x0, y0, z0, x1, y1, z1, S.LEEM, [1.3, 1.27, 1.2], { ao0: 0.8 }); const r = 0.036, p = (a, b) => this.paal(a, b, r, S.BALK, DONKERHOUT);
    for (const [F, n] of [[(t, y) => [x0 + (x1 - x0) * t, y, z1 + 0.004], vakken[0]], [(t, y) => [x1 + 0.004, y, z1 + (z0 - z1) * t], vakken[1]], [(t, y) => [x0 + (x1 - x0) * t, y, z0], vakken[0]], [(t, y) => [x0, y, z1 + (z0 - z1) * t], vakken[1]]]) { for (let i = 0; i <= n; i++) { p(F(i / n, y0), F(i / n, y1)); if (i < n) p(...(i % 2 ? [F(i / n, y0), F((i + 1) / n, y1)] : [F(i / n, y1), F((i + 1) / n, y0)])); } for (const y of [y0 + 0.02, y1 - 0.02]) p(F(0, y), F(1, y)); }
  }
  steenhuis(x0, z0, x1, z1, y0, y1, vakken) {
    const [stof, k] = this.muur; this.blok(x0, y0, z0, x1, y1, z1, stof, k, { ao0: 0.72, uv: this.t === 3 ? 1.2 : 1 }); for (const y of [[y0 - 0.02, y0 + 0.05, 0.035], [y1 - 0.06, y1, 0.03]]) this.blok(x0 - y[2], y[0], z0 - y[2], x1 + y[2], y[1], z1 + y[2], S.ZAND, ZANDK);
    if (this.t === 2) for (const [x, z] of [[x1, z1], [x0, z1], [x1, z0]]) for (let i = 0; i < (y1 - y0) / 0.13 - 1; i++) { const a = i % 2 ? 0.09 : 0.05, b = i % 2 ? 0.05 : 0.09, y = y0 + 0.06 + i * 0.13; this.blok(x - (x === x1 ? a : 0.014), y, z - (z === z1 ? b : 0.014), x + (x === x1 ? 0.014 : a), y + 0.1, z + (z === z1 ? 0.014 : b), S.ZAND, ZANDK); }
    else { const st = (x, z, dx, dz) => { this.blok(x - 0.04 - (dx ? 0 : 0), y0 - 0.1, z - 0.04, x + 0.04 + dx, y0 + (y1 - y0) * 0.62, z + 0.04 + dz, S.ZAND, [0.98, 0.95, 0.9]); this.blok(x - 0.035, y0, z - 0.035, x + 0.035 + dx * 0.5, y1 - 0.08, z + 0.035 + dz * 0.5, S.ZAND, [0.98, 0.95, 0.9]); }, n = Math.max(1, Math.round(vakken[0] / 2)), m = Math.max(1, Math.round(vakken[1] / 2)); for (let i = 0; i <= n; i++) st(x0 + (x1 - x0) * i / n, z1, 0, 0.1); for (let i = 0; i <= m; i++) st(x1, z0 + (z1 - z0) * i / m, 0.1, 0); }
  }
  deur(as, l, m, b, h, y = 0) {
    if (this.t > 1) { const s = this.t === 3, z = (p, q, r, o, d, stof, k) => this.as_(as, l - 0.02, l + d, m + p, m + r, y + q, y + o, stof, k, { sta: true, uv: 2 }); z(-b / 2 - 0.06, 0, b / 2 + 0.06, h + 0.07, 0.035, S.ZAND, ZANDK); z(-b / 2, 0, b / 2, h, 0.05, S.PLANK, [0.66, 0.5, 0.4]); const n = as === 'x' ? [1, 0, 0] : [0, 0, 1], P = (yy, q, u) => (as === 'x' ? [l + u, y + yy, m - q] : [m + q, y + yy, l + u]); if (s) for (const [w, hh, u, stof, k] of [[b / 2 + 0.06, 0.3, 0.036, S.ZAND, ZANDK], [b / 2, 0.2, 0.051, S.PLANK, [0.66, 0.5, 0.4]]]) this.drie(P(h, -w, u), P(h, w, u), P(h + hh, 0, u), stof, k, [[0, 0], [w * 2, 0], [w, hh]]); void n; return; } const e = 0.03, z = (p, q, r, s, d, stof, k) => (as === 'x' ? this.blok(l - 0.01, y + q, m + p, l + d, y + s, m + r, stof, k, { sta: true, uv: 2 }) : this.blok(m + p, y + q, l - 0.01, m + r, y + s, l + d, stof, k, { sta: true, uv: 2 })); z(-b / 2 - 0.05, 0, b / 2 + 0.05, h + 0.06, e, S.BALK, EIK); z(-b / 2, 0, b / 2, h, e + 0.015, S.PLANK, [0.78, 0.66, 0.54]); }
  raam(as, l, m, y, b = 0.16, h = 0.15) {
    if (this.t > 1) { const z = (p, q, r, o, d, stof, k) => this.as_(as, l - 0.02, l + d, m + p, m + r, q, o, stof, k); if (this.t === 3) h += 0.05; z(-b / 2 - 0.035, y - 0.045, b / 2 + 0.035, y + h + 0.03, 0.03, S.ZAND, ZANDK); z(-b / 2, y, b / 2, y + h, 0.036, S.WIT, GLAS); z(-0.01, y, 0.01, y + h, 0.044, S.ZAND, ZANDK); z(-b / 2, y + h * 0.55, b / 2, y + h * 0.55 + 0.018, 0.044, S.ZAND, ZANDK); if (this.t === 3) { const P = (yy, q, u) => (as === 'x' ? [l + u, yy, m - q] : [m + q, yy, l + u]); for (const [w, hh, u, stof, k] of [[b / 2 + 0.04, 0.17, 0.03, S.ZAND, ZANDK], [b / 2, 0.11, 0.037, S.WIT, GLAS]]) this.drie(P(y + h, -w, u), P(y + h, w, u), P(y + h + hh, 0, u), stof, k, [[0, 0], [w * 2, 0], [w, hh]]); } return; } const z = (p, q, r, s, d, stof, k) => (as === 'x' ? this.blok(l - 0.01, q, m + p, l + d, s, m + r, stof, k) : this.blok(m + p, q, l - 0.01, m + r, s, l + d, stof, k)); z(-b / 2 - 0.03, y - 0.03, b / 2 + 0.03, y + h + 0.03, 0.035, S.BALK, EIK); z(-b / 2, y, b / 2, y + h, 0.045, S.WIT, [0.2, 0.15, 0.12]); }
}

function voet(B, x0, z0, x1, z1, y = 0.12) { B.blok(x0, -0.95, z0, x1, y, z1, B.t === 3 ? S.ZAND : S.STEEN, B.t === 3 ? [0.94, 0.9, 0.84] : [0.98, 0.95, 0.9], { ao0: 0.5, uv: 1.1 }); }
function vlag(B, x, y, z, h) { // mast met lange banier
  B.paal([x, y, z], [x, y + h, z], 0.026); B.kop([x, y + h + 0.03, z], [0, 1, 0], 0.045, [1, 0.8, 0.3], 8, S.WIT); B.buis([x, y + h, z], [x, y + h + 0.03, z], 0.045, 0.045, 8, S.WIT, [1, 0.8, 0.3]);
  const N = 5, t = y + h - 0.04; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, L = 0.78, g = (q) => Math.sin(q * 5) * 0.06 * q, hh = (q) => 0.4 * (1 - q * 0.45); const p = (q, o) => [x + 0.02 + q * L * 0.75, t - o - q * 0.05, z + g(q) - q * L * 0.5]; B.doek(p(a, hh(a)), p(b, hh(b)), p(b, 0), p(a, 0), a, b); }
}

// De toren achter het Hof: van houten uitkijk naar gotische spits.
function hoftoren(B, t, tx, tz) {
  const q = [0.36, 0.42, 0.42, 0.42][t], [stof, k] = B.muur; voet(B, tx - q - 0.08, tz - q - 0.08, tx + q + 0.08, tz + q + 0.08, 0.3);
  const banier = (y0, y1, e) => { B.doek([tx - 0.2, y0, tz + e], [tx + 0.2, y0, tz + e], [tx + 0.2, y1, tz + e], [tx - 0.2, y1, tz + e]); B.doek([tx + e, y0, tz + 0.2], [tx + e, y0, tz - 0.2], [tx + e, y1, tz - 0.2], [tx + e, y1, tz + 0.2]); };
  if (!t) {
    B.blok(tx - q, 0.3, tz - q, tx + q, 2.25, tz + q, S.PLANK, [1.0, 0.92, 0.82], { sta: true }); for (const a of [-q, q]) for (const b of [-q, q]) B.paal([tx + a, 0.2, tz + b], [tx + a, 2.86, tz + b], 0.05);
    B.blok(tx - q - 0.12, 2.2, tz - q - 0.12, tx + q + 0.12, 2.3, tz + q + 0.12, S.PLANK, EIK); for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, -1, 1, 1], [-1, -1, 1, -1], [-1, -1, -1, 1]]) { const e = q + 0.1; for (const y of [2.42, 2.56]) B.paal([tx + a * e, y, tz + b * e], [tx + c * e, y, tz + d * e], 0.022); }
    banier(2.0, 2.5, q + 0.125); B.dak('x', tx - 0.62, tx + 0.62, tz - 0.62, tz + 0.62, 2.84, 3.42, { s0: 0.52, s1: 0.52, dik: 0.1, door: 0 }); return 3.38;
  }
  const top = [0, 2.3, 2.75, 3.0][t]; B.blok(tx - q, 0.3, tz - q, tx + q, top, tz + q, stof, k, { ao0: 0.7, uv: 1.1 }); for (const y of [1.6, 2.2]) B.raam('z', tz + q, tx, y, 0.12, 0.2), B.raam('x', tx + q, tz, y, 0.12, 0.2);
  if (t === 1) { const e = q + 0.14; B.blok(tx - e, top, tz - e, tx + e, top + 0.55, tz + e, S.PLANK, [0.9, 0.8, 0.7], { sta: true, uv: 1.3 }); for (const a of [-e, 0, e]) { B.paal([tx + a, top - 0.02, tz + e], [tx + a, top + 0.57, tz + e], 0.03, S.BALK, DONKERHOUT); B.paal([tx + e, top - 0.02, tz + a], [tx + e, top + 0.57, tz + a], 0.03, S.BALK, DONKERHOUT); } banier(top - 0.35, top + 0.2, e + 0.035); B.piramide(tx, tz, e + 0.12, top + 0.57, 0.85); return top + 1.36; }
  const e = q + 0.08; B.blok(tx - e, top, tz - e, tx + e, top + 0.12, tz + e, S.ZAND, ZANDK); B.kantelen(tx - e, tz - e, tx + e, tz + e, top + 0.12); banier(top - 0.7, top - 0.1, q + 0.03);
  if (t === 2) { B.piramide(tx, tz, q - 0.02, top + 0.16, 0.95); return top + 1.05; }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { B.buis([tx + a * e, top - 0.35, tz + b * e], [tx + a * e, top + 0.4, tz + b * e], 0.1, 0.1, 8, stof, k); B.spits(tx + a * e, top + 0.4, tz + b * e, 0.13, 0.42, 8); } B.spits(tx, top + 0.14, tz, q * 0.95, 1.5, 8); return top + 1.58;
}
function hof(t) {
  const B = new Timmer(t), r = maakRng(3), d = [0, 0.1, 0.24, 0.34][t], S0 = t < 2 ? 0.5 : 0;
  voet(B, -1.82, -1.02, 1.82, 0.92, 0.2); voet(B, 0.32, 0.8, 1.62, 1.82, 0.2);
  B.leemhuis(-1.72, -0.92, 1.72, 0.82, 0.2, 0.86 + d, [7, 4]); B.leemhuis(0.42, 0.7, 1.52, 1.68, 0.2, 0.98 + d, [3, 2]);
  B.dak('x', -1.98, 1.98, -1.24, 1.14, 0.88 + d, 2.12 + d, { s0: S0, s1: S0, dik: 0.16, e0: -1.74, e1: 1.74 });
  if (t > 1) for (const q of [-1, 1]) B.gevel('x', q * 1.74, -1.14, 1.04, 0.88 + d, 2.12 + d, q);
  if (t > 1) B.gevel('z', 1.7, 0.26, 1.68, 0.92 + d, 1.84 + d, 1); else B.gevel('z', 1.66, 0.42, 1.52, 0.98 + d, 1.66 + d, 1, S.PLANK, [1.05, 0.95, 0.85]);
  B.dak('z', -0.1, 1.94, 0.16, 1.78, 0.9 + d, 1.84 + d, { dik: 0.15, e1: 1.7 });
  // Gekruiste gevelplanken boven de ingang.
  if (!t) for (const s of [-1, 1]) B.paal([0.97 + s * 0.88, 0.8, 1.95], [0.97 - s * 0.2, 2.1, 1.95], 0.035, S.BALK, LICHT);
  B.deur('z', 1.69, 0.97, 0.4, 0.58, 0.2); B.blok(0.66, -0.4, 1.7, 1.28, 0.1, 1.95, S.STEEN, W, { uv: 1.2 });
  B.doek([0.5, 0.42, 1.735], [0.68, 0.42, 1.735], [0.68, 0.92, 1.735], [0.5, 0.92, 1.735]); B.doek([1.26, 0.42, 1.735], [1.44, 0.42, 1.735], [1.44, 0.92, 1.735], [1.26, 0.92, 1.735]);
  B.raam('z', 0.83, -0.4, 0.46); B.raam('z', 0.83, -1.2, 0.46); B.raam('x', 1.73, -0.1, 0.46); B.raam('x', 1.53, 1.2, 0.5); if (t > 1) { B.raam('z', 0.83, -0.8, 0.46); B.raam('x', 1.73, -0.55, 0.46); B.raam('x', 1.73, 0.4, 0.46); }
  if (t) for (const x of t > 1 ? [-1.15, -0.45] : [-0.8]) B.kapel(x, 1.5 + d * 1.1, 0.62); if (t) B.schoorsteen(-0.4, -0.35, 1.5 + d, 2.35 + d * 1.6);
  const tx = -1.2, tz = -1.32, vy = hoftoren(B, t, tx, tz); vlag(B, tx, vy, tz, 0.72);
  // Erf: stapelhout, tonnen, zakken, put.
  for (let i = 0; i < 9; i++) B.stam([-1.75 + (i % 5 + (i > 4 ? 0.5 : 0)) * 0.13, 0.08 + (i > 4 ? 0.11 : 0), 1.02], [-1.75 + (i % 5 + (i > 4 ? 0.5 : 0)) * 0.13, 0.08 + (i > 4 ? 0.11 : 0), 1.55], 0.062);
  B.vat(1.78, 0, 1.15); B.vat(1.82, 0, 0.93, 0.075, 0.19); B.zak(-0.02, 0.0, 1.1); B.zak(0.13, 0, 1.22, 0.08);
  const px = -0.62, pz = 1.45; B.buis([px, -0.3, pz], [px, 0.24, pz], 0.24, 0.24, 12, S.STEEN, W, { ao0: 0.6 }); B.buis([px, 0.24, pz], [px, 0.02, pz], 0.18, 0.18, 12, S.STEEN, DONKER, { ao0: 0.7, ao1: 0.2 }); B.kop([px, 0.05, pz], [0, 1, 0], 0.18, [0.1, 0.16, 0.18], 12, S.WIT);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, P = (t, s) => [px + Math.cos(t) * s, 0.24, pz + Math.sin(t) * s]; B.vier(P(a, 0.24), P(b, 0.24), P(b, 0.18), P(a, 0.18), S.STEEN, W, [[a, 0], [b, 0], [b, 0.1], [a, 0.1]], undefined, [0, 1, 0]); }
  for (const s of [-1, 1]) B.paal([px + s * 0.22, 0.1, pz], [px + s * 0.22, 0.66, pz], 0.026); B.paal([px - 0.27, 0.54, pz], [px + 0.27, 0.54, pz], 0.022); B.dak('x', px - 0.33, px + 0.33, pz - 0.24, pz + 0.24, 0.62, 0.86, { stof: S.PLANK, k: EIK, dik: 0.03, door: 0, uv: 1.4, vast: t < 2 });
  void r; return { g: B.klaar(), rook: [t ? [-0.4, 2.45 + d * 1.6, -0.35] : [-0.4, 2.1, -0.05]] };
}
function huis(t) {
  const B = new Timmer(t), d = [0, 0.08, 0.34, 0.42][t]; voet(B, -0.78, -0.62, 0.68, 0.52, 0.12); B.leemhuis(-0.7, -0.54, 0.6, 0.44, 0.12, 0.62 + d, [4, 2]);
  if (t > 1) for (const q of [[0.61, 1], [-0.71, -1]]) B.gevel('x', q[0], -0.68, 0.58, 0.56 + d, 1.3 + d, q[1]); else { B.gevel('x', 0.59, -0.54, 0.44, 0.62 + d, 1.18 + d, 1, S.PLANK, [1.05, 0.95, 0.85]); B.gevel('x', -0.69, -0.54, 0.44, 0.62 + d, 1.18 + d, -1, S.PLANK, W); }
  B.dak('x', -0.88, 0.8, -0.78, 0.68, 0.56 + d, 1.36 + d, { dik: 0.13, s0: t ? 0 : 0.24, e0: -0.71, e1: 0.61 });
  B.deur('z', 0.45, 0.16, 0.24, 0.4, 0.12); B.raam('z', 0.45, -0.34, 0.32, 0.14, 0.13); B.raam('x', 0.61, -0.05, 0.36, 0.14, 0.13); if (t > 1) { for (const x of [-0.42, -0.06, 0.32]) B.raam('z', 0.45, x, 0.68, 0.13, 0.14); B.raam('x', 0.61, -0.25, 0.68, 0.12, 0.14); B.raam('x', 0.61, 0.15, 0.68, 0.12, 0.14); } if (t) B.kapel(-0.3, 0.82 + d, 0.42, 0.11);
  B.doek([0.02, 0.4, 0.66], [0.3, 0.4, 0.66], [0.3, 0.56, 0.5], [0.02, 0.56, 0.5]); for (const x of [0.02, 0.3]) B.paal([x, 0.06, 0.65], [x, 0.41, 0.65], 0.013); // luifel
  B.schoorsteen(-0.35, -0.15, 0.9 + d, 1.58 + d * 1.4 + (t > 1 ? 0.12 : 0));
  // Tuintje met vlechthek en kolen.
  const h = [[-0.9, 0.62], [-0.9, 0.92], [-0.1, 0.92]]; for (let i = 0; i < 2; i++) { const [a, b] = h[i], [c, d] = h[i + 1]; B.vier([a, 0, b], [c, 0, d], [c, 0.17, d], [a, 0.17, b], S.VLECHT, W, [[0, 0], [2, 0], [2, 0.6], [0, 0.6]]); } for (const [a, b] of [...h, [-0.5, 0.92]]) B.paal([a, -0.1, b], [a, 0.23, b], 0.016);
  for (let i = 0; i < 5; i++) for (const f of [1, 0.6]) B.buis([-0.78 + i * 0.14, 0, 0.76], [-0.78 + i * 0.14, 0.09 * f + 0.02, 0.76], 0.055 * f, 0.02, 6, S.WIT, [0.42, 0.6, 0.28], { ao0: 0.7 });
  B.vat(0.74, 0, 0.32, 0.07, 0.18); for (let i = 0; i < 5; i++) B.stam([0.7, 0.05 + (i > 2 ? 0.08 : 0), -0.52 + (i % 3 + (i > 2 ? 0.5 : 0)) * 0.1], [0.95, 0.05 + (i > 2 ? 0.08 : 0), -0.52 + (i % 3 + (i > 2 ? 0.5 : 0)) * 0.1], 0.046);
  return { g: B.klaar(), rook: [[-0.35, 1.62 + d * 1.4 + (t > 1 ? 0.2 : 0), -0.15]] };
}
function houtloods(t) { // open loods vol stammen, met zaagbok en hakblok
  const B = new Timmer(t), dk = t ? DAK[t] : [S.PLANK, [1.12, 1.02, 0.9]], wd = t > 1 ? B.muur : [S.PLANK, W]; voet(B, -0.9, -0.86, 0.5, 0.1, 0.05);
  for (const x of [-0.8, -0.2, 0.4]) { B.paal([x, 0, -0.76], [x, 1.12, -0.76], 0.05); B.paal([x, 0, 0.0], [x, 0.78, 0.0], 0.05); B.paal([x, 0.74, 0.04], [x, 1.14, -0.82], 0.032); }
  B.paal([-0.88, 0.78, 0.0], [0.48, 0.78, 0.0], 0.04); B.paal([-0.88, 1.12, -0.76], [0.48, 1.12, -0.76], 0.04); B.blok(-0.8, 0.05, -0.8, 0.4, 0.96, -0.75, ...wd, { uv: 1.2 }); if (t > 1) for (const x of [-0.8, -0.2, 0.4]) { B.blok(x - 0.075, 0, -0.075, x + 0.075, 0.76, 0.075, ...wd, { uv: 1.3 }); B.blok(x - 0.09, 0.7, -0.09, x + 0.09, 0.76, 0.09, S.ZAND, ZANDK); }
  const n = V3.norm([0, 0.98, 0.42]); const o = t ? 0.05 : 0; B.vier([-1.0, 0.72 + o, 0.2], [0.6, 0.72 + o, 0.2], [0.6, 1.22 + o, -0.98], [-1.0, 1.22 + o, -0.98], dk[0], dk[1], t ? [[0, 0], [1.4, 0], [1.4, 1.1], [0, 1.1]] : [[0, 0], [0, 2], [1.7, 2], [1.7, 0]], undefined, n); B.vier([-1.0, 0.67, 0.2], [0.6, 0.67, 0.2], [0.6, 0.72 + o, 0.2], [-1.0, 0.72 + o, 0.2], S.PLANK, EIK, [[0, 0], [1.6, 0], [1.6, 0.1], [0, 0.1]], undefined, [0, 0, 1]); B.vier([0.6, 0.67, 0.2], [0.6, 1.17, -0.98], [0.6, 1.22 + o, -0.98], [0.6, 0.72 + o, 0.2], S.PLANK, EIK, [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], undefined, [1, 0, 0]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) B.stam([-0.74, 0.13 + j * 0.13, -0.66 + (i + j * 0.5) * 0.15], [0.34, 0.13 + j * 0.13, -0.66 + (i + j * 0.5) * 0.15], 0.073);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) B.stam([0.62 + (i + j * 0.5) * 0.125 - 0.02, 0.07 + j * 0.108, -0.5], [0.62 + (i + j * 0.5) * 0.125 - 0.02, 0.07 + j * 0.108, 0.3], 0.06);
  for (const x of [-0.6, -0.12]) for (const s of [-1, 1]) B.paal([x, 0, 0.62 - s * 0.14], [x, 0.36, 0.62 + s * 0.12], 0.024); B.stam([-0.86, 0.29, 0.62], [0.16, 0.29, 0.62], 0.075);
  B.stam([0.62, -0.1, 0.72], [0.62, 0.2, 0.72], 0.12); B.paal([0.62, 0.2, 0.72], [0.82, 0.48, 0.78], 0.016, S.BALK, LICHT); B.blok(0.57, 0.18, 0.66, 0.67, 0.27, 0.71, S.WIT, [0.82, 0.84, 0.88]);
  B.paal([-0.88, 0, 0.12], [-0.88, 1.32, 0.12], 0.026); B.doek([-0.86, 0.94, 0.13], [-0.52, 0.98, 0.17], [-0.52, 1.24, 0.17], [-0.86, 1.28, 0.13]);
  return { g: B.klaar(), rook: [] };
}
function torenmolen(t) { // ronde stenen molen met stelling
  const B = new Timmer(t), [stof, k] = B.muur; B.buis([0, -0.6, 0], [0, 0.2, 0], 0.72, 0.7, 16, t === 3 ? S.ZAND : S.STEEN, W, { ao0: 0.6, uvh: 0.8, uvr: 4 }); B.buis([0, 0.2, 0], [0, 1.95, 0], 0.66, 0.44, 16, stof, k, { ao0: 0.75, uvh: 1.75, uvr: 4 }); B.buis([0, 1.88, 0], [0, 1.97, 0], 0.47, 0.49, 16, S.ZAND, ZANDK);
  B.buis([0, 0.86, 0], [0, 0.9, 0], 0.84, 0.84, 16, S.PLANK, LICHT); B.kop([0, 0.9, 0], [0, 1, 0], 0.84, LICHT, 16, S.PLANK); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, P = (q, y, r = 0.8) => [Math.cos(q) * r, y, Math.sin(q) * r]; B.paal(P(a, 0.9), P(a, 1.12), 0.015); B.paal(P(a, 1.11), P(b, 1.11), 0.014); if (i % 2) B.paal(P(a, 0.5, 0.62), P(a, 0.87, 0.8), 0.022); }
  B.buis([0, 1.97, 0], [0, 2.2, 0], 0.46, 0.4, 14, ...DAK[t], { uvh: 0.3, uvr: 3 }); B.buis([0, 2.2, 0], [0, 2.44, 0], 0.4, 0.12, 14, ...DAK[t], { uvh: 0.4, uvr: 3 }); B.kop([0, 2.44, 0], [0, 1, 0], 0.12, [0.7, 0.6, 0.5], 14, S.WIT); B.paal([0, 2.08, 0.2], [0, 2.08, 0.62], 0.05);
  B.deur('z', 0.63, 0, 0.26, 0.42, 0.12); B.raam('z', 0.52, 0, 1.3, 0.13, 0.16); B.raam('x', 0.52, 0, 1.3, 0.13, 0.16); B.doek([0.1, 1.5, 0.52], [0.36, 1.5, 0.42], [0.36, 1.86, 0.38], [0.1, 1.86, 0.48]);
  for (const [x, z, q] of [[0.78, 0.66, 0.1], [0.9, 0.48, 0.09], [-0.78, 0.6, 0.1]]) B.zak(x, 0, z, q); return { g: B.klaar(), rook: [], wieken: [0, 2.08, 0.66] };
}
function molen(t) { // standerdmolen; de wieken zijn een los, draaiend deel
  if (t > 1) return torenmolen(t); const B = new Timmer(t), y0 = 0.62; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { B.paal([a * 0.68, 0.1, b * 0.68], [0, 0.95, 0], 0.05, S.BALK, EIK); B.blok(a * 0.68 - 0.13, -0.8, b * 0.68 - 0.13, a * 0.68 + 0.13, 0.14, b * 0.68 + 0.13, S.STEEN, W, { uv: 1.6 }); }
  B.paal([-0.72, 0.13, 0], [0.72, 0.13, 0], 0.045); B.paal([0, 0.13, -0.72], [0, 0.13, 0.72], 0.045); B.paal([0, -0.2, 0], [0, y0, 0], 0.09);
  B.blok(-0.44, y0, -0.52, 0.44, 1.72, 0.48, S.PLANK, [1.18, 1.06, 0.92], { sta: true, uv: 1.2, ao0: 0.75 }); for (const x of [-0.44, 0.44]) for (const z of [-0.52, 0.48]) B.paal([x, y0 - 0.04, z], [x, 1.74, z], 0.036);
  B.paal([-0.46, y0, 0.48], [0.46, y0, 0.48], 0.04); B.paal([0.44, y0, -0.54], [0.44, y0, 0.5], 0.04);
  { const u = B.t; B.t = 0; B.gevel('z', 0.475, -0.44, 0.44, 1.72, 2.2, 1, S.PLANK, [1.1, 1, 0.88]); B.gevel('z', -0.515, -0.44, 0.44, 1.72, 2.2, -1, S.PLANK, [1.1, 1, 0.88]); B.t = u; }
  B.dak('z', -0.68, 0.6, -0.58, 0.58, 1.66, 2.36, { dik: 0.1 }); B.raam('x', 0.45, 0.0, 1.2, 0.15, 0.16);
  B.doek([0.455, 1.0, -0.2], [0.455, 1.0, -0.42], [0.455, 1.5, -0.42], [0.455, 1.5, -0.2]);
  // Trap en staart aan de achterkant, zakken meel vooraan.
  for (const x of [-0.14, 0.14]) B.paal([x, 0, -0.98], [x, y0 + 0.05, -0.52], 0.024); for (let i = 0; i < 6; i++) B.blok(-0.14, 0.08 + i * 0.105, -0.95 + i * 0.075, 0.14, 0.1 + i * 0.105, -0.87 + i * 0.075, S.PLANK, W);
  for (const [x, z, q] of [[0.62, 0.62, 0.1], [0.8, 0.5, 0.09], [0.76, 0.74, 0.085], [-0.72, 0.6, 0.1]]) B.zak(x, 0, z, q); B.vat(-0.76, 0, 0.36, 0.08, 0.2);
  return { g: B.klaar(), rook: [], wieken: [0, 1.66, 0.64] };
}
function mijnhut(t) {
  const B = new Timmer(t), r = maakRng(9), wd = t > 1 ? B.muur : [S.PLANK, [0.98, 0.9, 0.82]]; voet(B, -0.92, -0.9, 0.3, 0.12, 0.08);
  if (t === 1) B.vakwerk(-0.84, -0.82, 0.22, 0.04, 0.08, 0.7, [3, 2]); else B.blok(-0.84, 0.08, -0.82, 0.22, 0.7, 0.04, ...wd, { sta: t < 2, uv: 1.1 }); for (const x of [-0.84, -0.31, 0.22]) for (const z of [-0.82, 0.04]) B.paal([x, 0, z], [x, 0.76, z], 0.045);
  if (t > 1) { B.gevel('x', 0.23, -0.92, 0.14, 0.66, 1.24, 1); B.gevel('x', -0.85, -0.92, 0.14, 0.66, 1.24, -1); } else { B.gevel('x', 0.215, -0.82, 0.04, 0.7, 1.12, 1, S.PLANK, W); B.gevel('x', -0.835, -0.82, 0.04, 0.7, 1.12, -1, S.PLANK, W); } B.dak('x', -1.0, 0.38, -1.0, 0.22, 0.66, 1.24, { stof: S.PLANK, k: [0.86, 0.8, 0.74], dik: 0.05, door: 0.02, uv: 1, e0: -0.85, e1: 0.23 });
  B.deur('x', 0.23, -0.4, 0.34, 0.48, 0.08); B.blok(-0.62, 0.3, 0.05, -0.36, 0.52, 0.07, S.WIT, [0.18, 0.14, 0.12]);
  // Hijsdriepoot met emmer erts.
  const top = [0.52, 1.24, 0.42]; for (const [x, z] of [[0.1, 0.62], [0.9, 0.62], [0.56, -0.14]]) B.paal([x, 0, z], top, 0.032); B.paal([0.52, 0.48, 0.42], [0.52, 1.2, 0.42], 0.009, S.VLECHT, LICHT); B.buis([0.52, 0.32, 0.42], [0.52, 0.5, 0.42], 0.085, 0.11, 9, S.PLANK, EIK); for (let i = 0; i < 4; i++) B.kei(0.52 + (r() - 0.5) * 0.1, 0.45, 0.42 + (r() - 0.5) * 0.1, 0.055, S.ERTS, [1.4, 1.3, 1.15], r);
  for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = r() * 0.26; B.kei(-0.5 + Math.cos(a) * d, (0.26 - d) * 0.6 - 0.02, 0.58 + Math.sin(a) * d * 0.85, 0.09 + r() * 0.05, S.ROTS, [1.2, 1.17, 1.12], r); } for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.17; B.kei(0.74 + Math.cos(a) * d, (0.17 - d) * 0.6 - 0.02, 0.82 + Math.sin(a) * d * 0.6, 0.07 + r() * 0.04, S.ERTS, [1.4, 1.3, 1.15], r); }
  B.paal([-0.92, 0, 0.16], [-0.92, 1.36, 0.16], 0.026); B.doek([-0.9, 0.98, 0.17], [-0.56, 1.02, 0.21], [-0.56, 1.28, 0.21], [-0.9, 1.32, 0.17]);
  return { g: B.klaar(), rook: [] };
}
// Akker: een lap grond die het terrein volgt, met daarop rijen graan.
function akker() {
  const B = new Timmer(), n = 9, m = 1.44; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const P = (a, b) => [(a / n * 2 - 1) * m, 0.045, (b / n * 2 - 1) * m], U = (p) => [p[0] * 0.66, p[2] * 0.66], q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]; B.vier(...q, S.VOREN, [1.12, 1.05, 0.98], q.map(U), undefined, [0, 1, 0]); }
  for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 4; i++) { const f = (t) => [(a + (c - a) * t) * 1.45, 0, (b + (d - b) * t) * 1.45], p = f(i / 4), q = f((i + 1) / 4); B.vier([p[0], -0.05, p[2]], [q[0], -0.05, q[2]], [q[0], 0.1, q[2]], [p[0], 0.1, p[2]], S.VLECHT, W, [[0, 0], [1.4, 0], [1.4, 0.4], [0, 0.4]]); B.paal([p[0], -0.1, p[2]], [p[0], 0.17, p[2]], 0.017); }
  B.paal([-1.32, 0, -1.32], [-1.32, 0.62, -1.32], 0.02); B.doek([-1.31, 0.38, -1.31], [-1.04, 0.4, -1.28], [-1.04, 0.58, -1.28], [-1.31, 0.6, -1.31]);
  return { g: B.klaar(), rook: [] };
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
function kazerne(t) { // langhuis aan een oefenplaats, met schilden, wapenrek en stropoppen
  const B = new Timmer(t), d = [0, 0.06, 0.26, 0.36][t]; voet(B, -1.38, -1.38, 1.1, -0.2, 0.14); B.leemhuis(-1.3, -1.3, 1.02, -0.28, 0.14, 0.76 + d, [6, 3]); if (t > 1) { B.gevel('x', 1.03, -1.42, -0.16, 0.7 + d, 1.62 + d, 1); B.gevel('x', -1.31, -1.42, -0.16, 0.7 + d, 1.62 + d, -1); } else B.gevel('x', 1.01, -1.3, -0.28, 0.76 + d, 1.42 + d, 1, S.PLANK, [1.05, 0.95, 0.85]);
  B.dak('x', -1.5, 1.24, -1.52, -0.06, 0.7 + d, 1.62 + d, { dik: 0.14, s0: 0.3, e0: -1.31, e1: 1.03 }); if (t) { B.kapel(-0.9, 1.0 + d, -0.32, 0.12); B.kapel(-0.1, 1.0 + d, -0.32, 0.12); } B.deur('z', -0.27, 0.42, 0.34, 0.5, 0.14); if (!t) for (const s of [-1, 1]) B.paal([1.26, 0.62, -0.79 + s * 0.78], [1.26, 1.86, -0.79 - s * 0.16], 0.032, S.BALK, LICHT);
  for (const x of [-1.02, -0.62, -0.22, 0.82]) schild(B, 'z', -0.27, x, 0.45, 0.13); schild(B, 'x', 1.03, -0.98, 0.45, 0.13); schild(B, 'x', 1.03, -0.6, 0.45, 0.13);
  // Aangestampte plaats met hek van palen
  if (t > 1) { B.blok(-1.45, -0.4, -0.1, -1.33, 0.36, 1.45, ...B.muur); B.blok(-1.45, -0.4, 1.33, -0.5, 0.36, 1.45, ...B.muur); B.kantelen(-1.45, -0.1, -1.33, 1.45, 0.36, 0.1, 0.11); B.kantelen(-1.45, 1.33, -0.5, 1.45, 0.36, 0.1, 0.11); }
  else for (let i = 0; i < 11; i++) { const h = 0.34 + (i % 3) * 0.03; B.paal([-1.4, -0.1, -0.02 + i * 0.138], [-1.4, h, -0.02 + i * 0.138], 0.045, S.SCHORS, LICHT); if (i < 7) B.paal([-1.4 + i * 0.138, -0.1, 1.4], [-1.4 + i * 0.138, h, 1.4], 0.045, S.SCHORS, LICHT); }
  pop(B, -0.85, 0.72); pop(B, -0.15, 0.98);
  for (const x of [0.62, 1.28]) B.paal([x, 0, 0.42], [x, 0.56, 0.42], 0.03); B.paal([0.56, 0.5, 0.42], [1.34, 0.5, 0.42], 0.022); B.paal([0.56, 0.16, 0.46], [1.34, 0.16, 0.46], 0.02);
  for (let i = 0; i < 5; i++) { const x = 0.7 + i * 0.13; B.paal([x, 0.02, 0.58], [x, 1.06, 0.4], 0.011, S.BALK, LICHT); B.buis([x, 1.06, 0.4], [x, 1.2, 0.376], 0.024, 0.002, 4, S.WIT, [0.82, 0.85, 0.9]); }
  B.vat(1.24, 0, 0.98); B.vat(1.05, 0, 1.16, 0.08, 0.2); vlag(B, 1.28, 0, 0.02, 1.95); return { g: B.klaar(), rook: [[-0.5, 1.6 + d * 1.5, -0.79]] };
}
function doelschijf(B, x, z) { // strobaal met geverfde ringen, schuin naar de schutter (+z) gekeerd
  for (const s of [-1, 1]) B.paal([x + s * 0.2, 0, z - 0.03], [x + s * 0.05, 0.86, z - 0.12], 0.022); B.paal([x, 0, z - 0.42], [x, 0.8, z - 0.12], 0.02); const c = [x, 0.5, z], as = V3.norm([0, 0.22, 1]); B.buis(V3.plus(c, V3.maal(as, -0.1)), c, 0.27, 0.27, 14, S.VLECHT, [1.3, 1.15, 0.85]);
  for (const [r, k, d] of [[0.27, [1.25, 1.1, 0.8], 0], [0.21, [0.98, 0.95, 0.88], 0.004], [0.145, [0.72, 0.16, 0.12], 0.008], [0.08, [0.98, 0.95, 0.88], 0.012], [0.038, [0.72, 0.16, 0.12], 0.016]]) B.kop(V3.plus(c, V3.maal(as, d)), as, r, k, 14, r > 0.25 ? S.VLECHT : S.LEEM);
  for (const [a, b] of [[0.03, 0.05], [-0.08, -0.02], [0.1, -0.09]]) { const p = V3.plus(c, [a, b, 0.0]); B.buis(p, V3.plus(p, [0.03, 0.08, 0.26]), 0.008, 0.008, 4, S.BALK, LICHT); B.buis(V3.plus(p, [0.027, 0.07, 0.22]), V3.plus(p, [0.03, 0.08, 0.28]), 0.022, 0.018, 3, S.WIT, [0.95, 0.92, 0.86]); }
}
function schietbaan(t) { // open schuur, lange baan en drie schijven
  const B = new Timmer(t); voet(B, -1.38, -1.38, -0.42, 1.2, 0.08); B.blok(-1.32, 0.08, -1.3, -1.24, 0.95, 1.12, ...(t > 1 ? B.muur : [S.PLANK, W]), { uv: 1.1 }); if (t > 1) for (const z of [-1.3, -0.5, 0.31, 1.12]) B.blok(-0.57, 0, z - 0.07, -0.43, 0.82, z + 0.07, ...B.muur, { uv: 1.3 }); for (const z of [-1.3, -0.5, 0.31, 1.12]) { B.paal([-0.5, 0, z], [-0.5, 0.84, z], 0.045); B.paal([-1.28, 0, z], [-1.28, 0.95, z], 0.045); } B.paal([-0.5, 0.82, -1.36], [-0.5, 0.82, 1.18], 0.038);
  if (t > 1) { B.gevel('z', 1.17, -1.4, -0.38, 0.78, 1.5, 1); B.gevel('z', -1.33, -1.4, -0.38, 0.78, 1.5, -1); } else B.gevel('z', 1.12, -1.3, -0.48, 0.84, 1.4, 1, S.PLANK, [1.05, 0.95, 0.85]); B.dak('z', -1.52, 1.34, -1.5, -0.28, 0.78, 1.5, { dik: 0.12, s0: 0.22, e0: -1.33, e1: 1.17 });
  for (let i = 0; i < 3; i++) { const z = -0.9 + i * 0.75; B.paal([-1.2, 0.5, z], [-1.2, 0.5, z + 0.5], 0.016); for (let k = 0; k < 3; k++) { const q = z + 0.1 + k * 0.15; for (let j = 0; j < 6; j++) { const y = (t) => 0.2 + t * 0.62, x = (t) => -1.14 + Math.sin(t * 3.14) * 0.12; B.buis([x(j / 6), y(j / 6), q], [x((j + 1) / 6), y((j + 1) / 6), q], 0.012, 0.012, 4, S.BALK, LICHT); } } }
  doelschijf(B, -0.02, -1.0); doelschijf(B, 0.62, -1.0); doelschijf(B, 1.22, -1.0);
  B.paal([-0.3, 0.3, 0.98], [1.36, 0.3, 0.98], 0.022); for (const x of [-0.28, 0.54, 1.34]) B.paal([x, -0.1, 0.98], [x, 0.36, 0.98], 0.03); for (const x of [0.2, 0.95]) { B.buis([x, 0, 1.2], [x, 0.24, 1.2], 0.075, 0.09, 8, S.VLECHT, W); for (let i = 0; i < 7; i++) { const a = i * 0.9; B.buis([x + Math.cos(a) * 0.04, 0.1, 1.2 + Math.sin(a) * 0.04], [x + Math.cos(a) * 0.07, 0.42, 1.2 + Math.sin(a) * 0.07], 0.007, 0.014, 4, S.WIT, [0.95, 0.92, 0.86]); } }
  B.doek([-0.46, 0.4, 0.8], [-0.46, 0.4, 0.45], [-0.46, 0.8, 0.45], [-0.46, 0.8, 0.8]); vlag(B, -0.24, 0, 1.3, 1.8); return { g: B.klaar(), rook: [] };
}
function stenentoren(t) {
  const B = new Timmer(t), [stof, k] = B.muur, q = 0.54, top = [0, 2.35, 2.7, 2.95][t]; voet(B, -0.76, -0.76, 0.76, 0.76, 0.24); B.blok(-0.64, 0.24, -0.64, 0.64, 0.6, 0.64, stof, k, { ao0: 0.7 }); B.blok(-q, 0.6, -q, q, top, q, stof, k, { ao0: 0.85 }); B.deur('z', 0.65, 0, 0.28, 0.4, 0.2);
  for (const y of [1.15, 1.8]) for (const as of ['z', 'x']) B.as_(as, q - 0.01, q + 0.012, -0.03, 0.03, y, y + 0.26, S.WIT, [0.12, 0.1, 0.1]); const e = q + 0.14;
  if (t === 1) { B.blok(-e, top, -e, e, top + 0.5, e, S.PLANK, [0.9, 0.8, 0.7], { sta: true, uv: 1.3 }); for (const a of [-e, -e / 3, e / 3, e]) { B.paal([a, top - 0.16, e - 0.1], [a, top + 0.02, e], 0.03, S.BALK, DONKERHOUT); B.paal([a, top, e], [a, top + 0.5, e], 0.028, S.BALK, DONKERHOUT); B.paal([e, top, a], [e, top + 0.5, a], 0.028, S.BALK, DONKERHOUT); } B.as_('z', e, e + 0.01, -0.3, 0.3, top + 0.22, top + 0.34, S.WIT, [0.12, 0.1, 0.1]); B.as_('x', e, e + 0.01, -0.3, 0.3, top + 0.22, top + 0.34, S.WIT, [0.12, 0.1, 0.1]); B.piramide(0, 0, e + 0.1, top + 0.52, 0.8); }
  else { for (let i = 0; i < 6; i++) for (const s of ['z', 'x']) { const a = -e + 0.06 + i * (2 * e - 0.12) / 5; B.as_(s, q, e, a - 0.045, a + 0.045, top - 0.18, top, S.ZAND, ZANDK); } B.blok(-e, top, -e, e, top + 0.16, e, stof, k); B.kantelen(-e, -e, e, e, top + 0.16, 0.16, 0.15); if (t === 3) B.spits(0, top + 0.14, 0, 0.5, 1.15, 8); else B.piramide(0, 0, 0.44, top + 0.2, 0.7); }
  const z = (t === 1 ? e : q) + 0.03, y = t === 1 ? top - 0.4 : top - 0.95; B.doek([-0.24, y, z], [0.24, y, z], [0.24, y + 0.66, z], [-0.24, y + 0.66, z]); B.doek([z, y, 0.24], [z, y, -0.24], [z, y + 0.66, -0.24], [z, y + 0.66, 0.24]); vlag(B, 0, top + [0, 1.28, 0.86, 1.2][t], 0, 0.6); return { g: B.klaar(), rook: [] };
}
function toren(t) {
  if (t) return stenentoren(t); const B = new Timmer(), q = 0.46; voet(B, -0.7, -0.7, 0.7, 0.7, 0.34); B.blok(-0.62, 0.34, -0.62, 0.62, 0.9, 0.62, S.STEEN, W, { uv: 1.1, ao0: 0.8 }); B.blok(-q, 0.9, -q, q, 2.34, q, S.PLANK, [1.0, 0.92, 0.82], { sta: true }); for (const a of [-q, q]) for (const b of [-q, q]) B.paal([a, 0.85, b], [a, 3.0, b], 0.055);
  for (const y of [1.35, 1.85]) for (const [a, b, c, d] of [[-q, q, q, q], [q, -q, q, q]]) B.paal([a, y, b], [c, y, d], 0.032); B.deur('z', 0.63, 0, 0.3, 0.46, 0.34); B.raam('x', 0.47, 0, 1.5, 0.09, 0.24); B.raam('z', 0.47, 0, 1.5, 0.09, 0.24);
  const e = q + 0.18; B.blok(-e, 2.3, -e, e, 2.4, e, S.PLANK, EIK); for (const [a, b, c, d] of [[-e, e, e, e], [e, -e, e, e], [-e, -e, e, -e], [-e, -e, -e, e]]) { for (let i = 0; i <= 5; i++) B.paal([a + (c - a) * i / 5, 2.36, b + (d - b) * i / 5], [a + (c - a) * i / 5, 2.68, b + (d - b) * i / 5], 0.024); B.paal([a, 2.68, b], [c, 2.68, d], 0.028); }
  B.doek([-0.24, 1.95, e + 0.02], [0.24, 1.95, e + 0.02], [0.24, 2.6, e + 0.02], [-0.24, 2.6, e + 0.02]); B.doek([e + 0.02, 1.95, 0.24], [e + 0.02, 1.95, -0.24], [e + 0.02, 2.6, -0.24], [e + 0.02, 2.6, 0.24]);
  B.dak('x', -0.82, 0.82, -0.82, 0.82, 2.98, 3.7, { s0: 0.72, s1: 0.72, dik: 0.12, door: 0 }); vlag(B, 0, 3.66, 0, 0.62); return { g: B.klaar(), rook: [] };
}
// ---------- Gebouwen vanaf de Burchttijd ----------
function hooi(B, x, z, r) { B.buis([x, 0, z], [x, r * 0.9, z], r, r * 0.92, 10, S.RIET, [1.15, 1.02, 0.72], { ao0: 0.6 }); B.buis([x, r * 0.9, z], [x, r * 1.7, z], r * 0.92, r * 0.1, 10, S.RIET, [1.15, 1.02, 0.72]); }
function hek(B, a, b, n) { const P = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i <= n; i++) B.paal(P(i / n, -0.1), P(i / n, 0.44), 0.028); for (const y of [0.2, 0.38]) B.paal(P(0, y), P(1, y), 0.018); }
function wiel(B, m, r, as = 'x', k = EIK) { const P = (a, d, u) => (as === 'x' ? [m[0] + u, m[1] + Math.cos(a) * d, m[2] + Math.sin(a) * d] : [m[0] + Math.sin(a) * d, m[1] + Math.cos(a) * d, m[2] + u]), n = 12; for (let i = 0; i < n; i++) B.buis(P(i / n * 6.283, r, 0), P((i + 1) / n * 6.283, r, 0), 0.026, 0.026, 5, S.BALK, k); for (let i = 0; i < 4; i++) B.buis(P(i * 0.785, r, 0), P(i * 0.785 + 3.1416, r, 0), 0.014, 0.014, 4, S.BALK, k); B.buis(P(0, 0, -0.05), P(0, 0, 0.05), 0.04, 0.04, 7, S.BALK, k); }
function stal(t) { // lange stal met halve deuren, een weitje ervoor
  const B = new Timmer(t), d = [0, 0, 0.16, 0.22][t]; voet(B, -1.4, -1.38, 1.3, -0.22, 0.1); B.leemhuis(-1.32, -1.3, 1.22, -0.3, 0.1, 0.78 + d, [6, 2]);
  if (t > 1) { B.gevel('x', 1.24, -1.42, -0.18, 0.74 + d, 1.6 + d, 1); B.gevel('x', -1.34, -1.42, -0.18, 0.74 + d, 1.6 + d, -1); } else { B.gevel('x', 1.21, -1.3, -0.3, 0.78, 1.42, 1); B.gevel('x', -1.31, -1.3, -0.3, 0.78, 1.42, -1); }
  B.dak('x', -1.5, 1.42, -1.52, -0.08, 0.74 + d, 1.6 + d, { e0: -1.34, e1: 1.24 });
  for (let i = 0; i < 4; i++) { const x = -1.0 + i * 0.63; B.blok(x - 0.2, 0.1, -0.31, x + 0.2, 0.7, -0.285, S.WIT, [0.15, 0.11, 0.09]); B.blok(x - 0.2, 0.1, -0.3, x + 0.2, 0.36, -0.26, S.PLANK, [0.9, 0.76, 0.62], { sta: true, uv: 2 }); for (const s of [-1, 1]) B.paal([x + s * 0.22, 0.1, -0.28], [x + s * 0.22, 0.73, -0.28], 0.026, S.BALK, DONKERHOUT); B.paal([x - 0.24, 0.73, -0.28], [x + 0.24, 0.73, -0.28], 0.026, S.BALK, DONKERHOUT); }
  // Hooiluik met hijsbalk en een groot hoefijzer op de kopgevel
  B.paal([1.2, 1.32 + d * 1.3, -0.8], [1.52, 1.32 + d * 1.3, -0.8], 0.03); const hx = 1.24 + (t > 1 ? 0.08 : 0.04); for (let i = 0; i < 9; i++) { const P = (q) => { const a = 0.5 + q / 9 * 5.28; return [hx, 0.62 - Math.cos(a) * 0.16, -0.8 + Math.sin(a) * 0.14]; }; B.buis(P(i), P(i + 1), 0.026, 0.026, 5, S.WIT, [0.5, 0.52, 0.58]); }
  hek(B, [-1.38, -0.12], [-1.38, 1.38], 4); hek(B, [-1.38, 1.38], [0.9, 1.38], 6); hek(B, [1.38, 0.35], [1.38, 1.38], 3); hooi(B, -1.02, 0.98, 0.26); hooi(B, -0.62, 1.12, 0.18);
  B.blok(0.5, 0.12, 1.02, 1.12, 0.3, 1.24, S.PLANK, EIK, { uv: 1.6 }); B.blok(0.54, 0.24, 1.06, 1.08, 0.305, 1.2, S.WIT, [0.3, 0.42, 0.5]); for (const x of [0.58, 1.04]) B.blok(x - 0.03, 0, 1.05, x + 0.03, 0.14, 1.21, S.BALK, EIK);
  B.doek([-0.2, 0.86, -0.02], [0.2, 0.86, -0.02], [0.2, 1.0, -0.22], [-0.2, 1.0, -0.22]); vlag(B, 1.38, 0, 0.0, 1.8); return { g: B.klaar(), rook: [], paard: [-0.1, 0.55] };
}
function smederij(t) { // half open smidse met zware schoorsteen, vuur en aambeeld
  const B = new Timmer(t), d = [0, 0, 0.1, 0.16][t], [stof, k] = t === 1 ? [S.STEEN, W] : B.muur; voet(B, -0.9, -0.88, 0.62, 0.5, 0.06);
  B.blok(-0.84, 0.06, -0.82, 0.1, 0.78 + d, 0.02, stof, k, { ao0: 0.7 }); for (const [x, z] of [[0.52, -0.76], [0.52, 0.4], [-0.78, 0.4]]) B.blok(x - 0.06, 0, z - 0.06, x + 0.06, 0.78 + d, z + 0.06, ...(t > 1 ? [stof, k] : [S.BALK, DONKERHOUT]), { sta: true });
  if (t > 1) { B.gevel('z', 0.42, -0.86, 0.6, 0.76 + d, 1.36 + d, 1); B.gevel('z', -0.84, -0.86, 0.6, 0.76 + d, 1.36 + d, -1); } else B.gevel('z', 0.42, -0.8, 0.54, 0.78, 1.3, 1);
  B.dak('z', -1.0, 0.62, -0.98, 0.72, 0.74 + d, 1.4 + d, { e0: -0.84, e1: 0.42 });
  const sx = -0.36, sz = -0.6, top = 2.0 + d * 1.6; B.blok(sx - 0.24, 0.06, sz - 0.24, sx + 0.24, 1.3 + d, sz + 0.24, S.STEEN, [0.86, 0.8, 0.76]); B.blok(sx - 0.17, 1.3 + d, sz - 0.17, sx + 0.17, top, sz + 0.17, ...(t === 2 ? [S.BAKSTEEN, W] : t === 3 ? [S.ZAND, ZANDK] : [S.STEEN, [0.86, 0.8, 0.76]])); B.blok(sx - 0.21, top - 0.1, sz - 0.21, sx + 0.21, top, sz + 0.21, S.ZAND, ZANDK);
  // Haard met gloed onder het afdak
  B.blok(0.12, 0.06, -0.62, 0.46, 0.4, -0.2, S.STEEN, [0.8, 0.74, 0.7]); B.blok(0.16, 0.4, -0.57, 0.42, 0.43, -0.25, S.WIT, [2.6, 1.15, 0.3]); for (let i = 0; i < 6; i++) B.kei(0.2 + (i % 3) * 0.09, 0.42, -0.5 + (i > 2 ? 0.16 : 0), 0.045, S.WIT, i % 2 ? [2.6, 1.0, 0.25] : [0.2, 0.17, 0.16], maakRng(i + 2));
  const ax = 0.12, az = 0.76; B.stam([ax, -0.1, az], [ax, 0.2, az], 0.13); B.blok(ax - 0.06, 0.2, az - 0.05, ax + 0.06, 0.28, az + 0.05, S.WIT, [0.42, 0.44, 0.5]); B.blok(ax - 0.17, 0.28, az - 0.07, ax + 0.12, 0.36, az + 0.07, S.WIT, [0.52, 0.55, 0.62]); B.buis([ax + 0.12, 0.33, az], [ax + 0.28, 0.35, az], 0.05, 0.008, 7, S.WIT, [0.52, 0.55, 0.62]);
  B.vat(0.72, 0, 0.72, 0.1, 0.24); B.kop([0.72, 0.245, 0.72], [0, 1, 0], 0.085, [0.3, 0.42, 0.5], 9, S.WIT); for (const [x, z] of [[-0.62, 0.66], [-0.42, 0.72], [-0.54, 0.84]]) B.kei(x, -0.02, z, 0.1, S.WIT, [0.2, 0.18, 0.19], maakRng(3));
  B.paal([0.8, 0, -0.7], [0.8, 0.7, -0.7], 0.026); B.paal([0.8, 0, 0.1], [0.8, 0.7, 0.1], 0.026); B.paal([0.8, 0.64, -0.74], [0.8, 0.64, 0.14], 0.02); for (let i = 0; i < 4; i++) { const z = -0.6 + i * 0.18; B.blok(0.815, 0.12, z - 0.018, 0.83, 0.5, z + 0.018, S.WIT, [0.8, 0.84, 0.9]); B.blok(0.805, 0.5, z - 0.05, 0.84, 0.525, z + 0.05, S.WIT, GOUDVERF); B.blok(0.81, 0.525, z - 0.012, 0.835, 0.62, z + 0.012, S.BALK, EIK); }
  B.doek([-0.72, 0.36, 0.045], [-0.34, 0.36, 0.045], [-0.34, 0.74, 0.045], [-0.72, 0.74, 0.045]); vlag(B, -0.86, 0, 0.9, 1.5); return { g: B.klaar(), rook: [[sx, top + 0.05, sz], [sx, top + 0.1, sz]] };
}
function werkplaats(t) { // hoge open loods met een half gebouwde blijde, wielen en een hijskraan
  const B = new Timmer(t), [stof, k] = B.muur; voet(B, -1.4, -1.4, 0.7, 0.36, 0.06); B.blok(-1.34, 0.06, -1.34, 0.6, 1.2, -1.22, stof, k); B.blok(-1.34, 0.06, -1.34, -1.22, 1.2, 0.3, stof, k);
  for (const x of [-1.28, -0.35, 0.58]) { B.blok(x - 0.08, 0, 0.2, x + 0.08, 1.2, 0.36, stof, k); B.blok(x - 0.1, 1.12, 0.18, x + 0.1, 1.2, 0.38, S.ZAND, ZANDK); } B.blok(0.5, 0, -1.34, 0.66, 1.2, -1.18, stof, k); B.blok(-1.36, 1.2, 0.2, 0.66, 1.32, 0.34, S.BALK, DONKERHOUT); B.blok(0.52, 1.2, -1.34, 0.66, 1.32, 0.34, S.BALK, DONKERHOUT);
  B.gevel('x', 0.62, -1.46, 0.46, 1.28, 2.12, 1); B.gevel('x', -1.32, -1.46, 0.46, 1.28, 2.12, -1); B.dak('x', -1.32, 0.62, -1.54, 0.54, 1.28, 2.12, { e0: -1.32, e1: 0.62 });
  // Onderstel in aanbouw
  for (const z of [-0.6, -0.1]) { B.paal([-1.0, 0.2, z], [0.4, 0.2, z], 0.045); B.paal([-0.7, 0.2, z], [-0.3, 0.95, z], 0.035); B.paal([0.1, 0.2, z], [-0.3, 0.95, z], 0.035); } B.paal([-0.3, 0.95, -0.7], [-0.3, 0.95, 0], 0.04); for (const x of [-0.85, 0.25]) for (const z of [-0.7, 0.0]) wiel(B, [x, 0.18, z], 0.17, 'z');
  // Tredmolenkraan op het erf
  const cx = 1.02, cz = 0.86; B.blok(cx - 0.22, -0.05, cz - 0.22, cx + 0.22, 0.08, cz + 0.22, S.BALK, EIK); B.paal([cx, 0, cz], [cx, 1.9, cz], 0.06); B.paal([cx - 0.35, 1.5, cz + 0.12], [cx + 0.2, 2.25, cz - 0.1], 0.04); B.paal([cx, 1.2, cz], [cx - 0.24, 1.66, cz + 0.08], 0.03); B.paal([cx - 0.35, 0.72, cz + 0.12], [cx - 0.35, 1.5, cz + 0.12], 0.008, S.VLECHT, LICHT); B.blok(cx - 0.45, 0.52, cz + 0.03, cx - 0.25, 0.7, cz + 0.21, S.ROTS, [1.4, 1.35, 1.25]); wiel(B, [cx + 0.09, 0.55, cz], 0.3, 'x');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) B.stam([-1.2, 0.07 + j * 0.12, 0.74 + (i + j * 0.5) * 0.14], [-0.2, 0.07 + j * 0.12, 0.74 + (i + j * 0.5) * 0.14], 0.068); wiel(B, [0.12, 0.22, 0.62], 0.2, 'z'); wiel(B, [0.3, 0.22, 0.7], 0.2, 'z'); for (let i = 0; i < 5; i++) B.kei(0.28 + (i % 3) * 0.17, -0.03, 1.12 + (i > 2 ? 0.15 : 0), 0.1, S.ROTS, [1.4, 1.35, 1.25], maakRng(i + 11));
  B.doek([-1.0, 0.7, 0.37], [-0.62, 0.7, 0.37], [-0.62, 1.18, 0.37], [-1.0, 1.18, 0.37]); vlag(B, 1.36, 0, -1.2, 2.2); return { g: B.klaar(), rook: [] };
}
function burcht(t) { // vier ronde torens, weergang, poortgebouw en een zware donjon
  const B = new Timmer(t), st = t === 2 ? 2 : t, [stof, k] = B.muur, R = 1.42, h = [0, 1.25, 1.35, 1.45][st], sp = [0, 0.8, 0.95, 1.25][st]; voet(B, -1.6, -1.6, 1.6, 1.6, 0.1);
  for (const [as, l] of [['z', R], ['x', R], ['z', -R], ['x', -R]]) { B.as_(as, l - 0.15, l + 0.15, -R, R, 0, h, stof, k, { ao0: 0.6 }); for (const s of [-1, 1]) { const n = 9; for (let i = 0; i < n; i++) { const a = -R + 0.32 + i * (2 * R - 0.64) / (n - 1); B.as_(as, l + s * 0.12 - 0.035, l + s * 0.12 + 0.035, a - 0.07, a + 0.07, h, h + 0.15, stof, k); } } }
  B.blok(-R, 0.02, -R, R, 0.06, R, S.VOREN, [1.15, 1.1, 1]); for (const x of [-R, R]) for (const z of [-R, R]) B.rondtoren(x, z, 0.36, -0.4, h + 0.62, { spits: sp });
  // Donjon
  const q = 0.62, dy = h + 1.35; B.blok(-q - 0.25, 0, -q - 0.3, q - 0.25, dy, q - 0.3, stof, k, { ao0: 0.5 }); B.blok(-q - 0.33, dy, -q - 0.38, q - 0.17, dy + 0.14, q - 0.22, S.ZAND, ZANDK); B.kantelen(-q - 0.33, -q - 0.38, q - 0.17, q - 0.22, dy + 0.14, 0.16, 0.15); for (const y of [h + 0.25, h + 0.75]) for (const a of [-0.5, 0]) { B.raam('z', q - 0.3, a, y, 0.11, 0.2); B.raam('x', q - 0.25, a - 0.05, y, 0.11, 0.2); }
  if (st === 1) B.piramide(-0.25, -0.3, q - 0.08, dy + 0.16, 0.8); else B.dak('x', -q - 0.2, q - 0.3, -q - 0.2, q - 0.4, dy + 0.16, dy + 0.72, { s0: 0.3, s1: 0.3, dik: 0.05 }); vlag(B, -0.25, dy + (st === 1 ? 0.92 : 0.8), -0.3, 0.75);
  // Poortgebouw aan de voorkant
  for (const s of [-1, 1]) B.rondtoren(s * 0.42, R + 0.06, 0.2, -0.4, h + 0.28, { kant: true }); B.blok(-0.42, 0.72, R - 0.12, 0.42, h + 0.16, R + 0.2, stof, k); B.blok(-0.24, 0, R + 0.1, 0.24, 0.72, R + 0.17, S.WIT, [0.1, 0.08, 0.07]); for (let i = 0; i < 4; i++) B.paal([-0.18 + i * 0.12, 0.05, R + 0.18], [-0.18 + i * 0.12, 0.74, R + 0.18], 0.014, S.WIT, [0.36, 0.36, 0.4]); for (const y of [0.25, 0.5]) B.paal([-0.23, y, R + 0.185], [0.23, y, R + 0.185], 0.012, S.WIT, [0.36, 0.36, 0.4]); B.kantelen(-0.3, R - 0.12, 0.3, R + 0.2, h + 0.16);
  B.doek([-0.2, 0.78, R + 0.215], [0.2, 0.78, R + 0.215], [0.2, h + 0.1, R + 0.215], [-0.2, h + 0.1, R + 0.215]); for (const s of [-0.85, 0.85]) { B.doek([s - 0.15, 0.45, R + 0.16], [s + 0.15, 0.45, R + 0.16], [s + 0.15, h - 0.08, R + 0.16], [s - 0.15, h - 0.08, R + 0.16]); B.doek([R + 0.16, 0.45, s + 0.15], [R + 0.16, 0.45, s - 0.15], [R + 0.16, h - 0.08, s - 0.15], [R + 0.16, h - 0.08, s + 0.15]); }
  return { g: B.klaar(), rook: [[-0.55, dy + 0.4, -0.5]] };
}
function kathedraal() { // twee torens, roosvenster, luchtbogen en een dakruiter
  const B = new Timmer(3), K = ZANDK, w = 0.62, hs = 1.0, hm = 1.95; voet(B, -1.45, -1.85, 1.45, 1.75, 0.14); for (let i = 0; i < 3; i++) B.blok(-0.9 + i * 0.08, -0.3, 1.7, 0.9 - i * 0.08, 0.14 - (2 - i) * 0.045, 1.98 - i * 0.07, S.ZAND, [0.92, 0.88, 0.82]);
  B.blok(-w, 0.14, -1.5, w, hm, 1.3, S.ZAND, K, { ao0: 0.6 }); for (const s of [-1, 1]) { B.blok(Math.min(s * w, s * 1.12), 0.14, -1.35, Math.max(s * w, s * 1.12), hs, 1.3, S.ZAND, K, { ao0: 0.6 }); }
  B.dak('z', -1.5, 1.35, -w - 0.12, w + 0.12, hm, hm + 0.85, { e0: -1.5, e1: 1.3, dik: 0.05 }); B.gevel('z', -1.5, -w, w, hm, hm + 0.85, -1);
  for (const s of [-1, 1]) { const a = [s * 1.2, hs - 0.02], b = [s * (w - 0.02), hs + 0.42], n = V3.norm([s * 0.42, 0.56, 0]); B.vier(...(s > 0 ? [[a[0], a[1], 1.3], [a[0], a[1], -1.38], [b[0], b[1], -1.38], [b[0], b[1], 1.3]] : [[a[0], a[1], -1.38], [a[0], a[1], 1.3], [b[0], b[1], 1.3], [b[0], b[1], -1.38]]), S.LEI, W, [[0, 0], [2.2, 0], [2.2, 0.55], [0, 0.55]], undefined, n); }
  // Steunberen met luchtbogen en pinakels, daartussen hoge ramen
  for (let i = 0; i < 6; i++) { const z = -1.3 + i * 0.5; for (const s of [-1, 1]) { B.blok(s * 1.24 - 0.09, 0, z - 0.06, s * 1.24 + 0.09, hs + 0.32, z + 0.06, S.ZAND, [0.97, 0.94, 0.88]); B.pinakel(s * 1.24, hs + 0.32, z, 0.06, 0.42); B.buis([s * 1.24, hs + 0.28, z], [s * w, hm - 0.16, z], 0.045, 0.045, 5, S.ZAND, K); } if (i < 5) { B.raam('x', 1.12, z + 0.25, 0.36, 0.17, 0.3); B.raam('x', w, z + 0.25, hs + 0.5, 0.16, 0.18); } }
  // Koor aan de achterkant
  B.buis([0, 0.14, -1.5], [0, hm - 0.2, -1.5], w, w, 10, S.ZAND, K, { ao0: 0.6, uvh: 1.8, uvr: 4 }); B.buis([0, hm - 0.2, -1.5], [0, hm + 0.5, -1.5], w + 0.06, 0.05, 10, S.LEI, W, { uvh: 0.8, uvr: 4 });
  // Westfront
  for (const s of [-1, 1]) { const x = s * 0.88, q = 0.32, z = 1.38, top = 2.95; B.blok(x - q, 0.14, z - q, x + q, top, z + q, S.ZAND, K, { ao0: 0.6 }); for (const y of [1.05, 2.0]) B.blok(x - q - 0.03, y, z - q - 0.03, x + q + 0.03, y + 0.05, z + q + 0.03, S.ZAND, K); B.raam('z', z + q, x, 1.3, 0.16, 0.42); B.raam('z', z + q, x, 2.24, 0.2, 0.4); B.raam('x', x + q, z, 2.24, 0.2, 0.4); if (s > 0) B.raam('x', x + q, z, 1.3, 0.16, 0.42); B.deur('z', z + q, x, 0.2, 0.34, 0.14); for (const a of [-1, 1]) for (const b of [-1, 1]) B.pinakel(x + a * q, top - 0.05, z + b * q, 0.06, 0.5); B.spits(x, top + 0.02, z, q * 0.94, 1.35, 8); }
  const zf = 1.62; B.blok(-0.58, 0.14, 1.2, 0.58, hm + 0.25, zf, S.ZAND, K); B.deur('z', zf, 0, 0.4, 0.5, 0.14); const o = [0, 1.42, zf + 0.02], nn = [0, 0, 1]; B.kop(o, nn, 0.37, K, 20, S.ZAND); B.kop(V3.plus(o, [0, 0, 0.01]), nn, 0.31, [0.34, 0.4, 0.62], 20, S.WIT); for (let i = 0; i < 8; i++) { const a = i * 0.785, P = (r) => [Math.cos(a) * r, 1.42 + Math.sin(a) * r, zf + 0.035]; B.buis(P(0.09), P(0.31), 0.013, 0.013, 4, S.ZAND, K); B.kop([Math.cos(a + 0.39) * 0.21, 1.42 + Math.sin(a + 0.39) * 0.21, zf + 0.034], nn, 0.055, i % 2 ? [0.85, 0.3, 0.24] : [0.95, 0.74, 0.3], 8, S.WIT); } B.kop([0, 1.42, zf + 0.04], nn, 0.09, GOUDVERF, 10, S.WIT);
  for (let i = 0; i < 7; i++) B.blok(-0.48 + i * 0.15, 1.92, zf, -0.42 + i * 0.15, 2.1, zf + 0.03, S.WIT, GLAS); B.kantelen(-0.56, 1.3, 0.56, zf, hm + 0.25, 0.1, 0.1);
  B.spits(0, hm + 0.78, -0.35, 0.13, 0.95, 8); for (const s of [-1, 1]) { B.doek([s * 0.42 - 0.09, 0.5, zf + 0.05], [s * 0.42 + 0.09, 0.5, zf + 0.05], [s * 0.42 + 0.09, 1.05, zf + 0.05], [s * 0.42 - 0.09, 1.05, zf + 0.05]); vlag(B, s * 0.88, 4.3, 1.38, 0.35); } return { g: B.klaar(), rook: [] };
}
// ---------- Muren: een knoop per vak en halve stukken naar de buren ----------
function palen(B, x0, x1, r) { const n = Math.max(1, Math.round((x1 - x0) / 0.145)); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n, h = 0.86 + r() * 0.12, f = 0.95 + r() * 0.25, k = [1.25 * f, 1.12 * f, 0.98 * f]; B.buis([x, -0.7, 0], [x, h, 0], 0.074, 0.07, 7, S.SCHORS, k, { uvh: 2, ao0: 0.7 }); B.buis([x, h, 0], [x, h + 0.16, 0], 0.07, 0.006, 7, S.KOPS, [1.05, 0.95, 0.82]); } for (const y of [0.34, 0.66]) B.paal([x0 - 0.02, y, -0.085], [x1 + 0.02, y, -0.085], 0.026, S.BALK, EIK); }
function muurstuk(soort, deel, t) {
  const L = deel === 'schuin' ? 0.7071 : 0.5, r = maakRng(deel.length * 7 + 5), B = new Timmer(soort === 'palissade' ? 0 : Math.max(2, t));
  if (soort === 'palissade') { if (deel === 'knoop') palen(B, -0.075, 0.075, r); else palen(B, 0.075, L, r); if (deel === 'knoop') B.doek([-0.06, 0.5, 0.085], [0.06, 0.5, 0.085], [0.06, 0.72, 0.085], [-0.06, 0.72, 0.085]); return { g: B.klaar() }; }
  const [stof, k] = B.muur, d = 0.2, h = 1.12; if (deel === 'hoek') { B.rondtoren(0, 0, 0.34, -0.8, h + 0.34); return { g: B.klaar() }; }
  if (deel === 'knoop') { B.blok(-d, -0.8, -d, d, h, d, stof, k, { ao0: 0.6 }); for (const z of [-1, 1]) B.blok(-0.075, h, z * d - 0.04, 0.075, h + 0.16, z * d + 0.04, stof, k); B.blok(-0.08, 0.42, d, 0.08, 0.9, d + 0.012, S.DOEK, W); return { g: B.klaar() }; }
  B.blok(0, -0.8, -d, L, h, d, stof, k, { ao0: 0.6 }); B.blok(0, h - 0.1, -d - 0.025, L, h - 0.04, d + 0.025, S.ZAND, ZANDK); for (const x of deel === 'schuin' ? [0.24, 0.5] : [0.25]) for (const z of [-1, 1]) B.blok(x - 0.065, h, z * d - 0.04, x + 0.065, h + 0.16, z * d + 0.04, stof, k); return { g: B.klaar() };
}
function poort(soort, t) { // langs x; mensen lopen er langs z doorheen
  if (soort === 'poort') { const B = new Timmer(0); for (const s of [-1, 1]) { for (const z of [-0.24, 0.24]) { B.stam([s * 0.6, -0.6, z], [s * 0.6, 2.0, z], 0.095); } B.blok(s * 0.6 - 0.07, 0, -0.22, s * 0.6 + 0.07, 1.6, 0.22, S.PLANK, [1.05, 0.95, 0.84], { sta: true }); } B.stam([-0.78, 1.62, -0.24], [0.78, 1.62, -0.24], 0.075); B.stam([-0.78, 1.62, 0.24], [0.78, 1.62, 0.24], 0.075); B.blok(-0.72, 1.68, -0.34, 0.72, 1.74, 0.34, S.PLANK, LICHT); for (const z of [-0.32, 0.32]) { for (let i = 0; i < 9; i++) B.paal([-0.68 + i * 0.17, 1.72, z], [-0.68 + i * 0.17, 2.02, z], 0.032, S.SCHORS, LICHT); } B.dak('x', -0.8, 0.8, -0.4, 0.4, 2.2, 2.6, { s0: 0.25, s1: 0.25, dik: 0.09 }); for (const x of [-0.6, 0.6]) for (const z of [-0.24, 0.24]) B.paal([x, 1.9, z], [x, 2.24, z], 0.04); for (const z of [0.36, -0.36]) B.doek([-0.2 * Math.sign(z), 1.3, z], [0.2 * Math.sign(z), 1.3, z], [0.2 * Math.sign(z), 1.95, z], [-0.2 * Math.sign(z), 1.95, z]); return { g: B.klaar() }; }
  const B = new Timmer(Math.max(2, t)), [stof, k] = B.muur; for (const s of [-1, 1]) B.rondtoren(s * 0.76, 0, 0.32, -0.8, 2.3, { spits: B.t === 3 ? 0.9 : 0.62 }); B.blok(-0.6, 1.42, -0.27, 0.6, 2.18, 0.27, stof, k); B.kantelen(-0.52, -0.27, 0.52, 0.27, 2.18); for (const s of [-1, 1]) { B.blok(s * 0.5 - 0.06, -0.6, -0.27, s * 0.5 + 0.06, 1.44, 0.27, S.ZAND, ZANDK); for (const z of [-0.275, 0.275]) B.drie(...(z > 0 ? [[s * 0.45, 1.43, z], [s > 0 ? 0.45 : -0.18, s > 0 ? 1.15 : 1.43, z], [s > 0 ? 0.18 : -0.45, s > 0 ? 1.43 : 1.15, z]] : [[s * 0.45, 1.43, z], [s > 0 ? 0.18 : -0.45, s > 0 ? 1.43 : 1.15, z], [s > 0 ? 0.45 : -0.18, s > 0 ? 1.15 : 1.43, z]]), S.ZAND, ZANDK, [[0, 0], [0.3, 0], [0, 0.3]]); }
  for (const z of [0.285, -0.285]) { const q = Math.sign(z); B.doek([-0.22 * q, 1.5, z], [0.22 * q, 1.5, z], [0.22 * q, 2.12, z], [-0.22 * q, 2.12, z]); } return { g: B.klaar() };
}
function poortdeur(soort) { const B = new Timmer(0); if (soort === 'poort') { B.blok(-0.52, 0, -0.035, 0.52, 1.5, 0.035, S.PLANK, [0.9, 0.78, 0.66], { sta: true, uv: 1.5 }); for (const y of [0.3, 1.15]) B.blok(-0.52, y, -0.05, 0.52, y + 0.07, 0.05, S.WIT, [0.3, 0.3, 0.34]); } else { for (let i = 0; i < 8; i++) B.paal([-0.42 + i * 0.12, 0, 0], [-0.42 + i * 0.12, 1.5, 0], 0.02, S.WIT, [0.34, 0.34, 0.38]); for (let i = 0; i < 6; i++) B.paal([-0.46, 0.18 + i * 0.24, 0.01], [0.46, 0.18 + i * 0.24, 0.01], 0.016, S.WIT, [0.34, 0.34, 0.38]); } return { g: B.klaar() }; }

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

// Wie er bij een gebouw rondloopt: soort figuur, plek, kijkrichting en wat hij doet. hoog: plek per tijdperk.
const WACHT = (x, z, y, kijk, wie = 'boogschutter') => ({ wie, x, z, y, kijk, doe: 'wacht' });
export const BEDRIJF = {
  smederij: () => [{ wie: 'man', x: -0.2, z: 0.78, y: 0, kijk: 1.57, doe: 'smeed' }],
  kazerne: () => [{ wie: 'rij', x: -0.46, z: 0.72, y: 0, kijk: -1.57, doe: 'oefen' }, { wie: 'rij', x: 0.24, z: 1.0, y: 0, kijk: -1.57, doe: 'oefen' }],
  schietbaan: () => [{ wie: 'rij', x: 0.2, z: 1.02, y: 0, kijk: 3.05, doe: 'oefen' }, { wie: 'rij', x: 0.95, z: 1.06, y: 0, kijk: 3.2, doe: 'oefen' }],
  toren: (t) => (t === 0 ? [WACHT(0.3, 0.3, 2.4, 0.8)] : t === 1 ? [] : [WACHT(0.46, 0.46, [0, 0, 2.86, 3.11][t], 0.8)]),
  burcht: (t) => { const h = [0, 1.25, 1.35, 1.45][Math.max(1, t)]; return [WACHT(1.42, 0.35, h, 1.5), WACHT(-0.95, 1.42, h, 0.1), WACHT(1.42, -0.8, h, 1.7, 'speerdrager')]; },
  markt: () => [{ wie: 'man', x: -0.88, z: 0.1, y: 0, kijk: 0, doe: 'stil' }, { wie: 'vrouw', x: 0.2, z: 0.58, y: 0, kijk: 0, doe: 'stil' }, { wie: 'vrouw', x: -0.72, z: 1.0, y: 0, kijk: 3.2, doe: 'stil' }],
  werkplaats: () => [{ wie: 'man', x: -0.55, z: 0.0, y: 0.06, kijk: 3.1, doe: 'bouw' }],
};
export const MAKERS = { hof, huis, houtloods, molen, mijnhut, akker, kazerne, schietbaan, toren, stal, smederij, werkplaats, burcht, kathedraal };
// Elk gebouw wordt pas gemaakt als het nodig is, per tijdperk één keer. deel: stuk van een muur of poort.
export function gebouwModel(soort, t = 0, deel = 'knoop') {
  const m = deel === 'deur' ? poortdeur(soort) : soort === 'poort' || soort === 'stadspoort' ? poort(soort, t) : soort === 'palissade' || soort === 'stadsmuur' ? muurstuk(soort, deel, t) : MAKERS[soort](t);
  let h = 0.2; for (let i = 1; i < m.g.p.length; i += m.g.p.length / Math.round(m.g.p.length / VELDEN)) h = Math.max(h, m.g.p[i]); return { rook: [], ...m, hoogte: h };
}
export function gebouwModellen() {
  return { graan: graan(), steiger: { 2: steiger(2, 1.7), 3: steiger(3, 1.8), 4: steiger(4, 2.4) }, puin: { 1: puin(1), 2: puin(2), 3: puin(3), 4: puin(4) },
    bes: struik(), steen: groeve(S.ROTS, [1.42, 1.36, 1.26], 14, true), goud: groeve(S.ERTS, [1.36, 1.28, 1.16], 21, false), stronk: stronk(), stapel: stapel() };
}

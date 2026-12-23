// Schepen, de haven en een school vissen. Een schip wijst naar +z; de waterlijn ligt op y = 0.
import { STOF as S } from './texturen.js';
import { V3 } from './wiskunde.js';
import { Timmer, MAKERS } from './gebouwen.js';

const W = [1, 1, 1], EIK = [1.15, 1.02, 0.88], TEER = [0.62, 0.5, 0.42], DEK = [1.3, 1.2, 1.04], TOUW = [0.8, 0.7, 0.55], ZEIL = [1.42, 1.38, 1.26], IJZER = [0.3, 0.3, 0.34], GOUD = [1, 0.8, 0.3];

// Romp uit spanten: [z, halve breedte, boord, kiel]. dek: hoogte van de vloer.
function romp(B, L, dek, { k = EIK, onder = TEER, rand = [0.9, 0.72, 0.55], gang = 0.24 } = {}) {
  const n = 7, ring = ([z, b, y1, y0]) => { const r = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, a = Math.abs(t), h = Math.pow(a, 2.3); r.push([Math.sign(t) * b * Math.pow(a, 0.62) * (1 + 0.06 * h), y0 + (y1 - y0) * h, z]); } return r; }, R = L.map(ring);
  for (let s = 0; s < R.length - 1; s++) for (let i = 0; i < n; i++) { const a = R[s][i], b = R[s + 1][i], c = R[s + 1][i + 1], d = R[s][i + 1], m = (a[1] + d[1]) / 2, z0 = L[s][0], z1 = L[s + 1][0]; B.vier(d, c, b, a, S.PLANK, m < 0.05 ? onder : k, [[z0, d[1] * 1.6], [z1, c[1] * 1.6], [z1, b[1] * 1.6], [z0, a[1] * 1.6]], [0.75, 0.75, 0.62, 0.62]); }
  // Binnenkant en vloer
  for (let s = 0; s < L.length - 1; s++) {
    const A = L[s], C = L[s + 1], w = (q) => q[1] * Math.pow(Math.max(0, Math.min(1, (dek - q[3]) / (q[2] - q[3]))), 0.27); for (const t of [-1, 1]) { const p = [[t * A[1] * 0.94, A[2], A[0]], [t * C[1] * 0.94, C[2], C[0]], [t * w(C) * 0.94, dek, C[0]], [t * w(A) * 0.94, dek, A[0]]]; B.vier(...(t < 0 ? p : [p[1], p[0], p[3], p[2]]), S.PLANK, [0.8, 0.68, 0.56], [[A[0], 0.4], [C[0], 0.4], [C[0], 0], [A[0], 0]], [0.9, 0.9, 0.5, 0.5]); }
    B.vier([-w(A) * 0.95, dek, A[0]], [w(A) * 0.95, dek, A[0]], [w(C) * 0.95, dek, C[0]], [-w(C) * 0.95, dek, C[0]], S.PLANK, DEK, [[-w(A), A[0]], [w(A), A[0]], [w(C), C[0]], [-w(C), C[0]]], [0.72, 0.72, 0.72, 0.72], [0, 1, 0]);
    for (const t of [-1, 1]) { B.buis([t * A[1] * 1.04, A[2], A[0]], [t * C[1] * 1.04, C[2], C[0]], 0.035, 0.035, 5, S.BALK, rand); B.buis([t * A[1] * 1.03, A[2] - gang, A[0]], [t * C[1] * 1.03, C[2] - gang, C[0]], 0.022, 0.022, 4, S.BALK, rand); }
  }
}
// Dwarsgetuigd zeil: banen in jouw kleur en ongeverfd linnen, bol van de wind.
function razeil(B, z, y0, y1, b, { banen = 5, bol = 0.26, kleur = (i) => i % 2 === 0 } = {}) {
  const r = 5, P = (u, v) => { const x = (u - 0.5) * 2; return [x * b * (1 - 0.1 * (1 - v)), y0 + (y1 - y0) * v, z + 0.05 + Math.sin(v * 3.1416 * 0.9 + 0.2) * bol * (1 - x * x * 0.55)]; };
  for (let i = 0; i < banen; i++) for (let j = 0; j < r; j++) { const a = P(i / banen, j / r), c = P((i + 1) / banen, j / r), d = P((i + 1) / banen, (j + 1) / r), e = P(i / banen, (j + 1) / r); const uv = [[i * 0.4, j * 0.4], [i * 0.4 + 0.4, j * 0.4], [i * 0.4 + 0.4, j * 0.4 + 0.4], [i * 0.4, j * 0.4 + 0.4]], ka = kleur(i), st = ka ? S.DOEK : S.LEEM, k = ka ? W : ZEIL; B.vier(a, c, d, e, st, k, uv, [0.86, 0.86, 1, 1]); B.vier(...[e, d, c, a].map((p) => [p[0], p[1], p[2] - 0.014]), st, k.map((q) => q * 0.9), [uv[3], uv[2], uv[1], uv[0]], [1, 1, 0.86, 0.86]); }
  B.buis([-b - 0.1, y1 + 0.02, z + 0.06], [b + 0.1, y1 + 0.02, z + 0.06], 0.035, 0.035, 6, S.BALK, EIK); for (const t of [-1, 1]) B.buis([t * b * 0.9, y0, z + 0.1], [t * b * 0.55, 0.42, z - 0.5], 0.009, 0.009, 3, S.VLECHT, TOUW);
}
function want(B, z, top, b, y) { for (const t of [-1, 1]) for (const d of [-0.22, 0, 0.22]) B.buis([t * b, y, z + d - 0.1], [0, top, z], 0.009, 0.009, 3, S.VLECHT, TOUW); }
function wimpel(B, x, y, z, l = 0.5) { const N = 4; for (let i = 0; i < N; i++) { const p = (q, o) => [x + Math.sin(q * 4) * 0.05, y - o * (1 - q * 0.75) * 0.17, z + 0.02 + q * l]; B.doek(p(i / N, 1), p((i + 1) / N, 1), p((i + 1) / N, 0), p(i / N, 0), i / N, (i + 1) / N); } }
function kasteel(B, z0, z1, b, y0, y1) { // verhoogd dek met kantelen van planken
  for (const z of [z0 + 0.05, z1 - 0.05]) for (const t of [-1, 1]) B.paal([t * (b - 0.05), y0, z], [t * (b - 0.05), y1, z], 0.032); B.blok(-b, y1 - 0.05, z0, b, y1, z1, S.PLANK, DEK);
  for (const [as, l, a, c] of [['z', z0, -b, b], ['z', z1 - 0.04, -b, b], ['x', -b, z0, z1], ['x', b - 0.04, z0, z1]]) { B.as_(as, l, l + 0.04, a, c, y1 - 0.08, y1 + 0.12, S.PLANK, EIK); const n = Math.max(2, Math.round((c - a) / 0.24)); for (let i = 0; i < n; i++) { const q = a + (i + 0.5) * (c - a) / n; B.as_(as, l, l + 0.04, q - 0.06, q + 0.06, y1 + 0.12, y1 + 0.23, S.PLANK, EIK); } }
  for (const t of [-1, 1]) B.doek([t * (b + 0.012), y1 - 0.05, t > 0 ? z1 : z0], [t * (b + 0.012), y1 - 0.05, t > 0 ? z0 : z1], [t * (b + 0.012), y1 + 0.1, t > 0 ? z0 : z1], [t * (b + 0.012), y1 + 0.1, t > 0 ? z1 : z0]);
}
const roer = (B, z, y0, y1) => { B.blok(-0.025, y0, z - 0.17, 0.025, y1, z, S.PLANK, TEER, { sta: true }); B.paal([0, y1, z - 0.1], [0, y1 + 0.05, z + 0.32], 0.022); };

const SCHIP = {
  vissersboot() {
    const B = new Timmer(0); romp(B, [[-0.8, 0.03, 0.42, 0.1], [-0.66, 0.2, 0.34, -0.14], [-0.35, 0.33, 0.28, -0.24], [0.05, 0.36, 0.26, -0.26], [0.42, 0.29, 0.3, -0.22], [0.68, 0.14, 0.39, -0.06], [0.82, 0.02, 0.48, 0.14]], 0.06, { gang: 0.13 });
    for (const z of [-0.42, 0.42]) B.blok(-0.27, 0.16, z - 0.07, 0.27, 0.2, z + 0.07, S.PLANK, DEK); B.paal([0, 0, 0.16], [0, 1.45, 0.16], 0.035); B.buis([-0.02, 1.4, -0.42], [0.02, 1.02, 0.62], 0.024, 0.024, 5, S.BALK, EIK);
    const P = [[0, 1.38, -0.38], [0, 1.03, 0.58], [0, 0.42, 0.4], [0, 0.4, -0.48]], uv = [[0, 1], [1, 0.8], [1, 0], [0, 0]]; for (let i = 0; i < 4; i++) { const m = (a, b, q) => a.map((v, n) => v + (b[n] - v) * q), bol = (p, q) => [p[0] + 0.14 * Math.sin(q * 3.14), p[1], p[2]], a = m(P[0], P[1], i / 4), b = m(P[0], P[1], (i + 1) / 4), c = m(P[3], P[2], (i + 1) / 4), d = m(P[3], P[2], i / 4), q0 = i / 4, q1 = (i + 1) / 4, st = i === 1 || i === 2 ? S.DOEK : S.LEEM, k = st === S.DOEK ? W : ZEIL; const l = [bol(a, q0), bol(b, q1), bol(c, q1), bol(d, q0)]; B.vier(...l, st, k, uv); B.vier(...[l[3], l[2], l[1], l[0]].map((p) => [p[0] - 0.014, p[1], p[2]]), st, k, uv); }
    // Netten, een mand met vis en de riemen
    for (let i = 0; i < 5; i++) B.buis([-0.18 + i * 0.05, 0.1 + (i % 2) * 0.05, -0.72 + i * 0.05], [0.12 + i * 0.02, 0.13, -0.6 + i * 0.04], 0.05, 0.05, 6, S.VLECHT, [0.75, 0.68, 0.5]); B.vat(0.16, 0.06, -0.12, 0.09, 0.14); for (let i = 0; i < 5; i++) B.buis([0.1 + i * 0.03, 0.22, -0.18 + (i % 2) * 0.05], [0.13 + i * 0.03, 0.24, -0.06], 0.022, 0.006, 5, S.WIT, [0.62, 0.72, 0.82]); B.buis([-0.24, 0.24, -0.5], [-0.22, 0.27, 0.6], 0.018, 0.018, 5, S.BALK, EIK); return B;
  },
  veerschip() { // breed en plat, met een laadklep voorop
    const B = new Timmer(0); romp(B, [[-1.2, 0.3, 0.62, 0.02], [-1.0, 0.46, 0.48, -0.2], [-0.5, 0.55, 0.4, -0.27], [0.1, 0.57, 0.38, -0.27], [0.7, 0.53, 0.4, -0.24], [1.05, 0.44, 0.44, -0.08], [1.2, 0.4, 0.46, 0.06]], 0.1, { gang: 0.16 });
    B.blok(-0.4, 0.08, 1.17, 0.4, 0.6, 1.23, S.PLANK, EIK, { sta: true }); for (const t of [-1, 1]) { B.blok(t * 0.28 - 0.03, 0.06, 1.22, t * 0.28 + 0.03, 0.62, 1.25, S.WIT, IJZER); B.buis([t * 0.36, 0.58, 1.2], [t * 0.36, 0.72, 0.72], 0.012, 0.012, 4, S.VLECHT, TOUW); }
    B.blok(-0.27, 0.1, -1.2, 0.27, 0.62, -1.15, S.PLANK, EIK); B.paal([0, 0.05, -0.55], [0, 2.05, -0.55], 0.05); razeil(B, -0.55, 0.95, 1.82, 0.62, { banen: 5, bol: 0.2, kleur: (i) => i === 2 }); want(B, -0.6, 1.95, 0.5, 0.42); wimpel(B, 0, 2.06, -0.55, 0.36); roer(B, -1.16, -0.2, 0.7); for (const t of [-1, 1]) for (let i = 0; i < 3; i++) B.blok(t * 0.57 - 0.02, 0.1 + 0, -0.4 + i * 0.42, t * 0.57 + 0.02, 0.3, -0.18 + i * 0.42, S.DOEK, W); return B;
  },
  kogge() {
    const B = new Timmer(0); romp(B, [[-1.2, 0.06, 0.88, 0.02], [-1.02, 0.3, 0.74, -0.2], [-0.55, 0.46, 0.56, -0.3], [0, 0.5, 0.5, -0.32], [0.55, 0.43, 0.56, -0.28], [0.98, 0.2, 0.74, -0.1], [1.22, 0.03, 0.92, 0.12]], 0.24);
    kasteel(B, -1.16, -0.58, 0.36, 0.3, 0.98); kasteel(B, 0.72, 1.12, 0.24, 0.3, 0.94); B.paal([0, 0.1, 0.05], [0, 2.7, 0.05], 0.06); razeil(B, 0.05, 1.05, 2.25, 0.84, { banen: 5 }); want(B, 0, 2.5, 0.46, 0.55);
    B.buis([0, 2.36, 0.05], [0, 2.56, 0.05], 0.09, 0.13, 8, S.PLANK, EIK); wimpel(B, 0, 2.86, 0.05, 0.62); B.paal([0, 2.6, 0.05], [0, 2.88, 0.05], 0.02); B.buis([0, 2.4, 0.08], [0, 0.98, 1.16], 0.01, 0.01, 3, S.VLECHT, TOUW); B.buis([0, 2.4, 0], [0, 1.0, -1.12], 0.01, 0.01, 3, S.VLECHT, TOUW); roer(B, -1.14, -0.24, 0.86);
    for (const t of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -0.42 + i * 0.26; B.buis([t * 0.5, 0.42, z], [t * 0.545, 0.42, z], 0.11, 0.1, 10, S.DOEK, W); B.kop([t * 0.546, 0.42, z], [t, 0, 0], 0.1, W, 10, S.DOEK); B.kop([t * 0.552, 0.42, z], [t, 0, 0], 0.035, GOUD, 8, S.WIT); } return B;
  },
  brander() { // laag en smal, met een vuurbak en een vuurpijp voorop
    const B = new Timmer(0); romp(B, [[-1.05, 0.05, 0.66, 0.06], [-0.85, 0.24, 0.5, -0.16], [-0.4, 0.35, 0.38, -0.25], [0.1, 0.37, 0.35, -0.26], [0.6, 0.29, 0.4, -0.22], [0.92, 0.13, 0.52, -0.06], [1.08, 0.02, 0.66, 0.12]], 0.12, { k: [0.78, 0.56, 0.44], rand: [0.62, 0.3, 0.2], gang: 0.15 });
    B.paal([0, 0.05, -0.3], [0, 1.75, -0.3], 0.042); razeil(B, -0.3, 0.72, 1.52, 0.52, { banen: 3, bol: 0.2, kleur: (i) => i !== 1 }); want(B, -0.35, 1.6, 0.33, 0.36); wimpel(B, 0, 1.78, -0.3, 0.4); roer(B, -1.0, -0.2, 0.62);
    B.buis([0, 0.1, 0.42], [0, 0.42, 0.42], 0.15, 0.2, 10, S.WIT, IJZER); B.kop([0, 0.4, 0.42], [0, 1, 0], 0.18, [1, 0.5, 0.12], 10, S.WIT); B.buis([0, 0.4, 0.5], [0, 0.72, 1.2], 0.07, 0.055, 8, S.WIT, [0.62, 0.44, 0.2]); B.buis([0, 0.72, 1.2], [0, 0.74, 1.3], 0.055, 0.1, 8, S.WIT, [0.72, 0.52, 0.24]); for (const [x, z] of [[-0.18, 0.05], [0.18, 0.02], [0.02, -0.08]]) B.vat(x, 0.12, z, 0.085, 0.2); return B;
  },
  kanonkogge() {
    const B = new Timmer(0); romp(B, [[-1.5, 0.12, 1.12, 0.06], [-1.28, 0.38, 0.98, -0.24], [-0.7, 0.56, 0.72, -0.36], [0, 0.6, 0.62, -0.38], [0.7, 0.52, 0.7, -0.34], [1.2, 0.26, 0.9, -0.14], [1.5, 0.04, 1.1, 0.14]], 0.34, { k: [1.05, 0.86, 0.7] });
    kasteel(B, -1.46, -0.72, 0.44, 0.4, 1.24); kasteel(B, 0.95, 1.38, 0.28, 0.4, 1.14); B.blok(-0.4, 0.4, -1.4, 0.4, 1.18, -0.78, S.PLANK, [1.02, 0.86, 0.7], { sta: true }); B.paal([0, 0.1, 0.15], [0, 3.1, 0.15], 0.07); razeil(B, 0.15, 1.35, 2.6, 0.98, { banen: 5, kleur: (i) => i % 2 === 1 }); want(B, 0.1, 2.9, 0.56, 0.68);
    B.paal([0, 1.2, -1.05], [0, 2.45, -1.05], 0.045); razeil(B, -1.05, 1.62, 2.22, 0.5, { banen: 3, bol: 0.14 }); B.buis([0, 2.72, 0.15], [0, 2.94, 0.15], 0.1, 0.15, 8, S.PLANK, EIK); B.paal([0, 3, 0.15], [0, 3.28, 0.15], 0.02); wimpel(B, 0, 3.26, 0.15, 0.7); wimpel(B, 0, 2.5, -1.05, 0.36); B.buis([0, 0.98, 1.4], [0, 1.36, 2.0], 0.035, 0.02, 6, S.BALK, EIK); B.buis([0, 2.8, 0.2], [0, 1.34, 1.96], 0.01, 0.01, 3, S.VLECHT, TOUW); roer(B, -1.45, -0.28, 1.1);
    B.buis([0, 1.26, 1.0], [0, 1.34, 1.66], 0.11, 0.085, 10, S.WIT, IJZER); for (const q of [1.1, 1.35, 1.6]) B.buis([0, 1.27 + (q - 1) * 0.12, q], [0, 1.275 + (q - 1) * 0.12, q + 0.04], 0.12, 0.12, 10, S.WIT, [0.45, 0.4, 0.34]); for (const t of [-1, 1]) for (const z of [-0.4, 0, 0.4]) { B.buis([t * 0.5, 0.46, z], [t * 0.72, 0.47, z], 0.05, 0.045, 8, S.WIT, IJZER); B.blok(t * 0.6 - 0.012, 0.38, z - 0.09, t * 0.6 + 0.012, 0.56, z + 0.09, S.WIT, [0.12, 0.08, 0.07]); } return B;
  },
};
export const SCHEPEN = Object.keys(SCHIP);
export function schipModel(soort) { return SCHIP[soort]().klaar(); }

// De haven staat op palen in het water: een kade rondom, een pakhuis, een kraan en een lantaarn.
export function haven(t) {
  const B = new Timmer(t), R = 1.46, dy = 0.3, steen = t > 1, [stof, k] = B.muur;
  if (steen) { B.blok(-R, -1.3, -R, R, dy - 0.04, R, stof, k, { ao0: 0.4 }); B.blok(-R - 0.04, dy - 0.08, -R - 0.04, R + 0.04, dy, R + 0.04, S.ZAND, [1.02, 1, 0.96]); for (let i = 0; i < 4; i++) for (const [x, z] of [[-1.2 + i * 0.8, R + 0.05], [R + 0.05, -1.2 + i * 0.8]]) B.paal([x, -1.2, z], [x, dy + 0.12, z], 0.055, S.BALK, TEER); }
  else { for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (a % 4 === 0 || b % 4 === 0 || (a + b) % 2 === 0) B.paal([-1.38 + a * 0.69, -1.3, -1.38 + b * 0.69], [-1.38 + a * 0.69, dy + (a % 4 === 0 || b % 4 === 0 ? 0.16 : 0), -1.38 + b * 0.69], 0.06, S.BALK, TEER); for (const q of [-1.38, 0, 1.38]) B.blok(-R, dy - 0.14, q - 0.05, R, dy - 0.05, q + 0.05, S.BALK, TEER); B.blok(-R, dy - 0.06, -R, R, dy, R, S.PLANK, DEK, { uv: 1.4 }); }
  // Loopplanken naar alle kanten, zodat de haven altijd aan land vast zit.
  for (const [as, l] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) { const a = l * R, c = l * (R + 0.55); B.as_(as, Math.min(a, c), Math.max(a, c), -0.26, 0.26, dy - 0.1, dy - 0.05, S.PLANK, [1.2, 1.08, 0.92]); for (const q of [-0.22, 0.22]) B.paal(as === 'x' ? [c - l * 0.06, -1.2, q] : [q, -1.2, c - l * 0.06], as === 'x' ? [c - l * 0.06, dy, q] : [q, dy, c - l * 0.06], 0.04, S.BALK, TEER); }
  const x0 = -1.3, x1 = 0.35, z0 = -1.32, z1 = -0.3, h = dy + 0.8 + (t > 1 ? 0.2 : 0); B.leemhuis(x0, z0, x1, z1, dy, h, [4, 2]); B.gevel('x', x1, z0, z1, h, h + 0.62, 1, S.PLANK, [1.05, 0.95, 0.85]); B.gevel('x', x0, z0, z1, h, h + 0.62, -1, S.PLANK, [1.05, 0.95, 0.85]); B.dak('x', x0 - 0.14, x1 + 0.14, z0 - 0.16, z1 + 0.16, h - 0.04, h + 0.62, { e0: x0, e1: x1 }); B.deur('z', z1, -0.5, 0.42, 0.62, dy); B.deur('x', x1, -0.8, 0.3, 0.55, dy); if (t) B.raam('z', z1, -1.05, dy + 0.3); if (t > 1) { B.kapel(-0.9, h + 0.2, z1 + 0.06); B.kapel(-0.1, h + 0.2, z1 + 0.06); }
  B.doek([-0.98, dy + 0.12, z1 + 0.045], [-0.76, dy + 0.12, z1 + 0.045], [-0.76, h - 0.12, z1 + 0.045], [-0.98, h - 0.12, z1 + 0.045]);
  // Kraan, vaten, netten, bolders en een lantaarn
  const kx = 1.02, kz = 0.72; B.paal([kx, dy, kz], [kx, dy + 1.35, kz], 0.07); B.paal([kx - 0.55, dy + 1.1, kz - 0.12], [kx + 0.62, dy + 1.62, kz + 0.14], 0.05); B.paal([kx, dy + 0.75, kz], [kx + 0.34, dy + 1.48, kz + 0.08], 0.032); B.buis([kx + 0.58, dy + 1.6, kz + 0.13], [kx + 0.58, dy + 0.62, kz + 0.13], 0.01, 0.01, 4, S.VLECHT, TOUW); B.blok(kx + 0.46, dy + 0.38, kz + 0.02, kx + 0.7, dy + 0.62, kz + 0.25, S.PLANK, EIK); B.blok(kx - 0.66, dy + 0.98, kz - 0.22, kx - 0.44, dy + 1.2, kz - 0.02, S.ROTS, [1.4, 1.35, 1.25]);
  for (const [x, z, r] of [[-1.2, 0.05, 0.12], [-0.95, 0.02, 0.12], [-1.1, 0.27, 0.11], [0.62, -1.2, 0.12], [0.86, -1.12, 0.12]]) B.vat(x, dy, z, r, 0.28); for (const [x, z] of [[0.65, -0.72], [0.9, -0.58]]) B.zak(x, dy, z, 0.11); B.blok(-1.25, dy, 1.0, -0.9, dy + 0.24, 1.3, S.PLANK, EIK); B.blok(-0.82, dy, 1.04, -0.55, dy + 0.19, 1.28, S.PLANK, DEK);
  for (let i = 0; i < 9; i++) B.buis([-0.35 + i * 0.09, dy + 0.62 - Math.sin(i / 8 * 3.14) * 0.16, 0.5], [-0.36 + i * 0.09, dy + 0.1, 0.56], 0.012, 0.012, 3, S.VLECHT, TOUW); for (const x of [-0.4, 0.42]) B.paal([x, dy, 0.5], [x, dy + 0.72, 0.5], 0.03); B.paal([-0.4, dy + 0.68, 0.5], [0.42, dy + 0.68, 0.5], 0.02); for (let j = 1; j < 4; j++) B.buis([-0.36, dy + 0.1 + j * 0.12, 0.54], [0.38, dy + 0.1 + j * 0.12, 0.54], 0.01, 0.01, 3, S.VLECHT, TOUW);
  for (const [x, z] of [[-0.1, 1.34], [0.6, 1.34], [1.34, 0.1]]) { B.buis([x, dy, z], [x, dy + 0.16, z], 0.07, 0.06, 8, S.BALK, TEER); B.kop([x, dy + 0.16, z], [0, 1, 0], 0.08, [0.9, 0.7, 0.5], 8); }
  B.paal([-1.34, dy, 0.62], [-1.34, dy + 1.5, 0.62], 0.035); B.buis([-1.34, dy + 1.3, 0.62], [-1.34, dy + 1.5, 0.62], 0.07, 0.07, 8, S.WIT, [1, 0.72, 0.28]); wimpel(B, -1.34, dy + 1.78, 0.62, 0.55); B.paal([-1.34, dy + 1.5, 0.62], [-1.34, dy + 1.8, 0.62], 0.016);
  return { g: B.klaar(), rook: t ? [] : [] };
}
MAKERS.haven = haven;
// Een school vissen vlak onder het oppervlak; r en l bepalen de kring waarin ze zwemmen.
export function school() {
  const B = new Timmer(0); for (let i = 0; i < 9; i++) { const a = i * 0.698 + (i % 3) * 0.12, r = 0.34 + (i % 3) * 0.2, x = Math.cos(a) * r, z = Math.sin(a) * r, d = [-Math.sin(a), 0, Math.cos(a)], m = 0.8 + (i % 4) * 0.12, P = (l, y = 0) => [x + d[0] * l * m, y, z + d[2] * l * m], k = i % 4 ? [0.44, 0.58, 0.68] : [0.7, 0.76, 0.8]; B.buis(P(-0.13, 0.0), P(0.02, 0.02), 0.02, 0.06, 6, S.WIT, k); B.buis(P(0.02, 0.02), P(0.17, 0), 0.06, 0.008, 6, S.WIT, k); B.drie(P(-0.11), P(-0.23, 0.07), P(-0.23, -0.05), S.WIT, k, [[0, 0], [1, 0], [0, 1]], undefined); B.drie(P(-0.23, -0.05), P(-0.23, 0.07), P(-0.11), S.WIT, k, [[0, 0], [1, 0], [0, 1]]); }
  return B.klaar();
}

// Rekenwerk voor geluid: alles ontstaat uit ruis, trillende staven, snaren en golftabellen. Geen opnames.
import { maakRng } from '../kern/rng.js';

export const SR = 32000;
export const TAU = Math.PI * 2;
export const baan = (sec) => new Float32Array(Math.ceil(sec * SR));

// Uitstervende tonen, zoals hout, steen of metaal klinkt als je erop slaat: [toonhoogte, sterkte, naklank in s].
export function slagtonen(o, t0, lijst, r, los = 0.02) {
  const s0 = Math.round(t0 * SR); for (const [f0, a, d] of lijst) { const f = f0 * (1 + (r() - 0.5) * 2 * los), w = TAU * f / SR, p = r() * 0.6, k = Math.exp(-1 / (d * SR)), n = Math.min(o.length - s0, Math.round(d * 7 * SR)); let e = a; for (let i = 0; i < n; i++) { o[s0 + i] += Math.sin(w * i + p) * e * Math.min(1, i / 14); e *= k; } }
}
// Filter van de tweede orde: 'laag', 'hoog' of 'band'. f mag een functie van de tijd zijn.
export function zeef(x, soort, f, q = 0.7) {
  let a = 0, b = 0, c = 0, d = 0, b0, b1, b2, a1, a2; const vast = typeof f !== 'function';
  const reken = (hz) => { const w = TAU * Math.min(hz, SR * 0.45) / SR, s = Math.sin(w) / (2 * q), co = Math.cos(w), g = 1 / (1 + s); if (soort === 'laag') { b0 = b2 = (1 - co) / 2 * g; b1 = (1 - co) * g; } else if (soort === 'hoog') { b0 = b2 = (1 + co) / 2 * g; b1 = -(1 + co) * g; } else { b0 = s * g; b1 = 0; b2 = -s * g; } a1 = -2 * co * g; a2 = (1 - s) * g; };
  if (vast) reken(f); for (let i = 0; i < x.length; i++) { if (!vast && i % 32 === 0) reken(f(i / SR)); const v = x[i], y = b0 * v + b1 * a + b2 * b - a1 * c - a2 * d; b = a; a = v; d = c; c = y; x[i] = y; } return x;
}
// Ruis met een verloop: omh(t) geeft de sterkte.
export function ruis(sec, r, omh, zeven = []) { const x = baan(sec); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; for (const z of zeven) zeef(x, ...z); for (let i = 0; i < x.length; i++) x[i] *= omh(i / SR); return x; }
export const erbij = (o, x, t0 = 0, g = 1) => { const s = Math.round(t0 * SR); for (let i = 0; i < x.length && s + i < o.length; i++) if (s + i >= 0) o[s + i] += x[i] * g; return o; };
export const val = (d, op = 0.002) => (t) => Math.min(1, t / op) * Math.exp(-t / d);
export function maat(x, piek = 0.9, uit = 0.012) { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); const n = Math.min(x.length, Math.round(uit * SR)); for (let i = 0; i < x.length; i++) x[i] *= piek / m * Math.min(1, (x.length - i) / n); return x; }
export const knijp = (x, h) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * h) / Math.tanh(h); return x; };
// Lus zonder naad: het einde loopt over in het begin.
export function lus(x, over = 0.5) { const n = Math.round(over * SR), L = x.length - n, u = new Float32Array(L); for (let i = 0; i < L; i++) { const f = i < n ? i / n : 1; u[i] = x[i] * Math.sqrt(f) + (i < n ? x[L + i] * Math.sqrt(1 - f) : 0); } return u; }

// Getokkelde snaar: een ruisgolfje dat rondloopt en langzaam doffer wordt.
export function snaar(f, sec, { helder = 0.5, naklank = 0.996, r = maakRng(7), plek = 0.18 } = {}) {
  const o = baan(sec), P = SR / f - 0.5, N = Math.floor(P), fr = P - N, C = (1 - fr) / (1 + fr), d = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += (r() * 2 - 1 - lp) * helder; d[i] = lp; }
  const k = Math.max(1, Math.round(N * plek)), e = d.map((v, i) => v - d[(i + k) % N]); let i = 0, vor = 0, ax = 0, ay = 0; for (let n = 0; n < o.length; n++) { const v = e[i], g = (v * 0.5 + vor * 0.5) * naklank; vor = v; const y = C * g + ax - C * ay; ax = g; ay = y; e[i] = y; o[n] = v; i = (i + 1) % N; } return o;
}
// Golftabel uit boventonen, en een aangehouden toon met trilling daarin.
export function tabel(boven) { const T = new Float32Array(2049); boven.forEach((a, n) => { if (a) for (let i = 0; i <= 2048; i++) T[i] += Math.sin(TAU * (n + 1) * i / 2048 + n * 0.7) * a; }); let m = 0; for (const v of T) m = Math.max(m, Math.abs(v)); return T.map((v) => v / m); }
export function toon(T, f, sec, { op = 0.05, tril = 0.004, tempo = 5.2, vanaf = 0.35, stemmen = [0], r = maakRng(3), adem = 0, omh = null } = {}) {
  const o = baan(sec); for (const st of stemmen) { let p = r() * 2048, w = r() * 6; for (let i = 0; i < o.length; i++) { const t = i / SR, v = tril * Math.min(1, Math.max(0, (t - vanaf) / 0.5)); w += TAU * tempo / SR; p += f * (1 + st + Math.sin(w) * v) * 2048 / SR; while (p >= 2048) p -= 2048; const q = p | 0; o[i] += (T[q] + (T[q + 1] - T[q]) * (p - q)) / stemmen.length; } }
  if (adem) erbij(o, ruis(sec, r, () => adem, [['band', Math.min(f * 2.5, 6000), 1.2]])); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] *= Math.min(1, t / op) ** 1.3 * (omh ? omh(t) : 1); } return o;
}

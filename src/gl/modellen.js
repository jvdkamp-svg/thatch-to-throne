// Modelbouwer: alle vormen ontstaan hier uit code.
// Hoekpunt: plek(3) normaal(3) uv+stof(3) zwaai(1) kleur(3) schaduwtoets(1)
import { maakRng, ruis2 } from '../kern/rng.js';
import { STOF } from './texturen.js';
import { V3 } from './wiskunde.js';

export const VELDEN = 14;

export class Bouwer {
  constructor() { this.p = []; this.i = []; this.n = 0; }
  punt(p, n, u, v, stof, zwaai, k, ao) {
    this.p.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, stof, zwaai, k[0], k[1], k[2], ao);
    return this.n++;
  }
  vlak(a, b, c, d) { this.i.push(a, b, c, a, c, d); }

  // Taps toelopende buis tussen twee punten (stam, tak, paal).
  buis(a, b, ra, rb, zijden, stof, k, { ao0 = 1, ao1 = 1, zwaai = 0, uvh = 1, uvr = 1 } = {}) {
    const as = V3.norm(V3.min(b, a)), h = Math.abs(as[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const x = V3.norm(V3.kruis(h, as)), y = V3.kruis(as, x), s = this.n;
    for (let j = 0; j <= zijden; j++) {
      const t = j / zijden * Math.PI * 2, n = V3.plus(V3.maal(x, Math.cos(t)), V3.maal(y, Math.sin(t)));
      this.punt(V3.plus(a, V3.maal(n, ra)), n, j / zijden * uvr, 0, stof, zwaai * a[1], k, ao0);
      this.punt(V3.plus(b, V3.maal(n, rb)), n, j / zijden * uvr, uvh, stof, zwaai * b[1], k, ao1);
    }
    for (let j = 0; j < zijden; j++) { const q = s + j * 2; this.vlak(q, q + 2, q + 3, q + 1); }
  }

  // Losse kaart met een doorzichtige textuur; normalen mogen afwijken van het vlak.
  kaart(m, u, v, stof, k, nor, { zwaai = 0, ao = 1, ao0 = ao, uv = [0, 0, 1, 1], voet = false, zw0 = zwaai } = {}) {
    const h = voet ? [[-1, 0], [1, 0], [1, 2], [-1, 2]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const q = h.map(([a, b], i) => {
      const p = V3.plus(m, V3.plus(V3.maal(u, a), V3.maal(v, b)));
      return this.punt(p, typeof nor === 'function' ? nor(p) : nor, a < 0 ? uv[0] : uv[2], i < 2 ? uv[1] : uv[3], stof, i < 2 ? zw0 : zwaai, k, i < 2 ? ao0 : ao);
    });
    this.vlak(q[0], q[1], q[2], q[3]);
  }
  // Zet de bladkaarten in willekeurige volgorde. Van veraf tekenen we dan alleen het eerste deel, en blijft de kroon toch rond.
  schud(vanaf, rng) {
    const vast = this.i.slice(0, vanaf), q = []; for (let k = vanaf; k < this.i.length; k += 6) q.push(this.i.slice(k, k + 6));
    for (let k = q.length - 1; k > 0; k--) { const j = (rng() * (k + 1)) | 0; [q[k], q[j]] = [q[j], q[k]]; }
    this.i = vast.concat(q.flat()); this.vast = vanaf;
  }
  klaar() { return { p: new Float32Array(this.p), i: new Uint16Array(this.i), vast: this.vast ?? this.i.length }; }
}

// Loofkroon: bladkaarten verdeeld over een paar bollen, met ronde belichting.
export function bladkroon(B, rng, bollen, stof, tint, kaarten, maat, hang = 0) {
  const stamDeel = B.i.length;
  let laag = 1e9, hoog = -1e9; for (const [, y, , r] of bollen) { laag = Math.min(laag, y - r); hoog = Math.max(hoog, y + r); }
  const mid = [0, (laag + hoog) / 2 - 0.15, 0], tot = bollen.reduce((s, b) => s + b[3] * b[3], 0);
  for (const [bx, by, bz, br] of bollen) {
    const n = Math.round(kaarten * br * br / tot);
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + rng() * 0.5, r = Math.sqrt(1 - y * y);
      const ri = [Math.cos(a) * r, y * 0.92, Math.sin(a) * r], d = br * (0.72 + rng() * 0.26);
      const c = V3.plus([bx, by, bz], V3.maal(ri, d));
      const kijk = V3.norm(V3.plus(ri, [(rng() - 0.5) * 0.9, 0.35 + rng() * 0.3, (rng() - 0.5) * 0.9]));
      let u = V3.norm(V3.kruis([0.31, 1, 0.17], kijk)), v = V3.kruis(kijk, u);
      const w = rng() * 6.28, cu = Math.cos(w), su = Math.sin(w);
      if (!hang) [u, v] = [V3.plus(V3.maal(u, cu), V3.maal(v, su)), V3.plus(V3.maal(v, cu), V3.maal(u, -su))];
      const g = maat * (0.8 + rng() * 0.45), f = 0.88 + rng() * 0.2, hoogte = (c[1] - laag) / (hoog - laag);
      const ao = Math.min(1, 0.42 + 0.62 * hoogte) * (0.86 + rng() * 0.14);
      const nor = (p) => { const q = V3.norm(V3.min(p, [bx, by - br * 0.25, bz])), w2 = V3.norm(V3.min(p, mid)); return V3.norm(V3.plus(V3.maal(q, 0.65), V3.maal(w2, 0.5))); };
      B.kaart(c, V3.maal(u, g), V3.maal(v, g * (1 + hang)), stof, [tint[0] * f, tint[1] * f, tint[2] * f * 0.98], nor, { zwaai: 0.35 + hoogte * 0.8, ao });
    }
  }
  B.schud(stamDeel, rng);
}

function eik(kiem) {
  const r = maakRng(kiem), B = new Bouwer(), K = [1, 1, 1];
  B.buis([0, -0.15, 0], [0.03, 0.6, 0.02], 0.125, 0.085, 7, STOF.SCHORS, K, { ao0: 0.6, ao1: 0.7 });
  const bol = [[0, 1.42, 0, 0.62]];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.283 + r() * 0.6, d = 0.46 + r() * 0.12, y = 1.02 + r() * 0.24;
    bol.push([Math.cos(a) * d, y, Math.sin(a) * d, 0.4 + r() * 0.09]);
    B.buis([0.02, 0.5, 0.01], [Math.cos(a) * d * 0.8, y - 0.1, Math.sin(a) * d * 0.8], 0.055, 0.025, 4, STOF.SCHORS, K, { ao0: 0.55, ao1: 0.4 });
  }
  bladkroon(B, r, bol, STOF.LOOF, [0.98, 1, 0.92], 92, 0.29);
  return B.klaar();
}
function beuk(kiem) {
  const r = maakRng(kiem), B = new Bouwer();
  B.buis([0, -0.15, 0], [0, 0.85, 0], 0.1, 0.06, 7, STOF.SCHORS, [1.15, 1.18, 1.2], { ao0: 0.6, ao1: 0.6 });
  const bol = [[0, 1.75, 0, 0.42], [0.05, 1.32, -0.04, 0.56]];
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + r(); bol.push([Math.cos(a) * 0.34, 1.0 + r() * 0.2, Math.sin(a) * 0.34, 0.4]); }
  bladkroon(B, r, bol, STOF.LOOF, [1.05, 1.0, 0.82], 84, 0.27);
  return B.klaar();
}
function berk(kiem) {
  const r = maakRng(kiem), B = new Bouwer(), bol = [];
  const st = [0.08 * (r() - 0.5), 1.35, 0.08 * (r() - 0.5)];
  B.buis([0, -0.15, 0], st, 0.062, 0.028, 6, STOF.BERKENBAST, [1, 1, 1], { ao0: 0.75, ao1: 0.75, uvh: 2 });
  for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 0.86 + i * 0.17; bol.push([Math.cos(a) * 0.2 * (1.25 - i * 0.15), y, Math.sin(a) * 0.2 * (1.25 - i * 0.15), 0.32 - i * 0.018]); }
  bladkroon(B, r, bol, STOF.LOOF, [1.12, 1.1, 0.88], 62, 0.21);
  return B.klaar();
}
function wilg(kiem) { // knotwilg: dikke stam met een pruik van lange twijgen
  const r = maakRng(kiem), B = new Bouwer(), K = [1, 0.98, 0.92];
  B.buis([0, -0.15, 0], [0.04, 0.5, 0], 0.15, 0.12, 8, STOF.SCHORS, K, { ao0: 0.6, ao1: 0.9 });
  B.buis([0.04, 0.5, 0], [0.04, 0.66, 0], 0.12, 0.19, 8, STOF.SCHORS, K, { ao0: 0.8, ao1: 0.5 });
  bladkroon(B, r, [[0.04, 1.08, 0, 0.44], [0.3, 0.98, 0.14, 0.34], [-0.22, 1.0, 0.2, 0.34], [0.02, 0.98, -0.3, 0.34]], STOF.WILGBLAD, [1, 1.02, 0.9], 66, 0.26, 0.25);
  return B.klaar();
}
function spar(kiem) {
  const r = maakRng(kiem), B = new Bouwer(), H = 2.35, lagen = 8;
  B.buis([0, -0.15, 0], [0, H * 0.9, 0], 0.085, 0.015, 6, STOF.SCHORS, [0.92, 0.86, 0.8], { ao0: 0.6, ao1: 0.5 });
  for (let l = 0; l < lagen; l++) {
    const t = l / (lagen - 1), y = 0.42 + t * (H - 0.62), R = 0.72 * (1 - t) ** 0.85 + 0.13, n = Math.round(9 - t * 4);
    for (let i = 0; i < n; i++) {
      const a = (i + (l % 2) * 0.5) / n * 6.283 + r() * 0.3, R2 = R * (0.88 + r() * 0.24), val = 0.3 + r() * 0.16;
      const uit = V3.norm([Math.cos(a), -val, Math.sin(a)]), zij = [-Math.sin(a), 0, Math.cos(a)], f = 0.88 + r() * 0.22;
      B.kaart([0, y + 0.1, 0], V3.maal(zij, R2 * 0.52), V3.maal(uit, R2 * 0.54), STOF.NAALD, [0.98 * f, 1.0 * f, 0.98 * f],
        (p) => V3.norm([p[0] * 1.0, 0.42 * R + 0.12, p[2] * 1.0]), { zwaai: 0.3 + t * 0.6, zw0: t * 0.5, ao: 0.72 + t * 0.28, ao0: 0.34 + t * 0.4, voet: true });
    }
  }
  for (let i = 0; i < 2; i++) { const a = i * 1.57; B.kaart([0, H - 0.4, 0], [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [0, 0.24, 0], STOF.NAALD, [1, 1, 1], [0, 1, 0], { voet: true, zwaai: 0.9 }); }
  return B.klaar();
}
// Rotsblok: verdeelde kubus, bol gemaakt en met ruis behakt tot vlakken.
function rots(kiem, plat) {
  const B = new Bouwer(), n = 5, r = maakRng(kiem), snij = [];
  for (let i = 0; i < 9; i++) snij.push([V3.norm([r() - 0.5, r() * 0.9 - 0.2, r() - 0.5]), 0.62 + r() * 0.2]);
  const vorm = (p) => {
    let q = V3.norm(p); const d = 1 + ruis2(q[0] * 2.3 + kiem, q[1] * 2.3 + q[2] * 1.9, kiem) * 0.16; q = V3.maal(q, d);
    for (const [s, a] of snij) { const o = V3.punt(q, s) - a; if (o > 0) q = V3.min(q, V3.maal(s, o)); }
    return [q[0] * 0.78, q[1] * plat + plat * 0.32, q[2] * 0.66];
  };
  for (const [a, b, c] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]])
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const P = (s, t) => vorm(V3.plus(a, V3.plus(V3.maal(b, s / n * 2 - 1), V3.maal(c, t / n * 2 - 1))));
      const h = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], nv = V3.norm(V3.kruis(V3.min(h[2], h[0]), V3.min(h[3], h[1])));
      const q = h.map((p) => { const zacht = V3.norm([p[0], p[1] - 0.1, p[2]]); const m = V3.norm(V3.plus(V3.maal(nv, 0.75), V3.maal(zacht, 0.35)));
        return B.punt(p, m, (p[0] + p[1] * 0.4) * 0.8, (p[2] + p[1] * 0.6) * 0.8, STOF.ROTS, 0, [1.04, 1.02, 1], Math.min(1, 0.5 + p[1] * 0.9)); });
      B.vlak(q[0], q[1], q[2], q[3]);
    }
  return B.klaar();
}
function pol(kiem, stof, n, b, h, tint, schuin = 0.12) {
  const r = maakRng(kiem), B = new Bouwer();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI + r() * 0.3, u = [Math.cos(a) * b, 0, Math.sin(a) * b], l = (r() - 0.5) * 2 * schuin;
    B.kaart([(r() - 0.5) * b, -0.03, (r() - 0.5) * b], u, [-Math.sin(a) * l, h / 2, Math.cos(a) * l], stof, tint, [0, 1, 0], { voet: true, zwaai: 1.5, zw0: 0, ao0: 0.5 });
  }
  return B.klaar();
}
function varenPol() {
  const B = new Bouwer();
  B.kaart([0, 0.12, 0], [0.3, 0.02, 0], [0, 0.03, 0.3], STOF.VAREN, [1, 1, 1], [0, 1, 0], { zwaai: 0.4, ao: 0.95 });
  B.kaart([0, 0.2, 0], [0.13, 0.03, 0.15], [-0.15, 0.02, 0.13], STOF.VAREN, [1.1, 1.1, 1], [0, 1, 0], { zwaai: 0.6 });
  return B.klaar();
}

// Volgorde van bomen gelijk aan BOOM in sim/kaart.js; twee varianten per soort.
export function natuurModellen() {
  return {
    bomen: [[eik(3), eik(8)], [beuk(4), beuk(9)], [spar(5), spar(12)], [berk(6), berk(13)], [wilg(7)]],
    rotsen: [[rots(3, 0.5)], [rots(11, 0.34)]],
    riet: [[pol(5, STOF.HALM, 4, 0.2, 0.62, [1, 1, 1])]],
    planten: [
      [pol(6, STOF.GRASPOL, 3, 0.16, 0.24, [1, 1, 1], 0.07)],
      [pol(7, STOF.BLOEM, 3, 0.15, 0.2, [1.05, 0.5, 0.42])],
      [pol(8, STOF.BLOEM, 3, 0.15, 0.2, [1, 1, 0.95])],
      [pol(9, STOF.BLOEM, 3, 0.15, 0.2, [0.68, 0.7, 1.12])],
      [varenPol()],
    ],
  };
}

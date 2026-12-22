// Mensen en dieren: modellen met een skelet, en de houdingen waarmee ze lopen en werken.
import { STOF } from './texturen.js';
import { V3 } from './wiskunde.js';
import { maakRng } from '../kern/rng.js';

// Hoekpunt: plek3 normaal3 uv+stof3 kleur3 schaduwtoets1 bot1 bot2 gewicht tint
// tint: 0 geen, 1 spelerskleur, 2 haar, 3 bovenkleding, 4 broek; 2 tot 4 verschillen per persoon.
export const FVELD = 17;
export const BOTTEN = 14;
export const BOT = { BEKKEN: 0, BORST: 1, HOOFD: 2, ARML: 3, ONDERL: 4, ARMR: 5, ONDERR: 6, DIJL: 7, SCHEENL: 8, DIJR: 9, SCHEENR: 10, TUIG: 11, LAST: 12, ROK: 13 };
const MAAT = 0.56; // van meters naar tegels

class Lijf {
  constructor() { this.p = []; this.i = []; this.n = 0; }
  punt(p, n, u, v, stof, k, ao, b0, b1, w, sp) { this.p.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, stof, k[0], k[1], k[2], ao, b0, b1, w, sp); return this.n++; }
  // Buis langs ringen: elke ring {m:[x,y,z], rx, rz, b0, b1, w}. As loopt grofweg verticaal.
  buis(ringen, zijden, stof, k, { sp = 0, dicht0 = false, dicht1 = false, uv = 2 } = {}) {
    const s = this.n;
    ringen.forEach((r, j) => {
      const o = ringen[Math.max(0, j - 1)], q = ringen[Math.min(ringen.length - 1, j + 1)], dy = q.m[1] - o.m[1] || 1e-3, dr = ((q.rx + q.rz) - (o.rx + o.rz)) / 2;
      for (let i = 0; i <= zijden; i++) {
        const a = i / zijden * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), n = V3.norm([c / r.rx * 0.1, -dr / dy * Math.sign(1) * 0.1 / Math.max(r.rx, r.rz), d / r.rz * 0.1]);
        this.punt([r.m[0] + c * r.rx, r.m[1], r.m[2] + d * r.rz], n, i / zijden * uv, r.m[1] * 1.4, stof, r.k || k, r.ao ?? 1, r.b0, r.b1 ?? r.b0, r.w ?? 0, sp);
      }
    });
    const Z = zijden + 1; for (let j = 0; j < ringen.length - 1; j++) for (let i = 0; i < zijden; i++) { const a = s + j * Z + i; this.i.push(a, a + 1, a + Z + 1, a, a + Z + 1, a + Z); }
    for (const [dd, j, y] of [[dicht0, 0, -1], [dicht1, ringen.length - 1, 1]]) if (dd) { const r = ringen[j], c = this.punt(r.m, [0, y * Math.sign(ringen[ringen.length - 1].m[1] - ringen[0].m[1] || 1), 0], 0.5, 0.5, stof, r.k || k, r.ao ?? 1, r.b0, r.b1 ?? r.b0, r.w ?? 0, sp); for (let i = 0; i < zijden; i++) this.i.push(c, s + j * Z + i, s + j * Z + i + 1); }
  }
  bol(m, rx, ry, rz, stof, k, bot, { sp = 0, zij = 8, lagen = 6, van = 0, tot = 1, draai = 0, ao = 1, uv = 1 } = {}) {
    const s = this.n, c0 = Math.cos(draai), s0 = Math.sin(draai);
    for (let j = 0; j <= lagen; j++) for (let i = 0; i <= zij; i++) {
      const t = (van + (tot - van) * j / lagen) * Math.PI, a = i / zij * Math.PI * 2, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a);
      const py = y * ry, pz = z * rz, n = V3.norm([x / rx, y / ry, z / rz]);
      this.punt([m[0] + x * rx, m[1] + py * c0 - pz * s0, m[2] + py * s0 + pz * c0], [n[0], n[1] * c0 - n[2] * s0, n[1] * s0 + n[2] * c0], i / zij * uv * 2, j / lagen * uv, stof, k, ao * (0.75 + 0.25 * (y * 0.5 + 0.5)), bot, bot, 0, sp);
    }
    const Z = zij + 1; for (let j = 0; j < lagen; j++) for (let i = 0; i < zij; i++) { const a = s + j * Z + i; this.i.push(a, a + Z, a + Z + 1, a, a + Z + 1, a + 1); }
  }
  doos(a, b, stof, k, bot, { uv = 2 } = {}) {
    const v = [[[1, 0, 0], [1, 2]], [[-1, 0, 0], [1, 2]], [[0, 1, 0], [0, 2]], [[0, -1, 0], [0, 2]], [[0, 0, 1], [0, 1]], [[0, 0, -1], [0, 1]]];
    for (const [n, [u, w]] of v) { const as = n.findIndex((q) => q), q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => { const p = [0, 0, 0]; p[as] = n[as] > 0 ? b[as] : a[as]; p[u] = s ? b[u] : a[u]; p[w] = t ? b[w] : a[w]; return this.punt(p, n, p[u] * uv, p[w] * uv, stof, k, 1, bot, bot, 0, 0); }); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  }
  staaf(a, b, ra, rb, zij, stof, k, bot, sp = 0) { // vrije richting, één bot
    const as = V3.norm(V3.min(b, a)), h = Math.abs(as[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = V3.norm(V3.kruis(h, as)), y = V3.kruis(as, x), s = this.n, L = Math.hypot(...V3.min(b, a));
    for (let i = 0; i <= zij; i++) { const t = i / zij * Math.PI * 2, n = V3.plus(V3.maal(x, Math.cos(t)), V3.maal(y, Math.sin(t))); this.punt(V3.plus(a, V3.maal(n, ra)), n, i / zij, 0, stof, k, 1, bot, bot, 0, sp); this.punt(V3.plus(b, V3.maal(n, rb)), n, i / zij, L * 2, stof, k, 1, bot, bot, 0, sp); }
    for (let i = 0; i < zij; i++) { const q = s + i * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    for (const [p, r, d] of [[a, ra, -1], [b, rb, 1]]) { const c = this.punt(p, V3.maal(as, d), 0.5, 0.5, stof === STOF.SCHORS ? STOF.KOPS : stof, k, 1, bot, bot, 0, sp), e = []; for (let i = 0; i <= zij; i++) { const t = i / zij * Math.PI * 2; e.push(this.punt(V3.plus(p, V3.plus(V3.maal(x, Math.cos(t) * r), V3.maal(y, Math.sin(t) * r))), V3.maal(as, d), 0.5 + Math.cos(t) * 0.45, 0.5 + Math.sin(t) * 0.45, stof === STOF.SCHORS ? STOF.KOPS : stof, k, 1, bot, bot, 0, sp)); } for (let i = 0; i < zij; i++) this.i.push(c, e[i], e[i + 1]); }
  }
  klaar(maat = MAAT) { const p = new Float32Array(this.p); for (let i = 0; i < p.length; i += FVELD) { p[i] *= maat; p[i + 1] *= maat; p[i + 2] *= maat; } return { p, i: new Uint16Array(this.i) }; }
}

const EIGEN = [1, 1, 1]; // krijgt zijn kleur per persoon
const IJZER = [0.5, 0.53, 0.6], STAAL = [0.72, 0.75, 0.82];
const HUID = [0.84, 0.64, 0.51], LEER = [0.5, 0.36, 0.24], LINNEN = [0.9, 0.84, 0.72], HOZEN = [0.56, 0.48, 0.38], HAAR = [0.42, 0.27, 0.16];

// Gewrichten in de rusthouding (meters): armen hangen langs het lichaam.
export const GEWRICHT = {
  [BOT.BEKKEN]: [0, 0.96, 0], [BOT.BORST]: [0, 1.08, 0], [BOT.HOOFD]: [0, 1.5, 0.0], [BOT.ARML]: [0.21, 1.42, 0], [BOT.ONDERL]: [0.24, 1.14, 0], [BOT.ARMR]: [-0.21, 1.42, 0], [BOT.ONDERR]: [-0.24, 1.14, 0],
  [BOT.DIJL]: [0.1, 0.92, 0], [BOT.SCHEENL]: [0.105, 0.5, 0], [BOT.DIJR]: [-0.1, 0.92, 0], [BOT.SCHEENR]: [-0.105, 0.5, 0], [BOT.TUIG]: [-0.25, 0.86, 0.02], [BOT.LAST]: [0, 1.3, -0.16], [BOT.ROK]: [0, 0.96, 0],
};
const OUDER = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 6, 1, 0];

// soort: 'man', 'vrouw' of een soldaat; allemaal hetzelfde lichaam met andere kleding.
function mens(soort) {
  const L = new Lijf(), B = BOT, vrouw = soort === 'vrouw', leger = soort !== 'man' && !vrouw, MAL = [0.5, 0.52, 0.56], WAMBUIS = { knuppelaar: [0.78, 0.66, 0.48], speerdrager: [0.66, 0.62, 0.56], boogschutter: [0.5, 0.5, 0.34], zwaardvechter: MAL, keurling: IJZER, piekenier: [0.74, 0.6, 0.4], kruisboogschutter: [0.7, 0.58, 0.42], ruiter: [0.6, 0.46, 0.34], ridder: IJZER }[soort] || LINNEN, HOOS = { zwaardvechter: MAL, keurling: IJZER, ridder: IJZER, ruiter: [0.42, 0.32, 0.24] }[soort] || HOZEN, HARNAS = { keurling: 1, ridder: 1 }[soort];
  for (const [s, dij, sch] of [[1, B.DIJL, B.SCHEENL], [-1, B.DIJR, B.SCHEENR]]) {
    const x = 0.1 * s, h = vrouw ? LINNEN : HOOS;
    L.buis([{ m: [x, 0.95, 0], rx: 0.095, rz: 0.1, b0: dij, ao: 0.6 }, { m: [x, 0.72, 0.005], rx: 0.084, rz: 0.092, b0: dij, ao: 0.75 }, { m: [x * 1.03, 0.54, 0.008], rx: 0.064, rz: 0.07, b0: dij, b1: sch, w: 0.25 }, { m: [x * 1.05, 0.46, 0.008], rx: 0.06, rz: 0.066, b0: dij, b1: sch, w: 0.75 }, { m: [x * 1.05, 0.34, -0.012], rx: 0.062, rz: 0.07, b0: sch }, { m: [x * 1.05, 0.13, 0], rx: 0.042, rz: 0.046, b0: sch }], 7, STOF.DOEK, vrouw || HOOS !== HOZEN ? h : EIGEN, { sp: vrouw || HOOS !== HOZEN ? 0 : 4 });
    L.buis([{ m: [x * 1.05, 0.24, 0], rx: 0.058, rz: 0.062, b0: sch }, { m: [x * 1.05, 0.08, 0.005], rx: 0.054, rz: 0.064, b0: sch }, { m: [x * 1.05, 0.0, 0.015], rx: 0.056, rz: 0.075, b0: sch }], 7, STOF.WIT, HARNAS ? IJZER : LEER);
    L.bol([x * 1.08, 0.035, 0.085], 0.052, 0.042, 0.11, STOF.WIT, HARNAS ? IJZER : LEER, sch, { zij: 7, lagen: 4 }); if (HARNAS) L.bol([x * 1.04, 0.5, 0.05], 0.06, 0.07, 0.05, STOF.WIT, STAAL, sch, { zij: 7, lagen: 4 });
  }
  // Tuniek (man, tot de knie) of lang kleed (vrouw), in de spelerskleur.
  const rok = vrouw ? [[0.13, 0.27, 0.29], [0.42, 0.235, 0.245], [0.7, 0.19, 0.175]] : [[0.56, 0.215, 0.185], [0.72, 0.19, 0.16]];
  L.buis([...rok.map(([y, a, b], i) => ({ m: [0, y, 0], rx: a, rz: b, b0: B.ROK, b1: B.BEKKEN, w: i / rok.length, ao: 0.72 + i * 0.1 })),
    { m: [0, 0.9, 0], rx: 0.166, rz: 0.13, b0: B.BEKKEN }, { m: [0, 1.0, 0], rx: vrouw ? 0.135 : 0.152, rz: 0.108, b0: B.BEKKEN, b1: B.BORST, w: 0.5 }], 12, STOF.DOEK, [1, 1, 1], { sp: 1 });
  L.buis([{ m: [0, 1.0, 0], rx: vrouw ? 0.135 : 0.152, rz: 0.108, b0: B.BEKKEN, b1: B.BORST, w: 0.5 }, { m: [0, 1.14, 0.004], rx: vrouw ? 0.142 : 0.165, rz: 0.115, b0: B.BORST }, { m: [0, 1.28, vrouw ? 0.018 : 0.006], rx: vrouw ? 0.158 : 0.188, rz: vrouw ? 0.13 : 0.122, b0: B.BORST }, { m: [0, 1.4, 0], rx: vrouw ? 0.15 : 0.184, rz: 0.1, b0: B.BORST }, { m: [0, 1.465, -0.004], rx: 0.09, rz: 0.075, b0: B.BORST }, { m: [0, 1.5, 0], rx: 0.052, rz: 0.052, b0: B.BORST }], 12, STOF.DOEK, [1, 1, 1], { sp: 1 });
  L.buis([{ m: [0, 0.985, 0], rx: 0.162, rz: 0.122, b0: B.BEKKEN }, { m: [0, 1.025, 0], rx: 0.158, rz: 0.12, b0: B.BEKKEN }], 12, STOF.WIT, LEER);
  L.doos([0.1, 0.86, 0.06], [0.17, 0.98, 0.14], STOF.WIT, [0.6, 0.42, 0.26], B.BEKKEN);
  if (vrouw) L.buis([{ m: [0, 0.3, 0.02], rx: 0.21, rz: 0.275, b0: B.ROK }, { m: [0, 0.6, 0.02], rx: 0.17, rz: 0.2, b0: B.ROK, b1: B.BEKKEN, w: 0.4 }, { m: [0, 0.99, 0.015], rx: 0.12, rz: 0.112, b0: B.BEKKEN }], 12, STOF.DOEK, [1.04, 0.98, 0.88]); // schort
  for (const [s, bo, on] of [[1, B.ARML, B.ONDERL], [-1, B.ARMR, B.ONDERR]]) {
    const x = (d) => (0.2 + d) * s, r = vrouw ? 0.9 : 1;
    L.buis([{ m: [x(-0.03), 1.455, 0], rx: 0.05, rz: 0.055, b0: B.BORST, b1: bo, w: 0.5 }, { m: [x(0.0), 1.425, 0], rx: 0.066 * r, rz: 0.07 * r, b0: bo }, { m: [x(0.02), 1.3, 0], rx: 0.055 * r, rz: 0.06 * r, b0: bo }, { m: [x(0.035), 1.18, 0], rx: 0.049 * r, rz: 0.053 * r, b0: bo, b1: on, w: 0.25 }, { m: [x(0.04), 1.1, 0], rx: 0.049 * r, rz: 0.052 * r, b0: bo, b1: on, w: 0.75 }, { m: [x(0.045), 1.02, 0], rx: 0.05 * r, rz: 0.053 * r, b0: on }], 7, STOF.DOEK, WAMBUIS === LINNEN ? EIGEN : WAMBUIS, { dicht0: true, sp: WAMBUIS === LINNEN ? 3 : 0 });
    L.buis([{ m: [x(0.045), 1.04, 0], rx: 0.04 * r, rz: 0.043 * r, b0: on }, { m: [x(0.05), 0.9, 0.004], rx: 0.03, rz: 0.034, b0: on }], 7, STOF.WIT, HUID);
    L.bol([x(0.05), 0.845, 0.012], 0.032, 0.055, 0.044, STOF.WIT, HUID, on, { zij: 6, lagen: 5 });
  }
  // Hoofd met gezicht, haar en hoofddeksel.
  const H = B.HOOFD;
  L.buis([{ m: [0, 1.46, 0], rx: 0.05, rz: 0.054, b0: B.BORST }, { m: [0, 1.56, 0.008], rx: 0.047, rz: 0.052, b0: H }], 7, STOF.WIT, HUID);
  L.bol([0, 1.645, 0.018], 0.078, 0.108, 0.094, STOF.WIT, HUID, H, { zij: 10, lagen: 8 });
  L.bol([0, 1.638, 0.114], 0.014, 0.024, 0.02, STOF.WIT, HUID, H, { zij: 5, lagen: 4 });
  for (const s of [-1, 1]) L.bol([0.032 * s, 1.662, 0.1], 0.012, 0.01, 0.01, STOF.WIT, [0.22, 0.16, 0.14], H, { zij: 5, lagen: 3 });
  if (leger) uitrusting(L, soort);
  else if (vrouw) {
    L.bol([0.0, 1.6, 0.045], 0.085, 0.07, 0.05, STOF.WIT, EIGEN, H, { sp: 2, zij: 8, lagen: 4, tot: 0.5 }); L.bol([0, 1.66, -0.012], 0.096, 0.112, 0.106, STOF.DOEK, LINNEN, H, { zij: 10, lagen: 6, tot: 0.66, draai: -0.4 });
    L.buis([{ m: [0, 1.62, -0.05], rx: 0.085, rz: 0.07, b0: H }, { m: [0, 1.5, -0.055], rx: 0.095, rz: 0.07, b0: H, b1: B.BORST, w: 0.4 }, { m: [0, 1.42, -0.06], rx: 0.12, rz: 0.075, b0: B.BORST }], 9, STOF.DOEK, LINNEN);
  } else {
    L.bol([0, 1.66, -0.005], 0.086, 0.106, 0.1, STOF.WIT, EIGEN, H, { sp: 2, zij: 9, lagen: 6, tot: 0.62, draai: -0.45 });
    L.bol([0, 1.575, 0.075], 0.05, 0.045, 0.04, STOF.WIT, EIGEN, H, { sp: 2, zij: 7, lagen: 4 });
    // Strohoed: van bovenaf het herkenningspunt van een dorpeling.
    L.buis([{ m: [0, 1.7, 0.005], rx: 0.19, rz: 0.2, b0: H, ao: 0.8 }, { m: [0, 1.725, 0.005], rx: 0.105, rz: 0.115, b0: H }, { m: [0, 1.8, 0], rx: 0.085, rz: 0.092, b0: H }, { m: [0, 1.835, 0], rx: 0.05, rz: 0.055, b0: H }], 12, STOF.VLECHT, [1.5, 1.42, 1.12], { dicht1: true });
    L.buis([{ m: [0, 1.73, 0.004], rx: 0.107, rz: 0.117, b0: H }, { m: [0, 1.757, 0.003], rx: 0.101, rz: 0.11, b0: H }], 12, STOF.DOEK, [1, 1, 1], { sp: 1 });
  }
  return L.klaar();
}

function uitrusting(L, soort) {
  const B = BOT, H = B.HOOFD;
  if (soort === 'boogschutter') { // kaproen in de spelerskleur, koker op de rug
    L.bol([0, 1.665, -0.012], 0.1, 0.118, 0.112, STOF.DOEK, [1, 1, 1], H, { sp: 1, zij: 10, lagen: 6, tot: 0.64, draai: -0.42 }); L.staaf([0, 1.7, -0.1], [0, 1.55, -0.24], 0.05, 0.012, 6, STOF.DOEK, [1, 1, 1], H, 1);
    L.buis([{ m: [0, 1.4, 0], rx: 0.2, rz: 0.125, b0: B.BORST }, { m: [0, 1.5, 0], rx: 0.115, rz: 0.1, b0: B.BORST }, { m: [0, 1.56, -0.01], rx: 0.085, rz: 0.085, b0: B.BORST, b1: H, w: 0.5 }], 10, STOF.DOEK, [0.92, 0.92, 0.92], { sp: 1 });
    L.staaf([0.1, 1.02, -0.15], [-0.12, 1.48, -0.17], 0.045, 0.055, 7, STOF.WIT, LEER, B.BORST); for (let i = 0; i < 5; i++) L.staaf([-0.11 + (i % 3) * 0.022, 1.46, -0.19 + (i >> 1) * 0.02], [-0.15 + (i % 3) * 0.022, 1.58, -0.19 + (i >> 1) * 0.02], 0.007, 0.016, 4, STOF.WIT, [0.96, 0.94, 0.88], B.BORST);
    for (const s of [1]) L.buis([{ m: [0.25 * s, 1.0, 0], rx: 0.05, rz: 0.053, b0: B.ONDERL }, { m: [0.25 * s, 0.91, 0], rx: 0.038, rz: 0.042, b0: B.ONDERL }], 7, STOF.WIT, LEER); return;
  }
  // Vliegervormig schild in de spelerskleur, voor zwaardvechters en ridders.
  const vlieger = () => { const X = 0.32, vorm = [[0.24, -0.17], [0.31, 0], [0.24, 0.17], [0.02, 0.19], [-0.26, 0.1], [-0.42, 0], [-0.26, -0.1], [0.02, -0.19]].map(([y, z]) => [X, 1.0 + y, 0.03 + z]), n = vorm.length; for (const [t, stof, k, sp] of [[1, STOF.DOEK, [1, 1, 1], 1], [-1, STOF.PLANK, [1, 0.92, 0.82], 0]]) { const c = L.punt([X + (t > 0 ? 0.05 : -0.01), 1.0, 0.03], [t, 0, 0], 0.5, 0.5, stof, k, 1, B.ONDERL, B.ONDERL, 0, sp), q = vorm.map((p) => L.punt(p, V3.norm([t, (p[1] - 1) * 1.1, (p[2] - 0.03) * 1.6]), 0.5 + (p[1] - 1), 0.5 + p[2], stof, k, 0.9, B.ONDERL, B.ONDERL, 0, sp)); for (let i = 0; i < n; i++) L.i.push(c, q[i], q[(i + 1) % n]); } for (let i = 0; i < n; i++) L.staaf(vorm[i], vorm[(i + 1) % n], 0.014, 0.014, 4, STOF.WIT, STAAL, B.ONDERL); L.staaf([X + 0.045, 0.72, 0.03], [X + 0.05, 1.24, 0.03], 0.012, 0.012, 4, STOF.WIT, [0.9, 0.72, 0.3], B.ONDERL); L.staaf([X + 0.045, 1.08, -0.12], [X + 0.045, 1.08, 0.18], 0.012, 0.012, 4, STOF.WIT, [0.9, 0.72, 0.3], B.ONDERL); };
  const coif = (k, sp = 0) => { L.bol([0, 1.662, -0.012], 0.098, 0.12, 0.11, STOF.MALIEN, k, H, { sp, zij: 10, lagen: 6, tot: 0.66, draai: -0.4 }); L.buis([{ m: [0, 1.4, 0], rx: 0.195, rz: 0.122, b0: B.BORST }, { m: [0, 1.5, 0], rx: 0.115, rz: 0.1, b0: B.BORST }, { m: [0, 1.57, -0.01], rx: 0.088, rz: 0.088, b0: B.BORST, b1: H, w: 0.5 }], 10, sp ? STOF.DOEK : STOF.MALIEN, k, { sp }); };
  const borst = (k) => { L.buis([{ m: [0, 1.06, 0.006], rx: 0.166, rz: 0.128, b0: B.BORST }, { m: [0, 1.2, 0.014], rx: 0.186, rz: 0.142, b0: B.BORST }, { m: [0, 1.36, 0.008], rx: 0.19, rz: 0.13, b0: B.BORST }, { m: [0, 1.45, 0], rx: 0.11, rz: 0.09, b0: B.BORST }], 12, STOF.WIT, k); L.staaf([0, 1.08, 0.135], [0, 1.38, 0.142], 0.008, 0.008, 4, STOF.WIT, STAAL, B.BORST); };
  const schouders = () => { for (const [s, b] of [[1, B.ARML], [-1, B.ARMR]]) { L.bol([0.215 * s, 1.425, 0], 0.085, 0.075, 0.092, STOF.WIT, STAAL, b, { zij: 8, lagen: 5 }); L.bol([0.24 * s, 1.14, -0.01], 0.056, 0.06, 0.058, STOF.WIT, STAAL, b, { zij: 7, lagen: 4 }); } };
  const pluim = (y) => { for (let i = 0; i < 5; i++) L.bol([0, y + Math.sin(i * 0.62) * 0.1, -0.02 - i * 0.05], 0.034, 0.05, 0.05, STOF.DOEK, [1, 1, 1], H, { sp: 1, zij: 6, lagen: 4 }); };
  if (soort === 'zwaardvechter') { coif([0.95, 0.96, 1]); L.buis([{ m: [0, 1.665, 0], rx: 0.106, rz: 0.12, b0: H }, { m: [0, 1.75, -0.002], rx: 0.088, rz: 0.1, b0: H }, { m: [0, 1.84, -0.006], rx: 0.03, rz: 0.034, b0: H }, { m: [0, 1.865, -0.006], rx: 0.006, rz: 0.006, b0: H }], 10, STOF.WIT, STAAL); L.doos([-0.012, 1.6, 0.108], [0.012, 1.7, 0.128], STOF.WIT, STAAL, H); vlieger(); return; }
  if (soort === 'keurling' || soort === 'ridder') {
    borst(STAAL); schouders(); L.bol([0, 1.655, 0.004], 0.104, 0.135, 0.124, STOF.WIT, STAAL, H, { zij: 12, lagen: 8 }); L.buis([{ m: [0, 1.5, 0], rx: 0.085, rz: 0.09, b0: H }, { m: [0, 1.58, 0.005], rx: 0.1, rz: 0.115, b0: H }], 10, STOF.WIT, IJZER);
    L.doos([-0.075, 1.668, 0.095], [0.075, 1.684, 0.132], STOF.WIT, [0.1, 0.09, 0.09], H); L.staaf([0, 1.56, 0.12], [0, 1.78, 0.115], 0.012, 0.012, 4, STOF.WIT, soort === 'ridder' ? [0.9, 0.72, 0.3] : IJZER, H); pluim(1.79); if (soort === 'ridder') vlieger(); return;
  }
  const hoed = () => { L.bol([0, 1.67, 0], 0.1, 0.12, 0.114, STOF.WIT, IJZER, H, { zij: 10, lagen: 6, tot: 0.54 }); L.buis([{ m: [0, 1.655, 0.004], rx: 0.185, rz: 0.195, b0: H, ao: 0.8 }, { m: [0, 1.7, 0.002], rx: 0.1, rz: 0.114, b0: H }], 12, STOF.WIT, STAAL); };
  if (soort === 'piekenier') { hoed(); borst(IJZER); L.bol([0, 1.575, 0.07], 0.052, 0.05, 0.042, STOF.WIT, EIGEN, H, { sp: 2, zij: 7, lagen: 4 }); return; }
  if (soort === 'kruisboogschutter') { coif([1, 1, 1], 1); hoed(); L.staaf([-0.2, 0.78, -0.1], [-0.15, 1.02, -0.13], 0.05, 0.06, 7, STOF.WIT, LEER, B.BEKKEN); for (let i = 0; i < 4; i++) L.staaf([-0.17 + i * 0.012, 1.0, -0.14 + (i % 2) * 0.025], [-0.155 + i * 0.012, 1.1, -0.145 + (i % 2) * 0.025], 0.009, 0.014, 4, STOF.WIT, [0.9, 0.86, 0.76], B.BEKKEN); return; }
  const speer = soort === 'speerdrager' || soort === 'ruiter';
  if (speer) { L.bol([0, 1.665, 0], 0.098, 0.125, 0.112, STOF.WIT, IJZER, H, { zij: 10, lagen: 6, tot: 0.54 }); L.buis([{ m: [0, 1.66, 0.004], rx: 0.17, rz: 0.18, b0: H, ao: 0.8 }, { m: [0, 1.69, 0.002], rx: 0.1, rz: 0.114, b0: H }], 12, STOF.WIT, IJZER); L.bol([0, 1.79, 0], 0.016, 0.02, 0.016, STOF.WIT, IJZER, H, { zij: 5, lagen: 3 }); }
  else { L.bol([0, 1.665, -0.006], 0.092, 0.118, 0.106, STOF.WIT, [0.46, 0.33, 0.22], H, { zij: 10, lagen: 6, tot: 0.58, draai: -0.2 }); L.buis([{ m: [0, 1.655, 0], rx: 0.096, rz: 0.108, b0: H }, { m: [0, 1.685, 0], rx: 0.095, rz: 0.107, b0: H }], 10, STOF.WIT, IJZER); L.bol([0, 1.575, 0.07], 0.056, 0.055, 0.045, STOF.WIT, EIGEN, H, { sp: 2, zij: 7, lagen: 4 }); }
  // Schild aan de linkerarm: hout met een spelersvlak, ijzeren rand en knop.
  const r = speer ? 0.27 : 0.24, m = [0.31, 0.98, 0.02], h = speer ? 1.25 : 1, zij = 14, ring = (d, x) => Array.from({ length: zij + 1 }, (_, i) => { const a = i / zij * 6.2832; return [m[0] + x, m[1] + Math.cos(a) * d * h, m[2] + Math.sin(a) * d]; });
  for (const [t, stof, k, sp] of [[1, STOF.DOEK, [1, 1, 1], 1], [-1, STOF.PLANK, [1, 0.92, 0.82], 0]]) { const e = ring(r, 0), c = L.punt([m[0] + (t > 0 ? 0.05 : -0.01), m[1], m[2]], [t, 0, 0], 0.5, 0.5, stof, k, 1, B.ONDERL, B.ONDERL, 0, sp), q = e.map((p) => L.punt(p, V3.norm([t, (p[1] - m[1]) * 1.4, (p[2] - m[2]) * 1.4]), 0.5 + (p[1] - m[1]) * 1.6, 0.5 + (p[2] - m[2]) * 1.6, stof, k, 0.9, B.ONDERL, B.ONDERL, 0, sp)); for (let i = 0; i < zij; i++) L.i.push(c, q[i], q[i + 1]); }
  const e = ring(r, 0.004); for (let i = 0; i < zij; i++) L.staaf(e[i], e[i + 1], 0.014, 0.014, 4, STOF.WIT, IJZER, B.ONDERL); L.bol([m[0] + 0.05, m[1], m[2]], 0.035, 0.06, 0.06, STOF.WIT, IJZER, B.ONDERL, { zij: 8, lagen: 5 });
}

// Gereedschap hangt aan de rechterhand; in rust wijst de steel naar voren (+z).
function gereedschap() {
  const T = BOT.TUIG, h = GEWRICHT[T], P = (x, y, z) => [h[0] + x, h[1] + y, h[2] + z], HT = [1.25, 1.1, 0.95], IJ = [0.56, 0.58, 0.63], maak = (f) => { const L = new Lijf(); f(L); return L.klaar(); };
  return {
    knuppel: maak((L) => { L.staaf(P(0, 0, -0.08), P(0, 0, 0.34), 0.017, 0.026, 7, STOF.BALK, HT, T); L.staaf(P(0, 0, 0.34), P(0, 0, 0.56), 0.036, 0.048, 7, STOF.BALK, HT, T); for (let i = 0; i < 9; i++) { const a = i * 2.4, z = 0.38 + (i % 3) * 0.07; L.staaf(P(Math.cos(a) * 0.04, Math.sin(a) * 0.04, z), P(Math.cos(a) * 0.075, Math.sin(a) * 0.075, z), 0.009, 0.002, 4, STOF.WIT, IJ, T); } }),
    speer: maak((L) => { L.staaf(P(0, 0, -0.75), P(0, 0, 1.0), 0.014, 0.015, 6, STOF.BALK, HT, T); L.staaf(P(0, 0, 0.98), P(0, 0, 1.08), 0.018, 0.036, 4, STOF.WIT, IJ, T); L.staaf(P(0, 0, 1.08), P(0, 0, 1.27), 0.036, 0.002, 4, STOF.WIT, [0.88, 0.9, 0.94], T); }),
    zwaard: maak((L) => { L.staaf(P(0, 0, -0.1), P(0, 0, 0.07), 0.015, 0.015, 6, STOF.WIT, LEER, T); L.bol(P(0, 0, -0.12), 0.024, 0.024, 0.024, STOF.WIT, [0.9, 0.72, 0.3], T, { zij: 6, lagen: 4 }); L.doos(P(-0.014, -0.09, 0.07), P(0.014, 0.09, 0.095), STOF.WIT, [0.9, 0.72, 0.3], T); L.doos(P(-0.006, -0.026, 0.095), P(0.006, 0.026, 0.72), STOF.WIT, [0.9, 0.93, 0.98], T); L.staaf(P(0, 0, 0.72), P(0, 0, 0.82), 0.026, 0.002, 4, STOF.WIT, [0.9, 0.93, 0.98], T); }),
    grootzwaard: maak((L) => { L.staaf(P(0, 0, -0.26), P(0, 0, 0.1), 0.017, 0.017, 6, STOF.WIT, LEER, T); L.bol(P(0, 0, -0.28), 0.03, 0.03, 0.03, STOF.WIT, [0.9, 0.72, 0.3], T, { zij: 6, lagen: 4 }); L.doos(P(-0.016, -0.15, 0.1), P(0.016, 0.15, 0.13), STOF.WIT, [0.9, 0.72, 0.3], T); L.doos(P(-0.008, -0.036, 0.13), P(0.008, 0.036, 1.12), STOF.WIT, [0.9, 0.93, 0.98], T); L.staaf(P(0, 0, 1.12), P(0, 0, 1.25), 0.036, 0.002, 4, STOF.WIT, [0.9, 0.93, 0.98], T); }),
    piek: maak((L) => { L.staaf(P(0, 0, -0.95), P(0, 0, 1.75), 0.016, 0.016, 6, STOF.BALK, HT, T); L.staaf(P(0, 0, 1.72), P(0, 0, 1.84), 0.02, 0.034, 4, STOF.WIT, IJ, T); L.staaf(P(0, 0, 1.84), P(0, 0, 2.12), 0.034, 0.002, 4, STOF.WIT, [0.9, 0.93, 0.98], T); L.staaf(P(0, 0, 1.55), P(0, 0, 1.68), 0.018, 0.05, 6, STOF.DOEK, [1, 1, 1], T, 1); }),
    lans: maak((L) => { L.staaf(P(0, 0, -0.8), P(0, 0, 1.6), 0.024, 0.017, 7, STOF.BALK, [1.4, 1.25, 1.05], T); L.staaf(P(0, 0, 0.1), P(0, 0, 0.2), 0.06, 0.024, 8, STOF.WIT, IJ, T); L.staaf(P(0, 0, 1.6), P(0, 0, 1.86), 0.034, 0.002, 4, STOF.WIT, [0.9, 0.93, 0.98], T); for (const d of [1, -1]) { const q = [P(0.004 * d, 0.0, 1.5), P(0.004 * d, 0.26, 1.42), P(0.004 * d, 0.14, 1.28), P(0.004 * d, 0.24, 1.12), P(0.004 * d, 0, 1.12)].map((p) => L.punt(p, [d, 0, 0], p[2], p[1], STOF.DOEK, [1, 1, 1], 1, T, T, 0, 1)); L.i.push(q[0], q[1], q[2], q[0], q[2], q[4], q[2], q[3], q[4]); } }),
    kruisboog: maak((L) => { L.staaf(P(0, 0.02, -0.22), P(0, 0.03, 0.46), 0.03, 0.022, 6, STOF.BALK, HT, T); for (const s of [-1, 1]) { L.staaf(P(0, 0.04, 0.42), P(0.2 * s, 0.04, 0.38), 0.02, 0.015, 5, STOF.WIT, IJ, T); L.staaf(P(0.2 * s, 0.04, 0.38), P(0.33 * s, 0.04, 0.28), 0.015, 0.009, 5, STOF.WIT, IJ, T); L.staaf(P(0.33 * s, 0.04, 0.28), P(0, 0.05, 0.16), 0.005, 0.005, 3, STOF.WIT, [0.95, 0.92, 0.84], T); } L.staaf(P(0, 0.06, 0.16), P(0, 0.06, 0.5), 0.008, 0.012, 4, STOF.WIT, [0.9, 0.86, 0.76], T); }),
    boog: maak((L) => { const b = BOT.ONDERL, X = 0.252, p = []; for (let i = -6; i <= 6; i++) { const t = i / 6; p.push([X, 0.84 - 0.09 + 0.2 * t * t, 0.62 * t]); } for (let i = 0; i < 12; i++) L.staaf(p[i], p[i + 1], 0.017 - Math.abs(i - 5.5) * 0.0016, 0.017 - Math.abs(i - 4.5) * 0.0016, 5, STOF.BALK, [1.4, 1.1, 0.8], b); L.staaf(p[0], p[12], 0.004, 0.004, 3, STOF.WIT, [0.94, 0.9, 0.8], b); }),
    hak: maak((L) => { L.staaf(P(0, 0, -0.16), P(0, 0, 0.62), 0.016, 0.018, 6, STOF.BALK, HT, T); L.doos(P(-0.014, -0.03, 0.52), P(0.014, 0.04, 0.62), STOF.WIT, IJ, T); L.doos(P(-0.008, -0.17, 0.49), P(0.008, -0.03, 0.66), STOF.WIT, [0.86, 0.88, 0.92], T); }),
    mijn: maak((L) => { L.staaf(P(0, 0, -0.16), P(0, 0, 0.64), 0.017, 0.019, 6, STOF.BALK, HT, T); L.staaf(P(0, 0.0, 0.62), P(0, -0.24, 0.55), 0.026, 0.006, 5, STOF.WIT, IJ, T); L.staaf(P(0, 0.0, 0.62), P(0, 0.22, 0.56), 0.026, 0.008, 5, STOF.WIT, IJ, T); }),
    bouw: maak((L) => { L.staaf(P(0, 0, -0.06), P(0, 0, 0.3), 0.014, 0.015, 6, STOF.BALK, HT, T); L.doos(P(-0.03, -0.075, 0.27), P(0.03, 0.06, 0.34), STOF.WIT, IJ, T); }),
    zaai: maak((L) => { L.staaf(P(0, 0, -0.45), P(0, 0, 0.95), 0.015, 0.017, 6, STOF.BALK, HT, T); L.doos(P(-0.09, -0.15, 0.9), P(0.09, 0.0, 0.925), STOF.WIT, IJ, T); }),
    slacht: maak((L) => { L.staaf(P(0, 0, -0.03), P(0, 0, 0.07), 0.013, 0.013, 6, STOF.BALK, HT, T); L.doos(P(-0.004, -0.03, 0.07), P(0.004, 0.012, 0.26), STOF.WIT, [0.9, 0.92, 0.95], T); }),
    pluk: maak((L) => { const c = P(0.1, -0.12, 0.12); L.buis([{ m: c, rx: 0.1, rz: 0.1, b0: T }, { m: V3.plus(c, [0, 0.13, 0]), rx: 0.14, rz: 0.14, b0: T }], 9, STOF.VLECHT, [1.2, 1.1, 1], { dicht0: true }); L.bol(V3.plus(c, [0, 0.11, 0]), 0.12, 0.05, 0.12, STOF.WIT, [0.86, 0.2, 0.26], T, { zij: 8, lagen: 4 }); }),
  };
}
// Lading op de schouder of rug.
function ladingen() {
  const A = BOT.LAST, h = GEWRICHT[A], P = (x, y, z) => [h[0] + x, h[1] + y, h[2] + z], maak = (f) => { const L = new Lijf(); f(L); return L.klaar(); }, r = maakRng(5);
  const mand = (L, vul) => { L.buis([{ m: P(0, -0.24, -0.1), rx: 0.13, rz: 0.1, b0: A }, { m: P(0, 0.1, -0.12), rx: 0.18, rz: 0.14, b0: A }], 10, STOF.VLECHT, [1.2, 1.1, 1], { dicht0: true }); vul(L); };
  return {
    hout: maak((L) => { for (const [x, y, z] of [[0.02, 0.24, 0.02], [0.1, 0.2, 0.05], [0.06, 0.31, 0.06], [0.13, 0.28, 0.1]]) L.staaf(P(-0.42 + r() * 0.08, y - 0.02, z - x), P(0.5 + r() * 0.08, y + 0.03, z - x), 0.05, 0.046, 7, STOF.SCHORS, [1.25, 1.15, 1.05], A); }),
    voedsel: maak((L) => mand(L, () => { for (let i = 0; i < 9; i++) L.bol(P((r() - 0.5) * 0.24, 0.1 + r() * 0.05, -0.12 + (r() - 0.5) * 0.18), 0.055, 0.05, 0.055, STOF.WIT, i % 3 ? [0.84, 0.2, 0.2] : [0.94, 0.72, 0.36], A, { zij: 6, lagen: 4 }); })),
    vlees: maak((L) => { L.bol(P(0.02, 0.16, -0.02), 0.32, 0.1, 0.13, STOF.WIT, [0.8, 0.36, 0.32], A, { zij: 9, lagen: 6 }); L.staaf(P(-0.28, 0.17, -0.02), P(-0.42, 0.2, -0.02), 0.03, 0.022, 5, STOF.WIT, [0.96, 0.92, 0.84], A); }),
    steen: maak((L) => mand(L, () => { for (let i = 0; i < 6; i++) L.bol(P((r() - 0.5) * 0.24, 0.11 + r() * 0.06, -0.12 + (r() - 0.5) * 0.16), 0.08, 0.065, 0.075, STOF.ROTS, [1.15, 1.13, 1.1], A, { zij: 5, lagen: 3 }); })),
    goud: maak((L) => mand(L, () => { for (let i = 0; i < 6; i++) L.bol(P((r() - 0.5) * 0.24, 0.11 + r() * 0.06, -0.12 + (r() - 0.5) * 0.16), 0.08, 0.065, 0.075, STOF.ERTS, [1.4, 1.3, 1.15], A, { zij: 5, lagen: 3 }); })),
  };
}

// Schaap: 0 romp, 1 nek en kop, 2-5 poten.
export const SCHAAP_GEWRICHT = [[0, 0.5, 0], [0, 0.62, 0.3], [0.12, 0.42, 0.22], [-0.12, 0.42, 0.22], [0.12, 0.42, -0.24], [-0.12, 0.42, -0.24]];
function schaap() {
  const L = new Lijf(), W = [1.12, 1.1, 1.04], Z = [0.24, 0.2, 0.18], r = maakRng(8);
  L.bol([0, 0.56, -0.02], 0.22, 0.2, 0.36, STOF.VACHT, W, 0, { zij: 10, lagen: 8, uv: 1 });
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, t = r() * 0.62 * Math.PI, x = Math.sin(t) * Math.cos(a), z = Math.sin(t) * Math.sin(a); L.bol([x * 0.19, 0.56 + Math.cos(t) * 0.17, z * 0.32 - 0.02], 0.075, 0.062, 0.08, STOF.VACHT, W, 0, { zij: 6, lagen: 4 }); }
  L.bol([0, 0.66, 0.34], 0.1, 0.13, 0.12, STOF.VACHT, W, 1, { zij: 7, lagen: 5 });
  L.bol([0, 0.7, 0.49], 0.062, 0.075, 0.125, STOF.WIT, Z, 1, { zij: 8, lagen: 6, draai: 0.35 }); L.bol([0, 0.77, 0.4], 0.07, 0.05, 0.07, STOF.VACHT, W, 1, { zij: 6, lagen: 4 });
  for (const s of [-1, 1]) L.bol([0.095 * s, 0.74, 0.42], 0.055, 0.018, 0.03, STOF.WIT, Z, 1, { zij: 6, lagen: 3 });
  for (let i = 2; i < 6; i++) { const g = SCHAAP_GEWRICHT[i]; L.buis([{ m: [g[0], 0.46, g[2]], rx: 0.055, rz: 0.06, b0: i, k: W }, { m: [g[0], 0.26, g[2]], rx: 0.032, rz: 0.034, b0: i }, { m: [g[0], 0, g[2]], rx: 0.028, rz: 0.03, b0: i }], 6, STOF.WIT, Z); }
  return L.klaar(0.66);
}
// Molenwieken: één bot dat om de as draait.
function wieken() {
  const L = new Lijf(), H = [1.2, 1.1, 1];
  L.staaf([0, 0, -0.1], [0, 0, 0.12], 0.07, 0.06, 8, STOF.BALK, H, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, u = [Math.cos(a), Math.sin(a), 0], v = [-Math.sin(a), Math.cos(a), 0], P = (r, t, z = 0.06) => V3.plus(V3.plus(V3.maal(u, r), V3.maal(v, t)), [0, 0, z]);
    L.staaf(P(0, 0), P(1.62, 0), 0.034, 0.02, 5, STOF.BALK, H, 0); L.staaf(P(0.34, 0.27, 0.05), P(1.58, 0.27, 0.05), 0.013, 0.013, 4, STOF.BALK, H, 0);
    for (let k = 0; k < 8; k++) L.staaf(P(0.36 + k * 0.172, -0.03), P(0.36 + k * 0.172, 0.28), 0.01, 0.01, 4, STOF.BALK, H, 0);
    const q = [P(0.36, 0.02, 0.075), P(1.56, 0.02, 0.075), P(1.56, 0.265, 0.062), P(0.36, 0.265, 0.062)].map((p, j) => L.punt(p, [0, 0, 1], [0, 1.4, 1.4, 0][j], j > 1 ? 0.4 : 0, STOF.DOEK, [1.06, 1.0, 0.86], 1, 0, 0, 0, 0)); L.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return L.klaar(0.74);
}

function pijl() { const L = new Lijf(); L.staaf([0, 0, -0.3], [0, 0, 0.3], 0.012, 0.012, 4, STOF.BALK, [1.5, 1.3, 1.1], 0); L.staaf([0, 0, 0.3], [0, 0, 0.4], 0.03, 0.002, 4, STOF.WIT, [0.8, 0.82, 0.86], 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; L.staaf([0, 0, -0.3], [Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.26], 0.012, 0.012, 3, STOF.WIT, [0.95, 0.92, 0.86], 0); } return L.klaar(0.8); }

// ---------- Paard ----------
// Botten: 0 romp, 1 nek, 2 hoofd, 3-10 poten (boven, onder), 11 staart.
const PAARD = [[0, 1.1, 0], [0, 1.28, 0.52], [0, 1.74, 0.88], [0.15, 1.0, 0.44], [0.15, 0.56, 0.44], [-0.15, 1.0, 0.44], [-0.15, 0.56, 0.44], [0.16, 1.05, -0.5], [0.16, 0.58, -0.6], [-0.16, 1.05, -0.5], [-0.16, 0.58, -0.6], [0, 1.3, -0.74]];
const PAARDOUDER = [-1, 0, 1, 0, 3, 0, 5, 0, 7, 0, 9, 0];
function paard(vacht, maan, kleed) {
  const L = new Lijf(), Z = STOF.WIT;
  L.bol([0, 1.12, -0.02], 0.255, 0.27, 0.6, Z, vacht, 0, { zij: 12, lagen: 9 }); L.bol([0, 1.16, 0.42], 0.23, 0.28, 0.28, Z, vacht, 0, { zij: 10, lagen: 7 }); L.bol([0, 1.19, -0.5], 0.25, 0.27, 0.3, Z, vacht, 0, { zij: 10, lagen: 7 });
  L.buis([{ m: [0, 1.12, 0.46], rx: 0.19, rz: 0.26, b0: 0, b1: 1, w: 0.4 }, { m: [0, 1.4, 0.64], rx: 0.135, rz: 0.21, b0: 1 }, { m: [0, 1.62, 0.79], rx: 0.1, rz: 0.15, b0: 1 }, { m: [0, 1.8, 0.88], rx: 0.085, rz: 0.12, b0: 1, b1: 2, w: 0.6 }], 9, Z, vacht, { dicht1: true });
  L.bol([0, 1.77, 0.94], 0.1, 0.12, 0.15, Z, vacht, 2, { zij: 9, lagen: 6, draai: 0.5 }); L.bol([0, 1.6, 1.12], 0.072, 0.09, 0.2, Z, vacht, 2, { zij: 9, lagen: 6, draai: 0.72 }); L.bol([0, 1.485, 1.235], 0.062, 0.07, 0.075, Z, vacht.map((q) => q * 0.62), 2, { zij: 8, lagen: 5, draai: 0.6 });
  for (const s of [-1, 1]) { L.staaf([0.05 * s, 1.86, 0.88], [0.07 * s, 2.0, 0.87], 0.034, 0.004, 5, Z, vacht, 2); L.bol([0.085 * s, 1.72, 1.02], 0.014, 0.018, 0.018, Z, [0.1, 0.08, 0.07], 2, { zij: 5, lagen: 3 }); }
  for (let i = 0; i < 8; i++) { const t = i / 7; L.bol([0, 1.44 + t * 0.44, 0.48 + t * 0.32], 0.035, 0.11, 0.085, Z, maan, t > 0.85 ? 2 : 1, { zij: 6, lagen: 4, draai: -0.5 }); }
  for (const [b, x, z, v] of [[3, 0.15, 0.44, 1], [5, -0.15, 0.44, 1], [7, 0.16, -0.5, 0], [9, -0.16, -0.5, 0]]) {
    const zk = v ? z : z - 0.1; L.buis([{ m: [x, 1.14, z], rx: v ? 0.105 : 0.13, rz: v ? 0.13 : 0.2, b0: 0, b1: b, w: 0.6 }, { m: [x, 0.92, v ? z : z - 0.02], rx: v ? 0.085 : 0.1, rz: v ? 0.1 : 0.145, b0: b }, { m: [x, 0.6, zk], rx: 0.056, rz: 0.066, b0: b, b1: b + 1, w: 0.4 }, { m: [x, 0.5, zk], rx: 0.05, rz: 0.058, b0: b + 1 }, { m: [x, 0.3, zk + 0.01], rx: 0.038, rz: 0.042, b0: b + 1 }, { m: [x, 0.13, zk + 0.02], rx: 0.044, rz: 0.05, b0: b + 1 }], 7, Z, vacht);
    L.buis([{ m: [x, 0.12, zk + 0.03], rx: 0.05, rz: 0.058, b0: b + 1 }, { m: [x, 0, zk + 0.045], rx: 0.066, rz: 0.075, b0: b + 1 }], 7, Z, [0.2, 0.17, 0.15], { dicht1: true });
  }
  L.buis([{ m: [0, 1.32, -0.76], rx: 0.05, rz: 0.05, b0: 11 }, { m: [0, 1.1, -0.9], rx: 0.075, rz: 0.075, b0: 11 }, { m: [0, 0.78, -0.94], rx: 0.07, rz: 0.075, b0: 11 }, { m: [0, 0.55, -0.92], rx: 0.02, rz: 0.03, b0: 11 }], 7, Z, maan);
  if (kleed) { // dekkleed in de spelerskleur, met goudgele zoom
    const lap = (y0, y1, a, b, k, sp) => L.buis([{ m: [0, y1, -0.03], rx: a, rz: b, b0: 0 }, { m: [0, (y0 + y1) / 2, -0.03], rx: a * 1.06, rz: b * 1.03, b0: 0 }, { m: [0, y0, -0.03], rx: a * 1.12, rz: b * 1.05, b0: 0, ao: 0.8 }], 18, STOF.DOEK, k, { sp });
    lap(0.62, 1.28, 0.3, 0.76, [1, 1, 1], 1); lap(0.57, 0.64, 0.34, 0.8, [1, 0.8, 0.34], 0); L.bol([0, 1.2, -0.03], 0.3, 0.23, 0.76, STOF.DOEK, [1, 1, 1], 0, { sp: 1, zij: 16, lagen: 5, tot: 0.5 });
    L.buis([{ m: [0, 1.24, 0.56], rx: 0.2, rz: 0.27, b0: 0, b1: 1, w: 0.5 }, { m: [0, 1.44, 0.66], rx: 0.15, rz: 0.225, b0: 1 }, { m: [0, 1.66, 0.8], rx: 0.114, rz: 0.165, b0: 1 }], 10, STOF.DOEK, [1, 1, 1], { sp: 1 }); L.bol([0, 1.7, 1.06], 0.085, 0.06, 0.19, Z, STAAL, 2, { zij: 8, lagen: 5, draai: 0.72, tot: 0.6 });
  } else { L.bol([0, 1.24, -0.06], 0.275, 0.18, 0.33, STOF.DOEK, [1, 1, 1], 0, { sp: 1, zij: 12, lagen: 5, tot: 0.6 }); }
  L.bol([0, 1.4, -0.06], 0.16, 0.075, 0.24, Z, LEER, 0, { zij: 9, lagen: 5 }); L.bol([0, 1.47, -0.28], 0.15, 0.1, 0.05, Z, LEER, 0, { zij: 8, lagen: 4 }); L.staaf([0, 1.44, 0.14], [0, 1.54, 0.17], 0.04, 0.03, 6, Z, LEER, 0);
  for (const s of [-1, 1]) { L.staaf([0.24 * s, 1.3, -0.02], [0.3 * s, 0.86, 0.04], 0.012, 0.012, 4, Z, LEER, 0); L.staaf([0.085 * s, 1.6, 1.06], [0.13 * s, 1.52, 0.3], 0.009, 0.009, 4, Z, LEER, 1); }
  return L.klaar();
}

// ---------- Klein leven ----------
export const HERTMAAT = MAAT * 0.72;
function hert() { // zelfde botten als het paard, slanker, met gewei
  const L = new Lijf(), Z = STOF.WIT, V = [0.58, 0.37, 0.23], B = [0.8, 0.66, 0.5], D = [0.34, 0.22, 0.15];
  L.bol([0, 1.12, -0.02], 0.19, 0.2, 0.56, Z, V, 0, { zij: 10, lagen: 8 }); L.bol([0, 1.14, 0.4], 0.17, 0.22, 0.24, Z, V, 0, { zij: 9, lagen: 6 }); L.bol([0, 1.16, -0.48], 0.19, 0.21, 0.24, Z, V, 0, { zij: 9, lagen: 6 }); L.bol([0, 1.0, -0.05], 0.15, 0.12, 0.46, Z, B, 0, { zij: 8, lagen: 5 }); L.bol([0, 1.17, -0.66], 0.11, 0.13, 0.08, Z, [0.95, 0.9, 0.8], 0, { zij: 7, lagen: 5 });
  L.buis([{ m: [0, 1.14, 0.48], rx: 0.12, rz: 0.17, b0: 0, b1: 1, w: 0.4 }, { m: [0, 1.42, 0.64], rx: 0.08, rz: 0.12, b0: 1 }, { m: [0, 1.7, 0.82], rx: 0.06, rz: 0.08, b0: 1, b1: 2, w: 0.5 }], 8, Z, V); L.bol([0, 1.78, 0.93], 0.075, 0.09, 0.12, Z, V, 2, { zij: 8, lagen: 5, draai: 0.5 }); L.bol([0, 1.68, 1.06], 0.05, 0.058, 0.13, Z, V, 2, { zij: 8, lagen: 5, draai: 0.6 }); L.bol([0, 1.61, 1.15], 0.034, 0.036, 0.04, Z, [0.1, 0.08, 0.07], 2, { zij: 6, lagen: 4 });
  for (const s of [-1, 1]) { L.bol([0.12 * s, 1.86, 0.86], 0.075, 0.035, 0.03, Z, V, 2, { zij: 6, lagen: 4 }); const P = [[0.045, 1.86, 0.9], [0.16, 2.08, 0.84], [0.3, 2.3, 0.86], [0.31, 2.52, 0.98]]; for (let i = 0; i < 3; i++) L.staaf([P[i][0] * s, P[i][1], P[i][2]], [P[i + 1][0] * s, P[i + 1][1], P[i + 1][2]], 0.026 - i * 0.005, 0.021 - i * 0.006, 5, Z, B, 2); L.staaf([0.16 * s, 2.08, 0.84], [0.14 * s, 2.24, 1.04], 0.018, 0.005, 4, Z, B, 2); L.staaf([0.3 * s, 2.3, 0.86], [0.42 * s, 2.46, 0.8], 0.015, 0.004, 4, Z, B, 2); }
  for (const [b, x, z, v] of [[3, 0.11, 0.44, 1], [5, -0.11, 0.44, 1], [7, 0.12, -0.5, 0], [9, -0.12, -0.5, 0]]) { const zk = v ? z : z - 0.1; L.buis([{ m: [x, 1.12, z], rx: v ? 0.07 : 0.09, rz: v ? 0.09 : 0.15, b0: 0, b1: b, w: 0.6 }, { m: [x, 0.86, v ? z : z - 0.03], rx: 0.05, rz: v ? 0.055 : 0.085, b0: b }, { m: [x, 0.58, zk], rx: 0.034, rz: 0.038, b0: b, b1: b + 1, w: 0.5 }, { m: [x, 0.3, zk + 0.01], rx: 0.024, rz: 0.028, b0: b + 1 }, { m: [x, 0.05, zk + 0.02], rx: 0.026, rz: 0.03, b0: b + 1, k: D }, { m: [x, 0, zk + 0.035], rx: 0.034, rz: 0.045, b0: b + 1, k: D }], 6, Z, V); }
  L.bol([0, 1.24, -0.74], 0.035, 0.08, 0.035, Z, [0.95, 0.9, 0.8], 11, { zij: 5, lagen: 4 }); return L.klaar(HERTMAAT);
}
// Kip en eend: 0 romp, 1 kop, 2 en 3 poten. Vogel: 0 romp, 1 en 2 vleugels.
export const KIPGEW = [[0, 0.2, 0], [0, 0.3, 0.1], [0.04, 0.16, 0], [-0.04, 0.16, 0]];
function kip(k, eend) { const L = new Lijf(), Z = STOF.WIT, G = eend ? [0.16, 0.42, 0.24] : k; L.bol([0, 0.24, 0], 0.1, 0.1, 0.16, Z, k, 0, { zij: 9, lagen: 6 }); L.bol([0, 0.32, -0.14], 0.05, eend ? 0.04 : 0.1, 0.07, Z, eend ? k : [k[0] * 0.6, k[1] * 0.55, k[2] * 0.5], 0, { zij: 7, lagen: 5, draai: 0.4 }); for (const s of [-1, 1]) L.bol([0.085 * s, 0.25, -0.02], 0.03, 0.065, 0.11, Z, k.map((q) => q * 0.8), 0, { zij: 6, lagen: 4 }); L.buis([{ m: [0, 0.28, 0.1], rx: 0.05, rz: 0.055, b0: 0, b1: 1, w: 0.5 }, { m: [0, 0.4, 0.15], rx: 0.035, rz: 0.038, b0: 1 }], 7, Z, G); L.bol([0, 0.44, 0.165], 0.045, 0.048, 0.055, Z, G, 1, { zij: 7, lagen: 5 }); L.staaf([0, 0.435, 0.21], [0, 0.42, eend ? 0.3 : 0.26], 0.02, eend ? 0.018 : 0.003, 5, Z, [0.95, 0.66, 0.2], 1); if (!eend) { L.bol([0, 0.5, 0.16], 0.01, 0.034, 0.045, Z, [0.86, 0.12, 0.1], 1, { zij: 5, lagen: 4 }); L.bol([0, 0.395, 0.2], 0.012, 0.026, 0.014, Z, [0.86, 0.12, 0.1], 1, { zij: 5, lagen: 3 }); } for (const [b, s] of [[2, 1], [3, -1]]) { L.staaf([0.04 * s, 0.16, 0], [0.04 * s, 0.01, 0.01], 0.012, 0.01, 4, Z, [0.95, 0.66, 0.2], b); L.staaf([0.04 * s, 0.01, -0.01], [0.04 * s, 0.005, 0.06], 0.014, 0.004, 4, Z, [0.95, 0.66, 0.2], b); } return L.klaar(0.72); }
function vogel() { const L = new Lijf(), Z = STOF.WIT, k = [0.2, 0.19, 0.22]; L.bol([0, 0, 0], 0.05, 0.045, 0.17, Z, k, 0, { zij: 7, lagen: 5 }); L.bol([0, 0.02, 0.17], 0.035, 0.035, 0.05, Z, k, 0, { zij: 6, lagen: 4 }); for (const [b, s] of [[1, 1], [2, -1]]) for (const t of [1, -1]) { const q = [[0.03 * s, 0.01, 0.08], [0.34 * s, 0.01, 0.05], [0.46 * s, 0.01, -0.06], [0.03 * s, 0.01, -0.08]].map((p) => L.punt(p, [0, t, 0], 0, 0, Z, k, 1, b, b, 0, 0)); L.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } return L.klaar(1); }

// ---------- Belegeringswapens ----------
// Botten: 0 onderstel, 1 en 2 assen, 3 het deel dat beweegt.
export const BELEGAS = { stormram: [[0, 0, 0], [0, 0.3, 0.85], [0, 0.3, -0.85], [0, 1.75, 0]], blijde: [[0, 0, 0], [0, 0.34, 0.8], [0, 0.34, -0.8], [0, 2.3, 0]], bombarde: [[0, 0, 0], [0, 0.48, 0.1], [0, 0.48, 0.1], [0, 0.78, 0.1]] };
function radpaar(L, bot, r, x, z) { for (const s of [-1, 1]) { const m = (a, d, u = 0) => [s * (x + u), r + Math.cos(a) * d, z + Math.sin(a) * d], n = 14; for (let i = 0; i < n; i++) L.staaf(m(i / n * 6.2832, r - 0.03), m((i + 1) / n * 6.2832, r - 0.03), 0.045, 0.045, 5, STOF.BALK, [1.15, 1, 0.9], bot); for (let i = 0; i < 4; i++) L.staaf(m(i * 0.7854, r - 0.05), m(i * 0.7854 + 3.1416, r - 0.05), 0.024, 0.024, 4, STOF.BALK, [1.15, 1, 0.9], bot); L.staaf(m(0, 0, -0.09), m(0, 0, 0.1), 0.06, 0.05, 7, STOF.WIT, IJZER, bot); } L.staaf([-x, r, z], [x, r, z], 0.04, 0.04, 6, STOF.BALK, [1, 0.9, 0.8], bot); }
function vlakje(L, p, stof, k, sp = 0, bot = 0) { const n = V3.norm(V3.kruis(V3.min(p[1], p[0]), V3.min(p[3], p[0]))), l = Math.hypot(...V3.min(p[1], p[0])), h = Math.hypot(...V3.min(p[3], p[0])), q = p.map((v, i) => L.punt(v, n, [0, l, l, 0][i] * 1.1, [0, 0, h, h][i] * 1.1, stof, k, 1, bot, bot, 0, sp)); L.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
function stormram() {
  const L = new Lijf(), H = [1.15, 1.02, 0.9], b = STOF.BALK; radpaar(L, 1, 0.3, 0.62, 0.85); radpaar(L, 2, 0.3, 0.62, -0.85);
  for (const s of [-1, 1]) { L.staaf([0.52 * s, 0.42, -1.35], [0.52 * s, 0.42, 1.35], 0.075, 0.075, 6, b, H, 0); for (const z of [-1.2, 0, 1.2]) { L.staaf([0.52 * s, 0.4, z], [0.5 * s, 1.35, z], 0.055, 0.055, 6, b, H, 0); L.staaf([0.64 * s, 1.24, z], [0, 1.95, z], 0.05, 0.05, 6, b, H, 0); } L.staaf([0.52 * s, 1.35, -1.4], [0.52 * s, 1.35, 1.4], 0.05, 0.05, 6, b, H, 0);
    const p = [[0.78 * s, 1.14, 1.5], [0.78 * s, 1.14, -1.5], [0, 2.02, -1.5], [0, 2.02, 1.5]]; vlakje(L, s > 0 ? p : [p[1], p[0], p[3], p[2]], STOF.PLANK, [0.95, 0.84, 0.72]); vlakje(L, (s > 0 ? [[0.6, 1.37, 0.95], [0.6, 1.37, -0.95], [0.14, 1.89, -0.95], [0.14, 1.89, 0.95]] : [[-0.6, 1.37, -0.95], [-0.6, 1.37, 0.95], [-0.14, 1.89, 0.95], [-0.14, 1.89, -0.95]]), STOF.DOEK, [1, 1, 1], 1); }
  L.staaf([0, 2.02, -1.55], [0, 2.02, 1.55], 0.06, 0.06, 6, b, H, 0);
  L.staaf([0, 0.85, -1.3], [0, 0.85, 1.55], 0.15, 0.15, 9, STOF.SCHORS, [1.35, 1.2, 1.05], 3); L.staaf([0, 0.85, 1.5], [0, 0.85, 1.72], 0.18, 0.17, 9, STOF.WIT, IJZER, 3); L.staaf([0, 0.85, 1.72], [0, 0.85, 1.95], 0.17, 0.05, 9, STOF.WIT, STAAL, 3); for (const z of [-0.8, 0.8]) for (const s of [-1, 1]) L.staaf([0.12 * s, 0.9, z], [0.03 * s, 1.9, z], 0.012, 0.012, 4, STOF.VLECHT, [1.3, 1.2, 1], 3); return L.klaar(MAAT * BELEGMAAT);
}
function blijde() {
  const L = new Lijf(), H = [1.2, 1.06, 0.92], b = STOF.BALK; radpaar(L, 1, 0.34, 0.72, 0.8); radpaar(L, 2, 0.34, 0.72, -0.8);
  for (const s of [-1, 1]) { L.staaf([0.55 * s, 0.45, -1.7], [0.55 * s, 0.45, 1.25], 0.08, 0.08, 6, b, H, 0); L.staaf([0.55 * s, 0.45, -0.95], [0.4 * s, 2.35, 0], 0.065, 0.055, 6, b, H, 0); L.staaf([0.55 * s, 0.45, 0.95], [0.4 * s, 2.35, 0], 0.065, 0.055, 6, b, H, 0); L.staaf([0.55 * s, 0.45, 0], [0.4 * s, 2.35, 0], 0.05, 0.05, 6, b, H, 0); L.staaf([0.52 * s, 1.1, -0.65], [0.52 * s, 1.1, 0.65], 0.04, 0.04, 5, b, H, 0); }
  for (const z of [-1.6, -0.5, 0.5, 1.15]) L.staaf([-0.6, 0.45, z], [0.6, 0.45, z], 0.06, 0.06, 6, b, H, 0); L.staaf([-0.52, 2.3, 0], [0.52, 2.3, 0], 0.06, 0.06, 7, STOF.WIT, IJZER, 0); vlakje(L, [[0.58, 0.75, 0.55], [0.58, 0.75, -0.55], [0.5, 1.5, -0.3], [0.5, 1.5, 0.3]], STOF.DOEK, [1, 1, 1], 1); vlakje(L, [[-0.58, 0.75, -0.55], [-0.58, 0.75, 0.55], [-0.5, 1.5, 0.3], [-0.5, 1.5, -0.3]], STOF.DOEK, [1, 1, 1], 1);
  // Arm in rust: lang eind schuin naar achter omlaag, tegenwicht hangt voor
  L.staaf([0, 2.62, 0.55], [0, 1.0, -2.2], 0.1, 0.05, 7, b, [1.35, 1.18, 1], 3); L.doos([-0.28, 1.85, 0.32], [0.28, 2.4, 0.86], STOF.PLANK, [1, 0.88, 0.76], 3); for (const y of [1.93, 2.27]) L.doos([-0.29, y, 0.31], [0.29, y + 0.05, 0.87], STOF.WIT, IJZER, 3); L.staaf([-0.2, 2.6, 0.55], [0.2, 2.6, 0.55], 0.04, 0.04, 6, STOF.WIT, IJZER, 3); for (const s of [-1, 1]) { L.staaf([0, 1.0, -2.2], [0.1 * s, 0.62, -1.35], 0.013, 0.013, 4, STOF.VLECHT, [1.3, 1.2, 1], 3); } L.bol([0, 0.62, -1.3], 0.17, 0.16, 0.17, STOF.ROTS, [1.3, 1.25, 1.15], 3, { zij: 7, lagen: 5 }); return L.klaar(MAAT * BELEGMAAT);
}
function bombarde() {
  const L = new Lijf(), H = [1.15, 1, 0.88], G = [0.62, 0.46, 0.26]; radpaar(L, 1, 0.48, 0.5, 0.1); for (const s of [-1, 1]) { L.staaf([0.26 * s, 0.62, 0.55], [0.2 * s, 0.12, -1.4], 0.085, 0.07, 6, STOF.BALK, H, 0); L.doos([0.2 * s - 0.05, 0.5, -0.25], [0.2 * s + 0.05, 0.85, 0.35], STOF.PLANK, H, 0); } for (const z of [0.4, -0.5, -1.2]) L.staaf([-0.26, 0.34 + z * 0.22, z], [0.26, 0.34 + z * 0.22, z], 0.045, 0.045, 5, STOF.BALK, H, 0);
  L.staaf([0, 0.76, -0.6], [0, 0.86, 0.35], 0.17, 0.17, 12, STOF.WIT, G, 3); L.staaf([0, 0.86, 0.35], [0, 0.96, 1.25], 0.2, 0.22, 12, STOF.WIT, G, 3); for (const [z, y, r] of [[-0.58, 0.762, 0.2], [-0.1, 0.81, 0.2], [0.35, 0.86, 0.235], [0.8, 0.91, 0.24], [1.22, 0.957, 0.255]]) L.staaf([0, y, z - 0.035], [0, y + 0.004, z + 0.035], r, r, 12, STOF.WIT, [0.8, 0.62, 0.32], 3); L.staaf([0, 0.962, 1.25], [0, 0.963, 1.262], 0.15, 0.15, 10, STOF.WIT, [0.08, 0.07, 0.07], 3); L.bol([0, 0.75, -0.68], 0.07, 0.07, 0.08, STOF.WIT, [0.8, 0.62, 0.32], 3, { zij: 7, lagen: 5 });
  for (const s of [-1, 1]) vlakje(L, s > 0 ? [[0.262, 0.52, 0.32], [0.262, 0.52, -0.22], [0.262, 0.84, -0.22], [0.262, 0.84, 0.32]] : [[-0.262, 0.52, -0.22], [-0.262, 0.52, 0.32], [-0.262, 0.84, 0.32], [-0.262, 0.84, -0.22]], STOF.DOEK, [1, 1, 1], 1); for (const [x, z, y] of [[-0.12, -1.0, 0.36], [0.12, -1.0, 0.36], [0, -0.82, 0.42]]) L.bol([x, y, z], 0.1, 0.1, 0.1, STOF.WIT, [0.3, 0.3, 0.34], 0, { zij: 8, lagen: 6 }); return L.klaar(MAAT * BELEGMAAT);
}
function kogel(stof, k) { const L = new Lijf(); L.bol([0, 0, 0], 0.18, 0.18, 0.18, stof, k, 0, { zij: 8, lagen: 6 }); return L.klaar(); }

export function figuurModellen() { return { ...Object.fromEntries(['zwaardvechter', 'keurling', 'piekenier', 'kruisboogschutter', 'ruiter', 'ridder'].map((k) => [k, mens(k)])), hert: hert(), kip: kip([0.92, 0.86, 0.74]), kipbruin: kip([0.6, 0.34, 0.18]), eend: kip([0.62, 0.56, 0.5], true), vogel: vogel(), paard: paard([0.62, 0.42, 0.28], [0.24, 0.17, 0.13], false), strijdros: paard([0.5, 0.48, 0.47], [0.86, 0.84, 0.8], true), stormram: stormram(), blijde: blijde(), bombarde: bombarde(), steenkogel: kogel(STOF.ROTS, [1.3, 1.25, 1.15]), kogel: kogel(STOF.WIT, [0.26, 0.26, 0.3]),
  man: mens('man'), vrouw: mens('vrouw'), knuppelaar: mens('knuppelaar'), speerdrager: mens('speerdrager'), boogschutter: mens('boogschutter'), pijl: pijl(), schaap: schaap(), wieken: wieken(), tuig: gereedschap(), last: ladingen() }; }

// ---------- Houdingen ----------
// Een matrix is 12 getallen: drie rijen van vier (draaiing + verschuiving).
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function keer(a, b, o) { for (let r = 0; r < 3; r++) { const x = a[r * 4], y = a[r * 4 + 1], z = a[r * 4 + 2]; for (let c = 0; c < 4; c++) o[r * 4 + c] = x * b[c] + y * b[4 + c] + z * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); } return o; }
const D = new Array(12);
function omGewricht(j, x, y, z, dx = 0, dy = 0, dz = 0, m = MAAT) { // draait x, dan z, dan y om een gewricht
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  D[0] = c * e + d * b * f; D[1] = -c * f + d * b * e; D[2] = d * a; D[4] = a * f; D[5] = a * e; D[6] = -b; D[8] = -d * e + c * b * f; D[9] = d * f + c * b * e; D[10] = c * a;
  const p = j[0] * m, q = j[1] * m, r = j[2] * m;
  D[3] = p - (D[0] * p + D[1] * q + D[2] * r) + dx * m; D[7] = q - (D[4] * p + D[5] * q + D[6] * r) + dy * m; D[11] = r - (D[8] * p + D[9] * q + D[10] * r) + dz * m; return D;
}
const uit = Array.from({ length: BOTTEN }, () => new Float64Array(12)), H = new Float64Array(BOTTEN * 3);
const sm = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const zet = (b, x, y = 0, z = 0) => { H[b * 3] = x; H[b * 3 + 1] = y; H[b * 3 + 2] = z; };

// doe: stil, loop, hak, mijn, bouw, zaai, pluk, slacht. t = seconden, last = draagt iets.
// Bij slag, steek en schiet is t de fase van 0 tot 1; op 0,5 valt de klap. wapen: hoe een soldaat zijn wapen draagt.
// zit: hoogte van het zadel in meters; dan zitten de benen om een paard.
export function mensHouding(doe, t, last, vrouw, wapen, zit = 0) {
  if (zit && doe === 'loop') doe = 'stil';
  H.fill(0); let op = 0, vooruit = 0; const B = BOT;
  if (doe === 'loop') {
    const f = t * 8.6, s = Math.sin(f), c = Math.cos(f), A = vrouw ? 0.27 : 0.52;
    zet(B.DIJL, -s * A - 0.05); zet(B.DIJR, s * A - 0.05); zet(B.SCHEENL, 0.12 + Math.max(0, c) * A * 1.6); zet(B.SCHEENR, 0.12 + Math.max(0, -c) * A * 1.6);
    zet(B.ARML, s * 0.42, 0, 0.09); zet(B.ARMR, -s * 0.42, 0, -0.09); zet(B.ONDERL, -0.35 - Math.max(0, -s) * 0.3); zet(B.ONDERR, -0.35 - Math.max(0, s) * 0.3);
    zet(B.BEKKEN, 0.03, s * 0.08, c * 0.025); zet(B.BORST, 0.07 + (last ? 0.13 : 0), -s * 0.15); zet(B.HOOFD, -0.05); op = Math.abs(c) * 0.028 - 0.02; zet(B.ROK, 0, 0, 0);
    if (last) { zet(B.ARMR, -2.05, 0.2, -0.35); zet(B.ONDERR, -1.35); }
  } else if (doe === 'hak' || doe === 'mijn') {
    const p = (t * (doe === 'hak' ? 0.92 : 0.78)) % 1, h = sm(0, 0.52, p) - sm(0.58, 0.72, p), klap = sm(0.58, 0.72, p) * (1 - sm(0.76, 1, p));
    const mij = doe === 'mijn', tw = mij ? 0.15 : 0.75;
    zet(B.BORST, 0.18 - h * 0.34 + klap * 0.36, (h * tw - klap * tw * 0.6)); zet(B.BEKKEN, 0.05, h * 0.18 - klap * 0.12);
    zet(B.ARMR, -0.95 - h * (mij ? 1.65 : 1.15) + klap * 0.2, 0.25, 0.1); zet(B.ONDERR, -0.55 - h * 0.7 + klap * 0.4); zet(B.ARML, -1.05 - h * (mij ? 1.55 : 1.0) + klap * 0.2, -0.55, -0.1); zet(B.ONDERL, -0.6 - h * 0.6 + klap * 0.35);
    zet(B.TUIG, 1.05 - h * 1.35 + klap * 0.15, 0, mij ? 0 : -0.9 * (1 - h)); zet(B.HOOFD, 0.1 + h * 0.15);
    zet(B.DIJL, -0.42, 0.1, 0.12); zet(B.SCHEENL, 0.42); zet(B.DIJR, 0.24, 0, -0.1); zet(B.SCHEENR, 0.2); op = -0.05 - klap * 0.03;
  } else if (doe === 'slag') {
    const h = sm(0, 0.34, t) - sm(0.38, 0.5, t), k = sm(0.38, 0.5, t) * (1 - sm(0.55, 0.95, t));
    zet(B.BORST, 0.1 - h * 0.18 + k * 0.3, -0.25 - h * 0.45 + k * 0.7); zet(B.BEKKEN, 0.04, k * 0.15); zet(B.ARMR, -0.9 - h * 1.7 + k * 0.1, 0.1, -0.15); zet(B.ONDERR, -0.9 - h * 0.6 + k * 0.75); zet(B.TUIG, 0.35 - h * 0.7 + k * 0.6);
    zet(B.ARML, -0.75 - h * 0.25, -0.55, 0.05); zet(B.ONDERL, -1.15); zet(B.DIJL, -0.5 - k * 0.12, 0, 0.08); zet(B.SCHEENL, 0.5); zet(B.DIJR, 0.32, 0, -0.08); zet(B.SCHEENR, 0.2); op = -0.06 - k * 0.03; vooruit = k * 0.08;
  } else if (doe === 'steek') {
    const h = sm(0, 0.36, t), k = sm(0.4, 0.5, t) * (1 - sm(0.58, 0.95, t)), g = h * (1 - k);
    zet(B.BORST, 0.16 + k * 0.14, -0.45 + k * 0.5 - g * 0.12); zet(B.ARMR, -0.25 + g * 0.55 - k * 0.95, 0.15, -0.2); zet(B.ONDERR, -1.35 - g * 0.35 + k * 0.85); zet(B.TUIG, 1.45 - g * 0.15 - k * 0.02 + 0); zet(B.ARML, -0.7, -0.4, 0.05); zet(B.ONDERL, -1.1);
    zet(B.DIJL, -0.5 - k * 0.2, 0, 0.07); zet(B.SCHEENL, 0.5 + k * 0.1); zet(B.DIJR, 0.34 + k * 0.1, 0, -0.07); zet(B.SCHEENR, 0.18); op = -0.06 - k * 0.04; vooruit = k * 0.14;
  } else if (doe === 'schiet') {
    const s = sm(0.0, 0.42, t) * (1 - sm(0.49, 0.53, t)), y = -1.05;
    zet(B.BEKKEN, 0, y * 0.45); zet(B.BORST, 0, y * 0.55); zet(B.HOOFD, 0, -y * 0.92); zet(B.ARML, -1.52, -y, 0); zet(B.ONDERL, -0.03); zet(B.ARMR, 0, 0.35 - s * 0.55, -1.2); zet(B.ONDERR, -1.75 - s * 0.55); zet(B.DIJL, -0.14, 0.3, 0.12); zet(B.SCHEENL, 0.08); zet(B.DIJR, 0.1, 0, -0.14); zet(B.SCHEENR, 0.1); op = -0.015;
  } else if (doe === 'kruis') { // kruisboog: richten, schieten, spannen
    const r = sm(0.05, 0.4, t) * (1 - sm(0.55, 0.72, t)), k = sm(0.5, 0.53, t) * (1 - sm(0.53, 0.62, t)), s = 1 - r;
    zet(B.BORST, 0.04 + s * 0.34 - k * 0.1, 0.12); zet(B.HOOFD, 0.02 + s * 0.2, -0.08); zet(B.ARMR, -1.05 + s * 0.45, 0.25, 0.05); zet(B.ONDERR, -0.75 + s * 0.1); zet(B.TUIG, 1.72 - r * 0.02 - s * 0.55 - k * 0.12); zet(B.ARML, -1.35 + s * 0.4, -0.45, 0); zet(B.ONDERL, -0.35 - s * 0.35);
    zet(B.DIJL, -0.3, 0.1, 0.08); zet(B.SCHEENL, 0.3); zet(B.DIJR, 0.22, 0, -0.09); zet(B.SCHEENR, 0.16); op = -0.03;
  } else if (doe === 'dood') { // valt achterover en blijft liggen
    const q = sm(0, 1, t), z = Math.sin(q * 3.14); zet(B.BEKKEN, -1.5 * q, 0.25 * q); zet(B.BORST, 0.25 * z - 0.05 * q); zet(B.HOOFD, 0.3 * z - 0.1 * q, 0.5 * q); zet(B.ARML, -0.6 * z, 0, 0.9 * q); zet(B.ARMR, -0.8 * z, 0, -1.1 * q); zet(B.ONDERL, -0.5 * q); zet(B.ONDERR, -0.3 * q); zet(B.DIJL, -0.55 * z - 0.12 * q, 0, 0.14 * q); zet(B.SCHEENL, 0.9 * z + 0.3 * q); zet(B.DIJR, -0.2 * z, 0, -0.12 * q); zet(B.SCHEENR, 0.5 * z); op = -0.84 * q;
  } else if (doe === 'dood2') { // door de knieen en voorover
    const q = sm(0.25, 1, t), k = sm(0, 0.4, t); zet(B.BEKKEN, 1.48 * q, -0.3 * q); zet(B.BORST, 0.35 * k * (1 - q) + 0.05); zet(B.HOOFD, 0.4 * k * (1 - q) - 0.2 * q, 0.7 * q); zet(B.ARML, -0.5 * k - 1.9 * q, 0, 0.5 * q); zet(B.ARMR, -0.7 * k - 1.2 * q, 0, -0.7 * q); zet(B.ONDERL, -0.8 * k); zet(B.ONDERR, -0.6 * k); zet(B.DIJL, -0.7 * k * (1 - q) + 0.1 * q, 0, 0.1); zet(B.SCHEENL, 1.6 * k * (1 - q) + 0.25 * q); zet(B.DIJR, -0.5 * k * (1 - q), 0, -0.12); zet(B.SCHEENR, 1.5 * k * (1 - q) + 0.1 * q); op = -0.3 * k * (1 - q) - 0.83 * q;
  } else if (doe === 'dood3') { // draait om zijn as en valt opzij
    const q = sm(0, 1, t), z = Math.sin(q * 3.14); zet(B.BEKKEN, -0.5 * q, 1.7 * q, 1.35 * q); zet(B.BORST, 0.3 * z, 0.4 * z); zet(B.HOOFD, 0.1, -0.5 * q); zet(B.ARML, -1.2 * z - 0.5 * q, 0, 0.6 * z); zet(B.ARMR, -0.9 * q, 0, -0.5 * z); zet(B.ONDERL, -0.9 * q); zet(B.ONDERR, -1.1 * q); zet(B.DIJL, -0.8 * q, 0, 0.05); zet(B.SCHEENL, 1.1 * q); zet(B.DIJR, -0.35 * q, 0, -0.05); zet(B.SCHEENR, 0.7 * q); op = -0.8 * q;
  } else if (doe === 'slag2') { // brede zwaai van opzij
    const h = sm(0, 0.36, t) - sm(0.4, 0.54, t), k = sm(0.4, 0.54, t) * (1 - sm(0.6, 0.96, t));
    zet(B.BORST, 0.14 + k * 0.1, -0.5 - h * 0.55 + k * 1.25); zet(B.BEKKEN, 0.05, -h * 0.2 + k * 0.35); zet(B.ARMR, -1.15, 0.2, -0.75 - h * 0.45 + k * 0.9); zet(B.ONDERR, -0.5 - h * 0.55 + k * 0.3); zet(B.TUIG, 0.2, -h * 0.5 + k * 0.4, 0); zet(B.HOOFD, 0, 0.35 - k * 0.7);
    zet(B.ARML, -0.6 - h * 0.2, -0.4, 0.15); zet(B.ONDERL, -1.1); zet(B.DIJL, -0.38 - k * 0.15, 0.1, 0.1); zet(B.SCHEENL, 0.45); zet(B.DIJR, 0.36, 0, -0.1); zet(B.SCHEENR, 0.2); op = -0.055 - k * 0.03; vooruit = k * 0.07;
  } else if (doe === 'juich') { // overwinning: wapens omhoog en springen
    const s = Math.sin(t * 7), h = Math.abs(s); zet(B.BORST, -0.08); zet(B.HOOFD, -0.25); zet(B.ARMR, -2.7 - s * 0.2, 0, -0.25); zet(B.ONDERR, -0.35 + s * 0.2); zet(B.TUIG, -0.5); zet(B.ARML, -2.4 + s * 0.3, 0, 0.35); zet(B.ONDERL, -0.5 - s * 0.2); zet(B.DIJL, -0.25 * (1 - h), 0, 0.09); zet(B.SCHEENL, 0.5 * (1 - h)); zet(B.DIJR, -0.2 * (1 - h), 0, -0.09); zet(B.SCHEENR, 0.45 * (1 - h)); op = h * 0.09 - 0.03;
  } else if (doe === 'wacht') { // schildwacht: kijkt langzaam rond
    const k = Math.sin(t * 0.4) + 0.4 * Math.sin(t * 0.91), a = Math.sin(t * 1.4) * 0.015; zet(B.BORST, 0.02 + a, k * 0.18); zet(B.HOOFD, 0, k * 0.5); zet(B.ARML, 0.05, 0, 0.1); zet(B.ONDERL, -0.2); zet(B.DIJL, 0, 0.1, 0.07); zet(B.DIJR, 0, -0.1, -0.07);
  } else if (doe === 'bouw') {
    const p = (t * 1.7) % 1, h = sm(0, 0.5, p) - sm(0.55, 0.7, p);
    zet(B.BORST, 0.3, 0.12 - h * 0.12); zet(B.ARMR, -1.0 - h * 0.85, 0.1, 0); zet(B.ONDERR, -0.75 - h * 0.65); zet(B.TUIG, 0.75 - h * 0.7); zet(B.ARML, -0.95, -0.2, 0.05); zet(B.ONDERL, -0.7); zet(B.HOOFD, 0.1);
    zet(B.DIJL, -0.75, 0, 0.1); zet(B.SCHEENL, 0.95); zet(B.DIJR, 0.12, 0, -0.08); zet(B.SCHEENR, 0.55); op = -0.13;
  } else if (doe === 'zaai') {
    const s = Math.sin(t * 2.6), h = s * 0.5 + 0.5;
    zet(B.BORST, 0.34 + h * 0.12, -0.22 + s * 0.16); zet(B.ARMR, -0.72 - h * 0.42, 0.1); zet(B.ONDERR, -0.75 + h * 0.25); zet(B.ARML, -0.95 - h * 0.42, -0.4); zet(B.ONDERL, -0.55 + h * 0.25); zet(B.TUIG, 1.15 - h * 0.12, 0.12); zet(B.HOOFD, 0.12);
    zet(B.DIJL, -0.3, 0, 0.06); zet(B.SCHEENL, 0.3); zet(B.DIJR, 0.16, 0, -0.06); zet(B.SCHEENR, 0.12); op = -0.025;
  } else if (doe === 'pluk' || doe === 'slacht') {
    const s = Math.sin(t * (doe === 'pluk' ? 4 : 7)), laag = doe === 'slacht' ? 1 : 0;
    zet(B.BORST, 0.42 + laag * 0.35, s * 0.06); zet(B.ARML, -1.0 - s * 0.3, -0.1); zet(B.ONDERL, -0.55 - s * 0.35); zet(B.ARMR, laag ? -0.95 + s * 0.22 : -0.55, 0.15); zet(B.ONDERR, laag ? -0.5 : -0.8); zet(B.TUIG, laag ? 0.9 : 1.0); zet(B.HOOFD, 0.12);
    zet(B.DIJL, -0.55 - laag * 0.8, 0, 0.1); zet(B.SCHEENL, 0.75 + laag * 0.75); zet(B.DIJR, -0.1 + laag * 0.1, 0, -0.1); zet(B.SCHEENR, 0.55 + laag * 0.95); op = -0.09 - laag * 0.27; vooruit = -0.05;
  } else {
    const a = Math.sin(t * 1.5) * 0.02, k = Math.sin(t * 0.37 + 1) * Math.sin(t * 0.23);
    zet(B.BORST, 0.02 + a); zet(B.HOOFD, 0, k * 0.55); zet(B.ARML, 0.04 + a, 0, 0.1); zet(B.ARMR, 0.04 + a, 0, -0.1); zet(B.ONDERL, -0.18); zet(B.ONDERR, -0.18); const g = sm(-0.5, 0.5, Math.sin(t * 0.31)); zet(B.BEKKEN, 0, 0, 0.05 - g * 0.1); H[B.BORST * 3 + 2] = -0.06 + g * 0.12; zet(B.DIJL, -0.03 - g * 0.16, 0, 0.05 + g * 0.05); zet(B.DIJR, 0.02 - (1 - g) * 0.16, 0, -0.05 - (1 - g) * 0.05); zet(B.SCHEENL, 0.05 + g * 0.24); zet(B.SCHEENR, 0.03 + (1 - g) * 0.24);
    if (last) { zet(B.ARMR, -2.05, 0.2, -0.35); zet(B.ONDERR, -1.35); }
  }
  if (wapen && (doe === 'loop' || doe === 'stil' || doe === 'wacht')) { if (wapen === 'boog') { H[B.ONDERL * 3] = -0.75; H[B.ARML * 3] *= 0.4; } else { H[B.ARMR * 3] = -0.12 + H[B.ARMR * 3] * 0.25; H[B.ONDERR * 3] = -1.4; H[B.TUIG * 3] = wapen === 'speer' ? -0.12 : -0.45; H[B.ARML * 3] = -0.3 + H[B.ARML * 3] * 0.3; H[B.ONDERL * 3] = -0.95; } }
  if (zit) { op = zit; vooruit = 0; for (const [d, s, q] of [[B.DIJL, B.SCHEENL, 1], [B.DIJR, B.SCHEENR, -1]]) { zet(d, -0.95, 0, 0.62 * q); zet(s, 0.95, 0, -0.3 * q); } zet(B.BEKKEN, 0.05); }
  H[B.ROK * 3] = (H[B.DIJL * 3] + H[B.DIJR * 3]) * (zit ? 0.12 : 0.4);
  for (let b = 0; b < BOTTEN; b++) { const m = omGewricht(GEWRICHT[b], H[b * 3], H[b * 3 + 1], H[b * 3 + 2], 0, b ? 0 : op, b ? 0 : vooruit); keer(b ? uit[OUDER[b]] : I, m, uit[b]); }
  return uit;
}
export function schaapHouding(t, loopt, dood, graast) {
  const S = 0.66, G = SCHAAP_GEWRICHT, s = loopt ? Math.sin(t * 9) * 0.45 : 0;
  keer(I, dood ? omGewricht([0, 0.2, 0], 0, 0, 1.45, 0, -0.02, 0, S) : omGewricht(G[0], 0, 0, 0, 0, loopt ? Math.abs(Math.sin(t * 9)) * 0.02 : 0, 0, S), uit[0]);
  keer(uit[0], omGewricht(G[1], dood ? 0.5 : graast ? 0.95 + Math.sin(t * 5) * 0.06 : 0.05 + Math.sin(t) * 0.08, dood ? 0 : Math.sin(t * 0.6) * 0.3, 0, 0, 0, 0, S), uit[1]);
  for (let i = 2; i < 6; i++) keer(uit[0], omGewricht(G[i], dood ? (i % 2 ? 0.3 : -0.3) : (i === 2 || i === 5 ? s : -s), 0, 0, 0, 0, 0, S), uit[i]);
  return uit;
}
// Paard: stappen of galopperen, stilstaan met een zwaaiende staart, of omvallen. Geeft ook terug hoeveel de rug op en neer gaat.
export const paardOp = (doe, t, vaart = 1) => (doe === 'loop' ? Math.abs(Math.sin(t * 9.2 * vaart + 0.4)) * 0.055 : 0);
export function paardHouding(doe, t, vaart = 1, M = MAAT) {
  const om = (j, x, y, z, a = 0, b = 0, c = 0) => omGewricht(j, x, y, z, a, b, c, M), G = PAARD, R = doe === 'loop', f = t * 9.2 * vaart, s = Math.sin, dood = doe === 'dood' ? Math.min(1, t * 1.3) : 0;
  keer(I, dood ? om([0, 0.1, 0], 0, 0, 1.45 * dood * dood, 0, 0.14 * dood, 0) : om(G[0], R ? s(f + 0.9) * 0.045 : doe === 'steek' ? -0.06 : 0, 0, 0, 0, paardOp(doe, t, vaart), 0), uit[0]);
  const nek = dood ? 0.3 : doe === 'graast' ? 1.25 + s(t * 3) * 0.05 : R ? 0.12 + s(f) * 0.07 : 0.04 + s(t * 0.7) * 0.05; keer(uit[0], om(G[1], nek, dood ? 0 : s(t * 0.43) * 0.12, 0), uit[1]); keer(uit[1], om(G[2], R ? -0.05 : s(t * 1.1) * 0.05, 0, 0), uit[2]);
  for (const [b, fase, voor] of [[3, 0, 1], [5, 0.9, 1], [7, 2.7, 0], [9, 3.5, 0]]) { const a = R ? s(f + fase) * 0.62 : dood ? (b % 4 === 3 ? 0.35 : -0.15) : 0, k = R ? Math.max(0, Math.cos(f + fase)) * 1.15 : dood ? 0.4 : 0; keer(uit[0], om(G[b], -a, 0, 0), uit[b]); keer(uit[b], om(G[b + 1], voor ? k : k * 0.8 - Math.max(0, a) * 0.3, 0, 0), uit[b + 1]); }
  keer(uit[0], om(G[11], R ? 0.55 + s(f) * 0.12 : 0.05, 0, s(t * 1.9) * 0.16 * (1 - dood)), uit[11]); return uit;
}
// Belegeringswapen: rol is hoe ver de wielen gedraaid zijn, t de fase van het schot (op 0,5 valt de klap).
export const BELEGMAAT = 0.86; // iets kleiner dan ware grootte, zodat ze door een poort passen
export function belegHouding(soort, vecht, t, rol) {
  const G = BELEGAS[soort], M = MAAT * BELEGMAAT, om = (j, x, y, z, a = 0, b = 0, c = 0) => omGewricht(j, x, y, z, a, b, c, M); let ach = 0; if (soort === 'bombarde' && vecht) ach = sm(0.495, 0.52, t) * (1 - sm(0.55, 0.85, t)); keer(I, om(G[0], -ach * 0.06, 0, 0, 0, 0, -ach * 0.3), uit[0]); for (const b of [1, 2]) keer(uit[0], om(G[b], rol, 0, 0), uit[b]);
  if (soort === 'stormram') keer(uit[0], om(G[3], 0, 0, 0, 0, 0, vecht ? -0.5 * sm(0, 0.4, t) + 1.0 * sm(0.4, 0.5, t) - 0.5 * sm(0.52, 0.85, t) : 0), uit[3]);
  else if (soort === 'blijde') { const h = vecht ? sm(0.4, 0.5, t) * 2.2 + sm(0.5, 0.56, t) * 0.5 - sm(0.6, 0.98, t) * 2.7 : 0; keer(uit[0], om(G[3], h, 0, 0), uit[3]); }
  else keer(uit[0], om(G[3], 0, 0, 0, 0, 0, -ach * 0.1), uit[3]); return uit;
}
export function kipHouding(doe, t) { const M = 0.72, om = (j, x, y, z) => omGewricht(j, x, y, z, 0, 0, 0, M), G = KIPGEW, l = doe === 'loop', p = doe === 'pikt' ? Math.max(0, Math.sin(t * 7)) * 1.5 + 0.3 : l ? Math.sin(t * 14) * 0.16 : Math.sin(t * 1.3) * 0.1; keer(I, om(G[0], doe === 'pikt' ? 0.25 : 0, 0, l ? Math.sin(t * 14) * 0.06 : 0), uit[0]); keer(uit[0], om(G[1], p, doe === 'stil' ? Math.sin(t * 0.9) * 0.6 : 0, 0), uit[1]); for (const [b, s] of [[2, 1], [3, -1]]) keer(uit[0], om(G[b], l ? Math.sin(t * 14) * 0.7 * s : 0, 0, 0), uit[b]); return uit; }
export function vogelHouding(t, zweeft) { const a = zweeft ? 0.12 + Math.sin(t * 2) * 0.05 : Math.sin(t * 11) * 0.75; keer(I, omGewricht([0, 0, 0], 0, 0, 0, 0, zweeft ? 0 : -Math.sin(t * 11) * 0.05, 0, 1), uit[0]); keer(uit[0], omGewricht([0.03, 0, 0], 0, 0, a, 0, 0, 0, 1), uit[1]); keer(uit[0], omGewricht([-0.03, 0, 0], 0, 0, -a, 0, 0, 0, 1), uit[2]); return uit; }
export function pijlHouding(helling) { keer(I, omGewricht([0, 0, 0], -helling, 0, 0), uit[0]); return uit; }
export function wiekHouding(hoek) { keer(I, omGewricht([0, 0, 0], 0, 0, hoek), uit[0]); return uit; }

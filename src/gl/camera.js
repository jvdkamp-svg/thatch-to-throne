// Camera met vaste kijkrichting (zo blijven gebouwen altijd herkenbaar), schuiven en zoomen.
import { BALANS } from '../balans.js';
import { M4, V3 } from './wiskunde.js';
import { klem, meng } from '../kern/rng.js';
import { hoogteOpKaart } from '../sim/kaart.js';

export class Camera {
  constructor() { this.x = 0; this.z = 0; this.afstand = BALANS.camera.afstandStart; this.b = 1; this.h = 1; this.kaart = null; this.vp = new Float32Array(16); this.oog = [0, 0, 0]; }

  werkBij() {
    const C = BALANS.camera;
    // Liggend is het beeld lager; dan staat de camera iets dichterbij.
    this.afstand = klem(this.afstand, C.afstandMin, C.afstandMax);
    if (this.kaart) { this.x = klem(this.x, 0, this.kaart.N); this.z = klem(this.z, 0, this.kaart.N); }
    const t = (this.afstand - C.afstandMin) / (C.afstandMax - C.afstandMin), hel = meng(C.hellingDichtbij, C.hellingVer, t) * Math.PI / 180;
    const d = this.afstand, w = Math.SQRT1_2, asp = this.b / this.h;
    this.y = this.kaart ? meng(this.y ?? 0.6, Math.max(0.2, hoogteOpKaart(this.kaart, this.x, this.z)), 0.12) : 0.6;
    const doel = [this.x, this.y, this.z];
    this.oog = V3.plus(doel, [Math.cos(hel) * d * w, Math.sin(hel) * d, Math.cos(hel) * d * w]);
    // De kijkhoek geldt voor de korte zijde, zodat staand en liggend evenveel detail tonen.
    const kort = C.kijkhoek * Math.PI / 180, fovy = asp >= 1 ? kort : 2 * Math.atan(Math.tan(kort / 2) / Math.max(asp, 0.62));
    this.fovy = fovy;
    this.V = M4.kijk(this.oog, doel, [0, 1, 0]);
    this.P = M4.perspectief(fovy, asp, Math.max(1, d * 0.25), d * 3.2);
    this.vp = M4.keer(this.P, this.V);
  }

  // Straal door een schermpunt (in css-pixels van het canvas).
  straal(sx, sy) {
    const nx = sx / this.b * 2 - 1, ny = 1 - sy / this.h * 2, V = this.V, ty = Math.tan(this.fovy / 2), tx = ty * this.b / this.h;
    const v = [nx * tx, ny * ty, -1];
    return V3.norm([0, 1, 2].map((i) => V[i * 4] * v[0] + V[i * 4 + 1] * v[1] + V[i * 4 + 2] * v[2]));
  }
  opVlak(sx, sy, y = this.y) {
    const r = this.straal(sx, sy), t = (y - this.oog[1]) / Math.min(r[1], -0.02);
    return { x: this.oog[0] + r[0] * t, z: this.oog[2] + r[2] * t };
  }
  // Waar raakt een tik het echte terrein (heuvels en wateroppervlak meegerekend)?
  prik(sx, sy) {
    const r = this.straal(sx, sy), k = this.kaart; let v = 0;
    for (let t = this.afstand * 0.4; t < this.afstand * 3; t += 0.25) {
      const h = (q) => this.oog[1] + r[1] * q - Math.max(0, hoogteOpKaart(k, this.oog[0] + r[0] * q, this.oog[2] + r[2] * q));
      if (h(t) < 0) { let a = v, b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (h(m) < 0) b = m; else a = m; } return { x: this.oog[0] + r[0] * b, z: this.oog[2] + r[2] * b }; }
      v = t;
    }
    return null;
  }
  naarScherm(x, y, z) {
    const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * this.b, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * this.h };
  }
  hoeken() { return [[0, 0], [this.b, 0], [this.b, this.h], [0, this.h]].map(([a, b]) => this.opVlak(a, b)); }
  beeldKader() {
    const h = this.hoeken(), x = h.reduce((s, p) => s + p.x, 0) / 4, z = h.reduce((s, p) => s + p.z, 0) / 4;
    return { x, z, straal: Math.max(...h.map((p) => Math.hypot(p.x - x, p.z - z))) };
  }
  zijvlakken() {
    const m = this.vp, r = (i) => [m[i], m[4 + i], m[8 + i], m[12 + i]], w = r(3), uit = [];
    for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const q = r(i), v = w.map((a, k) => a + s * q[k]), l = Math.hypot(v[0], v[1], v[2]); uit.push(v.map((a) => a / l)); }
    return uit;
  }
  schuif(dx, dz) { this.x += dx; this.z += dz; }
}

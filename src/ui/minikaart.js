// Minikaart, een ruit net als het beeld zelf. Tikken of slepen verplaatst het beeld.
import { GROND, hoogteOpKaart } from '../sim/kaart.js';

const KLEUR = { [GROND.GRAS]: [112, 134, 58], [GROND.BOS]: [48, 74, 34], [GROND.OEVER]: [176, 156, 108], [GROND.ONDIEP]: [96, 146, 140], [GROND.DIEP]: [38, 84, 108], [GROND.ROTS]: [128, 122, 110], [GROND.WEG]: [164, 128, 84] };

export class Minikaart {
  constructor(canvas, naar) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.beeld = null;
    const ga = (e) => { const r = canvas.getBoundingClientRect(), p = this.naarWereld((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (p) naar(p.x, p.z); };
    canvas.addEventListener('pointerdown', (e) => { try { canvas.setPointerCapture(e.pointerId); } catch { /* mag mislukken */ } this.sleep = true; ga(e); });
    canvas.addEventListener('pointermove', (e) => { if (this.sleep) ga(e); });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { this.sleep = false; });
  }
  // Schermruit: rechts = (+x,-z), omlaag = (+x,+z).
  naarWereld(u, v) { const N = this.k.N, a = (u - 0.5) * 2, b = (v - 0.5) * 2; return { x: Math.min(N, Math.max(0, (0.5 + (a + b) / 2) * N)), z: Math.min(N, Math.max(0, (0.5 + (b - a) / 2) * N)) }; }
  naarKaart(x, z) { const N = this.k.N, X = x / N - 0.5, Z = z / N - 0.5; return [(X - Z) * 0.5 + 0.5, (X + Z) * 0.5 + 0.5]; }
  laad(spel) {
    this.spel = spel; const k = this.k = spel.kaart, N = k.N, b = document.createElement('canvas'); b.width = b.height = N; const x = b.getContext('2d'), d = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const t = j * N + i, g0 = k.grond[t], g = g0 === GROND.BOS && k.boomOp[t] < 0 ? GROND.GRAS : g0 !== GROND.BOS && k.boomOp[t] >= 0 ? GROND.BOS : g0; let c = KLEUR[g];
      const f = g === GROND.DIEP || g === GROND.ONDIEP ? 1 : 0.9 + (hoogteOpKaart(k, i, j + 1) - hoogteOpKaart(k, i + 1, j)) * 0.9 + hoogteOpKaart(k, i, j) * 0.06, s = spel.op[t] > 0 && spel.bronnen.get(spel.op[t])?.soort;
      if (s) c = { zilver: [226, 232, 244], steen: [196, 188, 172], bes: [206, 62, 70] }[s];
      for (let q = 0; q < 3; q++) d.data[t * 4 + q] = c[q] * (s ? 1 : f); d.data[t * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0); for (const g of spel.gebouwen.values()) { x.fillStyle = '#0c1a40'; x.fillRect(g.i - 0.5, g.j - 0.5, g.maat + 1, g.maat + 1); x.fillStyle = g.soort === 'akker' ? '#d9b45a' : '#5f8cf0'; x.fillRect(g.i, g.j, g.maat, g.maat); }
    this.beeld = b; this.oud = false; this.t = 0;
  }
  teken(cam) {
    if (this.oud && ++this.t > 40) this.laad(this.spel);
    const r = this.c.clientWidth, dpr = Math.min(3, devicePixelRatio || 1), S = Math.round(r * dpr); if (!S) return;
    if (this.c.width !== S) this.c.width = this.c.height = S;
    const x = this.x, N = this.k.N; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
    x.save(); x.setTransform(S / 2 / N, S / 2 / N, -S / 2 / N, S / 2 / N, S / 2, 0); x.drawImage(this.beeld, 0, 0);
    x.beginPath(); x.rect(0, 0, N, N); x.clip(); x.fillStyle = '#dfe9ff'; for (const e of this.spel.eenheden.values()) x.fillRect(e.x - 0.7, e.z - 0.7, 1.4, 1.4);
    x.strokeStyle = '#fff6da'; x.lineWidth = N / S * 2.6 * dpr; x.beginPath();
    cam.hoeken().forEach((p, i) => (i ? x.lineTo(p.x, p.z) : x.moveTo(p.x, p.z))); x.closePath(); x.stroke(); x.restore();
  }
}

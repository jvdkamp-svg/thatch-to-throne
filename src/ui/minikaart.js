// Minikaart, een ruit net als het beeld zelf. Tikken of slepen verplaatst het beeld.
import { GROND, hoogteOpKaart } from '../sim/kaart.js';
import { VERF } from '../gl/levend.js';

const KLEUR = { [GROND.GRAS]: [112, 134, 58], [GROND.BOS]: [48, 74, 34], [GROND.OEVER]: [176, 156, 108], [GROND.ONDIEP]: [96, 146, 140], [GROND.DIEP]: [38, 84, 108], [GROND.ROTS]: [128, 122, 110], [GROND.WEG]: [164, 128, 84] };

// Het land van bovenaf, een beeldpunt per tegel. Zonder spel komen de grondstoffen uit de kaart zelf.
export function kaartBeeld(k, spel) {
  const N = k.N, b = document.createElement('canvas'); b.width = b.height = N; const x = b.getContext('2d'), d = x.createImageData(N, N), bron = new Map(); if (!spel) for (const q of k.bronnen) bron.set(Math.floor(q.z) * N + Math.floor(q.x), q.soort);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const t = j * N + i, g0 = k.grond[t], g = g0 === GROND.BOS && k.boomOp[t] < 0 ? GROND.GRAS : g0 !== GROND.BOS && k.boomOp[t] >= 0 ? GROND.BOS : g0; let c = KLEUR[g];
    const f = g === GROND.DIEP || g === GROND.ONDIEP ? 1 : 0.9 + (hoogteOpKaart(k, i, j + 1) - hoogteOpKaart(k, i + 1, j)) * 0.9 + hoogteOpKaart(k, i, j) * 0.06, s = { goud: [250, 200, 70], steen: [196, 188, 172], bes: [206, 62, 70] }[spel ? spel.op[t] > 0 && spel.bronnen.get(spel.op[t])?.soort : bron.get(t)]; if (s) c = s;
    for (let q = 0; q < 3; q++) d.data[t * 4 + q] = c[q] * (s ? 1 : f); d.data[t * 4 + 3] = 255;
  }
  x.putImageData(d, 0, 0); return b;
}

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
  kl(s) { return (VERF[this.spel.spelers[s].kleur] || VERF[s]).css; }
  naarKaart(x, z) { const N = this.k.N, X = x / N - 0.5, Z = z / N - 0.5; return [(X - Z) * 0.5 + 0.5, (X + Z) * 0.5 + 0.5]; }
  laad(spel) {
    this.spel = spel; const k = this.k = spel.kaart, b = kaartBeeld(k, spel), x = b.getContext('2d'); this.gebN = 0; for (const g of spel.gebouwen.values()) { if (g.speler && !spel.zietDing(0, g)) continue; if (g.maat > 1) { x.fillStyle = this.kl(g.speler)[2]; x.fillRect(g.i - 0.5, g.j - 0.5, g.maat + 1, g.maat + 1); } x.fillStyle = g.speler ? this.kl(g.speler)[0] : g.maat === 1 ? this.kl(0)[1] : g.soort === 'akker' ? '#d9b45a' : this.kl(0)[0]; x.fillRect(g.i, g.j, g.maat, g.maat); }
    this.beeld = b; this.oud = false; this.t = 0;
  }
  nevel(x, N) {
    if (!this.mc || this.mc.width !== N) { this.mc = document.createElement('canvas'); this.mc.width = this.mc.height = N; this.mt = 0; } const nu = performance.now();
    if (nu - (this.mt || 0) > 400) { this.mt = nu; const c = this.mc.getContext('2d'), d = c.createImageData(N, N), z = this.spel.spelers[0].zicht; for (let t = 0; t < z.length; t++) { d.data[t * 4] = 6; d.data[t * 4 + 1] = 10; d.data[t * 4 + 2] = 20; d.data[t * 4 + 3] = z[t] === 2 ? 0 : z[t] ? 105 : 255; } c.putImageData(d, 0, 0); }
    x.drawImage(this.mc, 0, 0);
  }
  teken(cam) {
    this.t2 = (this.t2 || 0) + 1; if ((this.oud && ++this.t > 40) || (this.spel.mist && this.t2 > 200)) { this.t2 = 0; this.laad(this.spel); }
    const r = this.c.clientWidth, dpr = Math.min(3, devicePixelRatio || 1), S = Math.round(r * dpr); if (!S) return;
    if (this.c.width !== S) this.c.width = this.c.height = S;
    const x = this.x, N = this.k.N; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
    x.save(); x.setTransform(S / 2 / N, S / 2 / N, -S / 2 / N, S / 2 / N, S / 2, 0); x.drawImage(this.beeld, 0, 0);
    x.beginPath(); x.rect(0, 0, N, N); x.clip(); if (this.spel.mist && !this.spel.uitslag) this.nevel(x, N);
    for (const e of this.spel.eenheden.values()) { if (e.speler && this.spel.ziet(0, e.x, e.z) !== 2) continue; x.fillStyle = e.speler ? this.kl(e.speler)[0] : this.kl(0)[1]; x.fillRect(e.x - 0.8, e.z - 0.8, 1.6, 1.6); }
    if (this.alarm) { const t = (performance.now() - this.alarm.t) / 1000; if (t > 7) this.alarm = null; else { const r = ((t * 1.4) % 1) * N * 0.12 + 1; x.strokeStyle = '#ff4a30'; x.lineWidth = N * 0.02; x.beginPath(); x.arc(this.alarm.x, this.alarm.z, r, 0, 7); x.stroke(); } }
    x.strokeStyle = '#fff6da'; x.lineWidth = N / S * 2.6 * dpr; x.beginPath();
    cam.hoeken().forEach((p, i) => (i ? x.lineTo(p.x, p.z) : x.moveTo(p.x, p.z))); x.closePath(); x.stroke(); x.restore();
  }
}

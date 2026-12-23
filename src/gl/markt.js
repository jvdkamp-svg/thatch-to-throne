// De markt: een open hal met een plein, kramen met gestreepte doeken en een marktkruis.
import { STOF as S } from './texturen.js';
import { Timmer, MAKERS } from './gebouwen.js';

export const MARKT = 'markt'; // wie dit bestand laadt, voegt de markt toe aan de gebouwen
const W = [1, 1, 1], EIK = [1.15, 1.05, 0.95], LINNEN = [1.42, 1.38, 1.26], ZANDK = [1.02, 1, 0.96], GOUD = [1, 0.8, 0.3];

function kraam(B, x, z, b, d, waar) { // toonbank met koopwaar en een schuin doek in banen
  for (const a of [-1, 1]) { B.paal([x + a * b, 0, z - d], [x + a * b, 1.02, z - d], 0.028); B.paal([x + a * b, 0, z + d], [x + a * b, 0.84, z + d], 0.028); } B.blok(x - b, 0.3, z - d * 0.5, x + b, 0.36, z + d * 0.95, S.PLANK, [1.3, 1.2, 1.05]); B.blok(x - b + 0.04, 0.04, z + d * 0.8, x + b - 0.04, 0.3, z + d * 0.86, S.PLANK, [0.95, 0.82, 0.68], { sta: true });
  const n = 5; for (let i = 0; i < n; i++) { const p = x - b - 0.06 + i / n * (2 * b + 0.12), q = p + (2 * b + 0.12) / n, y1 = 1.06, y0 = 0.84, z0 = z - d - 0.05, z1 = z + d + 0.12, uv = [[0, 0], [0.4, 0], [0.4, 1], [0, 1]], doek = i % 2 === 0; const st = doek ? S.DOEK : S.LEEM, k = doek ? W : LINNEN; B.vier([p, y0, z1], [q, y0, z1], [q, y1, z0], [p, y1, z0], st, k, uv); B.vier([p, y0 - 0.1, z1 + 0.01], [q, y0 - 0.1, z1 + 0.01], [q, y0, z1], [p, y0, z1], st, k.map((v) => v * 0.92), uv, [0.8, 0.8, 1, 1]); }
  for (let i = 0; i < 9; i++) { const px = x - b * 0.8 + (i % 5) * b * 0.4 + (i > 4 ? b * 0.2 : 0), pz = z + d * (i > 4 ? 0.05 : 0.5), [k, r] = waar[(i * 7) % waar.length]; B.buis([px, 0.36, pz], [px, 0.36 + r * 1.5, pz], r, r * 0.55, 7, S.WIT, k); }
}
MAKERS.markt = (t) => {
  const B = new Timmer(t), steen = t > 1, [stof, k] = B.muur; B.blok(-1.46, -0.95, -1.46, 1.46, 0.03, 1.46, steen ? S.ZAND : S.STEEN, steen ? [0.92, 0.88, 0.82] : [0.95, 0.92, 0.88], { ao0: 0.5, uv: 1.2 });
  // Open hal: zware stijlen of bogen, dak erover, daarboven een torentje met een klok.
  const x0 = -1.32, x1 = 0.62, z0 = -1.34, z1 = -0.28, h = steen ? 1.2 : 1.05; for (const x of [x0 + 0.08, (x0 + x1) / 2, x1 - 0.08]) for (const z of [z0 + 0.08, z1 - 0.08]) { if (steen) { B.blok(x - 0.09, 0, z - 0.09, x + 0.09, h, z + 0.09, stof, k); B.blok(x - 0.12, h - 0.1, z - 0.12, x + 0.12, h, z + 0.12, S.ZAND, ZANDK); } else { B.paal([x, 0, z], [x, h, z], 0.06); B.paal([x, h - 0.32, z], [x + (x < -0.8 ? 0.26 : -0.26), h, z], 0.032); } }
  B.blok(x0, h, z1 - 0.14, x1, h + 0.12, z1 - 0.02, S.BALK, [0.78, 0.66, 0.56]); B.blok(x1 - 0.14, h, z0, x1 - 0.02, h + 0.12, z1, S.BALK, [0.78, 0.66, 0.56]); B.gevel('x', x1, z0, z1, h + 0.1, h + 0.72, 1, S.PLANK, [1.05, 0.95, 0.85]); B.gevel('x', x0, z0, z1, h + 0.1, h + 0.72, -1, S.PLANK, [1.05, 0.95, 0.85]); B.dak('x', x0 - 0.14, x1 + 0.14, z0 - 0.16, z1 + 0.16, h + 0.08, h + 0.72, { e0: x0, e1: x1 });
  const zm = (z0 + z1) / 2, xm = (x0 + x1) / 2, top = h + 0.1 + 0.62 * [1, 1.06, 1.2, 1.36][t]; for (const a of [-1, 1]) for (const b of [-1, 1]) B.paal([xm + a * 0.13, top - 0.14, zm + b * 0.13], [xm + a * 0.13, top + 0.26, zm + b * 0.13], 0.025); B.buis([xm, top + 0.06, zm], [xm, top + 0.2, zm], 0.085, 0.04, 10, S.WIT, GOUD); B.spits(xm, top + 0.26, zm, 0.23, 0.42, 4);
  for (const [x, z, r] of [[-1.05, -0.95, 0.12], [-0.8, -1.02, 0.12], [-0.95, -0.68, 0.11], [0.3, -0.98, 0.12]]) B.vat(x, 0.03, z, r, 0.28); for (const [x, z] of [[-0.35, -0.9], [-0.12, -1.0], [-0.2, -0.7]]) B.zak(x, 0.03, z, 0.12); for (let i = 0; i < 4; i++) B.buis([0.05, 0.1 + (i >> 1) * 0.13, -0.62 + (i % 2) * 0.15], [0.45, 0.1 + (i >> 1) * 0.13, -0.62 + (i % 2) * 0.15], 0.065, 0.065, 8, i % 2 ? S.DOEK : S.LEEM, i % 2 ? W : LINNEN);
  kraam(B, -0.88, 0.42, 0.42, 0.26, [[[0.86, 0.2, 0.14], 0.055], [[0.95, 0.66, 0.2], 0.05], [[0.5, 0.7, 0.24], 0.065]]); kraam(B, 0.2, 0.92, 0.44, 0.26, [[[0.9, 0.72, 0.4], 0.07], [[0.75, 0.5, 0.26], 0.06]]); kraam(B, 1.02, -0.02, 0.34, 0.26, [[[0.62, 0.72, 0.84], 0.05], [[0.86, 0.84, 0.76], 0.06], [[0.55, 0.3, 0.6], 0.05]]);
  // Marktkruis op treden
  for (let i = 0; i < 3; i++) { const q = 0.27 - i * 0.075; B.blok(0.08 - q, 0.03 + i * 0.08, 0.24 - q, 0.08 + q, 0.11 + i * 0.08, 0.24 + q, S.ZAND, ZANDK); } B.buis([0.08, 0.27, 0.24], [0.08, 1.0, 0.24], 0.05, 0.036, 8, S.ZAND, ZANDK); B.blok(0.08 - 0.13, 0.88, 0.215, 0.08 + 0.13, 0.95, 0.265, S.ZAND, ZANDK); B.buis([0.08, 1.0, 0.24], [0.08, 1.12, 0.24], 0.045, 0.008, 6, S.WIT, GOUD);
  B.blok(-1.3, 0.03, 1.02, -0.98, 0.25, 1.3, S.PLANK, EIK); B.blok(-0.9, 0.03, 1.08, -0.64, 0.2, 1.32, S.PLANK, [1.3, 1.2, 1.05]); for (const [x, z] of [[1.18, 1.14], [1.3, 0.92]]) B.zak(x, 0.03, z, 0.11);
  B.paal([1.34, 0, -1.3], [1.34, 1.75, -1.3], 0.032); for (let i = 0; i < 4; i++) { const p = (q, o) => [1.36 + q * 0.42, 1.7 - o * (0.42 - q * 0.12) - q * 0.05, -1.3 + Math.sin(q * 4) * 0.05 - q * 0.22]; B.doek(p(i / 4, 1), p((i + 1) / 4, 1), p((i + 1) / 4, 0), p(i / 4, 0), i / 4, (i + 1) / 4); }
  return { g: B.klaar(), rook: [] };
};

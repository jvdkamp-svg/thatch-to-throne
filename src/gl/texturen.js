// Alle texturen worden bij het starten zelf geschilderd, streek voor streek.
import { maakRng, klem } from '../kern/rng.js';

function doek(m) {
  const c = document.createElement('canvas'); c.width = c.height = m;
  return c.getContext('2d', { willReadFrequently: true });
}
const kl = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const pixels = (x, m) => new Uint8Array(x.getImageData(0, 0, m, m).data.buffer);

// Tekent iets ook over de randen heen, zodat de textuur naadloos herhaalt.
function rondom(x, m, px, py, r, teken) {
  for (const dx of [0, px < r ? m : px > m - r ? -m : null]) if (dx !== null)
    for (const dy of [0, py < r ? m : py > m - r ? -m : null]) if (dy !== null) {
      x.save(); x.translate(px + dx, py + dy); teken(); x.restore();
      if (dy === 0 && !(py < r || py > m - r)) break;
    }
}

// Naadloze ruis voor kleurwolken en korrel.
function ruisVeld(m, cellen, rng) {
  const g = new Float32Array(cellen * cellen).map(() => rng()), uit = new Float32Array(m * m);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const gx = x / m * cellen, gy = y / m * cellen, ix = gx | 0, iy = gy | 0;
    let fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x1 = (ix + 1) % cellen, y1 = (iy + 1) % cellen;
    uit[y * m + x] = (g[iy * cellen + ix] * (1 - fx) + g[iy * cellen + x1] * fx) * (1 - fy) + (g[y1 * cellen + ix] * (1 - fx) + g[y1 * cellen + x1] * fx) * fy;
  }
  return uit;
}
function wolken(d, m, rng, sterkte, korrel) {
  const a = ruisVeld(m, 4, rng), b = ruisVeld(m, 11, rng), c = ruisVeld(m, 37, rng);
  for (let i = 0; i < m * m; i++) {
    const f = 1 + (a[i] * 0.5 + b[i] * 0.3 + c[i] * 0.2 - 0.5) * sterkte + (rng() - 0.5) * korrel;
    for (let k = 0; k < 3; k++) d[i * 4 + k] = klem(d[i * 4 + k] * f, 0, 255);
  }
  return d;
}
// De helderheid gaat mee als hoogte (alfa), voor scherpe overgangen tussen grondsoorten.
function hoogteAlfa(d, m, omkeer = false) {
  let lo = 255, hi = 0; const l = new Float32Array(m * m);
  for (let i = 0; i < m * m; i++) { l[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1; lo = Math.min(lo, l[i]); hi = Math.max(hi, l[i]); }
  for (let i = 0; i < m * m; i++) { const v = klem((l[i] - lo) / (hi - lo) * 1.5 - 0.25, 0, 1); d[i * 4 + 3] = (omkeer ? 1 - v : v) * 255; }
  return d;
}

function gras(m, rng, tint) {
  const x = doek(m); x.fillStyle = kl(...tint[0]); x.fillRect(0, 0, m, m);
  const n = m * m / 34;
  for (let i = 0; i < n; i++) {
    const t = tint[1 + ((rng() * (tint.length - 1)) | 0)], f = 0.72 + 0.5 * (i / n) + rng() * 0.12;
    const l = m * (0.012 + rng() * 0.028), h = rng() * 6.283;
    rondom(x, m, rng() * m, rng() * m, l * 1.5, () => {
      x.rotate(h); x.strokeStyle = kl(t[0] * f, t[1] * f, t[2] * f, 0.85); x.lineWidth = m / 512 * (1 + rng() * 1.3);
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, l * 0.18, l, 0); x.stroke();
    });
  }
  return hoogteAlfa(wolken(pixels(x, m), m, rng, 0.36, 0.05), m);
}
function kiezels(m, rng, basis, stenen, aantal, groot, plat = 1) {
  const x = doek(m); x.fillStyle = kl(...basis); x.fillRect(0, 0, m, m);
  for (let i = 0; i < m * m / 60; i++) {
    const f = 0.8 + rng() * 0.4; x.fillStyle = kl(basis[0] * f, basis[1] * f, basis[2] * f, 0.5);
    x.fillRect(rng() * m, rng() * m, 1 + rng() * 2, 1 + rng() * 2);
  }
  for (let i = 0; i < aantal; i++) {
    const t = stenen[(rng() * stenen.length) | 0], r = m * groot * (0.25 + rng() * rng() * 0.9), a = rng() * 3.14, e = 0.62 + rng() * 0.35;
    rondom(x, m, rng() * m, rng() * m, r * 1.6, () => {
      x.fillStyle = kl(20, 14, 8, 0.42 * plat); x.beginPath(); x.ellipse(r * 0.22, -r * 0.2, r * 1.08, r * e * 1.08, a, 0, 7); x.fill();
      x.fillStyle = kl(t[0] * 0.82, t[1] * 0.82, t[2] * 0.82); x.beginPath(); x.ellipse(0, 0, r, r * e, a, 0, 7); x.fill();
      x.fillStyle = kl(t[0] * 1.1, t[1] * 1.1, t[2] * 1.08, 0.75); x.beginPath(); x.ellipse(-r * 0.16, r * 0.14, r * 0.68, r * e * 0.62, a, 0, 7); x.fill();
    });
  }
  return x;
}
function rotsvlak(m, rng) {
  const g = ruisVeld(m, 5, rng), h = ruisVeld(m, 13, rng), k = ruisVeld(m, 41, rng), d = new Uint8Array(m * m * 4);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const i = y * m + x, v = g[i] * 0.5 + h[i] * 0.33 + k[i] * 0.17;
    const r = v - (g[y * m + (x + 3) % m] * 0.5 + h[y * m + (x + 3) % m] * 0.33 + k[((y + 3) % m) * m + x] * 0.17);
    const scheur = Math.abs(((v * 9) % 1) - 0.5) < 0.07 ? 0.72 : 1;
    const f = (0.78 + v * 0.45 + r * 5) * scheur * (0.95 + rng() * 0.1), mos = klem((k[i] - 0.62) * 3, 0, 0.6);
    d[i * 4] = klem((134 * (1 - mos) + 88 * mos) * f, 0, 255); d[i * 4 + 1] = klem((126 * (1 - mos) + 102 * mos) * f, 0, 255); d[i * 4 + 2] = klem((112 * (1 - mos) + 52 * mos) * f, 0, 255); d[i * 4 + 3] = 255;
  }
  return d;
}
function bosgrond(m, rng) {
  const x = doek(m); x.fillStyle = kl(62, 52, 30); x.fillRect(0, 0, m, m);
  const t = [[104, 78, 40], [84, 62, 32], [72, 84, 38], [122, 92, 48], [54, 66, 28], [92, 58, 30]];
  for (let i = 0; i < m * m / 40; i++) {
    const c = t[(rng() * t.length) | 0], r = m * (0.005 + rng() * 0.008), f = 0.65 + rng() * 0.5, a = rng() * 6.28;
    rondom(x, m, rng() * m, rng() * m, r * 2, () => { x.rotate(a); x.fillStyle = kl(c[0] * f, c[1] * f, c[2] * f); x.beginPath(); x.ellipse(0, 0, r * 1.5, r * 0.75, 0, 0, 7); x.fill(); });
  }
  return hoogteAlfa(wolken(pixels(x, m), m, rng, 0.4, 0.06), m);
}

export function grondTexturen(m = 512) {
  const rng = maakRng(4211);
  return [
    gras(m, rng, [[66, 78, 40], [88, 102, 52], [74, 92, 46], [102, 110, 60], [62, 82, 44], [114, 116, 66]]),
    gras(m, rng, [[106, 100, 56], [138, 126, 74], [120, 114, 64], [152, 138, 86], [100, 106, 60]]),
    hoogteAlfa(wolken(pixels(kiezels(m, rng, [118, 90, 58], [[140, 112, 78], [104, 80, 54], [156, 130, 96]], 420, 0.011), m), m, rng, 0.45, 0.08), m),
    hoogteAlfa(wolken(pixels(kiezels(m, rng, [172, 148, 106], [[176, 164, 140], [150, 138, 116], [132, 116, 92], [196, 184, 160]], 900, 0.012), m), m, rng, 0.25, 0.07), m),
    hoogteAlfa(rotsvlak(m, rng), m),
    bosgrond(m, rng),
  ];
}

// ---------- Materialen voor modellen ----------
export const STOF = { WIT: 0, SCHORS: 1, BERKENBAST: 2, LOOF: 3, NAALD: 4, WILGBLAD: 5, ROTS: 6, HALM: 7, BLOEM: 8, VAREN: 9 };

// Doorzichtige pixels krijgen de gemiddelde bladkleur, anders ontstaan donkere randjes.
function uitgeknipt(x, m) {
  const d = pixels(x, m); let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  r /= n; g /= n; b /= n;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 128) { d[i] = r; d[i + 1] = g; d[i + 2] = b; }
  return d;
}
function bladtros(m, rng, tint, n, maat, vorm) {
  const x = doek(m), R = m * 0.47;
  for (let i = 0; i < n; i++) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * R * (0.93 - maat), f = 0.55 + 0.6 * (i / n), t = tint[(rng() * tint.length) | 0];
    x.save(); x.translate(m / 2 + Math.cos(a) * d, m / 2 + Math.sin(a) * d); x.rotate(a + (rng() - 0.5) * 2);
    const l = m * maat * (0.75 + rng() * 0.5), b = l * vorm;
    x.fillStyle = kl(t[0] * f, t[1] * f, t[2] * f); x.beginPath(); x.moveTo(-l * 0.5, 0);
    x.quadraticCurveTo(0, -b, l * 0.5, 0); x.quadraticCurveTo(0, b, -l * 0.5, 0); x.fill();
    x.strokeStyle = kl(t[0] * f * 1.25, t[1] * f * 1.2, t[2] * f * 1.1, 0.6); x.lineWidth = m / 256; x.beginPath(); x.moveTo(-l * 0.45, 0); x.lineTo(l * 0.42, 0); x.stroke();
    x.restore();
  }
  return uitgeknipt(x, m);
}
function sparTak(m, rng) { // een tak van boven gezien, punt naar +v
  const x = doek(m); x.lineCap = 'round';
  const tak = (x0, y0, a, l, dik) => {
    x.strokeStyle = kl(70, 52, 34); x.lineWidth = dik; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    const n = l / m * 130;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const t = i / n, f = 0.7 + rng() * 0.55, nl = m * 0.062 * (1.15 - t * 0.5), h = a + s * (0.75 + rng() * 0.35);
      x.strokeStyle = kl(52 * f, 84 * f, 44 * f); x.lineWidth = m / 105;
      const px = x0 + Math.cos(a) * l * t, py = y0 + Math.sin(a) * l * t;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(h) * nl, py + Math.sin(h) * nl); x.stroke();
    }
  };
  tak(m / 2, m * 0.02, Math.PI / 2, m * 0.9, m / 50);
  for (let i = 0; i < 9; i++) { const t = i / 9, l = m * 0.46 * (1 - t * 0.8); for (const s of [-1, 1]) tak(m / 2, m * (0.06 + t * 0.78), Math.PI / 2 - s * 0.85, l, m / 80); }
  return uitgeknipt(x, m);
}
function halmen(m, rng, tint, n, dik, pluim, aar = [104, 72, 40]) {
  const x = doek(m); x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = tint[(rng() * tint.length) | 0], f = 0.65 + 0.55 * (i / n), px = m * (0.22 + rng() * 0.56), top = m * (0.96 - rng() * 0.4), b = (px - m / 2) * 0.55 + (rng() - 0.5) * m * 0.16;
    x.strokeStyle = kl(t[0] * f, t[1] * f, t[2] * f); x.lineWidth = m * dik * (0.7 + rng() * 0.6);
    x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px, top * 0.6, px + b, top); x.stroke();
    if (pluim && rng() < 0.55) { x.fillStyle = kl(aar[0] * f, aar[1] * f, aar[2] * f); x.save(); x.translate(px + b, top * 0.97); x.rotate(-b / top); x.beginPath(); x.ellipse(0, 0, m * 0.02, m * 0.075, 0, 0, 7); x.fill(); x.restore(); }
  }
  return uitgeknipt(x, m);
}
function bloemen(m, rng) { // vierkant met losse bloemhoofdjes op steeltjes
  const x = doek(m);
  for (let i = 0; i < 40; i++) { x.strokeStyle = kl(70 + rng() * 30, 100 + rng() * 30, 40); x.lineWidth = m / 60; const px = m * (0.1 + rng() * 0.8), h = m * (0.3 + rng() * 0.4); x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (rng() - 0.5) * m * 0.15, h); x.stroke(); }
  for (let i = 0; i < 9; i++) {
    const px = m * (0.14 + rng() * 0.72), py = m * (0.45 + rng() * 0.4), r = m * 0.05;
    for (let k = 0; k < 6; k++) { const f = 205 + rng() * 50; x.fillStyle = kl(f, f, f); x.beginPath(); x.ellipse(px + Math.cos(k * 1.047) * r, py + Math.sin(k * 1.047) * r, r * 0.75, r * 0.55, k * 1.047, 0, 7); x.fill(); }
    x.fillStyle = kl(240, 190, 60); x.beginPath(); x.arc(px, py, r * 0.55, 0, 7); x.fill();
  }
  return uitgeknipt(x, m);
}
function varen(m, rng) {
  const x = doek(m); x.lineCap = 'round';
  for (let v = 0; v < 7; v++) {
    const a = v / 7 * 6.283 + rng() * 0.4, L = m * 0.44;
    for (let i = 0; i < 26; i++) for (const s of [-1, 1]) {
      const t = i / 26, f = 0.7 + rng() * 0.45, l = m * 0.1 * Math.sin((t * 0.9 + 0.1) * Math.PI) + 2, h = a + s * 1.1;
      x.strokeStyle = kl(82 * f, 112 * f, 44 * f); x.lineWidth = m / 62; const px = m / 2 + Math.cos(a) * L * t, py = m / 2 + Math.sin(a) * L * t;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(h) * l, py + Math.sin(h) * l); x.stroke();
    }
  }
  return uitgeknipt(x, m);
}
function schors(m, rng, berk) {
  const x = doek(m); x.fillStyle = berk ? kl(206, 200, 186) : kl(98, 78, 56); x.fillRect(0, 0, m, m);
  for (let i = 0; i < (berk ? 60 : 420); i++) {
    const f = 0.5 + rng() * 0.75, l = m * (0.04 + rng() * 0.16);
    rondom(x, m, rng() * m, rng() * m, l, () => {
      if (berk) { x.fillStyle = kl(52, 46, 42, 0.75); x.fillRect(-l * 0.5, 0, l, m * 0.008 + rng() * m * 0.012); }
      else { x.strokeStyle = kl(104 * f, 82 * f, 58 * f); x.lineWidth = m * 0.012; x.beginPath(); x.moveTo(0, -l); x.quadraticCurveTo(l * 0.15 * (rng() - 0.5), 0, 0, l); x.stroke(); }
    });
  }
  const d = pixels(x, m); wolken(d, m, rng, 0.3, 0.08); return d;
}

export function stofTexturen(m = 256) {
  const rng = maakRng(977), wit = new Uint8Array(m * m * 4).fill(255);
  return [
    wit, schors(m, rng, false), schors(m, rng, true),
    bladtros(m, rng, [[84, 100, 50], [70, 90, 44], [98, 108, 56], [60, 80, 42]], 230, 0.13, 0.36),
    sparTak(m, rng),
    bladtros(m, rng, [[128, 142, 78], [108, 128, 66], [142, 152, 88]], 260, 0.17, 0.12),
    rotsvlak(m, rng),
    halmen(m, rng, [[116, 116, 70], [92, 104, 56], [132, 122, 80]], 46, 0.016, true),
    bloemen(m, rng), varen(m, rng),
    halmen(m, rng, [[94, 108, 56], [80, 98, 50], [116, 120, 68]], 60, 0.017, false),
    doekstof(m, rng), rietdak(m, rng), planken(m, rng), leem(m, rng), breuksteen(m, rng), balk(m, rng), voren(m, rng),
    halmen(m, rng, [[206, 166, 84], [186, 144, 66], [222, 186, 106]], 54, 0.018, true, [226, 184, 96]),
    erts(m, rng), bessenblad(m, rng), vacht(m, rng), kopshout(m, rng), vlechtwerk(m, rng),
    dakrijen(m, rng, 9, 8, [128, 104, 80], 0.42, 0), baksteen(m, rng), dakrijen(m, rng, 8, 9, [186, 88, 52], 0.26, 1), dakrijen(m, rng, 10, 9, [92, 104, 124], 0.3, 0.35), zandsteen(m, rng), malien(m, rng),
  ];
}
Object.assign(STOF, { GRASPOL: 10, DOEK: 11, RIET: 12, PLANK: 13, LEEM: 14, STEEN: 15, BALK: 16, VOREN: 17, GRAAN: 18, ERTS: 19, BES: 20, VACHT: 21, KOPS: 22, VLECHT: 23, SPAAN: 24, BAKSTEEN: 25, PAN: 26, LEI: 27, ZAND: 28, MALIEN: 29 });

// ---------- Bouwstoffen ----------
function doekstof(m, rng) {
  const x = doek(m); x.fillStyle = kl(214, 214, 214); x.fillRect(0, 0, m, m);
  for (let i = 0; i < m; i += 4) { x.fillStyle = kl(255, 255, 255, 0.22); x.fillRect(i, 0, 2, m); x.fillStyle = kl(0, 0, 0, 0.09); x.fillRect(0, i, m, 2); }
  return wolken(pixels(x, m), m, rng, 0.22, 0.04);
}
function rietdak(m, rng) { // v loopt van goot (0) naar nok (1)
  const x = doek(m); x.fillStyle = kl(138, 112, 66); x.fillRect(0, 0, m, m);
  for (let r = 6; r >= 0; r--) { // lagen riet, elke laag werpt een schaduwrand op de vorige
    const y = r / 7 * m;
    for (let i = 0; i < m * 1.6; i++) {
      const f = 0.68 + rng() * 0.5, px = rng() * m, l = m / 7 * (1.1 + rng() * 0.35); x.strokeStyle = kl(172 * f, 142 * f, 88 * f); x.lineWidth = m / 200 * (1 + rng());
      for (const dx of px < 8 ? [0, m] : px > m - 8 ? [0, -m] : [0]) { x.beginPath(); x.moveTo(px + dx, y + l); x.lineTo(px + dx + (rng() - 0.5) * 5, y - m * 0.012 * rng()); x.stroke(); }
    }
    x.fillStyle = kl(48, 34, 16, 0.42); x.fillRect(0, y - m * 0.013, m, m * 0.016);
  }
  return wolken(pixels(x, m), m, rng, 0.4, 0.05);
}
function planken(m, rng) {
  const x = doek(m), n = 5;
  for (let i = 0; i < n; i++) {
    const y = i / n * m, h = m / n, f = 0.82 + rng() * 0.32; x.fillStyle = kl(142 * f, 106 * f, 68 * f); x.fillRect(0, y, m, h);
    for (let k = 0; k < 26; k++) { const g = 0.6 + rng() * 0.6, py = y + rng() * h; x.strokeStyle = kl(126 * g, 92 * g, 58 * g, 0.7); x.lineWidth = 1 + rng(); x.beginPath(); x.moveTo(0, py); x.bezierCurveTo(m * 0.3, py + rng() * 5, m * 0.7, py - rng() * 5, m, py); x.stroke(); }
    x.fillStyle = kl(34, 22, 12, 0.85); x.fillRect(0, y, m, m * 0.013); x.fillStyle = kl(255, 230, 180, 0.16); x.fillRect(0, y + m * 0.013, m, m * 0.01);
    const s = rng() * m; x.fillStyle = kl(34, 22, 12, 0.8); x.fillRect(s, y, m * 0.01, h);
  }
  return wolken(pixels(x, m), m, rng, 0.25, 0.05);
}
function leem(m, rng) {
  const x = doek(m); x.fillStyle = kl(206, 184, 144); x.fillRect(0, 0, m, m);
  for (let i = 0; i < 700; i++) { const f = 0.75 + rng() * 0.4, a = rng() * 6.28, l = m * 0.03; rondom(x, m, rng() * m, rng() * m, l, () => { x.rotate(a); x.fillStyle = kl(214 * f, 188 * f, 132 * f, 0.6); x.fillRect(0, 0, l * rng(), 1.6); }); }
  return wolken(pixels(x, m), m, rng, 0.42, 0.06);
}
function breuksteen(m, rng) {
  const x = doek(m); x.fillStyle = kl(112, 100, 82); x.fillRect(0, 0, m, m); const rijen = 7;
  for (let r = 0; r < rijen; r++) { let px = rng() * m * 0.1; const h = m / rijen; const eind = px + m;
    while (px < eind - 4) { let b = m * (0.1 + rng() * 0.12); if (eind - px - b < m * 0.07) b = eind - px; const f = 0.72 + rng() * 0.45, w = rng() < 0.3 ? [166, 148, 116] : [150, 144, 132];
      for (const dx of [0, -m]) { x.fillStyle = kl(w[0] * f, w[1] * f, w[2] * f); rond(x, px + dx + 2, r * h + 2, b - 4, h - 4, h * 0.26); x.fillStyle = kl(255, 246, 220, 0.2); rond(x, px + dx + 4, r * h + h * 0.5, b - 9, h * 0.38, h * 0.18); }
      px += b; } }
  return wolken(pixels(x, m), m, rng, 0.3, 0.08);
}
function rond(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, Math.max(1, w), Math.max(1, h), r); x.fill(); }
function balk(m, rng) {
  const x = doek(m); x.fillStyle = kl(98, 70, 44); x.fillRect(0, 0, m, m);
  for (let i = 0; i < 150; i++) { const f = 0.5 + rng() * 0.75, y = rng() * m; x.strokeStyle = kl(104 * f, 74 * f, 46 * f, 0.8); x.lineWidth = 1 + rng() * 2; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(m * 0.3, y + 4, m * 0.7, y - 4, m, y); x.stroke(); }
  return wolken(pixels(x, m), m, rng, 0.3, 0.06);
}
function voren(m, rng) {
  const x = doek(m), n = 8;
  for (let i = 0; i < n; i++) { const y = i / n * m, h = m / n, g = x.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#3f2915'); g.addColorStop(0.5, '#87603a'); g.addColorStop(0.72, '#74502d'); g.addColorStop(1, '#3f2915'); x.fillStyle = g; x.fillRect(0, y, m, h + 1); }
  for (let i = 0; i < 2600; i++) { const f = 0.5 + rng() * 0.8; x.fillStyle = kl(116 * f, 82 * f, 50 * f, 0.55); const r = 1 + rng() * 3; x.fillRect(rng() * m, rng() * m, r, r); }
  return wolken(pixels(x, m), m, rng, 0.25, 0.05);
}
function erts(m, rng) { // donker gesteente met glanzende goudaders
  const d = rotsvlak(m, rng), v = ruisVeld(m, 6, rng), w = ruisVeld(m, 15, rng);
  for (let i = 0; i < m * m; i++) { const q = Math.abs(v[i] * 0.7 + w[i] * 0.3 - 0.5), a = klem((0.075 - q) * 26, 0, 1); for (let k = 0; k < 3; k++) d[i * 4 + k] = klem(d[i * 4 + k] * [0.7, 0.64, 0.58][k] * (1 - a) + [255, 190, 58][k] * a, 0, 255); }
  return d;
}
function bessenblad(m, rng) {
  const d = bladtros(m, rng, [[70, 102, 48], [56, 88, 42], [84, 112, 52]], 190, 0.14, 0.42), x = doek(m); x.putImageData(new ImageData(new Uint8ClampedArray(d.buffer), m, m), 0, 0);
  for (let i = 0; i < 26; i++) { const a = rng() * 6.283, r = Math.sqrt(rng()) * m * 0.38, px = m / 2 + Math.cos(a) * r, py = m / 2 + Math.sin(a) * r, q = m * 0.034; x.fillStyle = kl(120, 10, 26); x.beginPath(); x.arc(px, py, q, 0, 7); x.fill(); x.fillStyle = kl(216, 34, 52); x.beginPath(); x.arc(px - q * 0.12, py + q * 0.12, q * 0.82, 0, 7); x.fill(); x.fillStyle = kl(255, 190, 190, 0.9); x.beginPath(); x.arc(px - q * 0.3, py + q * 0.35, q * 0.24, 0, 7); x.fill(); }
  return uitgeknipt(x, m);
}
function vacht(m, rng) {
  const x = doek(m); x.fillStyle = kl(206, 196, 172); x.fillRect(0, 0, m, m);
  for (let i = 0; i < 900; i++) { const f = 0.84 + rng() * 0.26, r = m * (0.014 + rng() * 0.018); rondom(x, m, rng() * m, rng() * m, r, () => { x.strokeStyle = kl(226 * f, 218 * f, 198 * f); x.lineWidth = m / 90; x.beginPath(); x.arc(0, 0, r * 0.7, rng() * 6, 4 + rng() * 6); x.stroke(); }); }
  return wolken(pixels(x, m), m, rng, 0.2, 0.05);
}
function kopshout(m, rng) {
  const x = doek(m); x.fillStyle = kl(196, 156, 104); x.fillRect(0, 0, m, m);
  for (let r = m * 0.7; r > 2; r -= m * 0.035) { const f = 0.78 + rng() * 0.3; x.strokeStyle = kl(158 * f, 112 * f, 66 * f, 0.8); x.lineWidth = m * 0.012; x.beginPath(); x.arc(m / 2, m / 2, r, 0, 7); x.stroke(); }
  return wolken(pixels(x, m), m, rng, 0.2, 0.05);
}
function vlechtwerk(m, rng) {
  const x = doek(m), n = 12; x.fillStyle = kl(70, 48, 28); x.fillRect(0, 0, m, m);
  for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) { const f = ((i + j) % 2 ? 1.08 : 0.72) + rng() * 0.16; x.fillStyle = kl(158 * f, 118 * f, 70 * f); rond(x, i / 6 * m - 2, j / n * m + 1, m / 6 + 4, m / n - 2, m / 40); }
  return wolken(pixels(x, m), m, rng, 0.2, 0.05);
}

// Dakspanen, pannen of leien: rijen die over elkaar vallen; rondte = hoe bol een pan is.
function dakrijen(m, rng, rijen, per, t, wissel, rondte) {
  const x = doek(m), h = m / rijen, b = m / per; x.fillStyle = kl(t[0] * 0.5, t[1] * 0.5, t[2] * 0.5); x.fillRect(0, 0, m, m);
  for (let r = -1; r <= rijen; r++) { const s = maakRng(700 + ((r + rijen) % rijen) * 31); x.fillStyle = kl(18, 12, 8, 0.5); x.fillRect(0, r * h - h * 0.16, m, h * 0.2);
    for (let i = -1; i <= per; i++) { const q = maakRng(((r + rijen) % rijen) * 97 + ((i + per) % per) * 13 + t[0]), f = 1 - wissel / 2 + q() * wissel, px = (i + (r & 1 ? 0.5 : 0)) * b, zak = rondte > 0.9 ? 0 : (q() - 0.5) * h * 0.14, w = b * (rondte > 0.9 ? 1 : 0.94 + q() * 0.05);
      const g = x.createLinearGradient(px, 0, px + w, 0), k = (z) => kl(Math.min(255, t[0] * f * z), Math.min(255, t[1] * f * z), Math.min(255, t[2] * f * z)); g.addColorStop(0, k(1 - 0.35 * rondte)); g.addColorStop(0.42, k(1.08 + 0.18 * rondte)); g.addColorStop(1, k(0.96 - 0.4 * rondte)); x.fillStyle = g;
      x.beginPath(); if (rondte > 0.3) x.roundRect(px, r * h + zak, w, h * 1.3, [b * 0.34, b * 0.34, 0, 0]); else x.rect(px, r * h + zak, w, h * 1.3); x.fill(); x.fillStyle = kl(255, 240, 220, 0.16); x.fillRect(px + b * 0.1, r * h + zak + 1, w - b * 0.2, 1.6); } void s; }
  return wolken(pixels(x, m), m, rng, 0.34, 0.06);
}
function malien(m, rng) { // geschakelde ringetjes
  const x = doek(m), n = 18, s = m / n; x.fillStyle = kl(74, 78, 88); x.fillRect(0, 0, m, m); x.lineWidth = s * 0.24;
  for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const px = (i + (j & 1 ? 0.5 : 0)) * s, py = (j + 0.5) * s; x.strokeStyle = kl(188, 194, 206); x.beginPath(); x.arc(px, py, s * 0.46, 0.2, 3.3); x.stroke(); x.strokeStyle = kl(118, 124, 138); x.beginPath(); x.arc(px, py, s * 0.46, 3.3, 6.4); x.stroke(); }
  return wolken(pixels(x, m), m, rng, 0.2, 0.05);
}
function baksteen(m, rng) {
  const x = doek(m), rijen = 16, per = 6, h = m / rijen, b = m / per; x.fillStyle = kl(188, 170, 144); x.fillRect(0, 0, m, m);
  for (let r = 0; r < rijen; r++) for (let i = 0; i <= per; i++) { const q = maakRng(r * 51 + (i % per) * 7 + 3), f = 0.78 + q() * 0.4, w = q() < 0.18 ? [138, 70, 52] : [170, 84, 58], px = (i - (r & 1 ? 0.5 : 0)) * b; x.fillStyle = kl(w[0] * f, w[1] * f, w[2] * f); x.fillRect(px + 1, r * h + 1, b - 2.4, h - 2.4); x.fillStyle = kl(255, 225, 200, 0.13); x.fillRect(px + 1, r * h + h * 0.55, b - 2.4, h * 0.25); }
  return wolken(pixels(x, m), m, rng, 0.32, 0.07);
}
function zandsteen(m, rng) { // grote gehouwen blokken
  const x = doek(m), rijen = 7, per = 4, h = m / rijen, b = m / per; x.fillStyle = kl(150, 134, 104); x.fillRect(0, 0, m, m);
  for (let r = 0; r < rijen; r++) for (let i = 0; i <= per; i++) { const q = maakRng(r * 61 + (i % per) * 17 + 9), f = 0.9 + q() * 0.17, px = (i - (r & 1 ? 0.5 : 0)) * b; x.fillStyle = kl(220 * f, 204 * f, 168 * f); x.fillRect(px + 1.4, r * h + 1.4, b - 2.8, h - 2.8); x.fillStyle = kl(255, 250, 232, 0.35); x.fillRect(px + 1.4, r * h + h - 4.4, b - 2.8, 2.6); x.fillStyle = kl(90, 74, 48, 0.2); x.fillRect(px + 1.4, r * h + 1.4, b - 2.8, 2.4); }
  return wolken(pixels(x, m), m, rng, 0.24, 0.06);
}

export function golfTextuur(m = 256) {
  const rng = maakRng(55), a = ruisVeld(m, 7, rng), b = ruisVeld(m, 17, rng), c = ruisVeld(m, 39, rng);
  const h = a.map((v, i) => v * 0.55 + b[i] * 0.3 + c[i] * 0.15), d = new Uint8Array(m * m * 4);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const i = y * m + x, dx = h[y * m + (x + 1) % m] - h[y * m + (x + m - 1) % m], dy = h[((y + 1) % m) * m + x] - h[((y + m - 1) % m) * m + x];
    d[i * 4] = klem(128 + dx * 1300, 0, 255); d[i * 4 + 1] = klem(128 + dy * 1300, 0, 255); d[i * 4 + 2] = klem(h[i] * 255, 0, 255); d[i * 4 + 3] = 255;
  }
  return d;
}

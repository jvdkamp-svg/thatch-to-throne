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
function halmen(m, rng, tint, n, dik, pluim) {
  const x = doek(m); x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = tint[(rng() * tint.length) | 0], f = 0.65 + 0.55 * (i / n), px = m * (0.22 + rng() * 0.56), top = m * (0.96 - rng() * 0.4), b = (px - m / 2) * 0.55 + (rng() - 0.5) * m * 0.16;
    x.strokeStyle = kl(t[0] * f, t[1] * f, t[2] * f); x.lineWidth = m * dik * (0.7 + rng() * 0.6);
    x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px, top * 0.6, px + b, top); x.stroke();
    if (pluim && rng() < 0.55) { x.fillStyle = kl(104 * f, 72 * f, 40 * f); x.save(); x.translate(px + b, top * 0.97); x.rotate(-b / top); x.beginPath(); x.ellipse(0, 0, m * 0.02, m * 0.075, 0, 0, 7); x.fill(); x.restore(); }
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
  ];
}
STOF.GRASPOL = 10;

export function golfTextuur(m = 256) {
  const rng = maakRng(55), a = ruisVeld(m, 7, rng), b = ruisVeld(m, 17, rng), c = ruisVeld(m, 39, rng);
  const h = a.map((v, i) => v * 0.55 + b[i] * 0.3 + c[i] * 0.15), d = new Uint8Array(m * m * 4);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const i = y * m + x, dx = h[y * m + (x + 1) % m] - h[y * m + (x + m - 1) % m], dy = h[((y + 1) % m) * m + x] - h[((y + m - 1) % m) * m + x];
    d[i * 4] = klem(128 + dx * 1300, 0, 255); d[i * 4 + 1] = klem(128 + dy * 1300, 0, 255); d[i * 4 + 2] = klem(h[i] * 255, 0, 255); d[i * 4 + 3] = 255;
  }
  return d;
}

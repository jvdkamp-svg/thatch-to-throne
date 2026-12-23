// Het materiaal van balken, panelen en knoppen. Elk tijdperk heeft zijn eigen bouwstof, net als de gebouwen.
// Elke tegel sluit naadloos aan en wordt op het toestel zelf berekend.
const N = 256, hs = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
function ruis(x, y, px, py, k) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hs(((a % px) + px) % px, ((b % py) + py) % py, k); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
const fb = (x, y, px, py, k) => ruis(x, y, px, py, k) * 0.5 + ruis(x * 2, y * 2, px * 2, py * 2, k + 1) * 0.28 + ruis(x * 4, y * 4, px * 4, py * 4, k + 2) * 0.22;
const klem = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), meng = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function nerf(x, y, plank, basis, licht) { // hout: lange vezels langs de plank, met hier en daar een kwast
  const w = fb(x / 64, y / 9, 4, 28, plank * 7) * 1.6, v = fb(x / 32, y / 2.6, 8, 98, plank * 3 + 5), r = 0.5 + 0.5 * Math.sin((y / 5.5 + w * 5.5) * 2); return meng(basis, licht, klem(v * 0.75 + r * 0.32 - 0.12));
}
const STOF = {
  hoeve(x, y) { const h = 64, p = Math.floor(y / h), q = y % h, rand = Math.min(q, h - q); let c = nerf(x, y, p, [38, 25, 15], [84, 58, 35]), f = 0.86 + hs(p, 1, 3) * 0.28; if (rand < 2.2) f *= 0.3; else if (q < 5) f *= 1.22; else if (h - q < 7) f *= 0.72; for (const nx of [18, 238]) { const d = Math.hypot(x - nx, q - 32); if (d < 4.4) { c = [58, 54, 50]; f = 1.25 - d * 0.16; } else if (d < 6.4) f *= 0.5; } return c.map((v) => v * f); },
  burcht(x, y) { const h = 256 / 3, p = Math.floor(y / h), q = y % h, rand = Math.min(q, h - q); const c = nerf(x, y * 1.0, p + 9, [30, 19, 12], [66, 42, 25]); let f = 0.9 + hs(p, 4, 3) * 0.2; if (rand < 1.6) f *= 0.35; else if (q < 4) f *= 1.25; else if (h - q < 5) f *= 0.7; return c.map((v) => v * f); },
  steden(x, y) { const h = 256 / 9, r = Math.floor(y / h), q = y - r * h, b = 256 / 4, s = (x + (r % 2) * b / 2) % 256, k = Math.floor(s / b), u = s - k * b, v = hs(k, r, 11), n = fb(x / 12, y / 12, 22, 22, 4); const m = Math.min(u, b - u, q, h - q) + (n - 0.5) * 2.4; if (m < 1.7) { const g = 46 + n * 22; return [g, g * 0.88, g * 0.76]; } let c = meng([84, 36, 25], [122, 58, 38], v * 0.7 + n * 0.5); if (v > 0.86) c = [72, 38, 34]; const f = (0.72 + n * 0.5) * (q < 5 ? 1.13 : h - q < 6 ? 0.78 : 1) * 0.74; return c.map((w) => w * f); },
  hertogen(x, y) { const h = 64, r = Math.floor(y / h), q = y - r * h, b = 128, s = (x + (r % 2) * 57 + (r > 1 ? 20 : 0)) % 256, k = Math.floor(s / b), u = s - k * b, v = hs(k, r, 21), n = fb(x / 20, y / 20, 13, 13, 8), kor = hs(x, y, 2), m = Math.min(u, b - u, q, h - q); let f = (0.72 + n * 0.55 + (kor - 0.5) * 0.09) * (0.88 + v * 0.24); if (m < 1.6) f *= 0.36; else if (q < 6 || u < 5) f *= 1.2; else if (h - q < 7 || b - u < 6) f *= 0.66; return meng([62, 62, 68], [84, 78, 70], v * 0.8).map((w) => w * f); },
};
const GLAD = { // plaat zonder voegen, voor knoppen
  hoeve: (x, y) => nerf(x, y, 21, [62, 42, 25], [112, 79, 48]), burcht: (x, y) => nerf(x, y, 33, [50, 33, 21], [92, 61, 37]),
  steden: (x, y) => { const n = fb(x / 26, y / 14, 10, 19, 31), k = hs(x, y, 5); return meng([88, 70, 50], [132, 108, 78], n).map((v) => v * (0.8 + (k - 0.5) * 0.09)); },
  hertogen: (x, y) => { const n = fb(x / 24, y / 24, 11, 11, 41), k = hs(x, y, 7); return meng([68, 68, 75], [112, 106, 98], n).map((v) => v * (0.86 + (k - 0.5) * 0.1)); },
};
const NAMEN = ['hoeve', 'burcht', 'steden', 'hertogen'], klaar = {};
function tegel(f) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = f(i, j), o = (j * N + i) * 4; d.data[o] = k[0]; d.data[o + 1] = k[1]; d.data[o + 2] = k[2]; d.data[o + 3] = 255; } x.putImageData(d, 0, 0); return `url(${c.toDataURL('image/jpeg', 0.86)})`; }
export function zetMateriaal(t) {
  const n = NAMEN[t] || NAMEN[0], w = document.documentElement; if (w.dataset.tijd === n) return; klaar[n] ??= [tegel(STOF[n]), tegel(GLAD[n])];
  w.dataset.tijd = n; w.style.setProperty('--stof', klaar[n][0]); w.style.setProperty('--plaat', klaar[n][1]);
}

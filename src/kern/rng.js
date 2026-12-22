// Herhaalbare toevalsgetallen: dezelfde kiem geeft altijd dezelfde wereld.
export function maakRng(kiem) {
  let s = kiem >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, kiem) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(kiem, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Vloeiende ruis tussen -1 en 1.
export function ruis2(x, y, kiem) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy, kiem), b = hash2(ix + 1, iy, kiem);
  const c = hash2(ix, iy + 1, kiem), d = hash2(ix + 1, iy + 1, kiem);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
}

export function fbm(x, y, kiem, octaven = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < octaven; i++) { s += a * ruis2(x * f, y * f, kiem + i * 17); a *= 0.5; f *= 2.03; }
  return s;
}

export const klem = (v, a, b) => (v < a ? a : v > b ? b : v);
export const meng = (a, b, t) => a + (b - a) * t;
export const glad = (a, b, v) => { const t = klem((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

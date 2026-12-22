// Kleine eigen matrixbibliotheek (kolomvolgorde, zoals WebGL verwacht).
export const M4 = {
  perspectief(fovy, aspect, n, f) {
    const t = 1 / Math.tan(fovy / 2), d = 1 / (n - f);
    return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + f) * d, -1, 0, 0, 2 * n * f * d, 0]);
  },
  recht(l, r, b, t, n, f) {
    return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, 2 / (n - f), 0,
      (l + r) / (l - r), (t + b) / (b - t), (n + f) / (n - f), 1]);
  },
  kijk(oog, doel, op) {
    const z = V3.norm(V3.min(oog, doel)), x = V3.norm(V3.kruis(op, z)), y = V3.kruis(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -V3.punt(x, oog), -V3.punt(y, oog), -V3.punt(z, oog), 1]);
  },
  keer(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  },
};

export const V3 = {
  min: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  plus: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  maal: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  punt: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  kruis: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};

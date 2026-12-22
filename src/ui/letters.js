// Eigen titelletters: elke letter is een pad waar een brede ganzenveer langs gaat.
const L = { // [breedte, paden]; x-hoogte 1, stok 1.62
  K: [1.12, [[[0.02, 1.5], [0.2, 1.64], [0.2, 0.1], [0.36, -0.02]], [[0.98, 1.42], [0.82, 1.62], [0.62, 1.38], [0.34, 0.86]], [[0.34, 0.9], [0.62, 0.84], [0.66, 0.3], [0.84, 0.0], [1.08, 0.16]]]],
  A: [1.22, [[[0.1, 1.22], [0.2, 1.6], [0.62, 1.62], [0.8, 1.2], [0.8, 0.12], [1.02, -0.02], [1.14, 0.14]], [[0.7, 1.56], [0.3, 1.0], [0.24, 0.42], [0.02, 0.0]], [[0.26, 0.66], [0.8, 0.66]]]],
  r: [0.66, [[[0.04, 0.86], [0.18, 1.0], [0.18, 0.1], [0.32, -0.02]], [[0.2, 0.74], [0.42, 1.04], [0.62, 0.86]]]],
  o: [0.82, [[[0.42, 1.0], [0.06, 0.8], [0.1, 0.12], [0.42, 0.0]], [[0.4, 1.0], [0.78, 0.86], [0.72, 0.16], [0.4, 0.0]]]],
  n: [0.88, [[[0.04, 0.86], [0.18, 1.0], [0.18, 0.1], [0.3, -0.02]], [[0.2, 0.74], [0.46, 1.1], [0.66, 0.92], [0.66, 0.1], [0.82, 0.0]]]],
  e: [0.74, [[[0.42, 1.0], [0.04, 0.78], [0.08, 0.06], [0.4, 0.0], [0.66, 0.16]], [[0.42, 1.0], [0.68, 0.86], [0.56, 0.56], [0.18, 0.5]]]],
  k: [0.84, [[[0.04, 1.48], [0.18, 1.62], [0.18, 0.1], [0.3, -0.02]], [[0.66, 0.86], [0.54, 1.04], [0.4, 0.8], [0.24, 0.56]], [[0.24, 0.6], [0.5, 0.56], [0.5, 0.18], [0.64, 0.0], [0.8, 0.12]]]],
  ' ': [0.42, []],
};

function vloeiend(p) { // Catmull-Rom door de steunpunten, met strakke rechte stukken
  const uit = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const lang = Math.hypot(c[0] - b[0], c[1] - b[1]) > 0.6 && Math.abs(c[0] - b[0]) < 0.02;
    for (let k = 0; k < 14; k++) {
      const t = k / 14;
      uit.push(lang ? [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t] : [0, 1].map((q) => hermiet(a, b, c, d, t, q)));
    }
  }
  uit.push(p[p.length - 1]); return uit;
}
function hermiet(a, b, c, d, t, q) {
  const s = 0.42, m0 = (c[q] - a[q]) * s, m1 = (d[q] - b[q]) * s, u = t * t, v = u * t;
  return (2 * v - 3 * u + 1) * b[q] + (v - 2 * u + t) * m0 + (-2 * v + 3 * u) * c[q] + (v - u) * m1;
}

export function woordBreedte(w) { return [...w].reduce((s, c) => s + L[c][0], 0); }

export function woordPad(w, x0, y0, m, veer = 0.215, hoek = 0.62) {
  const P = new Path2D(), nx = Math.cos(hoek) * veer / 2, ny = Math.sin(hoek) * veer / 2; let x = x0;
  for (const c of w) {
    for (const s of L[c][1]) {
      const q = vloeiend(s);
      for (let i = 0; i < q.length - 1; i++) {
        const [a, b] = q[i], [d, e] = q[i + 1], X = (v) => x + v * m, Y = (v) => y0 - v * m;
        let h = [[a - nx, b - ny], [a + nx, b + ny], [d + nx, e + ny], [d - nx, e - ny]];
        const opp = h.reduce((t, v, j) => { const n = h[(j + 1) % 4]; return t + v[0] * n[1] - n[0] * v[1]; }, 0);
        if (opp < 0) h = h.reverse();
        P.moveTo(X(h[0][0]), Y(h[0][1])); for (let j = 1; j < 4; j++) P.lineTo(X(h[j][0]), Y(h[j][1])); P.closePath();
      }
    }
    x += L[c][0] * m;
  }
  return P;
}

// Titel in bladgoud met donkere rand.
export function tekenTitel(canvas, breed) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), m = breed / (woordBreedte('Kroon') + woordBreedte('en') * 0.52 + woordBreedte('Akker') + 0.48 + 0.4), hoog = m * 2.5;
  canvas.width = breed * dpr; canvas.height = hoog * dpr; canvas.style.width = breed + 'px'; canvas.style.height = hoog + 'px';
  const x = canvas.getContext('2d'); x.scale(dpr, dpr);
  const y = m * 2.0, w1 = woordBreedte('Kroon') * m, w2 = woordBreedte('en') * m * 0.52, w3 = woordBreedte('Akker') * m, tus = m * 0.24;
  let px = (breed - w1 - w2 - w3 - tus * 2) / 2;
  const delen = [woordPad('Kroon', px, y, m), woordPad('en', px + w1 + tus, y - m * 0.24, m * 0.52, 0.2), woordPad('Akker', px + w1 + w2 + tus * 2, y, m)];
  const g = x.createLinearGradient(0, y - m * 1.65, 0, y + m * 0.1);
  [[0, '#fff3c0'], [0.36, '#f0bf55'], [0.52, '#b97a22'], [0.62, '#e9b64c'], [1, '#ffe6a0']].forEach(([p, k]) => g.addColorStop(p, k));
  x.lineJoin = 'round';
  delen.forEach((d, i) => {
    x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = m * 0.22 * dpr; x.shadowOffsetY = m * 0.07 * dpr;
    x.strokeStyle = '#2a1206'; x.lineWidth = m * 0.115; x.stroke(d); x.restore();
    x.fillStyle = i === 1 ? '#f6e3b4' : g; x.strokeStyle = x.fillStyle; x.lineWidth = 0.7; x.stroke(d); x.fill(d);
  });
}

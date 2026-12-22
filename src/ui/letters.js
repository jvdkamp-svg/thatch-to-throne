// Eigen titelletters: elke letter is een pad waar een brede ganzenveer langs gaat.
const L = { // [breedte, paden]; x-hoogte 1, stok 1.62
  T: [1.12, [[[0.02, 1.3], [0.16, 1.56], [0.5, 1.5], [0.86, 1.46], [1.08, 1.66]], [[0.62, 1.48], [0.3, 1.2], [0.16, 0.6], [0.3, 0.1], [0.62, 0.0], [0.96, 0.24]], [[0.66, 1.44], [0.66, 0.42]]]],
  h: [0.88, [[[0.04, 1.48], [0.18, 1.62], [0.18, 0.1], [0.3, -0.02]], [[0.2, 0.74], [0.46, 1.1], [0.66, 0.88], [0.66, 0.3], [0.5, -0.12]]]],
  a: [0.84, [[[0.14, 0.84], [0.36, 1.02], [0.58, 0.88], [0.58, 0.1], [0.76, 0.0]], [[0.56, 0.6], [0.2, 0.5], [0.08, 0.2], [0.28, 0.0], [0.56, 0.2]]]],
  t: [0.62, [[[0.26, 1.34], [0.22, 1.2], [0.22, 0.14], [0.36, 0.0], [0.56, 0.12]], [[0.02, 0.96], [0.52, 0.96]]]],
  c: [0.7, [[[0.42, 1.0], [0.06, 0.78], [0.08, 0.08], [0.4, 0.0], [0.62, 0.16]], [[0.4, 1.0], [0.62, 0.86]]]],
  r: [0.66, [[[0.04, 0.86], [0.18, 1.0], [0.18, 0.1], [0.32, -0.02]], [[0.2, 0.74], [0.42, 1.04], [0.62, 0.86]]]],
  o: [0.82, [[[0.42, 1.0], [0.06, 0.8], [0.1, 0.12], [0.42, 0.0]], [[0.4, 1.0], [0.78, 0.86], [0.72, 0.16], [0.4, 0.0]]]],
  n: [0.88, [[[0.04, 0.86], [0.18, 1.0], [0.18, 0.1], [0.3, -0.02]], [[0.2, 0.74], [0.46, 1.1], [0.66, 0.92], [0.66, 0.1], [0.82, 0.0]]]],
  e: [0.74, [[[0.42, 1.0], [0.04, 0.78], [0.08, 0.06], [0.4, 0.0], [0.66, 0.16]], [[0.42, 1.0], [0.68, 0.86], [0.56, 0.56], [0.18, 0.5]]]],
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

// Titel in bladgoud met donkere rand, in twee regels.
export function tekenTitel(canvas, breed) {
  const w1 = woordBreedte('Thatch'), w2 = woordBreedte('Throne'), wt = woordBreedte('to') * 0.56, onder = wt + 0.26 + w2;
  const dpr = Math.min(3, window.devicePixelRatio || 1), m = breed / (onder + 0.5), hoog = m * 4.2;
  canvas.width = breed * dpr; canvas.height = hoog * dpr; canvas.style.width = breed + 'px'; canvas.style.height = hoog + 'px';
  const x = canvas.getContext('2d'); x.scale(dpr, dpr);
  const y1 = m * 1.9, y2 = m * 3.9, l = (breed - onder * m) / 2;
  const rij = [['Thatch', (breed - w1 * m) / 2, y1, m, 0.215], ['to', l, y2 - m * 0.2, m * 0.56, 0.2], ['Throne', l + (wt + 0.26) * m, y2, m, 0.215]];
  x.lineJoin = 'round';
  const delen = rij.map(([w, px, y, q, v]) => ({ y, d: woordPad(w, px, y, q, v) }));
  for (const { d } of delen) { x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = m * 0.22 * dpr; x.shadowOffsetY = m * 0.07 * dpr; x.strokeStyle = '#2a1206'; x.lineWidth = m * 0.115; x.stroke(d); x.restore(); }
  delen.forEach(({ y, d }, i) => {
    const g = x.createLinearGradient(0, y - m * 1.65, 0, y + m * 0.1);
    [[0, '#fff3c0'], [0.36, '#f0bf55'], [0.52, '#b97a22'], [0.62, '#e9b64c'], [1, '#ffe6a0']].forEach(([p, k]) => g.addColorStop(p, k));
    x.fillStyle = i === 1 ? '#f6e3b4' : g; x.strokeStyle = x.fillStyle; x.lineWidth = 0.7; x.stroke(d); x.fill(d);
  });
}

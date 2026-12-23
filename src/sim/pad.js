// Looproutes over de tegels: A* met een hoop, daarna wordt de route rechtgetrokken.
export class Padvinder {
  constructor(N) {
    this.N = N; const n = N * N;
    this.g = new Float32Array(n); this.van = new Int32Array(n); this.ronde = new Uint32Array(n); this.dicht = new Uint32Array(n);
    this.r = 0; this.hoop = new Int32Array(n * 2); this.f = new Float32Array(n * 2); this.m = 0;
    this.kaarten = {}; this.duwNr = 0;
  }
  // Gebieden per speler, want een poort is alleen vrij voor zijn eigenaar.
  set gebiedOud(_) { this.duwNr++; }
  gebiedVoor(wie, vrij) { const k = this.kaarten[wie] ??= { nr: -1, G: new Int32Array(this.N * this.N) }; if (k.nr !== this.duwNr) { this.bepaalGebieden(vrij, k.G); k.nr = this.duwNr; } return k.G; }
  duw(t, f) { let i = this.m++; const h = this.hoop, F = this.f; while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; h[i] = h[p]; F[i] = F[p]; i = p; } h[i] = t; F[i] = f; }
  pop() {
    const h = this.hoop, F = this.f, uit = h[0], t = h[--this.m], f = F[this.m]; let i = 0;
    for (;;) { let c = i * 2 + 1; if (c >= this.m) break; if (c + 1 < this.m && F[c + 1] < F[c]) c++; if (F[c] >= f) break; h[i] = h[c]; F[i] = F[c]; i = c; }
    h[i] = t; F[i] = f; return uit;
  }

  // Aaneengesloten loopgebieden, zodat onbereikbare doelen direct afvallen.
  bepaalGebieden(vrij, G) {
    const N = this.N, rij = this.van; G.fill(0); let nr = 0;
    for (let s = 0; s < G.length; s++) {
      if (G[s] || !vrij(s)) continue; nr++; let a = 0, b = 0; rij[b++] = s; G[s] = nr;
      while (a < b) {
        const t = rij[a++], i = t % N;
        if (i && !G[t - 1] && vrij(t - 1)) { G[t - 1] = nr; rij[b++] = t - 1; }
        if (i < N - 1 && !G[t + 1] && vrij(t + 1)) { G[t + 1] = nr; rij[b++] = t + 1; }
        if (t >= N && !G[t - N] && vrij(t - N)) { G[t - N] = nr; rij[b++] = t - N; }
        if (t < N * (N - 1) && !G[t + N] && vrij(t + N)) { G[t + N] = nr; rij[b++] = t + N; }
      }
    }
  }

  // Geeft tegels van begin tot doel, of tot de dichtstbijzijnde bereikbare tegel.
  zoek(van, doel, vrij, extra = null, meest = 1e9) {
    const N = this.N, r = ++this.r, dx = doel % N, dy = (doel / N) | 0;
    const h = (t) => { const a = Math.abs(t % N - dx), b = Math.abs(((t / N) | 0) - dy); return (a > b ? a + 0.4142 * b : b + 0.4142 * a) * 1.08; }; // iets boven de echte afstand: veel sneller en nauwelijks langer
    this.m = 0; this.g[van] = 0; this.van[van] = -1; this.ronde[van] = r; this.duw(van, h(van));
    let best = van, bh = h(van);
    let teller = 0; while (this.m && teller < meest) {
      const t = this.pop(); if (this.dicht[t] === r) continue; this.dicht[t] = r; teller++;
      if (t === doel) { best = t; break; }
      const ht = h(t); if (ht < bh) { bh = ht; best = t; }
      const x = t % N, y = (t / N) | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue; const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const n = ny * N + nx; if (this.dicht[n] === r || !vrij(n)) continue;
        if (a && b && (!vrij(y * N + nx) || !vrij(ny * N + x))) continue; // niet langs hoeken schampen
        const g = this.g[t] + (a && b ? 1.4142 : 1) + (extra ? extra(n) : 0);
        if (this.ronde[n] !== r || g < this.g[n] - 1e-4) { this.g[n] = g; this.van[n] = t; this.ronde[n] = r; this.duw(n, g + h(n)); }
      }
    }
    const pad = []; for (let t = best; t !== -1; t = this.van[t]) pad.push(t); pad.reverse();
    return pad;
  }

  // Kun je recht van a naar b lopen, met wat ruimte voor de schouders?
  zichtlijn(ax, az, bx, bz, vrij) {
    const N = this.N, d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d * 4), R = 0.22, px = d ? -(bz - az) / d * R : 0, pz = d ? (bx - ax) / d * R : 0;
    for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      for (const s of [-1, 1]) { const a = Math.floor(x + px * s), b = Math.floor(z + pz * s); if (a < 0 || b < 0 || a >= N || b >= N || !vrij(b * N + a)) return false; } }
    return true;
  }
  trekRecht(pad, x, z, vrij) {
    const N = this.N, p = pad.map((t) => [t % N + 0.5, ((t / N) | 0) + 0.5]), uit = []; let cx = x, cz = z, i = 0;
    while (i < p.length) {
      let j = Math.min(p.length - 1, i + 24); while (j > i && !this.zichtlijn(cx, cz, p[j][0], p[j][1], vrij)) j--;
      uit.push(p[j]); [cx, cz] = p[j]; i = j + 1;
    }
    return uit;
  }
}

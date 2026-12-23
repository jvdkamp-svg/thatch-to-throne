// Wereldgenerator. Kent geen beeld of browser, zodat de regels los te testen zijn.
import { BALANS } from '../balans.js';
import { maakRng, ruis2, fbm, klem, meng, glad } from '../kern/rng.js';

export const GROND = { GRAS: 0, BOS: 1, OEVER: 2, ONDIEP: 3, DIEP: 4, ROTS: 5, WEG: 6 };
export const GRONDNAAM = ['Grasland', 'Bos', 'Oever', 'Doorwaadbaar water', 'Diep water', 'Rotsgrond', 'Zandweg'];
export const BOOM = { EIK: 0, BEUK: 1, SPAR: 2, BERK: 3, WILG: 4 };
export const BOOMNAAM = ['Eik', 'Beuk', 'Spar', 'Berk', 'Wilg'];
export const RAND = 14; // extra terrein buiten de kaart, alleen voor het beeld

// Beekdal voor twee spelers. Andere kaarttypes en meer spelers: zie kaartsoorten.js.
export function maakBeekdal({ kiem = 1, tegels = 96 } = {}) {
  const B = BALANS.beekdal, N = tegels, H = N / 2, rng = maakRng(kiem);
  // Alles wordt over het middelpunt gespiegeld: beide startplaatsen zijn dus precies gelijk.
  const hoekR = Math.PI / 4 + (rng() - 0.5) * 0.5;
  const ux = Math.cos(hoekR), uz = Math.sin(hoekR), vx = -uz, vz = ux;
  const golf1 = 2.2 + rng() * 1.2, golf2 = 5 + rng() * 2, teken = rng() < 0.5 ? -1 : 1;
  const paar = (x, z, f, k, o) => (fbm(x * f, z * f, k, o) + fbm(-x * f, -z * f, k, o)) * 0.72;

  const loop = (u) => teken * N * B.rivierSlinger * (Math.sin(u / N * Math.PI * golf1) + 0.35 * Math.sin(u / N * Math.PI * golf2));
  const rivierAfstand = (x, z) => {
    const u = x * ux + z * uz, v = x * vx + z * vz;
    const helling = (loop(u + 0.5) - loop(u - 0.5));
    return Math.abs(v - loop(u)) / Math.sqrt(1 + helling * helling);
  };
  const voordeU = [];
  for (const f of B.voorden) { voordeU.push(f * H * 1.3); if (f) voordeU.push(-f * H * 1.3); }
  const voordeSterkte = (x, z) => {
    const u = x * ux + z * uz; let s = 0;
    for (const f of voordeU) s = Math.max(s, 1 - glad(B.voordeBreedte * 0.55, B.voordeBreedte * 1.5, Math.abs(u - f)));
    return s;
  };

  const sa = N * B.startAfstand;
  const starts = [
    { x: H + vx * sa, z: H + vz * sa },
    { x: H - vx * sa, z: H - vz * sa },
  ];
  const startAfstand = (x, z) => Math.min(Math.hypot(x - vx * sa, z - vz * sa), Math.hypot(x + vx * sa, z + vz * sa));

  // De weg slingert van beide hoven naar de middelste voorde.
  const wegAfstand = (x, z) => {
    let u = x * ux + z * uz, v = x * vx + z * vz;
    if (v < 0) { v = -v; u = -u; }
    if (v > sa) return Math.hypot(u, v - sa);
    return Math.abs(u - Math.sin(v / sa * Math.PI) * 3.2 * Math.sin(v * 0.21 + golf1));
  };

  const hoogteOp = (x, z) => {
    let h = paar(x, z, 0.034, kiem, 4) * B.heuvelHoogte;
    h = h > 0 ? h : h * 0.35;
    h += B.basisHoogte + paar(x, z, 0.16, kiem + 91, 2) * 0.16;
    const ds = startAfstand(x, z);
    h = meng(B.basisHoogte + 0.35, h, glad(B.startVlak, B.startVlak + B.startRand, ds));
    const dw = wegAfstand(x, z);
    h = meng(meng(h, B.basisHoogte + 0.15, 0.45), h, glad(0.8, 3.5, dw));
    const dr = rivierAfstand(x, z) + ruis2(x * 0.3, z * 0.3, kiem) * 0.35 + ruis2(-x * 0.3, -z * 0.3, kiem) * 0.35;
    const oever = glad(B.rivierBreedte, B.rivierBreedte + B.oeverBreedte, dr);
    h = meng(0.1, h, oever);
    const kom = 1 - glad(B.rivierBreedte * 0.35, B.rivierBreedte * 1.15, dr);
    const diep = meng(B.rivierDiepte, B.voordeDiepte, voordeSterkte(x, z));
    return h - kom * (diep + 0.1);
  };

  // Hoogterooster: twee punten per tegel, inclusief de rand buiten de kaart.
  const R = 2, breed = (N + RAND * 2) * R + 1;
  const hoogte = new Float32Array(breed * breed);
  for (let j = 0; j < breed; j++) for (let i = 0; i < breed; i++) {
    hoogte[j * breed + i] = hoogteOp(i / R - RAND - H, j / R - RAND - H);
  }

  const kaart = {
    kiem, soort: 'beekdal', N, R, RAND, breed, hoogte, starts,
    grond: new Uint8Array(N * N), vrij: new Uint8Array(N * N),
    boomOp: new Int32Array(N * N).fill(-1),
    bomen: [], rotsen: [], riet: [], bloemen: [], bronnen: [],
    splat: new Uint8Array(breed * breed * 4), // aarde, zand, rots, bosgrond
  };

  const bosWaarde = (x, z) => paar(x, z, 0.062, kiem + 401, 3) + 0.22 * paar(x, z, 0.21, kiem + 77, 2);
  const mag = (x, z) => {
    const ds = startAfstand(x, z);
    return ds > B.startVlak + 1.5 && wegAfstand(x, z) > 2.0 && rivierAfstand(x, z) > B.rivierBreedte + 1.6;
  };

  // Grondsoort per tegel; de helft wordt berekend, de andere helft is het spiegelbeeld.
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i + 0.5 - H, z = j + 0.5 - H, h = hoogteOpKaart(kaart, i + 0.5, j + 0.5), t = j * N + i;
    const dr = rivierAfstand(x, z), helling = hellingOp(kaart, i + 0.5, j + 0.5);
    let g = GROND.GRAS;
    if (h < -BALANS.waterDiep) g = GROND.DIEP;
    else if (h < -0.02) g = GROND.ONDIEP;
    else if (dr < B.rivierBreedte + 1.6) g = GROND.OEVER;
    else if (helling > B.maxHelling) g = GROND.ROTS;
    else if (wegAfstand(x, z) < 0.9) g = GROND.WEG;
    else if (mag(x, z) && bosWaarde(x, z) > B.bosDrempel) g = GROND.BOS;
    kaart.grond[t] = g;
    kaart.vrij[t] = g === GROND.DIEP || g === GROND.ROTS ? 0 : 1;
  }

  const helft = N * N / 2;
  const zet = (lijst, o) => { // plaats een voorwerp en zijn spiegelbeeld
    lijst.push(o, { ...o, x: N - o.x, z: N - o.z, draai: o.draai + Math.PI });
  };
  // Bronnen: eerst plaatsen, daarna groeit het bos eromheen.
  const bezet = new Uint8Array(N * N);
  const droog = (i, j) => i > 1 && j > 1 && i < N - 2 && j < N - 2 && !bezet[j * N + i] && (kaart.grond[j * N + i] === GROND.GRAS || kaart.grond[j * N + i] === GROND.BOS) && hoogteOpKaart(kaart, i + 0.5, j + 0.5) > 0.12;
  const groep = (soort, aantal, mx, mz) => {
    // Een groep groeit tegel voor tegel vanuit het midden, altijd aaneengesloten.
    const uit = [], rand_ = [[Math.floor(mx), Math.floor(mz)]], gezien = new Set(), los = soort === 'schaap' || soort === 'bosje';
    while (rand_.length && uit.length < aantal) {
      const [i, j] = rand_.splice((rng() * Math.min(rand_.length, los ? 9 : 3)) | 0, 1)[0], s = j * N + i;
      if (gezien.has(s)) continue; gezien.add(s);
      if (!droog(i, j) || (soort !== 'schaap' && startAfstand(i + 0.5 - H, j + 0.5 - H) < 8)) continue;
      uit.push([i, j]); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) rand_.push([i + a, j + b]);
    }
    if (uit.length < aantal) return false;
    for (const [i, j] of uit) {
      const t = j * N + i, sp = N * N - 1 - t;
      if (soort === 'bosje') {
        const r = rng(); zet(kaart.bomen, { x: i + 0.3 + rng() * 0.4, z: j + 0.3 + rng() * 0.4, soort: r < 0.5 ? BOOM.EIK : r < 0.8 ? BOOM.BEUK : BOOM.BERK, draai: rng() * 6.283, maat: 0.85 + rng() * 0.35 });
      } else zet(kaart.bronnen, { soort, x: i + 0.5, z: j + 0.5, draai: rng() * 6.283 });
      bezet[t] = bezet[sp] = 1;
      if (soort !== 'bosje') for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = t + b * N + a; bezet[q] = bezet[q] || 2; bezet[N * N - 1 - q] = bezet[N * N - 1 - q] || 2; }
    }
    return true;
  };
  const st = starts[0]; let hoek0 = rng() * 6.283;
  BALANS.startBronnen.forEach(([soort, aantal, van, tot], n) => {
    for (let p = 0; p < 240; p++) {
      const a = hoek0 + n * 2.2 + (rng() - 0.5) * (0.8 + p * 0.05), d = van + rng() * (tot - van) + (p > 120 ? 2 : 0);
      if (groep(soort, aantal, st.x + Math.cos(a) * d, st.z + Math.sin(a) * d)) return;
    }
  });
  const rondes = Math.max(1, Math.round((N * N) / 9216));
  for (let r = 0; r < rondes; r++) for (const [soort, aantal] of BALANS.verreBronnen) for (let p = 0; p < 200; p++) {
    const x = 5 + rng() * (N - 10), z = 5 + rng() * (N - 10);
    if (startAfstand(x - H, z - H) > 19 && groep(soort, aantal, x, z)) break;
  }

  for (let t = 0; t < helft; t++) {
    const i = t % N, j = (t / N) | 0, g = kaart.grond[t];
    const x = i + 0.5 - H, z = j + 0.5 - H;
    const px = i + 0.5 + (rng() - 0.5) * 0.62, pz = j + 0.5 + (rng() - 0.5) * 0.62;
    const draai = rng() * Math.PI * 2, r = rng(), r2 = rng(), r3 = rng();
    if (bezet[t]) { /* hier ligt al iets */ } else if (g === GROND.BOS && r < B.bosDichtheid) {
      const s = paar(x, z, 0.045, kiem + 733, 2) + (r2 - 0.5) * 0.25;
      const soort = s > 0.12 ? BOOM.SPAR : s > -0.16 ? (r2 < 0.55 ? BOOM.EIK : BOOM.BEUK) : (r2 < 0.45 ? BOOM.BERK : BOOM.BEUK);
      zet(kaart.bomen, { x: px, z: pz, soort, draai, maat: 0.8 + r3 * 0.42 });
    } else if (g === GROND.GRAS && r < B.losseBomen && startAfstand(x, z) > B.startVlak && wegAfstand(x, z) > 1.8) {
      zet(kaart.bomen, { x: px, z: pz, soort: r2 < 0.5 ? BOOM.EIK : r2 < 0.75 ? BOOM.BERK : BOOM.BEUK, draai, maat: 0.95 + r3 * 0.35 });
    } else if (g === GROND.OEVER && r < 0.035 && voordeSterkte(x, z) < 0.05) {
      zet(kaart.bomen, { x: px, z: pz, soort: BOOM.WILG, draai, maat: 0.9 + r3 * 0.3 });
    } else if ((g === GROND.GRAS || g === GROND.OEVER) && r < B.rotsen * 3 && r > B.rotsen * 2 && startAfstand(x, z) > B.startVlak) {
      zet(kaart.rotsen, { x: px, z: pz, soort: r2 < 0.5 ? 0 : 1, draai, maat: 0.45 + r3 * 0.75 });
    }
    if (g === GROND.ONDIEP && voordeSterkte(x, z) > 0.3 && r3 < 0.3) {
      zet(kaart.rotsen, { x: px, z: pz, soort: 1, draai, maat: 0.25 + r2 * 0.3 });
    }
    // Riet staat precies op de waterlijn.
    if ((g === GROND.OEVER || g === GROND.ONDIEP) && voordeSterkte(x, z) < 0.15 && ruis2(x * 0.17, z * 0.17, kiem + 5) + ruis2(-x * 0.17, -z * 0.17, kiem + 5) > -0.15) {
      for (let k = 0; k < 4; k++) {
        const rx = i + rng(), rz = j + rng(), rh = hoogteOpKaart(kaart, rx, rz);
        const d = rng() * 6.28, m = 0.75 + rng() * 0.5;
        if (rh > -0.22 && rh < 0.1) zet(kaart.riet, { x: rx, z: rz, soort: 0, draai: d, maat: m });
      }
    }
    if (g === GROND.GRAS && bezet[t] !== 1) {
      const weide = paar(x, z, 0.11, kiem + 55, 2);
      const aantal = weide > 0.12 ? 3 : r < 0.5 ? 1 : 0;
      for (let k = 0; k < aantal; k++) {
        zet(kaart.bloemen, { x: i + rng(), z: j + rng(), soort: weide > 0.12 && rng() < 0.6 ? 1 + ((rng() * 3) | 0) : 0, draai: rng() * 6.28, maat: 0.7 + rng() * 0.6 });
      }
    } else if (g === GROND.BOS && r2 < 0.45) {
      zet(kaart.bloemen, { x: i + rng(), z: j + rng(), soort: 4, draai: rng() * 6.28, maat: 0.7 + rng() * 0.6 });
    }
  }
  kaart.bomen.forEach((b, n) => {
    const t = tegelVan(kaart, b.x, b.z);
    if (t >= 0) { kaart.boomOp[t] = n; kaart.vrij[t] = 0; }
  });
  for (const r of kaart.rotsen) {
    const t = tegelVan(kaart, r.x, r.z);
    if (t >= 0 && r.maat > 0.7) kaart.vrij[t] = 0;
  }

  // Wild komt als laatste, zodat bomen en bronnen van een bestaande kiem op hun plek blijven.
  const W = BALANS.wild, vol = new Set(), te = bereikbaar(kaart, starts[0].x, starts[0].z); for (const b of kaart.bronnen) vol.add(tegelVan(kaart, b.x, b.z));
  for (let k = 0; k < W.perRonde * rondes; k++) for (let p = 0; p < 200; p++) {
    const mx = 5 + rng() * (N - 10), mz = 5 + rng() * (N - 10), sd = startAfstand(mx - H, mz - H); if (sd < W.afstand || (k < 1 && sd > W.afstand + 9)) continue; const l = [];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = Math.floor(mx) + a, j = Math.floor(mz) + b, t = j * N + i, s = N * N - 1 - t; if (i > 1 && j > 1 && i < N - 2 && j < N - 2 && (kaart.grond[t] === GROND.GRAS || kaart.grond[t] === GROND.BOS) && te[t] && te[s] && !vol.has(t) && !vol.has(s) && t !== s) l.push(t); }
    if (l.length < 9) continue; for (let n = 0; n < W.kudde; n++) { const t = l.splice(rng() * l.length | 0, 1)[0]; vol.add(t); vol.add(N * N - 1 - t); zet(kaart.bronnen, { soort: 'hert', x: t % N + 0.5, z: (t / N | 0) + 0.5, draai: rng() * 6.283 }); } break;
  }

  // Verfkaart voor het terrein: hoeveel aarde, zand, rots en bosgrond op elk punt.
  for (let j = 0; j < breed; j++) for (let i = 0; i < breed; i++) {
    const wx = i / R - RAND, wz = j / R - RAND, x = wx - H, z = wz - H, k = (j * breed + i) * 4;
    const dr = rivierAfstand(x, z), h = hoogte[j * breed + i], n = ruis2(x * 0.9, z * 0.9, kiem + 9) * 0.5;
    const ds = startAfstand(x, z);
    let aarde = (1 - glad(0.35, 1.25, wegAfstand(x, z) + n * 0.5)) * 0.95;
    aarde = Math.max(aarde, (1 - glad(1.2, 4.8, ds + n * 2.2)) * 0.8, glad(0.3, 0.62, fbm(x * 0.2, z * 0.2, kiem + 31, 3)) * 0.5);
    const zand = Math.max(1 - glad(0.02, 0.3, h + n * 0.1), (1 - glad(B.rivierBreedte + 0.2, B.rivierBreedte + 1.7, dr + n)) * 0.85);
    const rots = glad(0.42, 0.75, hellingOp(kaart, wx, wz) + n * 0.12);
    const bos = mag(x, z) ? glad(B.bosDrempel - 0.12, B.bosDrempel + 0.06, bosWaarde(x, z) + n * 0.06) : 0;
    kaart.splat[k] = klem(aarde, 0, 1) * 255; kaart.splat[k + 1] = klem(zand, 0, 1) * 255;
    kaart.splat[k + 2] = klem(rots, 0, 1) * 255; kaart.splat[k + 3] = klem(bos, 0, 1) * 255;
  }
  return kaart;
}

export function tegelVan(k, x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  return i < 0 || j < 0 || i >= k.N || j >= k.N ? -1 : j * k.N + i;
}

export function hoogteOpKaart(k, x, z) {
  const m = k.breed - 1.001;
  const gx = klem((x + k.RAND) * k.R, 0, m), gz = klem((z + k.RAND) * k.R, 0, m);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, b = k.breed, h = k.hoogte, p = j * b + i;
  return (h[p] * (1 - fx) + h[p + 1] * fx) * (1 - fz) + (h[p + b] * (1 - fx) + h[p + b + 1] * fx) * fz;
}

export function hellingOp(k, x, z) {
  const d = 0.5;
  return Math.hypot(hoogteOpKaart(k, x + d, z) - hoogteOpKaart(k, x - d, z), hoogteOpKaart(k, x, z + d) - hoogteOpKaart(k, x, z - d));
}

// Welke tegels zijn te voet bereikbaar vanaf een punt?
export function bereikbaar(k, x, z) {
  const uit = new Uint8Array(k.N * k.N), rij = [];
  const s = tegelVan(k, x, z);
  if (s < 0 || !k.vrij[s]) return uit;
  uit[s] = 1; rij.push(s);
  for (let q = 0; q < rij.length; q++) {
    const t = rij[q], i = t % k.N, j = (t / k.N) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + a, nj = j + b, n = nj * k.N + ni;
      if (ni < 0 || nj < 0 || ni >= k.N || nj >= k.N || uit[n] || !k.vrij[n]) continue;
      uit[n] = 1; rij.push(n);
    }
  }
  return uit;
}

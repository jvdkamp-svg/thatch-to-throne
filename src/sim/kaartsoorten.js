// Kaartmaker voor alle kaarttypes met twee of vier startplaatsen. De kaart is draaisymmetrisch: elke speler krijgt precies hetzelfde land.
// Het oude Beekdal voor twee spelers staat in kaart.js, zodat bestaande opgeslagen spellen hun eigen kaart houden.
import { BALANS } from '../balans.js';
import { maakRng, ruis2, fbm, klem, meng, glad } from '../kern/rng.js';
import { GROND, BOOM, RAND, tegelVan, hoogteOpKaart, hellingOp, bereikbaar } from './kaart.js';

const lijnstuk = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = klem(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };

export function maakKaartsoort({ kiem, tegels, soort, plekken }) {
  const B = BALANS.beekdal, T = BALANS.kaarttypes[soort], N = tegels, H = N / 2, F = plekken, rng = maakRng(kiem), P2 = Math.PI * 2;
  const draaiing = (x, z) => (F === 2 ? [[x, z], [-x, -z]] : [[x, z], [-z, x], [-x, -z], [z, -x]]);
  // Rekenen doen we altijd in dezelfde sector, zodat afronding nooit verschil maakt tussen spelers.
  const kan = (x, z) => { if (F === 2) return z > 0 || (z === 0 && x > 0) ? [x, z] : [-x, -z]; for (let k = 0; k < 4 && !(x > 0 && z >= 0); k++) [x, z] = [-z, x]; return [x, z]; };
  const gem = (x, z, f, k, o) => { let s = 0; for (const [a, b] of draaiing(x, z)) s += fbm(a * f, b * f, k, o); return s * (F === 2 ? 0.72 : 0.52); };
  const dichtst = (x, z, d) => { let m = 1e9; for (const [a, b] of draaiing(x, z)) m = Math.min(m, d(a, b)); return m; };

  const h0 = Math.PI / 4 + (rng() - 0.5) * (T.zee ? 0.25 : 0.5) + (rng() < 0.5 ? Math.PI / 2 : 0), sa = N * (F === 2 ? T.start2 : T.start4), S0 = [Math.cos(h0) * sa, Math.sin(h0) * sa];
  const starts = draaiing(...S0).map(([x, z]) => ({ x: H + x, z: H + z }));
  const startAf = (x, z) => dichtst(x, z, (a, b) => Math.hypot(a - S0[0], b - S0[1]));
  const f1 = 0.13 + rng() * 0.06, f2 = rng() * 6.28, zij = Math.PI / F, golf = (x, z, sterk) => gem(x, z, 0.055, kiem + 17, 3) * sterk;
  const punt = (hoek, r) => [Math.cos(hoek) * r, Math.sin(hoek) * r], voorde = H * 0.5;

  // Water: afstand tot de waterlijn in tegels, positief in het water. Doorwaadbaar: hoe ondiep een oversteek is.
  let water = () => -99, ondiep = () => 0, weg = () => 99;
  if (soort === 'beekdal') { // vier beken ontspringen in een meertje en scheiden de buren; elke beek heeft twee voorden
    const straal = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); let d = (a - h0 - zij) % (P2 / F); if (d > P2 / F / 2) d -= P2 / F; if (d < -P2 / F / 2) d += P2 / F; return [r, Math.abs(r * Math.sin(d) + Math.sin(r * f1 + f2) * 2.6 * klem(r / 18, 0, 1))]; };
    water = (x, z) => { const [r, d] = straal(x, z); return Math.max(B.rivierBreedte - d, 7 - r) + golf(x, z, 1.2); }; ondiep = (x, z) => { const r = Math.hypot(x, z); return Math.max(...[voorde, H * 1.02].map((v) => 1 - glad(1.8, 4.6, Math.abs(r - v)))); };
    const A = punt(h0 + zij, voorde), C = punt(h0 - zij, voorde); weg = (x, z) => dichtst(x, z, (a, b) => Math.min(lijnstuk(a, b, S0, A), lijnstuk(a, b, S0, C))) + golf(x, z, 1.5);
  } else if (soort === 'woud') { const M = [0, 0], A = punt(h0 + zij, H * 0.62); weg = (x, z) => Math.min(dichtst(x, z, (a, b) => Math.min(lijnstuk(a, b, S0, M), lijnstuk(a, b, S0, A), lijnstuk(a, b, punt(h0 + (F === 2 ? Math.PI : Math.PI / 2), sa), A))), Math.max(0, Math.hypot(x, z) - 5)) + golf(x, z, 3.4); }
  else if (soort === 'heide') { const M = [0, 0]; weg = (x, z) => dichtst(x, z, (a, b) => lijnstuk(a, b, S0, M)) + golf(x, z, 4); const q = punt(h0 + zij + 0.35, H * 0.55); water = (x, z) => 4.5 - dichtst(x, z, (a, b) => Math.hypot(a - q[0], b - q[1])) + golf(x, z, 3); }
  else if (soort === 'binnenzee') { const R = N * 0.235; water = (x, z) => { const r = Math.hypot(x, z); return Math.min(R - r + golf(x, z, 9), r - 6 + golf(x, z, 3)); }; weg = (x, z) => Math.abs(Math.hypot(x, z) - sa) + golf(x, z, 5); } // een weg rondom houdt iedereen verbonden
  else if (soort === 'eilanden') { // thuiseiland, een eilandje tussen elke twee buren en één in het midden
    const Ri = N * (F === 2 ? 0.215 : 0.178), q = punt(h0 + zij, N * (F === 2 ? 0.33 : 0.4)), Rz = N * (F === 2 ? 0.075 : 0.06), Rm = N * (F === 2 ? 0.045 : 0.075);
    water = (x, z) => -Math.max(Ri - startAf(x, z), Rz - dichtst(x, z, (a, b) => Math.hypot(a - q[0], b - q[1])), Rm - Math.hypot(x, z)) - Math.min(1.6, golf(x, z, 6)); // baaien mogen diep zijn, maar landtongen kort: er blijft altijd water tussen
  }
  const landAf = (x, z) => { const w = water(x, z), d = startAf(x, z); return d < 13 ? Math.min(w, d - 13) : w; }; // rond het Hof is altijd vast land

  const hoogteOp = (x, z) => {
    [x, z] = kan(x, z); let h = gem(x, z, 0.034, kiem, 4) * B.heuvelHoogte * T.heuvels; h = h > 0 ? h : h * 0.35; h += B.basisHoogte + gem(x, z, 0.16, kiem + 91, 2) * 0.16;
    h = meng(B.basisHoogte + 0.35, h, glad(B.startVlak, B.startVlak + B.startRand, startAf(x, z))); h = meng(meng(h, B.basisHoogte + 0.15, 0.45), h, glad(0.8, 3.5, weg(x, z)));
    const w = landAf(x, z); h = meng(0.1, h, glad(0, B.oeverBreedte, -w)); const diep = meng(T.zee ? 1.7 : B.rivierDiepte, B.voordeDiepte, ondiep(x, z)); return h - glad(-0.4, T.zee ? 3.4 : 2.6, w) * (diep + 0.1);
  };
  // Elk roosterpunt van één sector, met de plaatsen van zijn spiegelbeelden.
  const R = 2, breed = (N + RAND * 2) * R + 1, hoogte = new Float32Array(breed * breed), M = breed - 1;
  const rondom = (f) => { for (let j = 0; j < breed; j++) for (let i = 0; i < breed; i++) { const x = i / R - RAND - H, z = j / R - RAND - H, [a, b] = kan(x, z); if (a !== x || b !== z) continue; f(i, j, x, z, F === 2 ? [j * breed + i, (M - j) * breed + M - i] : [j * breed + i, i * breed + M - j, (M - j) * breed + M - i, (M - i) * breed + j]); } };
  rondom((i, j, x, z, alle) => { const h = hoogteOp(x, z); for (const k of alle) hoogte[k] = h; });
  const kaart = { kiem, soort, N, R, RAND, breed, hoogte, starts, grond: new Uint8Array(N * N), vrij: new Uint8Array(N * N), boomOp: new Int32Array(N * N).fill(-1), bomen: [], rotsen: [], riet: [], bloemen: [], bronnen: [], splat: new Uint8Array(breed * breed * 4) };

  const bosWaarde = (x, z) => gem(x, z, 0.062, kiem + 401, 3) + 0.22 * gem(x, z, 0.21, kiem + 77, 2), drempel = T.bos;
  const mag = (x, z) => startAf(x, z) > B.startVlak + 1.5 && weg(x, z) > T.pad && landAf(x, z) < -1.7;
  const beeld = (i, j) => (F === 2 ? [[i, j], [N - 1 - i, N - 1 - j]] : [[i, j], [N - 1 - j, i], [N - 1 - i, N - 1 - j], [j, N - 1 - i]]);
  const eerste = (i, j) => { const x = i + 0.5 - H, z = j + 0.5 - H, [a, b] = kan(x, z); return a === x && b === z; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (!eerste(i, j)) continue; const x = i + 0.5 - H, z = j + 0.5 - H, h = hoogteOpKaart(kaart, i + 0.5, j + 0.5), w = landAf(x, z); let g = GROND.GRAS;
    if (h < -BALANS.waterDiep) g = GROND.DIEP; else if (h < -0.02) g = GROND.ONDIEP; else if (w > -1.6) g = GROND.OEVER; else if (hellingOp(kaart, i + 0.5, j + 0.5) > B.maxHelling) g = GROND.ROTS; else if (weg(x, z) < 0.9) g = GROND.WEG; else if (mag(x, z) && bosWaarde(x, z) > drempel) g = GROND.BOS;
    for (const [a, b] of beeld(i, j)) { kaart.grond[b * N + a] = g; kaart.vrij[b * N + a] = g === GROND.DIEP || g === GROND.ROTS ? 0 : 1; }
  }

  const zet = (lijst, o) => draaiing(o.x - H, o.z - H).forEach(([x, z], k) => lijst.push({ ...o, x: x + H, z: z + H, draai: o.draai - k * P2 / F }));
  const bezet = new Uint8Array(N * N), merk = (i, j, v) => { for (const [a, b] of beeld(i, j)) bezet[b * N + a] = bezet[b * N + a] && v === 2 ? bezet[b * N + a] : v; };
  const droog = (i, j) => { const t = j * N + i; return i > 1 && j > 1 && i < N - 2 && j < N - 2 && !bezet[t] && (kaart.grond[t] === GROND.GRAS || kaart.grond[t] === GROND.BOS) && hoogteOpKaart(kaart, i + 0.5, j + 0.5) > 0.12; };
  const groep = (wat, aantal, mx, mz) => {
    const uit = [], rand = [[Math.floor(mx), Math.floor(mz)]], gezien = new Set(), los = wat === 'schaap' || wat === 'bosje', vol = new Set();
    while (rand.length && uit.length < aantal) { const [i, j] = rand.splice((rng() * Math.min(rand.length, los ? 9 : 3)) | 0, 1)[0], s = j * N + i; if (gezien.has(s)) continue; gezien.add(s); if (vol.has(s) || !droog(i, j) || (wat !== 'schaap' && startAf(i + 0.5 - H, j + 0.5 - H) < 8)) continue; uit.push([i, j]); for (const [a, b] of beeld(i, j)) vol.add(b * N + a); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) rand.push([i + a, j + b]); }
    if (uit.length < aantal) return false;
    for (const [i, j] of uit) { if (wat === 'bosje') { const r = rng(); zet(kaart.bomen, { x: i + 0.3 + rng() * 0.4, z: j + 0.3 + rng() * 0.4, soort: r < 0.5 ? BOOM.EIK : r < 0.8 ? BOOM.BEUK : BOOM.BERK, draai: rng() * 6.283, maat: 0.85 + rng() * 0.35 }); } else zet(kaart.bronnen, { soort: wat, x: i + 0.5, z: j + 0.5, draai: rng() * 6.283 }); merk(i, j, 1); if (wat !== 'bosje') for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) merk(i + a, j + b, 2); }
    return true;
  };
  const st = starts[0], hoek0 = rng() * 6.283; BALANS.startBronnen.forEach(([wat, aantal, van, tot], n) => { for (let p = 0; p < 420; p++) { const a = hoek0 + n * 2.2 + (rng() - 0.5) * (0.8 + p * 0.05), d = van + rng() * (tot - van) + (p > 120 ? 2 : 0); if (groep(wat, aantal, st.x + Math.cos(a) * d, st.z + Math.sin(a) * d)) return; } });
  const rondes = Math.max(1, Math.round(N * N / 9216 * 2 / F)); for (let r = 0; r < rondes; r++) for (const [wat, aantal] of T.ver || BALANS.verreBronnen) for (let p = 0; p < 260; p++) { const x = 5 + rng() * (N - 10), z = 5 + rng() * (N - 10); if (startAf(x - H, z - H) > (soort === 'eilanden' && p > 150 ? 14 : 19) && groep(wat, aantal, x, z)) break; }

  for (let t = 0; t < N * N; t++) {
    const i = t % N, j = (t / N) | 0; if (!eerste(i, j)) continue; const g = kaart.grond[t], x = i + 0.5 - H, z = j + 0.5 - H, px = i + 0.5 + (rng() - 0.5) * 0.62, pz = j + 0.5 + (rng() - 0.5) * 0.62, draai = rng() * P2, r = rng(), r2 = rng(), r3 = rng(), kust = ondiep(x, z) < 0.05;
    if (bezet[t]) { /* hier ligt al iets */ } else if (g === GROND.BOS && r < B.bosDichtheid) { const s = gem(x, z, 0.045, kiem + 733, 2) + (r2 - 0.5) * 0.25 + (T.spar || 0); zet(kaart.bomen, { x: px, z: pz, soort: s > 0.12 ? BOOM.SPAR : s > -0.16 ? (r2 < 0.55 ? BOOM.EIK : BOOM.BEUK) : r2 < 0.45 ? BOOM.BERK : BOOM.BEUK, draai, maat: 0.8 + r3 * 0.42 }); }
    else if (g === GROND.GRAS && r < B.losseBomen && startAf(x, z) > B.startVlak && weg(x, z) > 1.8) zet(kaart.bomen, { x: px, z: pz, soort: r2 < 0.5 ? BOOM.EIK : r2 < 0.75 ? BOOM.BERK : BOOM.BEUK, draai, maat: 0.95 + r3 * 0.35 });
    else if (g === GROND.OEVER && r < (T.zee ? 0.012 : 0.035) && kust) zet(kaart.bomen, { x: px, z: pz, soort: BOOM.WILG, draai, maat: 0.9 + r3 * 0.3 });
    else if ((g === GROND.GRAS || g === GROND.OEVER) && r < B.rotsen * 3 && r > B.rotsen * 2 && startAf(x, z) > B.startVlak) zet(kaart.rotsen, { x: px, z: pz, soort: r2 < 0.5 ? 0 : 1, draai, maat: 0.45 + r3 * 0.75 });
    if (g === GROND.ONDIEP && ondiep(x, z) > 0.3 && r3 < 0.3) zet(kaart.rotsen, { x: px, z: pz, soort: 1, draai, maat: 0.25 + r2 * 0.3 });
    if ((g === GROND.OEVER || g === GROND.ONDIEP) && kust && gem(x, z, 0.17, kiem + 5, 2) > (T.zee ? 0.22 : -0.1)) for (let k = 0; k < 4; k++) { const rx = i + rng(), rz = j + rng(), rh = hoogteOpKaart(kaart, rx, rz), d = rng() * 6.28, m = 0.75 + rng() * 0.5; if (rh > -0.22 && rh < 0.1) zet(kaart.riet, { x: rx, z: rz, soort: 0, draai: d, maat: m }); }
    if (g === GROND.GRAS && bezet[t] !== 1) { const wei = gem(x, z, 0.11, kiem + 55, 2) + (T.bloei || 0), n = wei > 0.12 ? 3 : r < 0.5 ? 1 : 0; for (let k = 0; k < n; k++) zet(kaart.bloemen, { x: i + rng(), z: j + rng(), soort: wei > 0.12 && rng() < 0.6 ? 1 + ((rng() * 3) | 0) : 0, draai: rng() * 6.28, maat: 0.7 + rng() * 0.6 }); } else if (g === GROND.BOS && r2 < 0.45) zet(kaart.bloemen, { x: i + rng(), z: j + rng(), soort: 4, draai: rng() * 6.28, maat: 0.7 + rng() * 0.6 });
  }
  // Vaste garantie: over land zijn alle buren te bereiken. Staat er toch iets dicht, dan komt er een smalle doorgang.
  if (soort !== 'eilanden') {
    const dicht = new Uint8Array(N * N); for (const b of kaart.bomen) { const t = tegelVan(kaart, b.x, b.z); if (t >= 0) dicht[t] = 1; } for (const r of kaart.rotsen) { const t = tegelVan(kaart, r.x, r.z); if (t >= 0 && r.maat > 0.7) dicht[t] = 1; } for (let t = 0; t < N * N; t++) if (kaart.grond[t] === GROND.ROTS) dicht[t] = 2;
    const van = new Int32Array(N * N).fill(-2), a0 = tegelVan(kaart, st.x, st.z), doel = tegelVan(kaart, starts[1].x, starts[1].z), lagen = [[a0]]; van[a0] = -1; for (let l = 0; l < lagen.length && van[doel] === -2; l++) for (let q = 0; q < (lagen[l]?.length || 0); q++) { const t = lagen[l][q], i = t % N, j = (t / N) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = i + a, d = j + b, s = d * N + c; if (c < 1 || d < 1 || c > N - 2 || d > N - 2 || van[s] !== -2 || kaart.grond[s] === GROND.DIEP) continue; van[s] = t; (lagen[l + (dicht[s] ? 9 : 0)] ??= []).push(s); } if (!lagen[l + 1]) lagen[l + 1] = []; if (lagen.length > 4000) break; }
    const open = new Set(); if (van[doel] !== -2) for (let t = doel; t !== -1; t = van[t]) if (dicht[t]) for (const [a, b] of beeld(t % N, (t / N) | 0)) open.add(b * N + a);
    if (open.size) { const weg_ = (l) => l.filter((o) => !open.has(tegelVan(kaart, o.x, o.z))); kaart.bomen = weg_(kaart.bomen); kaart.rotsen = weg_(kaart.rotsen); for (const t of open) if (kaart.grond[t] === GROND.ROTS) { kaart.grond[t] = GROND.GRAS; kaart.vrij[t] = 1; } }
  }
  kaart.bomen.forEach((b, n) => { const t = tegelVan(kaart, b.x, b.z); if (t >= 0) { kaart.boomOp[t] = n; kaart.vrij[t] = 0; } }); for (const r of kaart.rotsen) { const t = tegelVan(kaart, r.x, r.z); if (t >= 0 && r.maat > 0.7) kaart.vrij[t] = 0; }

  // Herten in kuddes op bereikbaar land, vis in het diepe water niet ver van de kust.
  const vol = new Set(), te = bereikbaar(kaart, st.x, st.z), W = BALANS.wild; for (const b of kaart.bronnen) vol.add(tegelVan(kaart, b.x, b.z));
  for (let k = 0; k < Math.round((T.wild ?? W.perRonde) * rondes); k++) for (let p = 0; p < 260; p++) { const mx = 5 + rng() * (N - 10), mz = 5 + rng() * (N - 10), sd = startAf(mx - H, mz - H); if (sd < (soort === 'eilanden' ? 10 : W.afstand) || (k < 1 && sd > W.afstand + 9)) continue; const l = [];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = Math.floor(mx) + a, j = Math.floor(mz) + b, t = j * N + i; if (i > 1 && j > 1 && i < N - 2 && j < N - 2 && (kaart.grond[t] === GROND.GRAS || kaart.grond[t] === GROND.BOS) && te[t] && beeld(i, j).every(([c, d]) => !vol.has(d * N + c))) l.push(t); }
    if (l.length < 9) continue; for (let n = 0; n < W.kudde; n++) { const t = l.splice(rng() * l.length | 0, 1)[0], i = t % N, j = (t / N) | 0; if (vol.has(t)) continue; for (const [a, b] of beeld(i, j)) vol.add(b * N + a); zet(kaart.bronnen, { soort: 'hert', x: i + 0.5, z: j + 0.5, draai: rng() * 6.283 }); } break; }
  if (T.vis) { const l = []; for (let t = 0; t < N * N; t++) { const i = t % N, j = (t / N) | 0; if (!eerste(i, j) || i < 3 || j < 3 || i > N - 4 || j > N - 4 || kaart.grond[t] !== GROND.DIEP) continue; const w = landAf(i + 0.5 - H, j + 0.5 - H); if (w > 2.4 && w < 11) l.push([i, j, startAf(i + 0.5 - H, j + 0.5 - H)]); } const n = Math.round(T.vis * N * N / 9216 * 2 / F), er = []; l.sort((a, b) => a[2] - b[2]);
    for (let k = 0, p = 0; k < n && p < 900 && l.length; p++) { const q = l[Math.floor((k < n / 2 ? rng() * 0.3 : rng()) * l.length)]; if (er.some((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) < 3.2)) continue; er.push(...beeld(q[0], q[1])); zet(kaart.bronnen, { soort: 'vis', x: q[0] + 0.5, z: q[1] + 0.5, draai: rng() * 6.283 }); k++; } }

  rondom((i, j, x, z, alle) => {
    const w = landAf(x, z), h = hoogte[j * breed + i], n = ruis2(x * 0.9, z * 0.9, kiem + 9) * 0.5, ds = startAf(x, z); let aarde = (1 - glad(0.35, 1.25, weg(x, z) + n * 0.5)) * 0.95;
    aarde = Math.max(aarde, (1 - glad(1.2, 4.8, ds + n * 2.2)) * 0.8, glad(0.3, 0.62, gem(x, z, 0.2, kiem + 31, 3)) * 0.5); const zand = Math.max(1 - glad(0.02, 0.3, h + n * 0.1), (1 - glad(0.2, T.zee ? 2.6 : 1.7, -w + n)) * 0.85);
    const verf = [aarde, zand, glad(0.42, 0.75, hellingOp(kaart, x + H, z + H) + n * 0.12), mag(x, z) ? glad(drempel - 0.12, drempel + 0.06, bosWaarde(x, z) + n * 0.06) : 0]; for (const p of alle) for (let q = 0; q < 4; q++) kaart.splat[p * 4 + q] = klem(verf[q], 0, 1) * 255;
  });
  return kaart;
}

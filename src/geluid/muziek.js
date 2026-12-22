// Muziek: eigen melodieën, geschreven als noten, en de instrumenten die ze spelen. Alles wordt in code berekend.
import { SR, baan, slagtonen, zeef, ruis, erbij, val, maat, snaar, tabel, toon } from './golf.js';
import { maakRng } from '../kern/rng.js';

export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const NOOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (t) => { const [, n, k, o] = /^([A-G])([#b]?)(\d)$/.exec(t); return NOOT[n] + (k === '#' ? 1 : k === 'b' ? -1 : 0) + (+o + 1) * 12; };
// 'D4/3 E4/1 -/2 | ...' : noot en lengte in achtsten; - is rust, | is alleen voor de leesbaarheid.
export function lees(s) { const uit = []; let t = 0; for (const w of s.split(/[\s|]+/)) { if (!w) continue; const [n, l] = w.split('/'); if (n !== '-') uit.push({ t, l: +l, m: midi(n) }); t += +l; } return { noten: uit, lang: t }; }

// ---------- Instrumenten ----------
const vorm = (n, f) => tabel(Array.from({ length: n }, (_, i) => f(i + 1)));
const T = { fluit: vorm(6, (h) => [1, 0.32, 0.14, 0.05, 0.03, 0.01][h - 1]), schalmei: vorm(22, (h) => (h < 3 ? 0.5 : h < 8 ? 1 : 0.5) / h ** 0.55), vedel: vorm(26, (h) => (h % 2 ? 1 : 0.72) / h ** 1.05), hoorn: vorm(12, (h) => [1, 0.8, 0.6, 0.45, 0.3, 0.2, 0.14, 0.09, 0.06, 0.04, 0.02, 0.01][h - 1]), lier: vorm(30, (h) => 1 / h ** 0.75), orgel: tabel([1, 0.7, 0.25, 0.5, 0, 0.18, 0, 0.3, 0, 0, 0, 0.08]) };
const LANG = 4.2;
export const INSTRUMENT = { // gain = onderlinge balans, plek = links/rechts, los = uitsterven na de noot, van/tot = bereik
  luit: { gain: 0.55, plek: -0.25, los: 0.5, van: 38, tot: 84, maak: (f, r) => snaar(f, 2.2, { r, helder: 0.55, naklank: 0.9965 }) },
  harp: { gain: 0.5, plek: 0.3, los: 1.4, van: 38, tot: 88, maak: (f, r) => snaar(f, 3, { r, helder: 0.34, naklank: 0.9982, plek: 0.42 }) },
  fluit: { gain: 0.34, plek: 0.12, los: 0.09, van: 60, tot: 90, maak: (f, r) => toon(T.fluit, f, LANG, { op: 0.06, tril: 0.007, tempo: 4.9, adem: 0.09, r }) },
  schalmei: { gain: 0.2, plek: 0.15, los: 0.05, van: 55, tot: 84, maak: (f, r) => zeef(toon(T.schalmei, f, LANG, { op: 0.025, tril: 0.005, r }), 'laag', 3400) },
  vedel: { gain: 0.26, plek: -0.12, los: 0.14, van: 38, tot: 84, maak: (f, r) => zeef(toon(T.vedel, f, LANG, { op: 0.11, tril: 0.006, stemmen: [0, 0.0035, -0.003], r }), 'laag', 2300) },
  hoorn: { gain: 0.34, plek: 0.2, los: 0.12, van: 38, tot: 76, maak: (f, r) => zeef(toon(T.hoorn, f, LANG, { op: 0.07, tril: 0.003, stemmen: [0, 0.002], r }), 'laag', (t) => 600 + 1500 * Math.min(1, t / 0.25)) },
  lier: { gain: 0.13, plek: 0, los: 0.3, van: 36, tot: 70, maak: (f, r) => { const x = zeef(toon(T.lier, f, LANG, { op: 0.2, tril: 0.002, stemmen: [0, 0.0015], r }), 'laag', 1500); for (let i = 0; i < x.length; i++) x[i] *= 0.86 + 0.14 * Math.sin(i / SR * 21); return x; } },
  koor: { gain: 0.26, plek: 0, los: 0.5, van: 45, tot: 82, maak: (f, r) => { const b = toon(T.lier, f, LANG, { op: 0.35, tril: 0.008, tempo: 4.6, vanaf: 0.1, stemmen: [0, 0.006, -0.005, 0.0025], r }), o = baan(LANG); for (const [z, a, q] of [[620, 1, 4], [1050, 0.7, 5], [2600, 0.22, 6]]) erbij(o, zeef(Float32Array.from(b), 'band', z, q), 0, a); erbij(o, zeef(b, 'laag', 420), 0, 0.5); return o; } },
  orgel: { gain: 0.17, plek: 0, los: 0.2, van: 36, tot: 88, maak: (f, r) => toon(T.orgel, f, LANG, { op: 0.05, tril: 0, stemmen: [0, 0.0012], r }) },
  klok: { gain: 0.2, plek: 0.1, los: 2, van: 55, tot: 84, maak: (f, r) => { const o = baan(3.4); slagtonen(o, 0, [[f * 0.5, 0.5, 1.2], [f, 1, 0.95], [f * 1.19, 0.4, 0.6], [f * 1.5, 0.3, 0.45], [f * 2, 0.5, 0.45], [f * 2.6, 0.2, 0.25]], r, 0.0008); return o; } },
};
const SLAG = {
  trom: (r) => { const o = baan(0.8); slagtonen(o, 0, [[74, 1, 0.16], [118, 0.6, 0.1], [186, 0.35, 0.06], [260, 0.2, 0.04]], r, 0.01); erbij(o, ruis(0.05, r, val(0.01), [['laag', 1800]]), 0, 0.4); return o; },
  tik: (r) => { const o = baan(0.3); slagtonen(o, 0, [[210, 0.8, 0.05], [390, 0.5, 0.035], [640, 0.3, 0.02]], r, 0.02); erbij(o, ruis(0.05, r, val(0.008), [['band', 2200, 0.8]]), 0, 0.6); return o; },
  bellen: (r) => { const o = baan(0.35); for (let i = 0; i < 5; i++) slagtonen(o, i * 0.012, [[4200 + r() * 2500, 0.3, 0.05], [6800 + r() * 2000, 0.2, 0.04]], r, 0.05); erbij(o, ruis(0.12, r, val(0.03), [['hoog', 5000]]), 0, 0.4); return o; },
  pauk: (r) => { const o = baan(1.8); slagtonen(o, 0, [[73.4, 1, 0.42], [110, 0.6, 0.3], [147, 0.35, 0.2], [184, 0.2, 0.12]], r, 0.003); erbij(o, ruis(0.08, r, val(0.015), [['laag', 900]]), 0, 0.5); return o; },
};
export const SLAGGAIN = { trom: 0.5, tik: 0.3, bellen: 0.13, pauk: 0.55 };
const STAP = 4; // een berekende noot dient voor vier halve tonen
export const basisnoot = (naam, m) => { const I = INSTRUMENT[naam]; return Math.min(I.tot, Math.max(I.van, Math.round((m - I.van) / STAP) * STAP + I.van)); };
export function maakNoot(naam, m) { const r = maakRng(m * 71 + naam.length * 13); return SLAG[naam] ? maat(SLAG[naam](r)) : maat(INSTRUMENT[naam].maak(hz(m), r), 0.9, 0.05); }

// ---------- Stukken ----------
// akk: een akkoord per maat. slag: ritme per achtste. delen: welke melodie, en wie er dan meespeelt.
const AKK = { Dm: [50, 57, 62, 65], D: [50, 57, 62, 66], C: [48, 55, 60, 64], F: [53, 57, 60, 65], Am: [45, 52, 57, 60], A: [45, 52, 57, 61], G: [43, 50, 55, 59], Gm: [43, 50, 55, 58], Em: [52, 55, 59, 64], Bb: [46, 53, 58, 62] };
export const STUKKEN = {
  titel: { naam: 'Van riet tot troon', tel: 0.36, maat: 8, wijs: {
    A: ['D4/3 E4/1 F4/2 A4/2 | G4/3 F4/1 E4/4 | F4/2 G4/2 A4/2 C5/2 | A4/6 -/2 | D5/3 C5/1 A4/2 G4/2 | F4/2 G4/2 A4/4 | G4/2 F4/1 E4/1 D4/2 C4/2 | D4/8', 'Dm C F Am Dm F C Dm'],
    B: ['F4/2 A4/2 C5/3 B4/1 | A4/2 G4/2 A4/4 | D5/2 E5/2 F5/3 E5/1 | D5/2 C5/2 D5/4 | C5/3 B4/1 A4/2 G4/2 | A4/2 F4/2 G4/4 | F4/2 E4/2 D4/2 E4/2 | D4/8', 'F Am Dm Dm C F Dm Dm'] },
    delen: [['A', { harp: 'golf' }], ['A', { fluit: 'wijs', harp: 'golf', vedel: 'lang' }], ['B', { vedel: 'wijs', harp: 'golf', koor: 'lang', pauk: 'x.......' }], ['A', { hoorn: 'wijs-12', vedel: 'lang', harp: 'golf', pauk: 'x...x...' }]] },
  hoeve: { naam: 'Rook boven de hoeve', tel: 0.3, maat: 6, bourdon: [38, 45], wijs: {
    A: ['A4/3 G4/1 A4/2 | C5/3 A4/3 | G4/3 E4/1 G4/2 | A4/6 | A4/3 G4/1 E4/2 | D4/3 E4/3 | G4/2 E4/1 D4/2 C4/1 | D4/6', 'Dm F C Am Am Dm C Dm'],
    B: ['D5/3 C5/1 D5/2 | E5/3 C5/3 | D5/2 C5/1 A4/3 | G4/6 | A4/3 C5/1 A4/2 | G4/3 E4/3 | D4/2 E4/1 G4/2 E4/1 | D4/6', 'Dm C Dm G F C G Dm'],
    C: ['D4/3 F4/3 | E4/3 C4/3 | D4/2 E4/1 F4/2 G4/1 | A4/6 | C5/2 A4/1 G4/3 | F4/2 G4/1 E4/3 | D4/3 C4/3 | D4/6', 'Dm C Dm Am F Dm G Dm'] },
    delen: [['A', { luit: 'golf', lier: 'bourdon' }], ['A', { fluit: 'wijs', luit: 'golf' }], ['B', { fluit: 'wijs', luit: 'golf', trom: 'x..x..' }], ['C', { luit: 'wijs', lier: 'bourdon', trom: 'x..x.x' }], ['A', { fluit: 'wijs', luit: 'golf', vedel: 'lang', trom: 'x..x..' }], ['C', { luit: 'wijs', lier: 'bourdon' }]] },
  burcht: { naam: 'De wacht op de muur', tel: 0.235, maat: 6, bourdon: [45, 52], wijs: {
    A: ['A4/2 B4/1 C5/1 B4/2 | A4/2 E4/4 | G4/2 A4/1 B4/1 G4/2 | A4/6 | C5/2 D5/1 E5/1 D5/2 | C5/2 A4/4 | B4/2 G4/2 B4/2 | A4/6', 'Am Am G Am C F G Am'],
    B: ['E5/3 D5/1 C5/2 | D5/3 C5/1 B4/2 | C5/3 B4/1 A4/2 | G4/2 E4/4 | A4/2 C5/2 E5/2 | D5/2 B4/2 G4/2 | A4/1 B4/1 C5/1 B4/1 G4/2 | A4/6', 'C G Am Em Am G F Am'],
    C: ['E4/2 A4/2 A4/2 | G4/1 F4/1 E4/4 | D4/2 F4/2 A4/2 | G4/2 E4/4 | E4/2 A4/2 C5/2 | B4/1 A4/1 G4/4 | F4/2 D4/2 E4/2 | A4/6', 'Am C Dm Em Am G Dm Am'] },
    delen: [['A', { luit: 'wijs', bellen: 'x.....' }], ['A', { luit: 'wijs', vedel: 'lang', tik: 'x.x.xx', bellen: 'x...x.' }], ['B', { vedel: 'wijs', luit: 'golf', trom: 'x...x.', tik: '..x..x' }], ['C', { luit: 'wijs', lier: 'bourdon' }], ['B', { fluit: 'wijs', vedel: 'wijs-12', luit: 'golf', trom: 'x.x.x.', bellen: '..x..x' }], ['A', { luit: 'wijs', vedel: 'lang' }]] },
  steden: { naam: 'Marktdag onder de trapgevels', tel: 0.185, maat: 6, bourdon: [43, 50], wijs: {
    A: ['G4/2 A4/1 B4/2 C5/1 | D5/2 B4/1 G4/3 | F4/2 G4/1 A4/2 B4/1 | C5/2 A4/1 F4/3 | G4/2 A4/1 B4/2 C5/1 | D5/2 E5/1 D5/3 | C5/2 B4/1 A4/2 F4/1 | G4/6', 'G G F F G G F G'],
    B: ['D5/1 D5/1 D5/1 E5/2 D5/1 | C5/1 C5/1 C5/1 D5/2 C5/1 | B4/2 D5/1 C5/2 A4/1 | B4/3 G4/3 | D5/2 F5/1 E5/2 D5/1 | C5/2 E5/1 D5/2 C5/1 | B4/2 A4/1 G4/1 A4/1 F4/1 | G4/6', 'G C G G Dm C G G'],
    C: ['B4/3 G4/3 | A4/3 F4/3 | G4/2 A4/1 B4/3 | C5/3 A4/3 | D5/3 B4/3 | C5/2 B4/1 A4/3 | G4/2 F4/1 A4/2 F4/1 | G4/6', 'G F G F G Am C G'] },
    delen: [['A', { luit: 'wijs', lier: 'bourdon', tik: 'x.xx.x' }], ['A', { schalmei: 'wijs', luit: 'golf', trom: 'x..x..', tik: 'x.xx.x' }], ['B', { schalmei: 'wijs', lier: 'bourdon', trom: 'x..x.x', bellen: 'x.xx.x' }], ['C', { vedel: 'wijs', harp: 'golf' }], ['A', { fluit: 'wijs+12', luit: 'golf', tik: 'x.xx.x', bellen: '..x..x' }], ['B', { schalmei: 'wijs', vedel: 'lang', luit: 'golf', trom: 'x..x.x', bellen: 'x.xx.x' }], ['C', { harp: 'wijs', vedel: 'lang' }]] },
  hertogen: { naam: 'Hof van de hertog', tel: 0.31, maat: 8, wijs: {
    A: ['A4/4 D5/4 | C5/2 B4/2 A4/4 | G4/2 A4/2 B4/2 G4/2 | A4/8 | F4/4 A4/4 | G4/2 F4/2 E4/4 | F4/2 E4/2 D4/2 C4/2 | D4/8', 'Dm F G Am Dm C F Dm'],
    B: ['D5/3 E5/1 F5/4 | E5/2 D5/2 C5/4 | D5/2 C5/2 B4/2 D5/2 | C5/4 A4/4 | A4/3 B4/1 C5/4 | B4/2 A4/2 G4/4 | A4/2 F4/2 E4/2 C4/2 | D4/8', 'Dm C G F Am G F Dm'],
    C: ['D4/3 E4/1 F4/2 A4/2 | G4/3 F4/1 E4/4 | F4/2 G4/2 A4/2 C5/2 | A4/6 -/2 | D5/3 C5/1 A4/2 G4/2 | F4/2 G4/2 A4/4 | G4/2 F4/1 E4/1 D4/2 C4/2 | D4/8', 'Dm C F Am Dm F C Dm'] },
    delen: [['A', { harp: 'golf', orgel: 'lang' }], ['A', { vedel: 'wijs', harp: 'golf', koor: 'lang' }], ['B', { hoorn: 'wijs-12', vedel: 'lang', harp: 'golf', pauk: 'x...x...', klok: 'eerst' }], ['C', { luit: 'wijs', harp: 'golf' }], ['B', { vedel: 'wijs', koor: 'lang', orgel: 'lang', harp: 'golf', pauk: 'x.......' }], ['C', { fluit: 'wijs', harp: 'golf', vedel: 'lang' }]] },
  gevecht: { naam: 'Schildmuur', tel: 0.19, maat: 8, bourdon: [38, 45], wijs: {
    A: ['D4/4 A4/4 | Bb4/4 A4/4 | G4/4 F4/2 G4/2 | A4/8 | D5/4 C5/4 | Bb4/4 A4/4 | G4/2 F4/2 E4/4 | D4/8', 'Dm Bb Gm Am Dm Gm C Dm'],
    B: ['D4/2 D4/1 E4/1 F4/2 D4/2 | F4/2 F4/1 G4/1 A4/2 F4/2 | G4/2 G4/1 A4/1 Bb4/2 G4/2 | A4/2 G4/1 F4/1 E4/4 | D4/2 D4/1 E4/1 F4/2 A4/2 | Bb4/2 A4/1 G4/1 A4/4 | G4/1 F4/1 E4/2 F4/1 E4/1 C4/2 | D4/8', 'Dm F Gm Am Dm Gm C Dm'] },
    delen: [['A', { lier: 'bourdon', trom: 'x..x..x.', pauk: 'x.......' }], ['A', { hoorn: 'wijs-12', lier: 'bourdon', trom: 'x..x..x.', tik: 'x.xxx.xx', pauk: 'x...x...' }], ['B', { vedel: 'wijs', luit: 'golf', trom: 'x..x..x.', tik: 'x.xxx.xx' }], ['A', { hoorn: 'wijs-12', koor: 'lang', trom: 'x.xx.xx.', pauk: 'x...x.x.' }], ['B', { vedel: 'wijs', schalmei: 'wijs', lier: 'bourdon', trom: 'x..x..x.', tik: 'x.xxx.xx', pauk: 'x.......' }]] },
  winst: { naam: 'Overwinning', tel: 0.27, maat: 8, eenmaal: true, wijs: { A: ['D4/2 F4/1 A4/1 D5/4 | C5/2 D5/2 E5/2 C5/2 | F5/3 E5/1 D5/2 C5/2 | D5/8', 'Dm C F D'] }, delen: [['A', { hoorn: 'wijs-12', vedel: 'wijs', harp: 'golf', koor: 'lang', pauk: 'x.x.x...', klok: 'eerst' }]] },
  verlies: { naam: 'Nederlaag', tel: 0.42, maat: 8, eenmaal: true, wijs: { A: ['A4/3 G4/1 F4/4 | E4/3 D4/1 C4/4 | F4/2 E4/2 D4/2 C4/2 | D4/8', 'Dm C Bb Dm'] }, delen: [['A', { vedel: 'wijs', koor: 'lang', harp: 'golf', pauk: 'x.......' }]] },
};
export const TIJDPERKSTUK = ['hoeve', 'burcht', 'steden', 'hertogen'];

// Zet een deel van een stuk om in losse noten: { t, l (seconden), i (instrument), m, v }.
export function speelDeel(stuk, nr, r) {
  const S = STUKKEN[stuk], [w, wie] = S.delen[nr % S.delen.length], [tekst, akkT] = S.wijs[w], W = lees(tekst), akk = akkT.split(' ').map((a) => AKK[a]), M = S.maat, uit = [], q = S.tel;
  const los = () => (r() - 0.5) * 0.014, zet = (t, l, i, m, v) => uit.push({ t: Math.max(0, t * q + los()), l: l * q, i, m, v: v * (0.9 + r() * 0.2) });
  for (const [i, hoe] of Object.entries(wie)) {
    if (hoe.startsWith('wijs')) { const op = +hoe.slice(4) || 0; for (const n of W.noten) { zet(n.t, n.l * 0.96, i, n.m + op, n.t % M === 0 ? 1 : 0.84); if ((i === 'luit' || i === 'fluit') && n.l >= 4 && r() < 0.35) zet(n.t - 0.28, 0.26, i, n.m + op + 2, 0.45); } }
    else if (hoe === 'golf') akk.forEach((a, b) => { const P = M === 6 ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 3, 2, 1, 2, 1]; P.forEach((p, k) => zet(b * M + k, 2.6, i, a[p] + (i === 'harp' && k && p > 1 ? 12 : 0), k ? 0.42 : 0.62)); });
    else if (hoe === 'lang') akk.forEach((a, b) => { zet(b * M, M * 0.99, i, a[0] < 45 ? a[0] + 12 : a[0], 0.5); zet(b * M, M * 0.99, i, a[2], 0.42); if (i === 'koor') zet(b * M, M * 0.99, i, a[3], 0.42); });
    else if (hoe === 'bourdon') for (let b = 0; b < akk.length; b += 2) for (const m of S.bourdon) zet(b * M, M * 2, i, m, 0.8);
    else if (hoe === 'eerst') { zet(0, 8, i, 62, 0.8); zet(4 * M, 8, i, 69, 0.6); }
    else for (let b = 0; b < akk.length; b++) for (let k = 0; k < M; k++) if (hoe[k] === 'x') zet(b * M + k, 1, i, 60, k ? 0.62 + r() * 0.16 : 1);
  }
  return { noten: uit.sort((a, b) => a.t - b.t), lang: W.lang * q };
}

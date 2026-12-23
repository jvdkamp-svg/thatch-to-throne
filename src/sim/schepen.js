// Varen, vissen en overzetten. Hoort bij Spel (zie spel.js). Schepen gebruiken dezelfde looproutes, maar dan over diep water.
import { BALANS } from '../balans.js';
import { tegelVan, GROND } from './kaart.js';

export const schepen = {
  vaart(e) { return !!BALANS.eenheden[e.soort]?.vaart; },
  // Hoeveel aaneengesloten vaarwater hoort bij deze tegel?
  zeeGrootte(t) { const v = this.vaar; this.vaar = true; const G = this.pv.gebiedVoor('z', this.vrij), nr = this.pv.kaarten.z.nr; if (this.zeeNr !== nr) { this.zeeNr = nr; this.zeeMaat = new Map(); for (const q of G) if (q) this.zeeMaat.set(q, (this.zeeMaat.get(q) || 0) + 1); } this.vaar = v; return this.zeeMaat.get(G[t]) || 0; },
  // Een haven staat in het water, tegen de kant, aan genoeg vaarwater.
  havenPlek(i, j, m) {
    let land = false, zee = 0; const N = this.N; for (let b = -1; b <= m; b++) for (let a = -1; a <= m; a++) { if ((a >= 0 && a < m && b >= 0 && b < m) || (a !== -1 && a !== m && b !== -1 && b !== m)) continue; if ((a === -1 || a === m) && (b === -1 || b === m)) continue; const x = i + a, z = j + b, t = z * N + x; if (x < 0 || z < 0 || x >= N || z >= N) continue; const g = this.kaart.grond[t]; if (g === GROND.DIEP) zee = Math.max(zee, this.op[t] > 0 ? 0 : this.zeeGrootte(t)); else if (this.kaart.vrij[t] && this.op[t] <= 0) land = true; }
    return !land ? 'Zet hem tegen de kant' : zee < BALANS.vaarwater ? 'Hier is te weinig diep water' : '';
  },
  // Schepen raken elkaar en wie aan de kant staat; slagwapens komen niet bij een schip.
  kanRaken(e, d) { const V = this.eig(e).val, schip = !this.isGebouw(d) && this.vaart(d), zelf = this.vaart(e); if (BALANS.eenheden[e.soort].weerloos) return false; if (V.alleenSchip) return schip || d.soort === 'haven'; if (schip && !zelf && V.bereik <= 2) return false; return !V.alleenGebouw || this.isGebouw(d); },

  // ---------- Aan boord en aan land ----------
  boordRuim(s) { return (BALANS.eenheden[s.soort].laadruim || 0) - (s.aanBoord?.length || 0) - [...this.eenheden.values()].reduce((n, e) => n + (e.taak?.soort === 'instap' && e.taak.doel === s.id ? 1 : 0), 0); },
  stapIn(wie, schip, erbij) {
    const L = wie.filter((e) => !this.vaart(e)); if (!L.length || !BALANS.eenheden[schip.soort].laadruim) return { fout: 'Dat kan niet' }; const ruim = this.boordRuim(schip); if (ruim <= 0) return { fout: 'Het schip is vol' };
    L.sort((a, b) => Math.hypot(a.x - schip.x, a.z - schip.z) - Math.hypot(b.x - schip.x, b.z - schip.z)); for (const e of L.slice(0, ruim)) this.geef(e, { soort: 'instap', doel: schip.id }, erbij);
    // Het schip komt zelf naar de kant waar de groep staat.
    if (!schip.taak || schip.taak.soort === 'loop') { const mx = L.reduce((a, e) => a + e.x, 0) / L.length, mz = L.reduce((a, e) => a + e.z, 0) / L.length, p = this.aanlegplek(schip, mx, mz, L[0]); if (p) { this.vaar = true; this.geefTaak(schip, { soort: 'loop', x: p.x, z: p.z }); this.vaar = false; } }
    return L.length > ruim ? { fout: `Er passen nog ${ruim} aan boord` } : {};
  },
  // De plek op het water waar je het dichtst bij (x, z) kunt aanleggen; het land ernaast hoort bij hetzelfde stuk land.
  aanlegplek(schip, x, z) {
    const N = this.N, K = this.kaart, w = this.wiens; this.wiens = schip.speler; this.vaar = false; let lt = tegelVan(K, x, z); if (lt < 0 || !this.vrij(lt)) lt = this.dichtsteVrij(x, z, 12); if (lt < 0) { this.wiens = w; return null; } const land = this.pv.gebiedVoor(schip.speler, this.vrij), lg = land[lt];
    this.vaar = true; const zee = this.pv.gebiedVoor('z', this.vrij), st = tegelVan(K, schip.x, schip.z), zg = zee[st] || zee[Math.max(0, this.dichtsteVrij(schip.x, schip.z))]; this.vaar = false; let best = null, bd = 1e9;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const t = j * N + i; if (zee[t] !== zg) continue; const d = Math.hypot(i + 0.5 - x, j + 0.5 - z) + Math.hypot(i + 0.5 - schip.x, j + 0.5 - schip.z) * 0.05; if (d >= bd) continue; let ok = false; for (let b = -2; b <= 2 && !ok; b++) for (let a = -2; a <= 2 && !ok; a++) { const c = i + a, q = j + b; if (c >= 0 && q >= 0 && c < N && q < N && land[q * N + c] === lg) ok = true; } if (ok) { bd = d; best = { x: i + 0.5, z: j + 0.5, ver: d, land: lg }; } }
    this.wiens = w; return best;
  },
  instapStap(e, k) {
    const s = this.eenheden.get(k.doel); if (!s || (s.aanBoord?.length || 0) >= BALANS.eenheden[s.soort].laadruim) { this.laatLos(e); e.taak = null; e.pad = null; return; }
    if (Math.hypot(s.x - e.x, s.z - e.z) < BALANS.instapAfstand) { this.laatLos(e); this.eenheden.delete(e.id); const { pad, plek, padNr, ...r } = e; (s.aanBoord ??= []).push({ ...r, taak: null, rij: undefined, ronde: undefined, werk: null, richt: undefined }); this.gebeurtenissen.push({ soort: 'instap', e, s }); return; }
    k.tel = (k.tel || 0) + DTT; if (k.tel > 90) { e.taak = null; e.pad = null; return; } // het lukt niet
    if (!e.pad || !e.pad.length || this.tik >= (k.weer || 0)) { k.weer = this.tik + 25; const t = this.dichtsteVrij(s.x, s.z, 16), hier = this.tegelVanEenheid(e); if (t < 0 || (this.gebiedVan(t) !== this.gebiedVan(hier) && !s.pad?.length)) { e.wacht = 1; return; } if (t !== hier || Math.hypot(t % this.N + 0.5 - e.x, ((t / this.N) | 0) + 0.5 - e.z) > 0.3) this.zoekPad(e, t); else { e.wacht = 0.4; return; } } this.loop(e);
  },
  // Lossen: naar de kant varen en iedereen een voor een aan land zetten; ze lopen daarna door naar het aangewezen punt.
  losStap(e, k) {
    if (!e.aanBoord?.length) { e.taak = null; e.pad = null; return; }
    if (k.fase === 'heen') { const p = this.aanlegplek(e, k.x, k.z); this.vaar = true; this.wiens = e.speler; if (!p) { e.taak = null; this.meldingen.push({ speler: e.speler, tekst: 'Hier kan het schip niet aanleggen' }); return; } this.zoekPad(e, tegelVan(this.kaart, p.x, p.z), p.x, p.z); k.fase = 'loopt'; }
    if (k.fase === 'loopt') { if (!this.loop(e)) return; k.fase = 'lost'; } if (this.tik % 6) return;
    this.vaar = false; let lt = tegelVan(this.kaart, k.x, k.z); if (lt < 0 || !this.vrij(lt)) lt = this.dichtsteVrij(k.x, k.z, 12); const lg = lt >= 0 ? this.gebiedVan(lt) : 0, N = this.N; let best = -1, bd = 1e9; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = Math.floor(e.x) + a, j = Math.floor(e.z) + b, t = j * N + i; if (i < 0 || j < 0 || i >= N || j >= N || !this.vrij(t) || (lg && this.gebiedVan(t) !== lg)) continue; const d = Math.hypot(a, b) + Math.hypot(i - k.x, j - k.z) * 0.1; if (d < bd) { bd = d; best = t; } }
    if (best < 0) { e.taak = null; this.vaar = true; this.meldingen.push({ speler: e.speler, tekst: 'Hier kan niemand aan land' }); return; }
    const p = e.aanBoord.shift(), x = best % N + 0.5 + (this.rng() - 0.5) * 0.6, z = ((best / N) | 0) + 0.5 + (this.rng() - 0.5) * 0.6; Object.assign(p, { x, z, px: x, pz: z, pad: null, stil: 0 }); this.eenheden.set(p.id, p); this.gebeurtenissen.push({ soort: 'uitstap', e: p, s: e });
    this.loopGroep([p], k.x + (this.rng() - 0.5) * 3, k.z + (this.rng() - 0.5) * 3, BALANS.eenheden[p.soort].leger ? 'opruk' : 'loop'); this.vaar = true; if (!e.aanBoord.length) { e.taak = null; e.pad = null; }
  },
  ookAanBoord(f) { for (const e of this.eenheden.values()) if (e.aanBoord) for (const p of e.aanBoord) f(p, e); },
};
const DTT = 1 / BALANS.tikkenPerSeconde;

// Vechten, zicht en overwinning. Deze regels horen bij Spel (zie spel.js) en gelden voor mens en computer gelijk.
import { BALANS } from '../balans.js';
import { tegelVan } from './kaart.js';
import { klem } from '../kern/rng.js';

const DT = 1 / BALANS.tikkenPerSeconde;
const schijven = {}; // tegels binnen een straal, eenmalig berekend
function schijf(r) { if (!schijven[r]) { const u = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= (r + 0.3) ** 2) u.push([a, b]); schijven[r] = u; } return schijven[r]; }

export const gevecht = {
  doelwit(id) { return this.eenheden.get(id) || this.gebouwen.get(id) || null; },
  isGebouw(d) { return d.maat !== undefined; },
  afstandTot(x, z, d) { if (!this.isGebouw(d)) return Math.max(0, Math.hypot(d.x - x, d.z - z) - 0.22); const a = klem(x, d.i, d.i + d.maat), b = klem(z, d.j, d.j + d.maat); return Math.hypot(a - x, b - z); },
  valVan(d) { return (this.isGebouw(d) ? BALANS.gebouwen : BALANS.eenheden)[d.soort].val; },

  // ---------- Zicht ----------
  werkZichtBij() {
    const N = this.N; for (const s of this.spelers) { if (!s.actief) continue; const z = s.zicht; for (let t = 0; t < z.length; t++) if (z[t] === 2) z[t] = 1; }
    const kijk = (s, x, y, r) => { const z = this.spelers[s].zicht, i = Math.floor(x), j = Math.floor(y); for (const [a, b] of schijf(r)) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < N && q < N) z[q * N + p] = 2; } };
    for (const e of this.eenheden.values()) kijk(e.speler, e.x, e.z, BALANS.eenheden[e.soort].zicht);
    for (const g of this.gebouwen.values()) kijk(g.speler, g.x, g.z, g.bouw < 1 ? 3 : BALANS.gebouwen[g.soort].plat ? 4 : BALANS.gebouwen[g.soort].zicht ?? BALANS.gebouwZicht);
  },
  ziet(s, x, z) { if (!this.mist) return 2; const t = tegelVan(this.kaart, x, z); return t < 0 ? 0 : this.spelers[s].zicht[t]; },
  zietDing(s, d) { if (!this.isGebouw(d)) return this.ziet(s, d.x, d.z) === 2; let m = 0; this.tegels(d, (t) => { m = Math.max(m, this.mist ? this.spelers[s].zicht[t] : 2); }); return m >= 1; },

  // ---------- Vijanden zoeken ----------
  zoekVijand(s, x, z, r, { gebouwen = false } = {}) {
    let best = null, bd = r; for (const e of this.eenheden.values()) { if (e.speler === s) continue; const d = this.afstandTot(x, z, e) + (BALANS.eenheden[e.soort].leger ? 0 : 1.5); if (d < bd && this.ziet(s, e.x, e.z) === 2) { bd = d; best = e; } }
    if (best || !gebouwen) return best;
    bd = r; for (const g of this.gebouwen.values()) { if (g.speler === s) continue; const d = this.afstandTot(x, z, g) + (g.soort === 'akker' ? 6 : BALANS.gebouwen[g.soort].val ? -1.5 : 0); if (d < bd && this.zietDing(s, g)) { bd = d; best = g; } } return best;
  },
  geefVal(e, doel, extra = {}) { this.geefTaak(e, { soort: 'val', doel: doel.id, ...extra }); },

  // Soldaten zonder werk letten zelf op; wie wordt geraakt, slaat terug.
  letOp(e) {
    if (!BALANS.eenheden[e.soort].leger || (this.tik + e.id) % 8) return false;
    const V = BALANS.eenheden[e.soort].val, v = this.zoekVijand(e.speler, e.x, e.z, Math.max(6.5, V.bereik + 1)); if (!v) return false;
    this.geefVal(e, v, { uitZichzelf: true, post: [e.x, e.z] }); return true;
  },
  oprukStap(e, k) {
    if ((this.tik + e.id) % 8 === 0) { const v = this.zoekVijand(e.speler, e.x, e.z, 7.5, { gebouwen: true }); if (v) { this.geefVal(e, v, { verder: [k.x, k.z] }); return; } }
    if (k.fase === 'heen') { let t = tegelVan(this.kaart, k.x, k.z); if (t < 0 || !this.vrij(t)) t = this.dichtsteVrij(k.x, k.z, 30); if (t < 0) { e.taak = null; return; } this.zoekPad(e, t); k.fase = 'loopt'; }
    if (this.loop(e)) { e.taak = null; e.pad = null; }
  },
  naVal(e, k) {
    this.laatLos(e); e.pad = null; e.taak = null; const V = BALANS.eenheden[e.soort];
    if (V.leger) { const v = this.zoekVijand(e.speler, e.x, e.z, 7.5, { gebouwen: !!k.verder || k.gebouw }); if (v && (!k.post || Math.hypot(v.x - k.post[0], v.z - k.post[1]) < BALANS.achtervolg)) { this.geefVal(e, v, { verder: k.verder, uitZichzelf: k.uitZichzelf, post: k.post, gebouw: k.gebouw }); return; } }
    if (k.verder) this.geefTaak(e, { soort: 'opruk', x: k.verder[0], z: k.verder[1] });
    else if (k.post && Math.hypot(e.x - k.post[0], e.z - k.post[1]) > 1.5) this.geefTaak(e, { soort: 'loop', x: k.post[0], z: k.post[1] });
    else if (k.werk) { if (k.werk.soort === 'verzamel' && this.bron(k.werk.doel)) this.geefVerzamel(e, k.werk.doel); }
  },
  valStap(e, k) {
    const d = this.doelwit(k.doel), E = BALANS.eenheden[e.soort], V = E.val; if (e.klok > 0) e.klok -= DT;
    if (!d || d.speler === e.speler || !this.zietDing(e.speler, d)) return this.naVal(e, k);
    const gb = this.isGebouw(d); if (gb) k.gebouw = true;
    if (k.uitZichzelf && k.post && Math.hypot(e.x - k.post[0], e.z - k.post[1]) > BALANS.achtervolg) { k.uitZichzelf = false; return this.naVal(e, { post: k.post }); }
    // Een oprukkende soldaat die een gebouw sloopt, verdedigt zich eerst tegen mensen.
    if (gb && E.leger && !k.bevel && (this.tik + e.id) % 10 === 0) { const v = this.zoekVijand(e.speler, e.x, e.z, 5); if (v) { this.geefVal(e, v, { verder: k.verder, uitZichzelf: k.uitZichzelf, post: k.post, gebouw: true }); return; } }
    const af = this.afstandTot(e.x, e.z, d);
    // Rond een gebouw of in het gedrang mag een slag iets verder reiken.
    if (k.fase === 'jaagt' && af < 1.4 && (!e.pad || !e.pad.length)) k.dicht = true;
    if (af <= V.bereik + (gb ? 0.45 : k.dicht ? 0.9 : 0) + (k.fase === 'slaat' ? 0.15 : 0)) {
      if (k.fase !== 'slaat') { k.fase = 'slaat'; e.pad = null; if (!(e.klok > 0)) e.klok = V.tempo; e.sloeg = false; }
      this.draai(e, Math.atan2(d.x - e.x, d.z - e.z), 0.35); e.werk = 'val';
      if (!e.sloeg && e.klok <= V.tempo * 0.5) { e.sloeg = true; if (V.pijl) this.schiet(e, d, V); else this.raak(d, V, e); }
      if (e.klok <= 0) { e.klok = V.tempo; e.sloeg = false; }
      return;
    }
    e.werk = null;
    const verplaatst = k.tx === undefined || Math.hypot(d.x - k.tx, d.z - k.tz) > (af > 6 ? 2 : 0.6);
    if (k.fase !== 'jaagt' || (verplaatst && this.tik >= (k.weer || 0)) || !e.pad || !e.pad.length) {
      if (k.fase === 'jaagt' && this.tik < (k.weer || 0)) { this.loop(e); return; }
      k.fase = 'jaagt'; k.tx = d.x; k.tz = d.z; k.weer = this.tik + 12 + (e.id % 5); let ok;
      if (V.bereik > 2 && this.pv.zichtlijn(e.x, e.z, gb ? d.i + d.maat / 2 + (e.x < d.x ? -d.maat / 2 - 0.4 : d.maat / 2 + 0.4) : d.x, gb ? d.j + d.maat / 2 : d.z, this.vrij)) { this.laatLos(e); e.pad = [[d.x, d.z]]; e.padNr = this.bouwNr; ok = true; }
      else if (gb) ok = this.naarRand(e, d.x, d.z, d.maat);
      else { this.laatLos(e); const a = Math.atan2(e.x - d.x, e.z - d.z) + ((e.id % 5) - 2) * 0.45, x = d.x + Math.sin(a) * 0.45, z = d.z + Math.cos(a) * 0.45, t = tegelVan(this.kaart, x, z); if (t >= 0 && this.vrij(t)) { if (af < 5 && this.pv.zichtlijn(e.x, e.z, x, z, this.vrij)) { e.pad = [[x, z]]; e.padNr = this.bouwNr; ok = true; } else ok = this.zoekPad(e, t, x, z); } else { const q = tegelVan(this.kaart, d.x, d.z); ok = this.vrij(q) ? this.zoekPad(e, q, d.x, d.z) : this.zoekPad(e, this.dichtsteVrij(d.x, d.z)); } }
      if (!ok) { k.mis = (k.mis || 0) + 1; if (k.mis > 3) { e.wacht = 0.8; return this.naVal(e, { ...k, verder: k.verder, post: null }); } } else k.mis = 0;
    }
    this.loop(e);
  },

  // ---------- Schade ----------
  schiet(van, d, V) {
    const h = this.isGebouw(van) ? (van.soort === 'toren' ? 2.6 : 2.3) : 0.75, af = Math.hypot(d.x - van.x, d.z - van.z), p = { x: van.x, z: van.z, h, nx: d.x, nz: d.z, nh: this.isGebouw(d) ? 0.7 : 0.45, doel: d.id, van: van.id, speler: van.speler, t: 0, duur: Math.max(0.12, af / 9), V: { schade: V.schade, pijl: true, bonus: V.bonus } }; this.pijlen.push(p);
  },
  pijlStap() { if (!this.pijlen.length) return; for (const p of this.pijlen) { p.t += DT; const d = this.eenheden.get(p.doel); if (d) { p.nx = d.x; p.nz = d.z; } if (p.t >= p.duur) { const q = this.doelwit(p.doel); if (q) this.raak(q, p.V, this.doelwit(p.van), p.speler); } } this.pijlen = this.pijlen.filter((p) => p.t < p.duur); },
  raak(d, V, van, speler = van?.speler) {
    const gb = this.isGebouw(d), B = (gb ? BALANS.gebouwen : BALANS.eenheden)[d.soort], P = gb ? BALANS.gebouwPantser : B.pantser, S = this.spelers[d.speler];
    const n = Math.max(1, V.schade + (V.bonus[gb ? 'gebouw' : B.groep] || 0) - (V.pijl ? P.pijl : P.slag)); d.leven -= n; d.geraakt = this.tik; this.gebeurtenissen.push({ soort: 'raak', d, pijl: V.pijl });
    if (S.alarm === undefined || this.tik - S.alarm > 400) this.meldingen.push({ speler: d.speler, tekst: gb ? `Je ${B.naam} wordt aangevallen!` : B.leger ? 'Je soldaten vechten!' : 'Je dorpelingen worden aangevallen!', x: d.x, z: d.z, alarm: true }); S.alarm = this.tik;
    if (d.leven <= 0) { const T = this.spelers[speler]; if (gb) { if (T) T.telling.verwoest++; S.telling.kwijt++; this.haalWeg(d, true); } else { if (T) T.telling.verslagen++; S.telling.gevallen++; this.sterf(d); } return; }
    if (!gb && van && !this.isGebouw(van) && d.speler !== van.speler) {
      if (B.leger ? !d.taak || (d.taak.soort === 'val' && this.isGebouw(this.doelwit(d.taak.doel) || {}) && !d.taak.bevel) : !d.taak) this.geefVal(d, van, { uitZichzelf: true, post: d.taak?.post || [d.x, d.z], verder: d.taak?.verder });
      else if (!B.leger && d.taak.soort !== 'val' && d.taak.soort !== 'loop' && this.afstandTot(d.x, d.z, van) < 1.2) this.geefVal(d, van, { werk: d.taak, post: [d.x, d.z], uitZichzelf: true });
    }
  },
  sterf(e) { this.laatLos(e); this.eenheden.delete(e.id); this.spelers[e.speler].bevolking -= BALANS.eenheden[e.soort].plaats; this.gebeurtenissen.push({ soort: 'dood', e: { ...e, pad: null, taak: null } }); },
  gebouwVal(g) {
    const V = BALANS.gebouwen[g.soort].val; if (!V || g.bouw < 1) return; if (g.klok > 0) { g.klok -= DT; return; } if ((this.tik + g.id) % 5) return;
    const v = this.zoekVijand(g.speler, g.x, g.z, V.bereik); if (v) { this.schiet(g, v, V); g.klok = V.tempo; }
  },

  // ---------- Einde ----------
  heeftVerloren(s) {
    for (const g of this.gebouwen.values()) if (g.speler === s && g.soort === 'hof' && g.bouw >= 1) return false;
    for (const e of this.eenheden.values()) if (e.speler === s && BALANS.eenheden[e.soort].leger) return false; return true;
  },
  toetsEinde() { if (this.uitslag || !this.spelers[1].actief) return; for (const s of this.spelers) if (this.heeftVerloren(s.nr)) { this.beslis(1 - s.nr); return; } },
  beslis(winnaar, reden = 'verslagen') { this.uitslag = { winnaar, reden, tik: this.tik }; this.gebeurtenissen.push({ soort: 'einde' }); },
};

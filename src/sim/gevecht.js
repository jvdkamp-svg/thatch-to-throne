// Vechten, zicht en overwinning. Deze regels horen bij Spel (zie spel.js) en gelden voor mens en computer gelijk.
import { BALANS } from '../balans.js';
import { tegelVan } from './kaart.js';
import { klem } from '../kern/rng.js';

const DT = 1 / BALANS.tikkenPerSeconde;
const schijven = {}; // tegels binnen een straal, eenmalig berekend
function schijf(r) { if (!schijven[r]) { const u = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= (r + 0.3) ** 2) u.push([a, b]); schijven[r] = u; } return schijven[r]; }

export const gevecht = {
  doelwit(id) { return this.eenheden.get(id) || this.gebouwen.get(id) || null; },
  wild(id) { const b = this.bronnen.get(id); return b?.levend !== undefined ? b : null; },
  isGebouw(d) { return d.maat !== undefined; },
  afstandTot(x, z, d) { if (!this.isGebouw(d)) return Math.max(0, Math.hypot(d.x - x, d.z - z) - 0.22); const a = klem(x, d.i, d.i + d.maat), b = klem(z, d.j, d.j + d.maat); return Math.hypot(a - x, b - z); },
  
  // ---------- Zicht ----------
  werkZichtBij() {
    const N = this.N; for (const s of this.spelers) { if (!s.actief) continue; const z = s.zicht; for (let t = 0; t < z.length; t++) if (z[t] === 2) z[t] = 1; }
    const kijk = (s, x, y, r) => { for (const q of this.kijkers[s] || []) kijk1(q, x, y, r); }, kijk1 = (s, x, y, r) => { const z = this.spelers[s].zicht, i = Math.floor(x), j = Math.floor(y); for (const [a, b] of schijf(r)) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < N && q < N) z[q * N + p] = 2; } };
    for (const e of this.eenheden.values()) kijk(e.speler, e.x, e.z, this.eig(e).zicht);
    for (const g of this.gebouwen.values()) kijk(g.speler, g.x, g.z, g.bouw < 1 ? 3 : BALANS.gebouwen[g.soort].plat ? 4 : this.eig(g).zicht);
    // Een voltooide kathedraal is voor iedereen te zien.
    for (const g of this.gebouwen.values()) if (g.soort === 'kathedraal' && g.bouw >= 1) for (const p of this.spelers) if (p.actief) kijk1(p.nr, g.x, g.z, 3);
  },
  ziet(s, x, z) { if (!this.mist) return 2; const t = tegelVan(this.kaart, x, z); return t < 0 ? 0 : this.spelers[s].zicht[t]; },
  zietDing(s, d) { if (!this.isGebouw(d)) return this.ziet(s, d.x, d.z) === 2; let m = 0; this.tegels(d, (t) => { m = Math.max(m, this.mist ? this.spelers[s].zicht[t] : 2); }); return m >= 1; },

  // ---------- Vijanden zoeken ----------
  // thuis: loopgebied van wie zoekt; vijanden achter een dichte muur tellen dan niet mee.
  zoekVijand(s, x, z, r, { gebouwen = false, mensen = true, thuis = 0, min = 0, schip = null } = {}) {
    let best = null, bd = r; if (mensen) for (const e of this.eenheden.values()) { if (!this.vijand(s, e.speler)) continue; if (Math.abs(e.x - x) > r || Math.abs(e.z - z) > r) continue; if (schip !== null && this.vaart(e) !== schip) continue; if (min && this.afstandTot(x, z, e) < min) continue; if (thuis) { const q = this.gebiedVan(tegelVan(this.kaart, e.x, e.z)); if (q && q !== thuis) continue; } const d = this.afstandTot(x, z, e) + (BALANS.eenheden[e.soort].leger ? 0 : 1.5); if (d < bd && this.ziet(s, e.x, e.z) === 2) { bd = d; best = e; } }
    if (best || !gebouwen) return best;
    bd = r; for (const g of this.gebouwen.values()) { if (!this.vijand(s, g.speler) || (schip === true && g.soort !== 'haven')) continue; if (min && this.afstandTot(x, z, g) < min) continue; const d = this.afstandTot(x, z, g) + (BALANS.gebouwen[g.soort].muur ? r - 1.2 : g.soort === 'akker' ? 6 : BALANS.gebouwen[g.soort].val ? -1.5 : 0); if (d < bd && this.zietDing(s, g)) { bd = d; best = g; } } return best;
  },
  thuisVan(e) { return this.eig(e).val.bereik > 2 ? 0 : this.gebiedVan(this.tegelVanEenheid(e)); },
  zoekVoor(e, r, gebouwen) { // het beste doel voor deze soldaat
    if (BALANS.eenheden[e.soort].weerloos) return null; const V = this.eig(e).val, zee = this.vaart(e), o = { thuis: zee ? 0 : this.thuisVan(e), min: V.min || 0, schip: V.alleenSchip ? true : !zee && V.bereik <= 2 ? false : null };
    if (V.alleenGebouw) return gebouwen ? this.zoekVijand(e.speler, e.x, e.z, r, { gebouwen: true, mensen: false }) : null;
    if (V.vlek && gebouwen) { const g = this.zoekVijand(e.speler, e.x, e.z, V.bereik + 1.5, { gebouwen: true, mensen: false, min: o.min }); if (g) return g; }
    return this.zoekVijand(e.speler, e.x, e.z, r, { ...o, gebouwen });
  },
  // Wat staat er in de weg? De eerste vijandelijke muur, poort of ander gebouw op de kortste route.
  hindernis(e, doel) {
    if (this.vaar) return null;
    const van = this.tegelVanEenheid(e); if (van < 0) return null; const sl = `${e.speler}/${this.gebiedVan(van)}/${doel}`, H = this.hinder ??= new Map(), oud = H.get(sl); if (oud && this.tik - oud.tik < 60 && this.gebouwen.has(oud.id)) return this.gebouwen.get(oud.id);
    const vijand = (t) => { const o = this.gebouwen.get(Math.abs(this.op[t])); return o && !this.bond(o.speler, e.speler) && !BALANS.gebouwen[o.soort].plat ? o : null; };
    const pad = this.pv.zoek(van, doel, (t) => this.vrij(t) || (this.kaart.vrij[t] === 1 && !!vijand(t)), (t) => (this.vrij(t) ? 0 : 7)); if (H.size > 40) H.clear();
    for (const t of pad) if (!this.vrij(t)) { const g = vijand(t); if (g) { H.set(sl, { id: g.id, tik: this.tik }); return g; } } return null;
  },
  geefVal(e, doel, extra = {}) { this.geefTaak(e, { soort: 'val', doel: doel.id, ...extra }); },

  houdingVan(e) { return BALANS.houdingen[e.houding] || BALANS.houdingen.aanval; },
  waakt(e) { const b = this.eig(e).val.bereik; return e.houding === 'stand' ? b + (b > 2 ? 0.2 : 0.9) : Math.max(this.houdingVan(e).let, b + 1); },
  // Soldaten zonder werk letten zelf op; wie wordt geraakt, slaat terug.
  letOp(e) {
    if (!BALANS.eenheden[e.soort].leger || (this.tik + e.id) % 8) return false;
    const v = this.zoekVoor(e, this.waakt(e), false); if (!v) return false;
    this.geefVal(e, v, { uitZichzelf: true, post: [e.x, e.z] }); return true;
  },
  oprukStap(e, k) {
    if ((this.tik + e.id) % 8 === 0) { const v = this.zoekVoor(e, 7.5, true); if (v) { this.geefVal(e, v, { verder: [k.x, k.z] }); return; } }
    if (k.fase === 'heen') { let t = tegelVan(this.kaart, k.x, k.z); if (t < 0 || !this.vrij(t)) t = this.dichtsteVrij(k.x, k.z, 30); if (t < 0) { e.taak = null; return; }
      if (this.gebiedVan(t) !== this.gebiedVan(this.tegelVanEenheid(e))) { const m = this.hindernis(e, t); if (m) { this.geefVal(e, m, { verder: [k.x, k.z], bres: true }); return; } }
      this.zoekPad(e, t); k.fase = 'loopt'; }
    if (this.loop(e)) { e.taak = null; e.pad = null; e.richt = k.richt; }
  },
  naVal(e, k) {
    this.laatLos(e); e.pad = null; e.taak = null; const V = BALANS.eenheden[e.soort]; if (k.bevel && !k.verder && e.rij?.length) return;
    if (V.leger) { const v = this.zoekVoor(e, k.verder || !e.houding || e.houding === 'aanval' ? 7.5 : this.waakt(e), !!k.verder || k.gebouw); if (v && (!k.post || Math.hypot(v.x - k.post[0], v.z - k.post[1]) < this.houdingVan(e).achtervolg + (e.houding === 'stand' ? 99 : 0))) { this.geefVal(e, v, { verder: k.verder, uitZichzelf: k.uitZichzelf, post: k.post, gebouw: k.gebouw }); return; } }
    if (k.verder) this.geefTaak(e, { soort: 'opruk', x: k.verder[0], z: k.verder[1] });
    else if (k.post && Math.hypot(e.x - k.post[0], e.z - k.post[1]) > 1.5) this.geefTaak(e, { soort: 'loop', x: k.post[0], z: k.post[1] });
    else if (k.werk) { if (k.werk.soort === 'verzamel' && this.bron(k.werk.doel)) this.geefVerzamel(e, k.werk.doel); }
  },
  valStap(e, k) {
    const d = this.doelwit(k.doel), E = this.eig(e), V = E.val; if (e.klok > 0) e.klok -= DT;
    if (!d || !this.vijand(e.speler, d.speler) || !this.zietDing(e.speler, d)) return this.naVal(e, k);
    const gb = this.isGebouw(d); if (gb) k.gebouw = true;
    if (k.uitZichzelf && k.post && e.houding !== 'stand' && Math.hypot(e.x - k.post[0], e.z - k.post[1]) > this.houdingVan(e).achtervolg) { k.uitZichzelf = false; return this.naVal(e, { post: k.post }); }
    // Een oprukkende soldaat die een gebouw sloopt, verdedigt zich eerst tegen mensen.
    if (gb && E.leger && !k.bevel && !V.alleenGebouw && !V.vlek && (this.tik + e.id) % 10 === 0) { const v = this.zoekVijand(e.speler, e.x, e.z, 5, { thuis: this.thuisVan(e) }); if (v) { this.geefVal(e, v, { verder: k.verder, uitZichzelf: k.uitZichzelf, post: k.post, gebouw: true }); return; } }
    const af = this.afstandTot(e.x, e.z, d);
    if (k.uitZichzelf && !k.verder && e.houding === 'stand' && af > V.bereik + 0.95) { this.laatLos(e); e.taak = null; e.pad = null; return; }
    if (V.min && af < V.min) { const v = this.zoekVoor(e, V.bereik + 1.5, true); if (v) this.geefVal(e, v, { verder: k.verder, post: k.post, uitZichzelf: k.uitZichzelf, gebouw: k.gebouw }); else { e.werk = null; e.wacht = 0.6; if (!k.bevel) e.taak = k.verder ? { soort: 'opruk', fase: 'heen', x: k.verder[0], z: k.verder[1] } : null; } return; }
    // Rond een gebouw of in het gedrang mag een slag iets verder reiken.
    if (k.fase === 'jaagt' && af < 1.4 && (!e.pad || !e.pad.length)) k.dicht = true;
    if (af <= V.bereik + (gb ? 0.45 : k.dicht ? 0.9 : 0) + (k.fase === 'slaat' ? 0.15 : 0)) {
      if (k.fase !== 'slaat') { k.fase = 'slaat'; e.pad = null; if (!(e.klok > 0)) e.klok = V.tempo; e.sloeg = false; }
      this.draai(e, Math.atan2(d.x - e.x, d.z - e.z), 0.35); e.werk = 'val';
      if (!e.sloeg && e.klok <= V.tempo * 0.5) { e.sloeg = true; if (V.pijl || V.schot) this.schiet(e, d, V); else this.raak(d, V, e); }
      if (e.klok <= 0) { e.klok = V.tempo; e.sloeg = false; }
      return;
    }
    e.werk = null;
    // Van land naar water of andersom: kom je niet dichterbij, dan houdt het op.
    if (this.vaar !== (!gb && this.vaart(d)) && k.fase === 'jaagt' && (!e.pad || !e.pad.length) && ++k.kust > 5) { k.kust = 0; e.wacht = 0.5; return this.naVal(e, { ...k, verder: null, gebouw: false, bevel: false, uitZichzelf: false }); } k.kust ??= 0;
    const verplaatst = k.tx === undefined || Math.hypot(d.x - k.tx, d.z - k.tz) > (af > 6 ? 2 : 0.6);
    if (k.fase !== 'jaagt' || (verplaatst && this.tik >= (k.weer || 0)) || !e.pad || !e.pad.length) {
      if (k.fase === 'jaagt' && this.tik < (k.weer || 0)) { this.loop(e); return; }
      k.fase = 'jaagt'; k.tx = d.x; k.tz = d.z; k.weer = this.tik + 12 + (e.id % 5); let ok;
      if (this.achterMuur(e, d, gb)) { // onbereikbaar: eerst een bres slaan, of het laten gaan
        const dichtbij = V.bereik > 2 && !k.geprobeerd; if (dichtbij) k.geprobeerd = true;
        else { const t = this.dichtsteBij(d, gb), m = !k.uitZichzelf && t >= 0 && this.hindernis(e, t); if (m && m !== d) { this.geefVal(e, m, { verder: [d.x, d.z], bres: true }); return; } if (m !== d) { e.wacht = 0.8; return this.naVal(e, { ...k, verder: null, gebouw: false }); } }
      }
      if (V.bereik > 2 && this.pv.zichtlijn(e.x, e.z, gb ? d.i + d.maat / 2 + (e.x < d.x ? -d.maat / 2 - 0.4 : d.maat / 2 + 0.4) : d.x, gb ? d.j + d.maat / 2 : d.z, this.vrij)) { this.laatLos(e); e.pad = [[d.x, d.z]]; e.padNr = this.bouwNr; ok = true; }
      else if (gb && this.vaar) { const t = this.dichtsteVrij(d.x, d.z, 20); this.laatLos(e); ok = t >= 0 && this.zoekPad(e, t); } else if (gb) ok = this.naarRand(e, d.x, d.z, d.maat);
      else { this.laatLos(e); const a = Math.atan2(e.x - d.x, e.z - d.z) + ((e.id % 5) - 2) * 0.45, x = d.x + Math.sin(a) * 0.45, z = d.z + Math.cos(a) * 0.45, t = tegelVan(this.kaart, x, z); if (t >= 0 && this.vrij(t)) { if (af < 5 && this.pv.zichtlijn(e.x, e.z, x, z, this.vrij)) { e.pad = [[x, z]]; e.padNr = this.bouwNr; ok = true; } else ok = this.zoekPad(e, t, x, z); } else { const q = tegelVan(this.kaart, d.x, d.z); ok = this.vrij(q) ? this.zoekPad(e, q, d.x, d.z) : this.zoekPad(e, this.dichtsteVrij(d.x, d.z)); } }
      if (!ok) { k.mis = (k.mis || 0) + 1; if (k.mis > 3) { e.wacht = 0.8; return this.naVal(e, { ...k, verder: k.verder, post: null }); } } else k.mis = 0;
    }
    this.loop(e);
  },

  // ---------- Schade ----------
  schiet(van, d, V) {
    const h = this.isGebouw(van) ? ({ toren: 2.6, burcht: 3 }[van.soort] || 2.3) : V.schot === 'steen' ? 1.9 : V.schot ? 0.6 : BALANS.eenheden[van.soort].groep === 'ruiter' ? 1.2 : 0.75, af = Math.hypot(d.x - van.x, d.z - van.z), p = { x: van.x, z: van.z, h, nx: d.x, nz: d.z, nh: this.isGebouw(d) ? 0.7 : 0.45, doel: d.id, van: van.id, speler: van.speler, t: 0, duur: Math.max(0.12, af / (V.schot === 'steen' ? 6.5 : V.schot ? 15 : 9)), V: { schade: V.schade, pijl: !V.schot, bonus: V.bonus, beleg: V.beleg, vlek: V.vlek, schot: V.schot, dier: V.dier } }; this.gebeurtenissen.push({ soort: V.schot ? 'schot' : 'schiet', van, p }); this.pijlen.push(p);
  },
  pijlStap() { if (!this.pijlen.length) return; for (const p of this.pijlen) { p.t += DT; const d = p.V.schot ? null : this.eenheden.get(p.doel) || (p.V.dier && this.wild(p.doel)); if (d) { p.nx = d.x; p.nz = d.z; } if (p.t >= p.duur && p.V.vlek) this.slaIn(p); else if (p.t >= p.duur && p.V.dier) { const q = this.wild(p.doel); if (q) this.raakWild(q, this.eenheden.get(p.van)); } else if (p.t >= p.duur) { const q = this.doelwit(p.doel); if (q) this.raak(q, p.V, this.doelwit(p.van), p.speler); } } this.pijlen = this.pijlen.filter((p) => p.t < p.duur); },
  raak(d, V, van, speler = van?.speler) {
    const gb = this.isGebouw(d), B = (gb ? BALANS.gebouwen : BALANS.eenheden)[d.soort], P = this.eig(d).pantser, S = this.spelers[d.speler];
    const n = Math.max(1, V.schade + (V.bonus[gb ? 'gebouw' : B.groep] || 0) - (V.beleg ? 0 : V.pijl ? P.pijl : P.slag)); d.leven -= n; d.geraakt = this.tik; this.gebeurtenissen.push({ soort: 'raak', d, pijl: V.pijl, schot: V.schot, van: van?.soort, speler });
    if (S.alarm === undefined || this.tik - S.alarm > 400) this.meldingen.push({ speler: d.speler, tekst: gb ? `Je ${B.naam} wordt aangevallen!` : B.leger ? 'Je soldaten vechten!' : 'Je dorpelingen worden aangevallen!', x: d.x, z: d.z, alarm: true }); S.alarm = this.tik;
    if (d.leven <= 0) { const T = this.spelers[speler]; if (gb) { if (T) T.telling.verwoest++; S.telling.kwijt++; this.haalWeg(d, true); } else { if (T) T.telling.verslagen++; S.telling.gevallen++; this.sterf(d); } return; }
    if (!gb && van && !this.isGebouw(van) && this.vijand(d.speler, van.speler) && !B.weerloos && this.kanRaken(d, van)) {
      if (B.leger && (B.val.alleenGebouw || B.val.min) ? false : B.leger ? !d.taak || (d.taak.soort === 'val' && this.isGebouw(this.doelwit(d.taak.doel) || {}) && !d.taak.bevel) : !d.taak) this.geefVal(d, van, { uitZichzelf: true, post: d.taak?.post || [d.x, d.z], verder: d.taak?.verder });
      else if (!B.leger && d.taak.soort !== 'val' && d.taak.soort !== 'loop' && this.afstandTot(d.x, d.z, van) < 1.2) this.geefVal(d, van, { werk: d.taak, post: [d.x, d.z], uitZichzelf: true });
    }
  },
  // Een steen of kogel slaat in: het doel krijgt de volle klap, wie eromheen staat de helft.
  slaIn(p) {
    this.gebeurtenissen.push({ soort: 'inslag', x: p.nx, z: p.nz, schot: p.V.schot }); const g = this.gebouwen.get(p.doel), van = this.doelwit(p.van); if (g) this.raak(g, p.V, van, p.speler);
    for (const e of [...this.eenheden.values()]) { if (!this.vijand(p.speler, e.speler)) continue; const d = Math.hypot(e.x - p.nx, e.z - p.nz); if (d < p.V.vlek) this.raak(e, d < 0.55 ? p.V : { ...p.V, schade: p.V.schade / 2 }, van, p.speler); }
  },
  achterMuur(e, d, gb) { const t = this.gebiedVan(this.tegelVanEenheid(e)); if (gb && this.vaar) { const q = this.dichtsteVrij(d.x, d.z, 20); return q < 0 || this.gebiedVan(q) !== t; } if (!gb) { const q = tegelVan(this.kaart, d.x, d.z); return this.gebiedVan(this.vrij(q) ? q : this.dichtsteVrij(d.x, d.z)) !== t; } for (let j = d.j - 1; j <= d.j + d.maat; j++) for (let i = d.i - 1; i <= d.i + d.maat; i++) if (i >= 0 && j >= 0 && i < this.N && j < this.N && this.gebiedVan(j * this.N + i) === t) return false; return true; },
  dichtsteBij(d, gb) { return gb ? d.j * this.N + d.i : tegelVan(this.kaart, d.x, d.z); },
  sterf(e) { for (const p of e.aanBoord || []) { this.spelers[p.speler].bevolking -= BALANS.eenheden[p.soort].plaats; this.spelers[p.speler].telling.gevallen++; } this.laatLos(e); this.eenheden.delete(e.id); this.spelers[e.speler].bevolking -= BALANS.eenheden[e.soort].plaats; this.gebeurtenissen.push({ soort: 'dood', e: { ...e, pad: null, taak: null } }); },
  gebouwVal(g) {
    const V = this.eig(g).val; if (!V || g.bouw < 1) return; if (g.klok > 0) { g.klok -= DT; return; } if ((this.tik + g.id) % 5) return;
    const v = this.zoekVijand(g.speler, g.x, g.z, V.bereik); if (v) { this.schiet(g, v, V); g.klok = V.tempo; }
  },

  // ---------- Einde ----------
  heeftVerloren(s) {
    // Een Hof zonder een enkel mens en zonder eten om er een te trainen, telt ook als verloren.
    const P = this.spelers[s]; if (P.bevolking < 1 && P.voorraad.voedsel < this.kostE(s, 'dorpeling').voedsel) { let rij = false; for (const g of this.gebouwen.values()) if (g.speler === s && g.rij.some((q) => q.soort)) rij = true; if (!rij) return true; }
    for (const g of this.gebouwen.values()) if (g.speler === s && g.soort === 'hof' && g.bouw >= 1) return false;
    for (const e of this.eenheden.values()) if (e.speler === s && (BALANS.eenheden[e.soort].leger || e.aanBoord?.some((p) => BALANS.eenheden[p.soort].leger))) return false; return true;
  },
  toetsEinde() {
    if (this.uitslag) return; for (const g of this.gebouwen.values()) if (g.soort === 'kathedraal' && g.sinds !== undefined && this.tik - g.sinds >= BALANS.kathedraalTijd * BALANS.tikkenPerSeconde) { this.beslis(g.speler, 'kathedraal'); return; }
    if (this.spelers.filter((p) => p.actief).length < 2) return; for (const s of this.spelers) if (s.actief && !s.uit && this.heeftVerloren(s.nr)) { this.versla(s.nr); if (this.uitslag) return; } },
  beslis(winnaar, reden = 'verslagen') { if (this.uitslag) return; const mee = this.spelers.filter((p) => p.actief && this.bond(winnaar, p.nr)).map((p) => p.nr); this.uitslag = { winnaar: mee.includes(0) && !this.spelers[0].uit ? 0 : winnaar, mee, reden, tik: this.tik }; this.gebeurtenissen.push({ soort: 'einde' }); },
};

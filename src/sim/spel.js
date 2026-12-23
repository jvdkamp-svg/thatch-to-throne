// Het spel zelf: alle regels, zonder beeld. Loopt in vaste tikken en is volledig herhaalbaar.
import { BALANS } from '../balans.js';
import { maakKaart } from './wereldkaart.js';
import { hoogteOpKaart, tegelVan, GROND, BOOMNAAM } from './kaart.js';
import { maakRng, klem } from '../kern/rng.js';
import { Padvinder } from './pad.js';
import { gevecht } from './gevecht.js';
import { formatie } from './formatie.js';
import { diplomatie } from './diplomatie.js';
import { schepen } from './schepen.js';
import { kennis } from './kennis.js';
import { handel } from './handel.js';
import { Tegenstander } from './tegenstander.js';

export const DT = 1 / BALANS.tikkenPerSeconde;
const SOORTEN = ['voedsel', 'hout', 'steen', 'goud'];
const TWEEPI = Math.PI * 2, STUURT = new Set(['loop', 'verzamel', 'val', 'opruk', 'patrouille', 'bouw', 'lever', 'stop', 'plaats', 'muur', 'instap', 'los']);
const maakTelling = () => ({ getraind: 0, gevallen: 0, verslagen: 0, gebouwd: 0, verwoest: 0, kwijt: 0, top: 0 });

export class Spel {
  constructor({ kiem = 1, tegels = 96, leeg = false, tegenstander = null, mist = false, voorraad = 'gewoon', tijdperk = 0, verkend = false, kleur = 0, kleur2, soort = 'beekdal', spelers = null, vasteTeams = false } = {}) {
    // spelers: [{ volk, kleur, team }, { niveau, volk, kleur, team }, ...]; de eerste is de mens. De oude vorm met één tegenstander blijft werken.
    const defs = spelers || [{ kleur }, { niveau: tegenstander, kleur: kleur2 ?? (kleur === 1 ? 0 : 1) }], plekken = defs.length > 2 ? 4 : 2; this.vaar = false; this.voorstellen = []; this.markt = { ...BALANS.markt.prijs }; this.vasteTeams = vasteTeams;
    this.kiem = kiem; this.kaart = maakKaart({ kiem, tegels, soort, plekken }); this.N = tegels; this.tik = 0; this.volgId = 1; this.zaad = kiem >>> 0;
    this.pv = new Padvinder(tegels); this.meldingen = []; this.bouwNr = 0; this.pijlen = []; this.uitslag = null; this.mist = mist; this.gebeurtenissen = [];
    this.eenheden = new Map(); this.gebouwen = new Map(); this.bronnen = new Map();
    this.op = new Int32Array(tegels * tegels);       // gebouw of bron op een tegel
    this.boomHout = new Float32Array(this.kaart.bomen.length).fill(BALANS.bronnen.boom.aantal);
    this.werkplek = new Map();                        // tegel -> eenheid die daar staat te werken
    this.spelers = this.kaart.starts.map((s, i) => ({ nr: i, voorraad: Object.fromEntries(SOORTEN.map((k) => [k, BALANS.begin[k] + (BALANS.voorraden.find((v) => v.id === voorraad)?.extra[k] || 0)])), verzameld: Object.fromEntries(SOORTEN.map((k) => [k, 0])), bevolking: 0, ruimte: 0, actief: i === 0 || !!defs[i]?.niveau, uit: false, niveau: defs[i]?.niveau || null, volk: BALANS.volken[defs[i]?.volk] ? defs[i].volk : defs.length > 2 ? Object.keys(BALANS.volken)[i] : null, telling: maakTelling(), zicht: new Uint8Array(tegels * tegels).fill(verkend ? 1 : 0), tijdperk, kennis: [], kleur: defs[i]?.kleur ?? i, formatie: i ? 'los' : 'linie' }));
    this.poort = new Uint8Array(tegels * tegels);     // tegel met een poort: nummer van de eigenaar + 1
    this.maakRelaties(defs.map((d) => d.team || 0)); this.wiens = 0; this.maakEig();                   // voor wie er nu gerekend wordt; poorten zijn alleen vrij voor hun eigenaar
    this.niveau = this.spelers[1]?.niveau || null; this.ais = this.spelers.filter((p) => p.nr && p.actief).map((p) => new Tegenstander(this, p.nr, p.niveau)); this.ai = this.ais.length < 2 ? this.ais[0] || null : { stap: () => { for (const a of this.ais) a.stap(); } };
    const diep = GROND.DIEP, m = this.spelers.length + 1; this.vrij = (t) => (this.vaar ? this.kaart.grond[t] === diep && this.op[t] <= 0 : this.kaart.vrij[t] === 1 && this.op[t] <= 0 && (this.poort[t] === 0 || this.poortMag[this.poort[t] * m + this.wiens + 1] === 1));
    if (leeg) return;
    for (const b of this.kaart.bronnen) this.zetBron(b.soort, b.x, b.z, b.draai);
    for (const s of this.spelers) if (s.actief) {
      const st = this.kaart.starts[s.nr], m = BALANS.gebouwen.hof.maat, i = Math.round(st.x - m / 2), j = Math.round(st.z - m / 2);
      const hof = this.zetGebouw('hof', s.nr, i, j, true);
      for (let k = 0; k < BALANS.begin.dorpelingen; k++) this.zetEenheid('dorpeling', s.nr, i + 0.8 + k * 0.8, j + m + 0.8 + (k % 2) * 0.5);
      hof.hoofd = true;
    }
    this.werkZichtBij();
  }
  rng() { this.zaad = (this.zaad + 0x6D2B79F5) >>> 0; return maakRng(this.zaad)(); }

  // ---------- Plaatsen en weghalen ----------
  zetBron(soort, x, z, draai = 0) {
    const b = { id: this.volgId++, soort, x, z, draai, rest: BALANS.bronnen[soort].aantal };
    if (BALANS.bronnen[soort].dier) Object.assign(b, { px: x, pz: z, levend: true, doelX: x, doelZ: z, wacht: this.rng() * 6, thuisX: x, thuisZ: z, loopt: false });
    else this.op[tegelVan(this.kaart, x, z)] = b.id;
    this.bronnen.set(b.id, b); this.pv.gebiedOud = true; return b;
  }
  zetEenheid(soort, speler, x, z) {
    const B = BALANS.eenheden[soort], e = { id: this.volgId++, soort, speler, x, z, px: x, pz: z, kijk: speler ? -Math.PI * 0.75 : Math.PI / 4, klok: 0, leven: this.eigS[speler][soort].leven, pad: null, taak: null, lading: null, werk: null, anim: this.rng() * 10, vrouw: this.volgId % 2 === 0, stil: 0 };
    this.eenheden.set(e.id, e); const S = this.spelers[speler]; S.bevolking += B.plaats; S.telling.top = Math.max(S.telling.top, S.bevolking); return e;
  }
  zetGebouw(soort, speler, i, j, klaar = false) {
    const B = BALANS.gebouwen[soort], g = { id: this.volgId++, soort, speler, i, j, maat: B.maat, x: i + B.maat / 2, z: j + B.maat / 2, bouw: klaar ? 1 : 0, leven: klaar ? this.eigG[speler][soort].leven : 1, rij: [], punt: null, klok: 0 };
    this.gebouwen.set(g.id, g); this.zetTegels(g);
    this.pv.gebiedOud = true; this.bouwNr++; if (klaar) this.gebouwKlaar(g, true);
    // Wie op de bouwplaats staat, stapt opzij.
    if (!B.plat) for (const e of this.eenheden.values()) if (this.binnen(g, e.x, e.z)) this.stapOpzij(e);
    if (!B.plat) for (const b of this.bronnen.values()) if (BALANS.bronnen[b.soort].dier && this.binnen(g, b.x, b.z)) { const t = this.dichtsteVrij(b.x, b.z); b.x = b.px = b.doelX = b.thuisX = t % this.N + 0.5; b.z = b.pz = b.doelZ = b.thuisZ = ((t / this.N) | 0) + 0.5; }
    this.gebeurtenissen.push({ soort: 'gebouw', g }); return g;
  }
  zetTegels(g) { const B = BALANS.gebouwen[g.soort]; this.tegels(g, (t) => { this.op[t] = B.plat || B.poort ? -g.id : g.id; this.poort[t] = B.poort ? g.speler + 1 : 0; }); }
  tegels(g, f) { for (let b = 0; b < g.maat; b++) for (let a = 0; a < g.maat; a++) f((g.j + b) * this.N + g.i + a); }
  binnen(g, x, z) { return x >= g.i && z >= g.j && x < g.i + g.maat && z < g.j + g.maat; }
  stapOpzij(e) { this.wiens = e.speler; this.vaar = this.vaart(e); const t = this.dichtsteVrij(e.x, e.z); if (t >= 0) { e.x = e.px = t % this.N + 0.5; e.z = e.pz = ((t / this.N) | 0) + 0.5; e.pad = null; if (e.taak) e.taak.fase = 'heen'; } this.vaar = false; }
  dichtsteVrij(x, z, max = 14) {
    const N = this.N, ci = klem(Math.floor(x), 0, N - 1), cj = klem(Math.floor(z), 0, N - 1); let best = -1, bd = 1e9;
    for (let r = 0; r <= max; r++) {
      for (let j = Math.max(0, cj - r); j <= Math.min(N - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue; const t = j * N + i, d = Math.hypot(i + 0.5 - x, j + 0.5 - z); if (d < bd && this.vrij(t)) { bd = d; best = t; }
      }
      if (best >= 0 && bd <= r) break;
    }
    return best;
  }
  gebouwKlaar(g, stil = false) {
    const B = BALANS.gebouwen[g.soort]; g.bouw = 1; g.leven = this.eigG[g.speler][g.soort].leven; if (g.soort === 'kathedraal') this.kathedraalKlaar(g);
    if (B.plaatsen) this.spelers[g.speler].ruimte += B.plaatsen;
    if (g.soort === 'akker') g.rest = this.eigW[g.speler].akker;
    if (!stil) { this.spelers[g.speler].telling.gebouwd++; this.gebeurtenissen.push({ soort: 'klaar', g }); }
  }

  kanBetalen(s, k) { return Object.entries(k).every(([a, b]) => this.spelers[s].voorraad[a] >= b); }
  tekort(s, k) { return Object.entries(k).filter(([a, b]) => this.spelers[s].voorraad[a] < b).map(([a]) => a); }
  betaal(s, k, terug = 1) { for (const [a, b] of Object.entries(k)) this.spelers[s].voorraad[a] -= b * terug; }

  // Mag een gebouw hier staan? Geeft per tegel goed of fout, plus een reden.
  toets(soort, i, j, speler = 0) {
    const B = BALANS.gebouwen[soort], m = B.maat, N = this.N, uit = []; let ok = true, reden = '', lo = 1e9, hi = -1e9;
    for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) {
      const x = i + a, z = j + b, t = z * N + x, in_ = x >= 1 && z >= 1 && x < N - 1 && z < N - 1; let goed = in_;
      if (in_) {
        const g = this.kaart.grond[t]; if (this.mist && !this.spelers[speler].zicht[t]) { goed = false; reden = reden || 'Hier ben je nog niet geweest'; } else if (B.water) { if ((g !== GROND.DIEP && g !== GROND.ONDIEP) || this.op[t]) { goed = false; reden = reden || (this.op[t] ? 'Hier staat al iets' : 'Zet hem in het water'); } } else if (g === GROND.DIEP || g === GROND.ONDIEP) { goed = false; reden = reden || 'Niet in het water'; }
        else if (B.poort) { const w = this.gebouwen.get(this.op[t]); if (!w || w.speler !== speler || !BALANS.gebouwen[w.soort].muur) { goed = false; reden = 'Zet een poort in je eigen muur'; } }
        else if (B.vervangt && this.gebouwen.get(this.op[t])?.soort === B.vervangt && this.gebouwen.get(this.op[t]).speler === speler) goed = true;
        else if (!this.kaart.vrij[t] || this.op[t]) { goed = false; reden = reden || 'Hier staat al iets'; }
        for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const h = hoogteOpKaart(this.kaart, x + p, z + q); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      } else reden = 'Buiten de kaart';
      if (!goed) ok = false; uit.push(goed);
    }
    if (ok && B.water) { reden = this.havenPlek(i, j, m); if (reden) { ok = false; uit.fill(false); } } else if (ok && hi - lo > BALANS.bouwHelling) { ok = false; reden = 'Te steil'; uit.fill(false); }
    return { ok, reden, tegels: uit };
  }

  // ---------- Opdrachten van de speler ----------
  opdracht(o) {
    const s = o.speler ?? 0; this.wiens = s; this.vaar = false; let wie = (o.wie || []).map((id) => this.eenheden.get(id)).filter((e) => e && e.speler === s);
    // Schepen en landvolk in één keuze krijgen elk hun eigen deel van de opdracht.
    if (STUURT.has(o.doe) || o.doe === 'formatie') { const zee = wie.filter((e) => this.vaart(e)); if (zee.length && zee.length < wie.length) { this.opdracht({ ...o, wie: zee.map((e) => e.id) }); return this.opdracht({ ...o, wie: wie.filter((e) => !this.vaart(e)).map((e) => e.id) }); } if (zee.length) { this.vaar = true; try { return this.voerUit(o, s, wie); } finally { this.vaar = false; } } }
    return this.voerUit(o, s, wie);
  }
  voerUit(o, s, wie) {
    // Een nieuwe opdracht wist de oude rij; met 'erbij' komt hij achteraan.
    const erbij = !!o.erbij; if (!erbij && STUURT.has(o.doe)) for (const e of wie) this.wisRij(e);
    if (o.doe === 'loop') this.loopGroep(wie, o.x, o.z, 'loop', { erbij, vorm: o.vorm });
    else if (o.doe === 'verzamel') { const b = this.bron(o.doel); for (const e of wie) if (b && (b.soort === 'vis' ? e.soort === 'vissersboot' : e.soort === 'dorpeling')) this.geefVerzamel(e, o.doel, erbij); }
    else if (o.doe === 'val') { const d = this.doelwit(o.doel); if (d && this.vijand(s, d.speler) && this.zietDing(s, d)) for (const e of wie) if (this.kanRaken(e, d)) this.geef(e, { soort: 'val', doel: d.id, bevel: true, post: null }, erbij); }
    else if (o.doe === 'opruk') this.loopGroep(wie, o.x, o.z, 'opruk', { erbij, vorm: o.vorm });
    else if (o.doe === 'patrouille') this.loopGroep(wie.filter((e) => BALANS.eenheden[e.soort].leger), o.x, o.z, 'opruk', { ronde: true });
    else if (o.doe === 'formatie') this.zetFormatie(wie, o.vorm, s);
    else if (o.doe === 'houding') { if (BALANS.houdingen[o.houding]) for (const e of wie) e.houding = o.houding; }
    else if (o.doe === 'groep') { for (const e of this.eenheden.values()) if (e.speler === s && e.vast === o.nr) e.vast = undefined; for (const e of wie) e.vast = o.nr; }
    else if (o.doe === 'geefOp') { if (!this.uitslag && this.andere(s).length) this.versla(s, 'opgegeven'); }
    else if (o.doe === 'instap') { const d = this.eenheden.get(o.doel); return d && d.speler === s ? this.stapIn(wie, d, erbij) : { fout: 'Dat kan niet' }; }
    else if (o.doe === 'los') { for (const e of wie) if (e.aanBoord?.length) this.geef(e, { soort: 'los', x: o.x, z: o.z }, erbij); }
    else if (o.doe === 'diplomatie') return this.stelVoor(s, o.met, o.wat);
    else if (o.doe === 'antwoord') return this.antwoord(s, o.van, o.wat, o.ja);
    else if (o.doe === 'ruil') return this.ruil(s, o.stof, !!o.koop);
    else if (o.doe === 'geschenk') return this.geefWeg(s, o.aan, o.stof, o.aantal);
    else if (o.doe === 'bouw') for (const e of wie) { if (e.soort === 'dorpeling') this.geef(e, { soort: 'bouw', doel: o.doel }, erbij); }
    else if (o.doe === 'lever') for (const e of wie) if (e.lading) this.geef(e, { soort: 'lever', doel: o.doel }, erbij);
    else this.loopGroep([e], o.x ?? e.x, o.z ?? e.z);
    else if (o.doe === 'stop') for (const e of wie) { this.laatLos(e); e.taak = null; e.pad = null; }
    else if (o.doe === 'plaats') {
      const B = BALANS.gebouwen[o.gebouw]; if ((B.tijdperk || 0) > this.spelers[s].tijdperk) return { fout: 'Vanaf de ' + BALANS.tijdperken[B.tijdperk].naam }; const t = this.toets(o.gebouw, o.i, o.j, s); if (!t.ok) return { fout: t.reden };
      const K = this.kostG(s, o.gebouw), te = this.tekort(s, K); if (te.length) return { fout: 'Niet genoeg ' + te.join(' en ') };
      this.betaal(s, K); this.ruimMuur(o.i, o.j); const g = this.zetGebouw(o.gebouw, s, o.i, o.j);
      for (const e of wie) if (e.soort === 'dorpeling') this.geef(e, { soort: 'bouw', doel: g.id }, erbij); return { gebouw: g };
    } else if (o.doe === 'muur') return this.bouwMuur(o, s, wie);
    else if (o.doe === 'onderzoek') return this.beginOnderzoek(o, s);
    else if (o.doe === 'train') {
      const soort = this.vorm(s, o.soort), g = this.gebouwen.get(o.gebouw), B = BALANS.eenheden[soort]; if (!g || g.speler !== s || g.bouw < 1 || !BALANS.gebouwen[g.soort].traint?.some((q) => this.vorm(s, q) === soort)) return { fout: 'Dat kan hier niet' };
      if ((B.tijdperk || 0) > this.spelers[s].tijdperk) return { fout: 'Vanaf de ' + BALANS.tijdperken[B.tijdperk].naam };
      if (g.rij.length >= BALANS.wachtrij) return { fout: 'De wachtrij is vol' };
      const K = this.kostE(s, soort), te = this.tekort(s, K); if (te.length) return { fout: 'Niet genoeg ' + te.join(' en ') };
      this.betaal(s, K); g.rij.push({ soort, rest: B.tijd });
    } else if (o.doe === 'annuleer') {
      const g = this.gebouwen.get(o.gebouw), q = g?.rij.splice(o.plek, 1)[0]; if (q) this.betaal(s, this.rijDing(s, q).kosten, -1);
    } else if (o.doe === 'punt') { const g = this.gebouwen.get(o.gebouw); if (g) g.punt = { x: o.x, z: o.z, doel: o.doel ?? null }; }
    else if (o.doe === 'sloop') { const g = this.gebouwen.get(o.gebouw); if (g && g.speler === s) { if (g.bouw < 1) this.betaal(s, this.kostG(s, g.soort), -1); for (const q of g.rij) this.betaal(s, this.rijDing(s, q).kosten, -1); this.haalWeg(g, g.bouw >= 1); } }
    return {};
  }
  haalWeg(g, ingestort = false) {
    this.tegels(g, (t) => { this.op[t] = 0; this.poort[t] = 0; }); this.bouwNr++; this.gebouwen.delete(g.id); this.pv.gebiedOud = true; this.gebeurtenissen.push({ soort: 'weg', g, ingestort });
    if (g.bouw >= 1) this.spelers[g.speler].ruimte -= BALANS.gebouwen[g.soort].plaatsen || 0;
    for (const e of this.eenheden.values()) if (e.taak?.doel === g.id && e.taak.soort !== 'val') { this.laatLos(e); e.taak = null; e.pad = null; }
  }

  // Een groep krijgt losse plekken rond het doel, in een spiraal van vrije tegels.
  loopGroep(wie, x, z, soort = 'loop', { erbij = false, vorm, ronde = false, hoek } = {}) {
    const stuur = (e, px, pz, extra) => { if (ronde) e.ronde = [[e.x, e.z], [px, pz]]; this.geef(e, { soort, x: px, z: pz, ...extra }, erbij); };
    vorm ??= this.vormVan(wie); if (wie.length > 1 && vorm !== 'los') return this.inFormatie(wie, x, z, vorm, hoek, stuur);
    if (!wie.length) return; const begin = this.dichtsteVrij(x, z, 40); if (begin < 0) return;
    const N = this.N, plekken = wie.length === 1 && this.vrij(tegelVan(this.kaart, x, z)) ? [[x, z]] : [];
    const rij = [begin], gezien = new Set(rij);
    for (let q = 0; q < rij.length && plekken.length < wie.length; q++) {
      const t = rij[q], i = t % N, j = (t / N) | 0; plekken.push([i + 0.5, j + 0.5]);
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const ni = i + a, nj = j + b, n = nj * N + ni; if (ni >= 0 && nj >= 0 && ni < N && nj < N && !gezien.has(n) && this.vrij(n)) { gezien.add(n); rij.push(n); } }
    }
    const over = [...wie];
    for (const [px, pz] of plekken) { // dichtstbijzijnde eenheid eerst
      if (!over.length) break; let b = 0; over.forEach((e, k) => { if (Math.hypot(e.x - px, e.z - pz) < Math.hypot(over[b].x - px, over[b].z - pz)) b = k; });
      const e = over.splice(b, 1)[0]; stuur(e, px, pz);
    }
  }
  // Direct aan het werk, of achteraan in de rij als er al iets loopt.
  geef(e, taak, erbij) { if (erbij && (e.taak || e.rij?.length)) { e.ronde = undefined; e.rij ??= []; if (e.rij.length < BALANS.opdrachtenrij) e.rij.push(taak); } else this.geefTaak(e, taak); }
  wisRij(e) { e.rij = undefined; e.ronde = undefined; e.richt = undefined; }
  geefTaak(e, taak) { e.richt = undefined; this.laatLos(e); e.taak = { fase: 'heen', ...taak }; e.pad = null; e.werk = null; e.wacht = 0; }
  laatLos(e) { if (e.plek !== undefined) { if (this.werkplek.get(e.plek) === e.id) this.werkplek.delete(e.plek); e.plek = undefined; } e.werk = null; }

  // Bron-aanduiding: id van een bron, 'b' + boomnummer, of 'a' + id van een akker.
  bron(ref) {
    if (typeof ref === 'string') {
      const n = +ref.slice(1);
      if (ref[0] === 'b') { const b = this.kaart.bomen[n]; return b && this.boomHout[n] > 0 ? { ref, soort: 'boom', x: Math.floor(b.x) + 0.5, z: Math.floor(b.z) + 0.5, maat: 1, rest: this.boomHout[n], boom: n } : null; }
      const g = this.gebouwen.get(n); return g && g.bouw >= 1 ? { ref, soort: 'akker', x: g.x, z: g.z, maat: 3, rest: g.rest, akker: g } : null;
    }
    const b = this.bronnen.get(ref); return b ? { ref, soort: b.soort, x: b.x, z: b.z, maat: 1, rest: b.rest, ding: b } : null;
  }
  bronNaam(ref) { const b = this.bron(ref); return !b ? '' : b.soort === 'boom' ? BOOMNAAM[this.kaart.bomen[b.boom].soort] : BALANS.bronnen[b.soort].naam; }
  geefVerzamel(e, ref, erbij = false) { const b = this.bron(ref); if (b) this.geef(e, { soort: 'verzamel', doel: ref, bij: b.soort, lx: b.x, lz: b.z }, erbij); }

  // ---------- Bewegen ----------
  gebiedVan(t) { return this.pv.gebiedVoor(this.vaar ? 'z' : this.wiens, this.vrij)[t]; }
  tegelVanEenheid(e) { const t = tegelVan(this.kaart, e.x, e.z); return t >= 0 && this.vrij(t) ? t : this.dichtsteVrij(e.x, e.z); }

  zoekPad(e, tegel, ex, ez) {
    const van = this.tegelVanEenheid(e); if (van < 0) return false;
    // Onbereikbaar? Dan niet de hele kaart afzoeken, en het een paar tellen later pas opnieuw proberen.
    const kan = this.gebiedVan(van) === this.gebiedVan(tegel), D = this.doodlopend ??= new Map(), oud = kan ? null : D.get(e.id); if (oud && oud.van === van && this.tik < oud.tot) { e.padNr = this.bouwNr; e.pad = []; return false; }
    const pad = this.pv.zoek(van, tegel, this.vrij, null, kan ? 1e9 : 900),
      aan = pad[pad.length - 1] === tegel;
    if (!kan && pad.length < 3) { if (D.size > 600) D.clear(); D.set(e.id, { van, tot: this.tik + 90 }); }
    // Alleen meteen naar de tweede tegel als die recht te zien is; anders eerst via het midden van de eigen tegel.
    if (pad.length > 1 && this.pv.zichtlijn(e.x, e.z, pad[1] % this.N + 0.5, ((pad[1] / this.N) | 0) + 0.5, this.vrij)) pad.shift();
    e.padNr = this.bouwNr; e.pad = this.pv.trekRecht(pad, e.x, e.z, this.vrij);
    if (aan && ex !== undefined) { const v = e.pad[e.pad.length - 1]; if (e.pad.length) { v[0] = ex; v[1] = ez; } }
    return aan;
  }
  // Zoekt een vrije plek naast een vierkant (bron of gebouw) en loopt erheen.
  naarRand(e, cx, cz, maat, bezet = true) {
    const N = this.N, i0 = Math.round(cx - maat / 2), j0 = Math.round(cz - maat / 2), k = [], thuis = this.gebiedVan(this.tegelVanEenheid(e));
    for (let j = j0 - 1; j <= j0 + maat; j++) for (let i = i0 - 1; i <= i0 + maat; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N || (i >= i0 && i < i0 + maat && j >= j0 && j < j0 + maat)) continue;
      const t = j * N + i; if (!this.vrij(t) || this.gebiedVan(t) !== thuis) continue;
      const hoek = (i < i0 || i >= i0 + maat) && (j < j0 || j >= j0 + maat), w = this.werkplek.get(t);
      k.push([Math.hypot(i + 0.5 - e.x, j + 0.5 - e.z) + (hoek ? 0.7 : 0) + (bezet && w && w !== e.id ? 5 : 0), t]);
    }
    if (!k.length) return false; k.sort((a, b) => a[0] - b[0]); const t = k[0][1], ti = t % N + 0.5, tj = ((t / N) | 0) + 0.5;
    // Sta tegen de rand aan, niet midden op de tegel ernaast.
    const nx = klem(ti, i0, i0 + maat), nz = klem(tj, j0, j0 + maat), d = Math.hypot(nx - ti, nz - tj) || 1, st = maat === 1 ? 0.08 : 0.14;
    this.laatLos(e); if (bezet) { this.werkplek.set(t, e.id); e.plek = t; }
    return this.zoekPad(e, t, ti + (nx - ti) / d * st, tj + (nz - tj) / d * st);
  }
  loop(e) { // een tik verder langs het pad; geeft true als het pad op is
    if (!e.pad || !e.pad.length) return true;
    let stap = Math.min(this.eig(e).snelheid, e.taak?.tempo || 99) * DT * (e.lading && e.lading.aantal > 4 ? 0.9 : 1);
    while (stap > 0 && e.pad.length) {
      const [x, z] = e.pad[0], dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz);
      if (d > 0.02) this.draai(e, Math.atan2(dx, dz), 0.32);
      if (d <= stap) { e.x = x; e.z = z; stap -= d; e.pad.shift(); } else {
        const nx = e.x + dx / d * stap, nz = e.z + dz / d * stap, t = tegelVan(this.kaart, nx, nz);
        // Is er intussen iets gebouwd? Dan een nieuwe route.
        if (e.padNr !== this.bouwNr && !this.vrij(t) && this.vrij(tegelVan(this.kaart, e.x, e.z))) { const l = e.pad[e.pad.length - 1], lt = tegelVan(this.kaart, l[0], l[1]); e.pad = null; if (this.vrij(lt)) this.zoekPad(e, lt, l[0], l[1]); else if (e.taak) e.taak.fase = 'heen'; return false; }
        e.x = nx; e.z = nz; stap = 0;
      }
    }
    return !e.pad.length;
  }
  draai(e, naar, s) { if (Math.abs(e.kijk) > TWEEPI) e.kijk %= TWEEPI; let d = (naar - e.kijk) % TWEEPI; if (d > Math.PI) d -= TWEEPI; if (d < -Math.PI) d += TWEEPI; e.kijk += d * s; }

  // ---------- Tik ----------
  stap() {
    this.tik++; if (this.mist || this.ai) { if (this.tik % BALANS.verkenElke === 0) this.werkZichtBij(); }
    if (this.ai && !this.uitslag) this.ai.stap();
    this.vaar = false; this.wiens = -1; for (const b of this.bronnen.values()) if (b.levend) this.schaapStap(b);
    for (const e of this.eenheden.values()) { this.wiens = e.speler; this.vaar = this.vaart(e); e.px = e.x; e.pz = e.z; this.eenheidStap(e); } this.vaar = false;
    if (this.tik % 2 === 0) this.duwUitElkaar();
    for (const g of this.gebouwen.values()) { this.wiens = g.speler; if (g.rij.length && g.bouw >= 1) this.trainStap(g); this.gebouwVal(g); }
    this.wiens = 0; this.pijlStap(); if (this.tik % 20 === 0) this.toetsEinde(); if (this.tik % (BALANS.markt.herstel * BALANS.tikkenPerSeconde) === 0) this.marktStap();
  }
  trainStap(g) {
    const q = g.rij[0], B = BALANS.eenheden[q.soort], s = this.spelers[g.speler]; g.wacht = false;
    if (q.rest > 0) { q.rest -= DT * (B?.leger ? this.eigW[g.speler].training : 1); return; }
    if (q.onderzoek) { g.rij.shift(); this.leer(g.speler, q.onderzoek, g); return; }
    if (s.bevolking + B.plaats > Math.min(s.ruimte, BALANS.begin.maxBevolking)) { if (!g.gemeld) { this.meldingen.push({ speler: g.speler, tekst: 'Bouw een huis: er is geen woonruimte' }); g.gemeld = true; } g.wacht = true; return; }
    const doel = g.punt || { x: g.x, z: g.j + g.maat + 1.2 }, schip = !!B.vaart; this.vaar = schip; const t = this.randTegel(g, doel.x, doel.z); this.vaar = false; if (t < 0) return;
    g.rij.shift(); g.gemeld = false; this.spelers[g.speler].telling.getraind++; const e = this.zetEenheid(q.soort, g.speler, t % this.N + 0.5, ((t / this.N) | 0) + 0.5);
    this.gebeurtenissen.push({ soort: 'getraind', e });
    this.vaar = schip; const pb = g.punt?.doel != null && this.bron(g.punt.doel); if (pb && (pb.soort === 'vis' ? e.soort === 'vissersboot' : e.soort === 'dorpeling')) this.geefVerzamel(e, g.punt.doel); else if (e.soort === 'vissersboot') { const r = this.dichtsteBron(e, ['vis'], e.x, e.z, 40); if (r != null) this.geefVerzamel(e, r); } else if (g.punt) this.loopGroep([e], g.punt.x, g.punt.z);
    else this.geefTaak(e, { soort: 'loop', x: e.x + (this.rng() - 0.5) * 1.6, z: e.z + this.rng() * 1.2 }); this.vaar = false;
  }
  randTegel(g, x, z) {
    let best = -1, bd = 1e9; for (let j = g.j - 1; j <= g.j + g.maat; j++) for (let i = g.i - 1; i <= g.i + g.maat; i++) { const t = j * this.N + i; if (i < 0 || j < 0 || i >= this.N || j >= this.N || !this.vrij(t)) continue; const d = Math.hypot(i + 0.5 - x, j + 0.5 - z); if (d < bd) { bd = d; best = t; } }
    return best;
  }

  eenheidStap(e) {
    const k = e.taak; e.anim += DT; if (!k) {
      if (e.rij?.length) { this.geefTaak(e, e.rij.shift()); return; }
      if (e.ronde) { e.ronde.reverse(); const [x, z] = e.ronde[1]; this.geefTaak(e, { soort: 'opruk', x, z }); e.wacht = 1; return; } // patrouille: steeds heen en weer
      if (e.richt != null) { this.draai(e, e.richt, 0.14); if (Math.cos(e.richt - e.kijk) > 0.999) e.richt = undefined; } e.stil += DT; e.werk = null; this.letOp(e); return; } e.stil = 0;
    if (e.wacht > 0) { e.wacht -= DT; return; }
    if (k.soort === 'loop') {
      if (k.fase === 'heen') { const t = tegelVan(this.kaart, k.x, k.z), d = this.vrij(t) ? t : this.dichtsteVrij(k.x, k.z); if (d < 0) { e.taak = null; return; } this.zoekPad(e, d, d === t ? k.x : undefined, k.z); k.fase = 'loopt'; }
      if (this.loop(e)) { e.taak = null; e.pad = null; e.richt = k.richt; } return;
    }
    if (k.soort === 'val') return this.valStap(e, k);
    if (k.soort === 'opruk') return this.oprukStap(e, k);
    if (k.soort === 'bouw') return this.bouwStap(e, k);
    if (k.soort === 'lever') { if (this.brengWeg(e, k, this.gebouwen.get(k.doel))) e.taak = null; return; }
    if (k.soort === 'verzamel') return this.verzamelStap(e, k); if (k.soort === 'instap') return this.instapStap(e, k); if (k.soort === 'los') return this.losStap(e, k);
  }

  bouwStap(e, k) {
    const g = this.gebouwen.get(k.doel);
    const B = g && BALANS.gebouwen[g.soort], L = g && this.eigG[g.speler][g.soort].leven; if (!g || (g.bouw >= 1 && g.leven >= L)) return this.naBouw(e, g);
    if (k.fase === 'heen') { const ok = B.plat ? this.naarAkker(e, g) : this.naarRand(e, g.x, g.z, g.maat); if (!ok) { e.taak = null; this.laatLos(e); return; } k.fase = 'loopt'; }
    if (k.fase === 'loopt') { if (!this.loop(e)) return; k.fase = 'werk'; }
    this.draai(e, Math.atan2(g.x - e.x, g.z - e.z), 0.25); e.werk = 'bouw';
    if (g.bouw >= 1) return this.herstel(e, g, B, L);
    if (g.bouwTik !== this.tik) { g.bouwTik = this.tik; g.bouwers = 0; }
    const deel = DT / B.tijd * (g.bouwers++ ? BALANS.extraBouwer : 1);
    g.bouw = Math.min(1, g.bouw + deel); g.leven = Math.min(L, g.leven + deel * L);
    if (g.bouw >= 1) { this.gebouwKlaar(g); this.naBouw(e, g); }
  }
  // Herstellen kost een deel van de bouwprijs, naar rato van de schade.
  herstel(e, g, B, L) {
    const d = DT / B.tijd * 0.8, S = this.spelers[e.speler].voorraad; for (const [k, n] of Object.entries(B.kosten)) { g.schuld = g.schuld || {}; g.schuld[k] = (g.schuld[k] || 0) + n * d * BALANS.reparatie; if (g.schuld[k] >= 1) { if (S[k] < 1) { if (!g.gemeld) { g.gemeld = true; this.meldingen.push({ speler: e.speler, tekst: `Niet genoeg ${k} om te herstellen` }); } this.laatLos(e); e.taak = null; return; } S[k] -= 1; g.schuld[k] -= 1; } }
    g.gemeld = false; g.leven = Math.min(L, g.leven + d * L);
  }
  // Na het bouwen gaat een dorpeling uit zichzelf nuttig verder.
  naBouw(e, g) {
    this.laatLos(e); e.taak = null; e.pad = null; if (!g || (e.rij?.length && !BALANS.gebouwen[g.soort].muur)) return; const B = BALANS.gebouwen[g.soort];
    if (g.soort === 'akker' && !this.boerVan(g)) return this.geefVerzamel(e, 'a' + g.id);
    let b = null, bd = 12; for (const q of this.gebouwen.values()) if (q.bouw < 1 && q.speler === e.speler && (!e.rij?.length || BALANS.gebouwen[q.soort].muur)) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; b = q; } }
    if (b) return this.geefTaak(e, { soort: 'bouw', doel: b.id });
    const w = B.werkt && { hout: ['boom'], voedsel: ['bes', 'schaap'], mijn: ['goud', 'steen'] }[B.werkt];
    if (w) { const r = this.dichtsteBron(e, w, g.x, g.z, 9); if (r != null) this.geefVerzamel(e, r); }
  }
  boerVan(g) { for (const e of this.eenheden.values()) if (e.taak?.soort === 'verzamel' && e.taak.doel === 'a' + g.id) return e; return null; }
  naarAkker(e, g) { const a = this.rng() * TWEEPI, r = 0.4 + this.rng() * 0.75, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r, t = tegelVan(this.kaart, x, z); this.laatLos(e); return this.gebiedVan(t) === this.gebiedVan(this.tegelVanEenheid(e)) && this.zoekPad(e, t, x, z); }

  verzamelStap(e, k) {
    const b = this.bron(k.doel), S = BALANS.bronnen[k.bij], cap = this.eig(e).draagt;
    if (k.fase === 'terug') {
      const klaar = this.brengWeg(e, k, this.inleverpunt(e, S.stof)); if (!klaar) return; if (e.rij?.length) { e.taak = null; e.pad = null; return; } // vracht binnen: door naar de volgende opdracht
      k.fase = 'heen';
    }
    if (!b || (b.rest <= 0 && b.soort !== 'akker')) return this.volgendeBron(e, k);
    if (b.soort === 'akker' && b.rest <= 0 && !this.herzaai(e, b.akker)) return;
    if (k.fase === 'heen') {
      if (e.lading && e.lading.soort !== S.stof) e.lading = null;
      if (b.soort === 'akker') { const an = this.boerVan(b.akker); if (an && an !== e) return this.volgendeBron(e, k); }
      if (b.soort === 'hert' && b.ding.levend) return this.jaag(e, k, b); const ok = b.soort === 'akker' ? this.naarAkker(e, b.akker) : S.dier ? this.naarSchaap(e, b) : this.naarRand(e, b.x, b.z, b.maat);
      if (!ok) { k.mis = (k.mis || 0) + 1; return this.volgendeBron(e, k); } k.fase = 'loopt';
    }
    if (k.fase === 'loopt') { if (!this.loop(e)) return; k.fase = 'werk'; k.lx = b.x; k.lz = b.z; if (!S.dier) k.mis = 0; }
    // Werken
    if (S.dier) { const d = Math.hypot(b.x - e.x, b.z - e.z); if (d > 1) { k.fase = 'heen'; k.mis = (k.mis || 0) + 1; if (k.mis > 3) this.volgendeBron(e, k); return; } if (b.ding.levend) { b.ding.levend = false; b.ding.px = b.ding.x; b.ding.pz = b.ding.z; b.ding.dood = this.tik; e.wacht = 0.6; } }
    k.mis = 0; e.werk = S.werk; if (b.soort !== 'akker') this.draai(e, Math.atan2(b.x - e.x, b.z - e.z), 0.25);
    if (!e.lading) e.lading = { soort: S.stof, aantal: 0, van: b.soort };
    e.lading.van = b.soort;
    const n = Math.min(S.tempo * this.werkTempo(e.speler, b.soort) * DT, b.rest, cap - e.lading.aantal); e.lading.aantal += n; this.neem(b, n);
    if (b.soort === 'akker' && this.tik % 90 === e.id % 90) { k.fase = 'heen'; } // de boer loopt over zijn land
    if (e.lading.aantal >= cap - 1e-6) { e.lading.aantal = cap; this.laatLos(e); k.fase = 'terug'; k.pad = false; e.pad = null; }
  }
  neem(b, n) {
    if (b.soort === 'boom') {
      this.boomHout[b.boom] -= n; if (this.boomHout[b.boom] < 1e-4) { this.boomHout[b.boom] = 0; const t = tegelVan(this.kaart, b.x, b.z); this.kaart.vrij[t] = 1; this.kaart.boomOp[t] = -1; this.pv.gebiedOud = true; this.gebeurtenissen.push({ soort: 'boomOm', boom: b.boom }); }
    } else if (b.akker) b.akker.rest = Math.max(0, b.akker.rest - n);
    else { b.ding.rest -= n; if (b.ding.rest < 1e-4) { if (!BALANS.bronnen[b.soort].dier) { this.op[tegelVan(this.kaart, b.x, b.z)] = 0; this.pv.gebiedOud = true; } this.bronnen.delete(b.ding.id); this.gebeurtenissen.push({ soort: 'bronOp', b: b.ding }); } }
  }
  herzaai(e, g) {
    if (this.kanBetalen(e.speler, BALANS.akkerHerzaai)) { this.betaal(e.speler, BALANS.akkerHerzaai); g.rest = this.eigW[g.speler].akker; g.gemeld = false; return true; }
    if (!g.gemeld) { g.gemeld = true; this.meldingen.push({ speler: e.speler, tekst: 'Te weinig hout om een akker in te zaaien' }); }
    e.werk = null; e.wacht = 2; return false;
  }
  naarSchaap(e, b) { const t0 = tegelVan(this.kaart, b.x, b.z), t = this.vrij(t0) ? t0 : this.dichtsteVrij(b.x, b.z); if (this.gebiedVan(t) !== this.gebiedVan(this.tegelVanEenheid(e))) return false; b.ding.wacht = 4; b.ding.doelX = b.ding.x; b.ding.doelZ = b.ding.z; const a = (e.id * 2.4) % TWEEPI; const x = b.x + Math.cos(a) * 0.42, z = b.z + Math.sin(a) * 0.42, q = tegelVan(this.kaart, x, z); this.laatLos(e); return this.vrij(q) ? this.zoekPad(e, q, x, z) : this.zoekPad(e, t); }

  volgendeBron(e, k) {
    this.laatLos(e); const soorten = k.bij === 'boom' ? ['boom'] : k.bij === 'akker' ? ['akker'] : k.bij === 'bes' || k.bij === 'schaap' ? [k.bij, 'bes', 'schaap'] : k.bij === 'hert' ? ['hert', 'schaap', 'bes'] : [k.bij], ver = k.bij === 'vis' ? 45 : 14;
    const r = (k.mis || 0) > 4 || e.rij?.length ? null : this.dichtsteBron(e, soorten, k.lx ?? e.x, k.lz ?? e.z, ver);
    if (r != null) { const b = this.bron(r); k.doel = r; k.bij = b.soort; k.fase = 'heen'; e.pad = null; e.wacht = 0.1; return; }
    if (e.lading && e.lading.aantal >= 1) { e.taak = { soort: 'lever', fase: 'heen', doel: this.inleverpunt(e, e.lading.soort)?.id }; e.pad = null; return; }
    e.taak = null; e.pad = null;
  }
  // Dichtste bron van een soort waar ook echt een plek naast vrij en bereikbaar is.
  dichtsteBron(e, soorten, x, z, max) {
    this.wiens = e.speler; const v0 = this.vaar; this.vaar = this.vaart(e);
    const thuis = this.gebiedVan(this.tegelVanEenheid(e)), N = this.N; let best = null, bd = max;
    const bereik = (i, j) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = i + a, q = j + b, t = q * N + p; if (p >= 0 && q >= 0 && p < N && q < N && this.vrij(t) && this.gebiedVan(t) === thuis && !this.werkplek.has(t)) return true; } return false; };
    if (soorten.includes('boom')) {
      const r = Math.ceil(max), ci = Math.floor(x), cj = Math.floor(z);
      for (let j = Math.max(0, cj - r); j <= Math.min(N - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) {
        const n = this.kaart.boomOp[j * N + i]; if (n < 0 || this.boomHout[n] <= 0) continue; const d = Math.hypot(i + 0.5 - x, j + 0.5 - z) + Math.hypot(i + 0.5 - e.x, j + 0.5 - e.z) * 0.3; if (d < bd && bereik(i, j)) { bd = d; best = 'b' + n; }
      }
    }
    for (const b of this.bronnen.values()) { const v = soorten.indexOf(b.soort); if (v < 0) continue; const d = Math.hypot(b.x - x, b.z - z) + v * 0.01; if (d < bd && bereik(Math.floor(b.x), Math.floor(b.z))) { bd = d; best = b.id; } }
    if (soorten.includes('akker')) for (const g of this.gebouwen.values()) if (g.soort === 'akker' && g.speler === e.speler && g.bouw >= 1) { const d = Math.hypot(g.x - x, g.z - z), an = this.boerVan(g); if (d < bd && (!an || an === e)) { bd = d; best = 'a' + g.id; } }
    this.vaar = v0; return best;
  }
  inleverpunt(e, stof) {
    const schip = this.vaart(e); let best = null, bd = 1e9; for (const g of this.gebouwen.values()) if ((!schip || g.soort === 'haven') && g.speler === e.speler && g.bouw >= 1 && BALANS.gebouwen[g.soort].inlever?.includes(stof)) { const d = Math.hypot(g.x - e.x, g.z - e.z) - g.maat / 2; if (d < bd) { bd = d; best = g; } } return best;
  }
  // Loopt naar een inleverpunt en levert in; true als het klaar is.
  brengWeg(e, k, g) {
    if (!e.lading) return true; if (!g || g.bouw < 1) { const n = this.inleverpunt(e, e.lading.soort); if (!n) { e.werk = null; e.wacht = 1; return false; } g = n; }
    if (!BALANS.gebouwen[g.soort].inlever?.includes(e.lading.soort)) { k.doel = this.inleverpunt(e, e.lading.soort)?.id; return k.doel == null; }
    if (!e.pad) { if (!this.naarRand(e, g.x, g.z, g.maat, false)) { e.wacht = 1; e.pad = null; return false; } k.naar = g.id; }
    if (!this.loop(e)) return false; const h = this.gebouwen.get(k.naar); e.pad = null; if (!h) return false;
    const n = Math.round(e.lading.aantal), s = this.spelers[e.speler]; s.voorraad[e.lading.soort] += n; s.verzameld[e.lading.soort] += n;
    this.gebeurtenissen.push({ soort: 'lever', e, stof: e.lading.soort, n }); e.lading = null; return true;
  }

  // Stilstaande en werkende mensen schuiven zachtjes uit elkaar; lopers mogen langs elkaar.
  duwUitElkaar() {
    const vak = new Map(); for (const e of this.eenheden.values()) { const s = Math.floor(e.x) + Math.floor(e.z) * this.N; if (!vak.has(s)) vak.set(s, []); vak.get(s).push(e); }
    for (const e of this.eenheden.values()) {
      if (e.pad && e.pad.length) continue; const i = Math.floor(e.x), j = Math.floor(e.z); let dx = 0, dz = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const o of vak.get(i + a + (j + b) * this.N) || []) { if (o === e || (o.pad && o.pad.length)) continue; let x = e.x - o.x, z = e.z - o.z, d = Math.hypot(x, z); if (d > 0.52 && d > ((BALANS.eenheden[e.soort].dik || 0.52) + (BALANS.eenheden[o.soort].dik || 0.52)) / 2) continue; if (d < 0.01) { x = Math.cos(e.id); z = Math.sin(e.id); d = 1; } dx += x / d * 0.02; dz += z / d * 0.02; }
      if (dx || dz) { const nx = e.x + dx, nz = e.z + dz; this.vaar = this.vaart(e); this.wiens = e.speler; if (this.vrij(tegelVan(this.kaart, nx, nz))) { e.x = nx; e.z = nz; } }
    }
  }
  // Jagen: dichtbij genoeg sluipen, schieten, en het dier vlucht tot het valt.
  jaag(e, k, b) {
    const S = BALANS.bronnen.hert, d = Math.hypot(b.x - e.x, b.z - e.z); if (e.klok > 0) e.klok -= DT; k.jacht = (k.jacht || 0) + DT; if (k.jacht > 60) { k.jacht = 0; k.mis = 9; return this.volgendeBron(e, k); }
    if (d <= S.jachtbereik) { e.pad = null; e.werk = 'jaag'; this.draai(e, Math.atan2(b.x - e.x, b.z - e.z), 0.3); if (!(e.klok > 0) && !e.sloeg) { e.klok = S.jachttempo; e.sloeg = true; } if (e.sloeg && e.klok <= S.jachttempo * 0.5) { e.sloeg = false; this.schiet(e, b.ding, { schade: 1, pijl: true, bonus: {}, dier: true }); } return; }
    e.werk = null; e.sloeg = false; if (!e.pad || !e.pad.length || this.tik >= (k.weer || 0)) { k.weer = this.tik + 14; const t0 = tegelVan(this.kaart, b.x, b.z), t = this.vrij(t0) ? t0 : this.dichtsteVrij(b.x, b.z); if (t < 0 || this.gebiedVan(t) !== this.gebiedVan(this.tegelVanEenheid(e))) { k.mis = 9; return this.volgendeBron(e, k); } this.laatLos(e); this.zoekPad(e, t); } this.loop(e);
  }
  raakWild(b, van) { if (!b.levend) return; b.treffers = (b.treffers || 0) + 1; this.gebeurtenissen.push({ soort: 'wildraak', b }); if (b.treffers >= BALANS.bronnen.hert.taai) { b.levend = false; b.loopt = false; b.px = b.x; b.pz = b.z; b.dood = this.tik; } else if (van) this.vlucht(b, van.x, van.z); }
  vlucht(b, x, z) { // weg van het gevaar, naar een plek die echt bereikbaar is
    const h = Math.atan2(b.z - z, b.x - x); for (const [q, r] of [[0, 5], [0.7, 5], [-0.7, 5], [1.4, 4], [-1.4, 4], [2.3, 3], [-2.3, 3]]) { const a = b.x + Math.cos(h + q) * r, c = b.z + Math.sin(h + q) * r; if (this.pv.zichtlijn(b.x, b.z, a, c, this.vrij)) { b.doelX = b.thuisX = a; b.doelZ = b.thuisZ = c; b.wacht = 0; b.rent = 2.2; return; } }
  }
  schaapStap(b) {
    if (b.soort === 'hert') { if (b.rent > 0) b.rent -= DT; else if ((this.tik + b.id) % 10 === 0) { const S = BALANS.bronnen.hert; for (const e of this.eenheden.values()) if (Math.abs(e.x - b.x) < S.schrik && Math.abs(e.z - b.z) < S.schrik && !(e.werk === 'slacht')) { if (e.taak?.doel === b.id) { if (Math.hypot(e.x - b.x, e.z - b.z) > S.schrik * 0.6) continue; } this.vlucht(b, e.x, e.z); break; } } }
    b.px = b.x; b.pz = b.z; if (b.wacht > 0) { b.wacht -= DT; b.loopt = false; return; }
    const dx = b.doelX - b.x, dz = b.doelZ - b.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { b.wacht = 3 + this.rng() * 8; const a = this.rng() * TWEEPI, r = this.rng() * 1.8, x = b.thuisX + Math.cos(a) * r, z = b.thuisZ + Math.sin(a) * r; if (this.pv.zichtlijn(b.x, b.z, x, z, this.vrij)) { b.doelX = x; b.doelZ = z; } b.loopt = false; return; }
    const s = Math.min(d, (b.rent > 0 ? BALANS.bronnen.hert.ren : 0.35) * DT), nx = b.x + dx / d * s, nz = b.z + dz / d * s; if (!this.vrij(tegelVan(this.kaart, nx, nz))) { b.doelX = b.x; b.doelZ = b.z; return; }
    b.x = nx; b.z = nz; b.loopt = true; let h = (Math.atan2(dx, dz) - b.draai) % TWEEPI; if (h > Math.PI) h -= TWEEPI; if (h < -Math.PI) h += TWEEPI; b.draai += h * 0.1;
  }

  // ---------- Opslaan en laden ----------
  bewaar() {
    this.werkZichtBij();
    const bomen = []; this.boomHout.forEach((h, n) => { if (h < BALANS.bronnen.boom.aantal) bomen.push([n, +h.toFixed(2)]); });
    const kaal = (m) => [...m.values()].map((o) => { const { pad, plek, padNr, ...r } = o; return r; });
    const spelers = this.spelers.map((s) => ({ ...s, zicht: pakIn(s.zicht) }));
    return JSON.stringify({ v: 2, soort: this.kaart.soort, rel: this.rel, vast: this.vasteTeams, markt: this.markt, voorstellen: this.voorstellen, ais: this.ais.map((a) => a.g), niveau: this.niveau, mist: this.mist, uitslag: this.uitslag, pijlen: this.pijlen, ai: this.ais[0] === this.ai ? this.ai?.g : this.ai?.g, kiem: this.kiem, tegels: this.N, tik: this.tik, volgId: this.volgId, zaad: this.zaad, spelers, eenheden: kaal(this.eenheden), gebouwen: kaal(this.gebouwen), bronnen: kaal(this.bronnen), bomen });
  }
  static laad(tekst) {
    let d = JSON.parse(tekst); if (d.v === 1) d = vanV1(tekst); if (d.v !== 2) throw new Error('Onbekende opslag');
    const s = new Spel({ kiem: d.kiem, tegels: d.tegels, leeg: true, tegenstander: d.niveau, mist: d.mist, soort: d.soort, vasteTeams: d.vast, spelers: d.rel ? d.spelers.map((p) => ({ niveau: p.niveau, volk: p.volk, kleur: p.kleur })) : null });
    d.spelers.forEach((p, i) => { p.kleur ??= i; p.formatie ??= i ? 'los' : 'linie'; p.tijdperk ??= 0; p.kennis ??= []; p.zicht = p.zicht ? pakUit(p.zicht, d.tegels * d.tegels) : new Uint8Array(d.tegels * d.tegels); });
    Object.assign(s, { tik: d.tik, volgId: d.volgId, zaad: d.zaad, spelers: d.spelers, uitslag: d.uitslag || null, pijlen: d.pijlen || [] }); if (d.ais) s.ais.forEach((a, i) => { if (d.ais[i]) a.g = d.ais[i]; }); else if (s.ai && d.ai) s.ai.g = d.ai; for (const p of s.spelers) { p.volk ??= null; p.uit ??= false; p.niveau ??= p.nr === 1 ? d.niveau : null; } if (d.rel) s.rel = d.rel; s.voorstellen = d.voorstellen || []; if (d.markt) s.markt = d.markt; s.relatieBij(); s.maakEig();
    for (const b of d.bronnen) { s.bronnen.set(b.id, b); if (!BALANS.bronnen[b.soort].dier) s.op[tegelVan(s.kaart, b.x, b.z)] = b.id; }
    for (const g of d.gebouwen) { s.gebouwen.set(g.id, g); s.zetTegels(g); }
    for (const [n, h] of d.bomen) { s.boomHout[n] = h; if (h <= 0) { const b = s.kaart.bomen[n], t = tegelVan(s.kaart, b.x, b.z); s.kaart.vrij[t] = 1; s.kaart.boomOp[t] = -1; } }
    for (const e of d.eenheden) { e.pad = null; if (e.taak) { if (e.taak.fase !== 'terug') e.taak.fase = 'heen'; } s.eenheden.set(e.id, e); }
    s.werkZichtBij(); return s;
  }
}
Object.assign(Spel.prototype, gevecht, kennis, formatie, diplomatie, schepen, handel);

// Verkend gebied als reeks lengtes: afwisselend onbekend en bekend.
function pakIn(z) { const u = []; let v = 0, n = 0; for (const q of z) { const b = q ? 1 : 0; if (b === v) n++; else { u.push(n); v = b; n = 1; } } u.push(n); return u; }
function pakUit(u, n) { const z = new Uint8Array(n); let p = 0; u.forEach((l, i) => { if (i % 2) z.fill(1, p, p + l); p += l; }); return z; }
// Dorpen uit versie 0.2: zilver heet nu goud, en er was nog geen tegenstander of nevel.
function vanV1(tekst) { const d = JSON.parse(tekst.replaceAll('zilver', 'goud')); d.v = 2; d.mist = false; d.niveau = null; for (const p of d.spelers) p.telling = maakTelling(); for (const e of d.eenheden) e.klok = 0; for (const g of d.gebouwen) g.klok = 0; return d; }

// Tijdperken, onderzoek, muren en de eigenschappen die daaruit volgen. Hoort bij Spel (zie spel.js).
import { BALANS } from '../balans.js';

const EE = BALANS.eenheden, GG = BALANS.gebouwen;

export const kennis = {
  // ---------- Eigenschappen ----------
  // Per speler een eigen kopie van de getallen, met zijn tijdperk en onderzoek erin verwerkt.
  maakEig() {
    this.eigS = []; this.eigG = []; this.eigW = [];
    for (const s of this.spelers) {
      const E = {}, G = {}, W = { training: 1, vis: 1, onderzoek: 1, akker: BALANS.bronnen.akker.aantal, boom: 1, bes: 1, schaap: 1, hert: 1, steen: 1, goud: 1 }; W.akkerTempo = 1;
      for (const [k, b] of Object.entries(EE)) E[k] = { ...b, kosten: { ...b.kosten }, val: { ...b.val }, pantser: { ...b.pantser } };
      for (const [k, b] of Object.entries(GG)) G[k] = { kosten: { ...b.kosten }, leven: Math.round(b.leven * BALANS.tijdperken[s.tijdperk].gebouw), zicht: b.zicht ?? BALANS.gebouwZicht, val: b.val && { ...b.val }, pantser: { ...BALANS.gebouwPantser } };
      const pas = (o, f) => {
        if (f.kost) for (const k of Object.keys(o.kosten)) o.kosten[k] = Math.max(1, o.kosten[k] < 20 ? Math.round(o.kosten[k] * f.kost) : Math.round(o.kosten[k] * f.kost / 5) * 5);
        for (const [k, n] of Object.entries(f.plus || {})) if (k === 'bereikVer') { if (o.val.bereik > 2) o.val.bereik += n; } else if (k === 'slag' || k === 'pijl') o.pantser[k] += n; else if (k === 'schade' || k === 'bereik') { if (o.val) o.val[k] += n; } else o[k] += n;
        for (const [k, n] of Object.entries(f.maal || {})) o[k] = k === 'leven' ? Math.round(o[k] * n) : o[k] * n;
      };
      for (const f of [...(BALANS.volken[s.volk]?.effect || []), ...s.kennis.flatMap((id) => BALANS.onderzoek[id].effect)]) {
        if (f.eenheid) { for (const b of Object.values(E)) if (f.eenheid.includes(b.groep)) pas(b, f); } else if (f.gebouw !== undefined) { for (const [k, b] of Object.entries(G)) if (!f.gebouw || f.gebouw.includes(k)) pas(b, f); }
        else if (f.onderzoek) W.onderzoek *= f.onderzoek; else if (f.werk) { for (const k of f.werk) W[k === 'akker' ? 'akkerTempo' : k] *= f.maal; } else if (f.akker) W.akker += f.akker; else if (f.training) W.training *= f.training;
      }
      this.eigS.push(E); this.eigG.push(G); this.eigW.push(W);
    }
  },
  kostE(s, soort) { return this.eigS[s][soort].kosten; },
  kostG(s, soort) { return this.eigG[s][soort].kosten; },
  kostO(s, O) { const f = this.eigW[s].onderzoek; return f === 1 ? O.kosten : Object.fromEntries(Object.entries(O.kosten).map(([k, n]) => [k, Math.round(n * f / 5) * 5])); },
  werkTempo(s, bron) { return this.eigW[s][bron === 'akker' ? 'akkerTempo' : bron]; },
  eig(o) { return (o.maat !== undefined ? this.eigG : this.eigS)[o.speler][o.soort]; },

  // Een soldatensoort kan door onderzoek in een betere veranderd zijn.
  vorm(s, soort) { for (const id of this.spelers[s].kennis) for (const f of BALANS.onderzoek[id].effect) if (f.word && f.word[0] === soort) soort = f.word[1]; return soort; },
  heeft(s, id) { return this.spelers[s].kennis.includes(id); },

  // ---------- Onderzoek ----------
  // Het volgende tijdperk als onderzoek, met wat er nog aan ontbreekt.
  volgendTijdperk(s) {
    const n = this.spelers[s].tijdperk + 1, T = BALANS.tijdperken[n]; if (!T) return null;
    const er = new Set(); for (const g of this.gebouwen.values()) if (g.speler === s && g.bouw >= 1 && T.nodig.uit.includes(g.soort)) er.add(g.soort);
    return { ...T, kosten: this.kostO(s, T), nr: n, heeft: er.size, mist: Math.max(0, T.nodig.aantal - er.size) };
  },
  bezigMet(s, id) { for (const g of this.gebouwen.values()) if (g.speler === s && g.rij.some((q) => q.onderzoek === id)) return true; return false; },
  // Wat is er in dit gebouw te onderzoeken? Van elke reeks alleen de eerstvolgende stap.
  onderzoekVan(g) { return Object.entries(BALANS.onderzoek).filter(([id, o]) => o.gebouw === g.soort && !this.heeft(g.speler, id) && (!o.na || this.heeft(g.speler, o.na)) && !this.bezigMet(g.speler, id)).map(([id, o]) => ({ id, ...o, kosten: this.kostO(g.speler, o) })); },
  rijDing(s, q) { if (!q.onderzoek) return { ...EE[q.soort], kosten: this.kostE(s, q.soort) }; const O = q.onderzoek === 'tijdperk' ? BALANS.tijdperken[q.nr] : BALANS.onderzoek[q.onderzoek]; return { ...O, kosten: this.kostO(s, O) }; },
  beginOnderzoek({ gebouw, id }, s) {
    const g = this.gebouwen.get(gebouw), P = this.spelers[s]; if (!g || g.speler !== s || g.bouw < 1) return { fout: 'Dat kan hier niet' }; let O;
    if (id === 'tijdperk') {
      O = this.volgendTijdperk(s); if (g.soort !== 'hof' || !O) return { fout: 'Dat kan hier niet' }; if (this.bezigMet(s, id)) return { fout: 'Je Hof is er al mee bezig' };
      if (O.mist) return { fout: `Bouw eerst nog ${O.mist === 1 ? 'één' : 'twee'}: ${this.ontbreekt(s, O)}` };
    } else {
      O = BALANS.onderzoek[id]; if (!O || O.gebouw !== g.soort || this.heeft(s, id) || (O.na && !this.heeft(s, O.na))) return { fout: 'Dat kan hier niet' }; if (this.bezigMet(s, id)) return { fout: 'Hier wordt al aan gewerkt' };
      if (O.tijdperk > P.tijdperk) return { fout: 'Vanaf de ' + BALANS.tijdperken[O.tijdperk].naam };
    }
    if (g.rij.length >= BALANS.wachtrij) return { fout: 'De wachtrij is vol' }; const KO = id === 'tijdperk' ? O.kosten : this.kostO(s, O), te = this.tekort(s, KO); if (te.length) return { fout: 'Niet genoeg ' + te.join(' en ') };
    this.betaal(s, KO); g.rij.push({ onderzoek: id, rest: O.tijd, ...(id === 'tijdperk' ? { nr: O.nr } : {}) }); return {};
  },
  ontbreekt(s, T) { const er = new Set([...this.gebouwen.values()].filter((g) => g.speler === s && g.bouw >= 1).map((g) => g.soort)); const l = T.nodig.uit.filter((k) => !er.has(k)).map((k) => GG[k].naam); return l.length > 1 ? l.slice(0, -1).join(', ') + ' of ' + l[l.length - 1] : l[0] || ''; },
  leer(s, id, g) {
    const P = this.spelers[s], leven = [...this.eenheden.values(), ...this.gebouwen.values()].filter((o) => o.speler === s && (o.maat === undefined || o.bouw >= 1)).map((o) => [o, o.leven / this.eig(o).leven, this.eig(o).leven, o.leven]);
    if (id === 'tijdperk') { P.tijdperk++; this.gebeurtenissen.push({ soort: 'tijdperk', speler: s, nr: P.tijdperk }); this.meldingen.push({ speler: s, tekst: `De ${BALANS.tijdperken[P.tijdperk].naam} is begonnen`, groot: true }, ...this.andere(s).map((p) => ({ speler: p, tekst: `${this.naamVan(s)} bereik${this.naamVan(s).startsWith('Je') ? 't' : 'en'} de ${BALANS.tijdperken[P.tijdperk].naam}` }))); }
    else {
      P.kennis.push(id); this.meldingen.push({ speler: s, tekst: BALANS.onderzoek[id].naam + ' klaar' }); this.gebeurtenissen.push({ soort: 'geleerd', speler: s, id, g });
      for (const f of BALANS.onderzoek[id].effect) if (f.word) { for (const e of this.eenheden.values()) if (e.speler === s && e.soort === f.word[0]) e.soort = f.word[1]; for (const q of this.gebouwen.values()) if (q.speler === s) for (const r of q.rij) if (r.soort === f.word[0]) r.soort = f.word[1]; }
    }
    this.maakEig();
    // Eenheden houden hun wonden, gebouwen hun schade naar verhouding.
    for (const [o, deel, max, was] of leven) { const L = this.eig(o).leven; if (L !== max) o.leven = o.maat === undefined ? Math.max(1, was + L - max) : deel * L; }
  },

  // ---------- Muren ----------
  muurOp(t, s) { const g = t >= 0 && this.gebouwen.get(Math.abs(this.op[t])); return g && GG[g.soort].muur && (s === undefined || g.speler === s) ? g : null; },
  // Een poort of betere muur neemt de plaats in van de oude.
  ruimMuur(i, j) { const g = this.muurOp(j * this.N + i); if (g) { if (g.bouw < 1) this.betaal(g.speler, this.kostG(g.speler, g.soort), -1); this.haalWeg(g); } },
  bouwMuur({ soort, tegels, erbij = false }, s, wie) {
    const B = GG[soort]; if (!B?.muur || B.poort) return { fout: 'Dat kan niet' }; if (B.tijdperk > this.spelers[s].tijdperk) return { fout: 'Vanaf de ' + BALANS.tijdperken[B.tijdperk].naam };
    const goed = tegels.filter(([i, j]) => this.toets(soort, i, j, s).ok); if (!goed.length) return { fout: 'Hier kan geen muur staan' };
    const te = this.tekort(s, Object.fromEntries(Object.entries(this.kostG(s, soort)).map(([k, n]) => [k, n * goed.length]))); if (te.length) return { fout: 'Niet genoeg ' + te.join(' en ') };
    const l = goed.map(([i, j]) => { this.betaal(s, this.kostG(s, soort)); this.ruimMuur(i, j); return this.zetGebouw(soort, s, i, j); });
    // Bouwers verdelen zich over de lijn.
    wie.filter((e) => e.soort === 'dorpeling').forEach((e, n, a) => this.geef(e, { soort: 'bouw', doel: l[Math.floor(n / a.length * l.length)].id }, erbij)); return { muur: l };
  },
  // De richting van een poort volgt de muur eromheen: 0 langs x, 1 langs z, 2 en 3 schuin.
  poortStand(i, j, s) { const m = (a, b) => !!this.muurOp((j + b) * this.N + i + a, s), k = [m(1, 0) + m(-1, 0), m(0, 1) + m(0, -1), m(1, 1) + m(-1, -1), m(1, -1) + m(-1, 1)], b = Math.max(...k); return b ? k.indexOf(b) : 0; },

  // ---------- Kathedraal ----------
  kathedraalKlaar(g) { g.sinds = this.tik; const m = BALANS.kathedraalTijd / 60; this.meldingen.push({ speler: g.speler, tekst: `Je kathedraal staat! Houd hem ${m} minuten`, groot: true }, ...this.andere(g.speler).map((p) => (this.bond(p, g.speler) ? { speler: p, tekst: `${this.naamVan(g.speler)} hebben een kathedraal. Help hem te beschermen!`, groot: true } : { speler: p, tekst: `${this.naamVan(g.speler)} heeft een kathedraal. Verwoest hem binnen ${m} minuten!`.replace(/^(De .*) heeft/, '$1 hebben'), groot: true, x: g.x, z: g.z, alarm: true }))); },
  kathedraalRest() { let b = null; for (const g of this.gebouwen.values()) if (g.sinds !== undefined) { const r = BALANS.kathedraalTijd - (this.tik - g.sinds) / BALANS.tikkenPerSeconde; if (!b || r < b.rest) b = { speler: g.speler, rest: Math.max(0, r), g }; } return b; },
};

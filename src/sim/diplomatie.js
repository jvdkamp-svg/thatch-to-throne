// Wie hoort bij wie: oorlog, vrede en bondgenoten. Hoort bij Spel (zie spel.js) en geldt voor mens en computer gelijk.
import { BALANS } from '../balans.js';

export const diplomatie = {
  // rel[a][b]: 'zelf', 'bondgenoot', 'vrede' of 'vijand'; altijd wederzijds.
  maakRelaties(teams) { const n = this.spelers.length; this.rel = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 'zelf' : teams[a] && teams[a] === teams[b] ? 'bondgenoot' : 'vijand'))); this.relatieBij(); },
  relatieBij() { // snelle opzoektabellen: van wie is een poort te gebruiken, en wie ziet mee
    const n = this.spelers.length, m = n + 1; this.poortMag = new Uint8Array(m * m); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) this.poortMag[(a + 1) * m + b + 1] = this.bond(a, b) ? 1 : 0;
    this.kijkers = this.spelers.map((_, a) => this.spelers.filter((p) => p.actief && this.bond(a, p.nr)).map((p) => p.nr)); this.pv.gebiedOud = true;
  },
  vijand(a, b) { return a !== b && this.rel[a]?.[b] === 'vijand'; },
  bond(a, b) { return a === b || this.rel[a]?.[b] === 'bondgenoot'; },
  naamVan(s) { const P = this.spelers[s]; if (this.spelers.filter((p) => p.actief).length < 3) return 'Je tegenstander'; const V = BALANS.volken[P.volk]; const gelijk = this.spelers.filter((p) => p.actief && p.volk === P.volk); return `De ${V.meer}${gelijk.length > 1 ? ' ' + (gelijk.indexOf(P) + 1) : ''}`; },
  andere(s) { return this.spelers.filter((p) => p.actief && !p.uit && p.nr !== s).map((p) => p.nr); },
  zetRelatie(a, b, r) {
    if (a === b || this.rel[a][b] === r) return; this.rel[a][b] = this.rel[b][a] = r; this.relatieBij(); this.gebeurtenissen.push({ soort: 'relatie', a, b, r });
    if (r !== 'vijand') for (const e of this.eenheden.values()) if ((e.speler === a || e.speler === b) && e.taak?.soort === 'val') { const d = this.doelwit(e.taak.doel); if (d && (d.speler === a || d.speler === b)) { this.laatLos(e); e.taak = null; e.pad = null; } }
  },
  // Wat een speler een ander voorstelt. Oorlog gaat direct in; voor vrede en een bond moet de ander instemmen.
  stelVoor(s, met, wat) {
    const P = this.spelers[met]; if (!P?.actief || P.uit || met === s) return { fout: 'Dat kan niet' }; if (this.vasteTeams) return { fout: 'De bondgenoten staan vast in dit spel' };
    if (wat === 'oorlog') { if (this.rel[s][met] === 'vijand') return { fout: 'Jullie zijn al in oorlog' }; this.zetRelatie(s, met, 'vijand'); this.meldingen.push({ speler: met, tekst: `${this.naamVan(s)} verklaren je de oorlog!`, groot: true }); this.voorstellen = this.voorstellen.filter((v) => !(v.van === s && v.aan === met)); return {}; }
    if (this.rel[s][met] === (wat === 'bond' ? 'bondgenoot' : 'vrede')) return { fout: wat === 'bond' ? 'Jullie zijn al bondgenoten' : 'Jullie hebben al vrede' };
    const terug = this.voorstellen.find((v) => v.van === met && v.aan === s && v.wat === wat); if (terug) return this.antwoord(s, met, wat, true);
    if (this.voorstellen.some((v) => v.van === s && v.aan === met && v.wat === wat)) return { fout: 'Je wacht nog op antwoord' };
    this.voorstellen.push({ van: s, aan: met, wat, tik: this.tik }); this.meldingen.push({ speler: met, tekst: `${this.naamVan(s)} stellen ${wat === 'bond' ? 'een bond' : 'vrede'} voor`, voorstel: true }); return {};
  },
  antwoord(s, van, wat, ja) {
    const n = this.voorstellen.findIndex((v) => v.van === van && v.aan === s && v.wat === wat); if (n < 0) return { fout: 'Dit voorstel is vervallen' }; this.voorstellen.splice(n, 1);
    this.meldingen.push({ speler: van, tekst: `${this.naamVan(s)} ${ja ? 'stemmen in' : 'weigeren'}${ja ? ` met ${wat === 'bond' ? 'de bond' : 'vrede'}` : ''}`, groot: ja }); if (ja) this.zetRelatie(s, van, wat === 'bond' ? 'bondgenoot' : 'vrede'); return {};
  },
  geefWeg(s, aan, stof, aantal) { const P = this.spelers[s], Q = this.spelers[aan]; if (!Q?.actief || Q.uit || aan === s) return { fout: 'Dat kan niet' }; if (P.voorraad[stof] < aantal) return { fout: `Niet genoeg ${stof}` }; P.voorraad[stof] -= aantal; Q.voorraad[stof] += Math.round(aantal * (1 - BALANS.schenkkosten)); this.gebeurtenissen.push({ soort: 'geschenk', van: s, aan, stof, aantal }); this.meldingen.push({ speler: aan, tekst: `${this.naamVan(s)} geven je ${Math.round(aantal * (1 - BALANS.schenkkosten))} ${stof}` }); this.ais?.find((a) => a.nr === aan)?.kreeg(s, stof, aantal); return {}; },

  // ---------- Verslagen en gewonnen ----------
  versla(s, reden) { // het rijk valt uiteen: mensen en gebouwen verdwijnen
    const P = this.spelers[s]; if (P.uit) return; P.uit = true; P.uitTik = this.tik; this.voorstellen = this.voorstellen.filter((v) => v.van !== s && v.aan !== s);
    if (this.spelers.filter((p) => p.actief).length > 2) { for (const p of this.andere(s)) this.meldingen.push({ speler: p, tekst: reden === 'opgegeven' ? `${this.naamVan(s)} geven zich over` : `${this.naamVan(s)} zijn verslagen`, groot: true }); if (s !== 0) { for (const e of [...this.eenheden.values()]) if (e.speler === s) this.sterf(e); for (const g of [...this.gebouwen.values()]) if (g.speler === s) this.haalWeg(g, true); } }
    this.toetsWinnaar(reden);
  },
  toetsWinnaar(reden) { const L = this.spelers.filter((p) => p.actief && !p.uit); if (!L.length) return; if (this.spelers[0].uit && !this.kijker) { this.beslis(L.sort((a, b) => b.telling.verslagen - a.telling.verslagen)[0].nr, reden); return; } if (L.every((p) => this.bond(L[0].nr, p.nr))) this.beslis(L[0].nr, reden); },
};

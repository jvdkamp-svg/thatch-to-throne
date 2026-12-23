// De markt: grondstoffen ruilen tegen goud. De prijs is voor iedereen gelijk, zakt als er veel verkocht wordt en stijgt als er veel gekocht wordt.
import { BALANS } from '../balans.js';
const M = BALANS.markt;

export const handel = {
  marktPrijs(stof) { const p = this.markt[stof]; return { verkoop: Math.round(p * (1 - M.marge)), koop: Math.round(p * (1 + M.marge)) }; },
  heeftMarkt(s) { for (const g of this.gebouwen.values()) if (g.speler === s && g.soort === 'markt' && g.bouw >= 1) return true; return false; },
  ruil(s, stof, koop) {
    if (!(stof in M.prijs)) return { fout: 'Dat kan niet' }; if (!this.heeftMarkt(s)) return { fout: 'Bouw eerst een markt' }; const V = this.spelers[s].voorraad, p = this.marktPrijs(stof);
    if (koop) { if (V.goud < p.koop) return { fout: 'Niet genoeg goud' }; V.goud -= p.koop; V[stof] += M.partij; this.markt[stof] = Math.min(M.hoogst, this.markt[stof] + M.stap); }
    else { if (V[stof] < M.partij) return { fout: `Niet genoeg ${stof}` }; V[stof] -= M.partij; V.goud += p.verkoop; this.markt[stof] = Math.max(M.laagst, this.markt[stof] - M.stap); }
    this.gebeurtenissen.push({ soort: 'ruil', speler: s }); return {};
  },
  marktStap() { for (const [k, p] of Object.entries(M.prijs)) this.markt[k] += Math.sign(p - this.markt[k]) * Math.min(1, Math.abs(p - this.markt[k])); },
};

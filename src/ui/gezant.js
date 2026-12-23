// Diplomatie tijdens het spel: hoe sta je tegenover ieder ander rijk, wat stellen ze voor, en geschenken.
import { BALANS } from '../balans.js';
import { VERF } from '../gl/levend.js';
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, $ = (id) => document.getElementById(id);
const STAND = { vijand: 'Vijand', vrede: 'Vrede', bondgenoot: 'Bondgenoot' }, GIFT = 100;

export const heeftDiplomatie = (s) => !s.uitslag && s.spelers.filter((p) => p.actief).length > 2;
export const openVoorstellen = (s) => s.voorstellen.filter((v) => v.aan === 0);
export function toonGezant(s, iconen, meld) {
  let zeker = null;
  const teken = () => {
    const knop = (t, doe, klas = '') => { const b = el('button', klas, t); b.type = 'button'; b.onclick = () => { const r = doe(); if (r?.fout) meld(r.fout); teken(); }; return b; }, stel = (met, wat) => () => s.opdracht({ doe: 'diplomatie', met, wat });
    $('gezanten').replaceChildren(...s.spelers.filter((p) => p.nr && p.actief).map((p) => {
      const r = s.rel[0][p.nr], k = el('div', 'inzet gezant'), kop = el('div', 'gezantkop'), v = el('i', 'verf'), in_ = s.voorstellen.find((q) => q.van === p.nr && q.aan === 0), uit = s.voorstellen.find((q) => q.van === 0 && q.aan === p.nr); v.style.background = VERF[p.kleur].css[0];
      const t = el('span'); t.append(el('b', '', s.naamVan(p.nr)), el('small', '', p.uit ? 'Verslagen' : `${BALANS.niveaus[p.niveau].naam}, ${BALANS.tijdperken[p.tijdperk].naam}`)); kop.append(v, t, el('b', 'stand ' + r, p.uit ? '' : STAND[r])); k.append(kop); if (p.uit) { k.classList.add('uit'); return k; }
      if (in_) { const b = el('div', 'rij'); b.append(knop('Aannemen', () => s.opdracht({ doe: 'antwoord', van: p.nr, wat: in_.wat, ja: true }), 'hoofd'), knop('Weigeren', () => s.opdracht({ doe: 'antwoord', van: p.nr, wat: in_.wat, ja: false }))); k.append(el('p', 'vraag', in_.wat === 'bond' ? 'Ze stellen een bond voor.' : 'Ze stellen vrede voor.'), b); }
      else if (!s.vasteTeams) {
        const b = el('div', 'rij'); if (uit) { const w = el('button', '', 'Wacht op antwoord'); w.type = 'button'; w.disabled = true; b.append(w); } else if (r === 'vijand') b.append(knop('Vrede voorstellen', stel(p.nr, 'vrede'))); else if (r === 'vrede') b.append(knop('Bond voorstellen', stel(p.nr, 'bond')));
        if (r !== 'vijand') b.append(knop(zeker === p.nr ? 'Zeker weten?' : 'Oorlog verklaren', () => { if (zeker !== p.nr) { zeker = p.nr; return {}; } zeker = null; return stel(p.nr, 'oorlog')(); }, zeker === p.nr ? 'gevaar' : '')); k.append(b);
      }
      const g = el('div', 'giften'); g.append(el('span', '', `Geef ${GIFT}`)); for (const S of BALANS.grondstoffen) { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `Geef ${GIFT} ${S.naam.toLowerCase()} aan ${s.naamVan(p.nr)}`); const i = el('img'); i.src = iconen[S.id]; i.alt = ''; b.append(i); b.disabled = s.spelers[0].voorraad[S.id] < GIFT; b.onclick = () => { const q = s.opdracht({ doe: 'geschenk', aan: p.nr, stof: S.id, aantal: GIFT }); meld(q.fout || `${GIFT} ${S.naam.toLowerCase()} gegeven, ${Math.round(GIFT * (1 - BALANS.schenkkosten))} komt aan`); teken(); }; g.append(b); } k.append(g); return k;
    })); const V = s.spelers[0].voorraad; $('gezantVoorraad').textContent = 'Je hebt ' + BALANS.grondstoffen.map((q) => `${Math.floor(V[q.id])} ${q.naam.toLowerCase()}`).join(', ');
  }; teken();
}

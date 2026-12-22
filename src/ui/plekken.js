// Het scherm met opslagplekken: opslaan, laden en wissen.
import { EIGEN, VANZELF, gegevens, omschrijving, wisPlek } from '../opslag.js';
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; };
const NAAM = { opslag: 'Automatisch', vorig: 'Vorig spel' };

export function toonPlekken(vak, opslaan, kies) { // kies(plek) bij opslaan of laden
  let zeker = null; const teken = () => {
    const uit = []; for (const p of opslaan ? EIGEN : [...VANZELF, ...EIGEN]) {
      const b = gegevens(p), naam = NAAM[p] || 'Plek ' + p.slice(4); if (!b && !opslaan) continue; const o = b && omschrijving(b), rij = el('div', 'plek'), k = el('button', 'plekknop'), t = el('span', 'plektekst'); k.type = 'button'; k.dataset.plek = p;
      if (b?.beeld) { const i = el('img'); i.src = b.beeld; i.alt = ''; k.append(i); } else k.append(el('span', 'geenbeeld'));
      const vraag = zeker === 'zet' + p; t.append(el('b', '', vraag ? 'Overschrijven?' : naam), el('span', '', vraag ? 'Tik nog eens om dit spel te vervangen' : o ? o.kop : 'Leeg')); if (o && !vraag) t.append(el('span', 'klein', o.spel), el('span', 'klein', [o.tijd, o.wanneer].filter(Boolean).join(', '))); k.append(t); if (vraag) k.classList.add('aan');
      k.onclick = () => { if (opslaan && b && !vraag) { zeker = 'zet' + p; teken(); return; } zeker = null; if (kies(p) !== false) teken(); }; rij.append(k);
      if (b && !opslaan) { const w = el('button', 'wis' + (zeker === 'wis' + p ? ' aan' : '')); w.type = 'button'; w.setAttribute('aria-label', (zeker === 'wis' + p ? 'Zeker wissen: ' : 'Wis ') + naam); w.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>'; w.onclick = () => { if (zeker !== 'wis' + p) { zeker = 'wis' + p; teken(); return; } zeker = null; wisPlek(p); teken(); }; rij.append(w); if (zeker === 'wis' + p) t.firstChild.textContent = 'Wissen? Tik nog eens op de bak'; }
      uit.push(rij);
    }
    if (!uit.length) uit.push(el('p', 'hulp', 'Er is nog geen spel bewaard. Tijdens het spelen kun je opslaan via het menu.')); vak.replaceChildren(...uit);
  }; teken();
}
export const ietsBewaard = () => [...VANZELF, ...EIGEN].some((p) => gegevens(p));

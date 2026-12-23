// Opslaan en laden: links de lijst met spellen, daarnaast het gekozen spel, eronder wat je ermee kunt doen.
import { EIGEN, VANZELF, gegevens, omschrijving, wisPlek } from '../opslag.js';
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, $ = (id) => document.getElementById(id);
const naamVan = (p) => ({ opslag: 'Automatisch', vorig: 'Vorig spel' }[p] || 'Plek ' + p.slice(4));

export function toonPlekken(opslaan, doe) { // doe(plek): opslaan of laden; geeft true als de lijst opnieuw moet
  const lijst = opslaan ? EIGEN : [...VANZELF, ...EIGEN].filter((p) => gegevens(p)); let nu = opslaan ? EIGEN.find((p) => !gegevens(p)) || EIGEN[0] : lijst[0], zeker = false;
  const teken = () => {
    const l = opslaan ? EIGEN : [...VANZELF, ...EIGEN].filter((p) => gegevens(p)); if (!l.includes(nu)) nu = l[0];
    $('plekken').replaceChildren(...l.map((p) => { const b = gegevens(p), o = b && omschrijving(b), k = el('button', 'plekrij'); k.type = 'button'; k.dataset.plek = p; k.setAttribute('aria-pressed', p === nu); k.append(el('b', '', naamVan(p)), el('span', '', o ? o.tijdperk : 'Leeg'), el('small', '', o ? o.wanneer : '')); k.onclick = () => { nu = p; zeker = false; teken(); }; return k; }));
    if (!l.length) $('plekken').append(el('p', 'hulp', 'Er is nog geen spel bewaard. Opslaan doe je tijdens het spelen via het menu.'));
    const b = nu && gegevens(nu), o = b && omschrijving(b), d = $('plekdetail'), beeld = b?.beeld ? Object.assign(el('img'), { src: b.beeld, alt: '' }) : el('span', 'geenbeeld'), t = el('div'); t.append(el('b', '', nu ? naamVan(nu) : ''), el('span', '', o ? o.kop : ''), el('span', '', o ? o.spel : nu ? 'Nog niets bewaard op deze plek' : ''), el('span', '', o ? o.tijd : '')); d.replaceChildren(beeld, t);
    $('doePlek').textContent = opslaan ? (b ? 'Vervangen' : 'Opslaan') : 'Laden'; $('doePlek').disabled = !nu; $('wisPlek').hidden = !b; $('wisPlek').textContent = zeker ? 'Zeker?' : 'Wissen'; $('wisPlek').classList.toggle('gevaar', zeker);
  };
  $('doePlek').onclick = () => { zeker = false; if (nu && doe(nu)) teken(); }; $('wisPlek').onclick = () => { if (!zeker) { zeker = true; teken(); return; } wisPlek(nu); zeker = false; teken(); }; teken();
}
export const ietsBewaard = () => [...VANZELF, ...EIGEN].some((p) => gegevens(p));

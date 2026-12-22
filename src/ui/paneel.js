// Het paneel onderin: wat is gekozen, wat kun je ermee, en wat kost het.
import { BALANS } from '../balans.js';

const NAAM = { voedsel: 'voedsel', hout: 'hout', steen: 'steen', zilver: 'zilver' };
const WERK = { boom: 'Hakt hout', bes: 'Plukt bessen', schaap: 'Slacht een schaap', steen: 'Hakt steen', zilver: 'Delft zilver', akker: 'Bewerkt de akker' };
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; };

export class Paneel {
  constructor(vak, uitleg, bed, iconen, meld) { Object.assign(this, { vak, uitleg, bed, ic: iconen, meld }); this.sleutel = ''; }
  beeld(naam) { const i = el('img'); i.src = this.ic[naam]; i.alt = ''; i.draggable = false; return i; }
  kosten(k) { const d = el('span', 'kosten'); for (const [a, b] of Object.entries(k)) { const s = el('span', this.bed.spel.spelers[0].voorraad[a] < b ? 'arm' : ''); s.dataset.stof = a; s.dataset.nodig = b; s.append(this.beeld(a), document.createTextNode(b)); d.append(s); } return d; }

  // Opdrachtknop: tikken voert uit, vasthouden toont uitleg.
  knop({ icoon, svg, naam, kosten, uitleg, doe, klas = '' }) {
    const b = el('button', 'opdracht ' + klas); b.type = 'button'; b.setAttribute('aria-label', naam); if (icoon) b.append(this.beeld(icoon)); if (svg) b.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24">${svg}</svg>`); if (kosten) b.append(this.kosten(kosten));
    let w = 0, lang = false; b.addEventListener('pointerdown', () => { lang = false; w = setTimeout(() => { lang = true; this.toonUitleg(naam, kosten, uitleg); }, 330); });
    const stop = () => { clearTimeout(w); if (lang) setTimeout(() => { this.uitleg.hidden = true; }, 250); }; for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
    b.addEventListener('click', () => { if (!lang) doe(); lang = false; }); return b;
  }
  toonUitleg(naam, kosten, tekst) { this.uitleg.replaceChildren(el('h2', '', naam)); if (kosten) this.uitleg.append(this.kosten(kosten)); this.uitleg.append(el('p', '', tekst)); this.uitleg.hidden = false; }
  kop(icoon, titel, sluit = true) {
    const k = el('div', 'kop'); if (icoon) k.append(this.beeld(icoon)); const t = el('div', 'kt'); this.titel = el('h2', '', titel); this.regel = el('p', '', ''); t.append(this.titel, this.regel); k.append(t);
    if (sluit) { const x = el('button', 'sluit'); x.type = 'button'; x.setAttribute('aria-label', 'Selectie opheffen'); x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; x.onclick = () => { if (this.bed.plaats) { this.bed.plaats = null; this.bed.versie++; } else this.bed.wis(); }; k.append(x); }
    return k;
  }

  teken() { // bouwt opnieuw op zodra de keuze verandert, en werkt anders alleen de cijfers bij
    const B = this.bed, s = B.spel, g = B.gebouw && s.gebouwen.get(B.gebouw), sl = [B.versie, g ? g.bouw >= 1 : '', g?.rij.length].join();
    if (sl !== this.sleutel) { this.sleutel = sl; this.uitleg.hidden = true; this.bouw(g); } this.cijfers(g);
  }
  bouw(g) {
    const B = this.bed, s = B.spel, uit = []; const rooster = (...k) => { const r = el('div', 'rooster'); r.append(...k); return r; }; this.balkje = null;
    if (B.plaats) {
      const D = BALANS.gebouwen[B.plaats.soort]; uit.push(this.kop(B.plaats.soort, D.naam), el('div', 'rij')); const r = uit[1]; r.append(this.kosten(D.kosten));
      const ja = el('button', 'hoofd', 'Bouw hier'); ja.type = 'button'; ja.id = 'bouwJa'; ja.onclick = () => B.bevestig(); r.append(ja); this.ja = ja;
    } else if (B.wie.size) {
      const w = B.eenheden(); uit.push(this.kop(w[0]?.vrouw ? 'vrouw' : 'man', w.length > 1 ? `${w.length} dorpelingen` : 'Dorpeling'));
      uit.push(rooster(...BALANS.bouwlijst.map((q) => { const D = BALANS.gebouwen[q]; return this.knop({ icoon: q, naam: D.naam, kosten: D.kosten, uitleg: `${D.uitleg} Bouwtijd ${D.tijd} seconden voor één bouwer.`, doe: () => { const te = s.tekort(0, D.kosten); if (te.length) this.meld('Niet genoeg ' + te.map((t) => NAAM[t]).join(' en ')); else B.beginPlaats(q); } }); }),
        this.knop({ svg: '<rect x="6" y="6" width="12" height="12" rx="1"/>', naam: 'Stoppen', uitleg: 'Laat het werk vallen en blijf staan.', doe: () => s.opdracht({ doe: 'stop', wie: [...B.wie] }) })));
    } else if (g) {
      const D = BALANS.gebouwen[g.soort]; uit.push(this.kop(g.soort, D.naam));
      if (g.bouw < 1) uit.push(this.balk(), rooster(this.knop({ svg: '<path d="M6 6l12 12M18 6L6 18"/>', naam: 'Afbreken', klas: 'breed', uitleg: 'Stopt de bouw. Je krijgt de kosten terug.', doe: () => { s.opdracht({ doe: 'sloop', gebouw: g.id }); B.wis(); } })));
      else if (D.traint) {
        const k = D.traint.map((q) => { const E = BALANS.eenheden[q]; return this.knop({ icoon: 'man', naam: E.naam, kosten: E.kosten, uitleg: `${E.uitleg} Kost ${E.tijd} seconden en 1 plaats in een huis.`, doe: () => { const r = s.opdracht({ doe: 'train', gebouw: g.id, soort: q }); if (r.fout) this.meld(r.fout); } }); });
        k.push(this.knop({ svg: '<path d="M7 21V4M7 5l10 3-10 4"/>', naam: 'Verzamelpunt', klas: B.puntModus ? 'aan' : '', uitleg: 'Tik hierna op de kaart. Nieuwe dorpelingen lopen erheen, of gaan er meteen aan het werk.', doe: () => { B.puntModus = !B.puntModus; B.versie++; } }));
        uit.push(rooster(...k), this.balk()); const w = el('div', 'wachtrij'); g.rij.forEach((q, n) => { const b = el('button', 'wacht'); b.type = 'button'; b.setAttribute('aria-label', 'Annuleer training ' + (n + 1)); b.append(this.beeld('man')); b.onclick = () => { s.opdracht({ doe: 'annuleer', gebouw: g.id, plek: n }); }; w.append(b); }); uit.push(w);
      } else uit.push(el('p', 'tekst', D.uitleg));
    } else if (B.bron != null) { const b = s.bron(B.bron), i = { boom: 'hout', schaap: 'schaap', bes: 'bes', steen: 'steen', zilver: 'zilver' }[b?.soort]; uit.push(this.kop(i, s.bronNaam(B.bron)), el('p', 'tekst', 'Kies eerst een dorpeling en tik daarna hierop om te verzamelen.')); }
    else uit.push(this.kop(null, 'Jouw dorp', false), el('p', 'tekst', 'Tik op een dorpeling of op je Hof. Houd de kaart vast en sleep om een groep te kiezen.'));
    this.vak.replaceChildren(...uit);
  }
  balk() { const b = el('div', 'balk'), i = el('i'); b.append(i); this.balkje = i; return b; }
  cijfers(g) {
    const B = this.bed, s = B.spel, v = s.spelers[0].voorraad; for (const q of this.vak.querySelectorAll('[data-stof]')) q.className = v[q.dataset.stof] < +q.dataset.nodig ? 'arm' : '';
    if (B.plaats) { this.regel.textContent = B.plaats.ok ? 'Sleep het gebouw of tik ergens.' : B.plaats.reden; this.regel.className = B.plaats.ok ? '' : 'arm'; this.ja.disabled = !B.plaats.ok; return; }
    if (B.wie.size) { const w = B.eenheden(), e = w[0]; if (!e) return; if (w.length === 1) this.regel.textContent = this.doet(e) + (e.lading && e.lading.aantal >= 1 ? `, draagt ${Math.floor(e.lading.aantal)} ${NAAM[e.lading.soort]}` : ''); else { const n = w.filter((q) => !q.taak).length; this.regel.textContent = n ? `${n} zonder werk` : 'Allemaal aan het werk'; } return; }
    if (g) {
      if (g.bouw < 1) { this.regel.textContent = `In aanbouw, ${Math.floor(g.bouw * 100)}%`; this.balkje.style.width = g.bouw * 100 + '%'; }
      else if (g.soort === 'akker') this.regel.textContent = `${Math.ceil(g.rest)} voedsel over${s.boerVan(g) ? '' : ', geen boer'}`;
      else if (g.rij.length) { const q = g.rij[0], t = BALANS.eenheden[q.soort].tijd; this.regel.textContent = g.wacht ? 'Wacht op woonruimte' : `Traint, nog ${Math.max(0, Math.ceil(q.rest))} s`; this.balkje.style.width = (1 - Math.max(0, q.rest) / t) * 100 + '%'; }
      else { this.regel.textContent = B.puntModus ? 'Tik op de kaart' : `${Math.round(g.leven)} levenspunten`; if (this.balkje) this.balkje.style.width = 0; }
    } else if (B.bron != null) { const b = s.bron(B.bron); if (b) this.regel.textContent = `${Math.ceil(b.rest)} ${NAAM[BALANS.bronnen[b.soort].stof]} over`; }
  }
  doet(e) { const k = e.taak; if (!k) return 'Heeft geen werk'; if (k.soort === 'loop') return 'Loopt'; if (k.soort === 'bouw') return 'Bouwt'; if (k.soort === 'lever' || k.fase === 'terug') return 'Brengt weg'; return WERK[k.bij]; }
}

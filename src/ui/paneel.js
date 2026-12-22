// Het paneel onderin: wat is gekozen, wat kun je ermee, en wat kost het.
import { BALANS } from '../balans.js';

const NAAM = { voedsel: 'voedsel', hout: 'hout', steen: 'steen', goud: 'goud' };
const WERK = { boom: 'Hakt hout', bes: 'Plukt bessen', schaap: 'Slacht een schaap', hert: 'Jaagt', steen: 'Hakt steen', goud: 'Delft goud', akker: 'Bewerkt de akker' };
const ROM = ['I', 'II', 'III', 'IV'];
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; };

export class Paneel {
  constructor(vak, uitleg, bed, iconen, meld) { Object.assign(this, { vak, uitleg, bed, ic: iconen, meld }); this.sleutel = ''; }
  volk(w) { const t = {}; for (const e of w) t[e.soort] = (t[e.soort] || 0) + 1; return Object.entries(t).map(([k, n]) => (n > 1 ? `${n} ${BALANS.eenheden[k].meer.toLowerCase()}` : `1 ${BALANS.eenheden[k].naam.toLowerCase()}`)).join(', '); }
  icoonVan(e) { return e.soort === 'dorpeling' ? (e.vrouw ? 'vrouw' : 'man') : e.soort; }
  beeld(naam) { const i = el('img'); i.src = this.ic[naam]; i.alt = ''; i.draggable = false; return i; }
  kosten(k) { const d = el('span', 'kosten'); for (const [a, b] of Object.entries(k)) { const s = el('span', this.bed.spel.spelers[0].voorraad[a] < b ? 'arm' : ''); s.dataset.stof = a; s.dataset.nodig = b; s.append(this.beeld(a), document.createTextNode(b)); d.append(s); } return d; }

  // Opdrachtknop: tikken voert uit, vasthouden toont uitleg.
  knop({ icoon, svg, naam, kosten, uitleg, doe, klas = '', dicht = 0 }) { // dicht: pas vanaf dit tijdperk
    if (dicht) { klas += ' dicht'; const T = BALANS.tijdperken[dicht].naam; uitleg = `Vanaf de ${T}. ${uitleg}`; doe = () => this.meld('Vanaf de ' + T); }
    const b = el('button', 'opdracht ' + klas); b.type = 'button'; b.setAttribute('aria-label', naam); if (icoon) b.append(this.beeld(icoon)); if (svg) b.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24">${svg}</svg>`); if (klas.includes('breed')) b.append(naam); if (dicht) b.append(el('span', 'slot', ROM[dicht])); else if (kosten) b.append(this.kosten(kosten));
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
    const B = this.bed, s = B.spel, g = B.gebouw && s.gebouwen.get(B.gebouw), P = s.spelers[0], sl = [B.versie, P.tijdperk, P.kennis.length, g?.soort === 'hof' ? s.volgendTijdperk(0)?.mist : '', g?.rij.map((q) => q.onderzoek || q.soort).join('/'), g ? g.bouw >= 1 : '', g?.rij.length].join();
    if (sl !== this.sleutel) { this.sleutel = sl; this.uitleg.hidden = true; this.bouw(g); } this.cijfers(g);
  }
  bouw(g) {
    const B = this.bed, s = B.spel, uit = []; const rooster = (...k) => { const r = el('div', 'rooster'); r.append(...k); return r; }; this.balkje = null;
    if (B.plaats) {
      const D = BALANS.gebouwen[B.plaats.soort]; uit.push(this.kop(B.plaats.soort, D.naam), el('div', 'rij')); const r = uit[1]; this.prijs = el('span', 'prijs'); this.prijsN = -1; r.append(this.prijs);
      const ja = el('button', 'hoofd', 'Bouw hier'); ja.type = 'button'; ja.id = 'bouwJa'; ja.onclick = () => B.bevestig(); r.append(ja); this.ja = ja;
    } else if (B.wie.size) {
      const w = B.eenheden(), burgers = B.dorpelingen().length, mix = new Set(w.map((e) => e.soort)).size > 1, D0 = w[0] && BALANS.eenheden[w[0].soort];
      uit.push(this.kop(w[0] && this.icoonVan(w[0]), !w[0] ? '' : w.length === 1 ? D0.naam : mix ? (burgers ? `${w.length} mensen` : `${w.length} soldaten`) : `${w.length} ${D0.meer.toLowerCase()}`));
      const stop = this.knop({ svg: '<rect x="6" y="6" width="12" height="12" rx="1"/>', naam: 'Stoppen', uitleg: 'Laat alles vallen en blijf staan. Soldaten letten zelf op vijanden in de buurt.', doe: () => s.opdracht({ doe: 'stop', wie: [...B.wie] }) });
      if (burgers < w.length) uit.push(rooster(this.knop({ svg: '<path d="M4 20L18 6M18 6v5M18 6h-5M4 15l5 5"/>', naam: 'Oprukken', klas: B.oprukModus ? 'breed aan' : 'breed', uitleg: 'Tik hierna op de kaart. Je soldaten lopen erheen en vallen onderweg alles aan wat ze tegenkomen.', doe: () => { B.oprukModus = !B.oprukModus; B.versie++; } }), stop));
      else {
        const L = BALANS.bouwlijsten, T = s.spelers[0].tijdperk, nu = L[B.tab % L.length], daarna = L[(B.tab + 1) % L.length];
        uit.push(rooster(...nu.lijst.map((q) => { const D = BALANS.gebouwen[q], op = (D.tijdperk || 0) > T ? D.tijdperk : 0; return this.knop({ icoon: q, naam: D.naam, kosten: D.kosten, dicht: op, uitleg: `${D.uitleg} Bouwtijd ${D.tijd} seconden voor één bouwer${D.muur && !D.poort ? ' per stuk' : ''}.`, doe: () => { const te = s.tekort(0, D.kosten); if (te.length) this.meld('Niet genoeg ' + te.map((t) => NAAM[t]).join(' en ')); else B.beginPlaats(q); } }); }),
          this.knop({ icoon: daarna.icoon, svg: '<path d="M9 5l7 7-7 7"/>', naam: daarna.naam, klas: 'wissel', uitleg: 'Bladert verder naar andere gebouwen: dorp, leger, en muren en torens.', doe: () => { B.tab = (B.tab + 1) % L.length; B.versie++; } }), stop));
      }
    } else if (g) {
      const D = BALANS.gebouwen[g.soort]; uit.push(this.kop(g.soort, D.naam)); const sloop = () => this.knop({ svg: '<path d="M5 20h14M8 20l1-9M16 20l-2-7M7 9l4-5 3 4 4-2"/>', naam: 'Slopen', klas: B.sloopZeker ? 'aan' : '', uitleg: 'Breekt het gebouw af. Je krijgt niets terug. Tik twee keer.', doe: () => { if (!B.sloopZeker) { B.sloopZeker = true; B.versie++; this.meld('Tik nog eens om te slopen'); return; } s.opdracht({ doe: 'sloop', gebouw: g.id }); B.wis(); } });
      if (g.speler !== 0) uit.push(el('p', 'tekst', 'Van je tegenstander. Kies soldaten en tik hierop om aan te vallen.'));
      else if (g.bouw < 1) uit.push(this.balk(), rooster(this.knop({ svg: '<path d="M6 6l12 12M18 6L6 18"/>', naam: 'Afbreken', klas: 'breed', uitleg: 'Stopt de bouw. Je krijgt de kosten terug.', doe: () => { s.opdracht({ doe: 'sloop', gebouw: g.id }); B.wis(); } })));
      else {
        const T = s.spelers[0].tijdperk, k = (D.traint || []).map((q0) => { const q = s.vorm(0, q0), E = BALANS.eenheden[q], V = s.eigS[0][q]; return this.knop({ icoon: q === 'dorpeling' ? 'man' : q, naam: E.naam, kosten: E.kosten, dicht: (E.tijdperk || 0) > T ? E.tijdperk : 0, uitleg: `${E.uitleg}${E.leger ? ` Leven ${V.leven}, schade ${V.val.schade}, pantser ${V.pantser.slag} tegen slagen en ${V.pantser.pijl} tegen pijlen.` : ''} Kost ${E.tijd} seconden en ${E.plaats === 1 ? '1 plaats' : E.plaats + ' plaatsen'} in een huis.`, doe: () => { const r = s.opdracht({ doe: 'train', gebouw: g.id, soort: q }); if (r.fout) this.meld(r.fout); } }); });
        const begin = (id) => () => { const r = s.opdracht({ doe: 'onderzoek', gebouw: g.id, id }); if (r.fout) this.meld(r.fout); };
        const V = g.soort === 'hof' && !s.bezigMet(0, 'tijdperk') && s.volgendTijdperk(0); if (V) k.push(this.knop({ icoon: 'hof@' + V.nr, naam: V.naam, klas: 'onderzoek tijd' + (V.mist ? ' mist' : ''), kosten: V.kosten, uitleg: `Ga naar het volgende tijdperk. ${V.tekst} Al je gebouwen worden mooier en sterker.${V.mist ? ` Bouw eerst nog ${V.mist === 1 ? 'één' : 'twee'}: ${s.ontbreekt(0, V)}.` : ''}`, doe: begin('tijdperk') }));
        for (const O of s.onderzoekVan(g)) k.push(this.knop({ icoon: O.icoon, naam: O.naam, klas: 'onderzoek', kosten: O.kosten, dicht: O.tijdperk > T ? O.tijdperk : 0, uitleg: `${O.uitleg} Kost ${O.tijd} seconden.`, doe: begin(O.id) }));
        if (D.traint) k.push(this.knop({ svg: '<path d="M7 21V4M7 5l10 3-10 4"/>', naam: 'Verzamelpunt', klas: B.puntModus ? 'aan' : '', uitleg: 'Tik hierna op de kaart. Wie hier getraind wordt, loopt erheen. Dorpelingen gaan er meteen aan het werk.', doe: () => { B.puntModus = !B.puntModus; B.versie++; } }));
        if (k.length || g.rij.length) {
          if (g.soort !== 'hof') k.push(sloop()); uit.push(rooster(...k)); if (g.rij.length) { uit.push(this.balk()); const w = el('div', 'wachtrij'); g.rij.forEach((q, n) => { const b = el('button', 'wacht'); b.type = 'button'; b.setAttribute('aria-label', 'Annuleer ' + (q.onderzoek ? 'onderzoek ' : 'training ') + (n + 1)); b.append(this.beeld(q.onderzoek === 'tijdperk' ? 'hof@' + q.nr : q.onderzoek ? BALANS.onderzoek[q.onderzoek].icoon : q.soort === 'dorpeling' ? 'man' : q.soort)); b.onclick = () => { s.opdracht({ doe: 'annuleer', gebouw: g.id, plek: n }); }; w.append(b); }); uit.push(w); }
        } else { const r = el('div', 'rij'); r.append(el('p', 'tekst', D.uitleg), sloop()); uit.push(r); }
      }
    } else if (B.bron != null) { const b = s.bron(B.bron), i = { boom: 'hout', schaap: 'schaap', hert: 'hert', bes: 'bes', steen: 'steen', goud: 'goud' }[b?.soort]; uit.push(this.kop(i, s.bronNaam(B.bron)), el('p', 'tekst', 'Kies eerst een dorpeling en tik daarna hierop om te verzamelen.')); }
    else uit.push(this.kop('hof', BALANS.tijdperken[s.spelers[0].tijdperk].naam, false), el('p', 'tekst', 'Tik op een dorpeling of op je Hof. Houd de kaart vast en sleep om een groep te kiezen.'));
    this.vak.replaceChildren(...uit);
  }
  balk() { const b = el('div', 'balk'), i = el('i'); b.append(i); this.balkje = i; return b; }
  cijfers(g) {
    const B = this.bed, s = B.spel, v = s.spelers[0].voorraad; for (const q of this.vak.querySelectorAll('[data-stof]')) q.className = v[q.dataset.stof] < +q.dataset.nodig ? 'arm' : '';
    if (B.plaats) { const P = B.plaats, D = BALANS.gebouwen[P.soort], n = P.lijn ? P.aantal || 0 : 1; if (this.prijsN !== n) { this.prijsN = n; this.prijs.replaceChildren(this.kosten(Object.fromEntries(Object.entries(D.kosten).map(([k, v]) => [k, v * Math.max(1, n)])))); } this.regel.textContent = !P.ok ? P.reden : P.lijn ? (n === 1 ? 'Sleep met één vinger een lijn.' : `${n} vakken lang`) : D.poort ? 'Tik op een ander stuk muur.' : 'Sleep het gebouw of tik ergens.'; this.regel.className = B.plaats.ok ? '' : 'arm'; this.ja.disabled = !B.plaats.ok; return; }
    if (B.wie.size) { const w = B.eenheden(), e = w[0]; if (!e) return; if (BALANS.eenheden[e.soort].leger || w.some((q) => q.soort !== 'dorpeling')) { const E = s.eig(e); this.regel.textContent = B.oprukModus ? 'Tik op de kaart' : w.length === 1 ? `Leven ${Math.ceil(e.leven)} van ${E.leven}, schade ${E.val.schade}` : new Set(w.map((q) => q.soort)).size > 1 ? this.volk(w) : `Gemiddeld ${Math.round(w.reduce((a, q) => a + q.leven, 0) / w.length)} van ${E.leven} leven`; } else if (w.length === 1) this.regel.textContent = this.doet(e) + (e.lading && e.lading.aantal >= 1 ? `, draagt ${Math.floor(e.lading.aantal)} ${NAAM[e.lading.soort]}` : ''); else { const n = w.filter((q) => !q.taak).length; this.regel.textContent = n ? `${n} zonder werk` : 'Allemaal aan het werk'; } return; }
    if (g) {
      if (g.speler !== 0) this.regel.textContent = `Leven ${Math.ceil(g.leven)} van ${s.eig(g).leven}`;
      else if (g.bouw < 1) { this.regel.textContent = `In aanbouw, ${Math.floor(g.bouw * 100)}%`; this.balkje.style.width = g.bouw * 100 + '%'; }
      else if (g.soort === 'akker') this.regel.textContent = `${Math.ceil(g.rest)} voedsel over${s.boerVan(g) ? '' : ', geen boer'}`;
      else if (g.rij.length) { const q = g.rij[0], D = s.rijDing(0, q), t = D.tijd; this.regel.textContent = g.wacht ? 'Wacht op woonruimte' : `${q.onderzoek ? D.naam : 'Traint'}, nog ${Math.max(0, Math.ceil(q.rest / (D.leger ? s.eigW[0].training : 1)))} s`; this.balkje.style.width = (1 - Math.max(0, q.rest) / t) * 100 + '%'; }
      else { this.regel.textContent = B.puntModus ? 'Tik op de kaart' : `Leven ${Math.ceil(g.leven)} van ${s.eig(g).leven}`; if (g.sinds !== undefined) this.regel.textContent = 'Houd hem overeind om te winnen'; if (this.balkje) this.balkje.style.width = 0; }
    } else if (B.bron != null) { const b = s.bron(B.bron); if (b) this.regel.textContent = `${Math.ceil(b.rest)} ${NAAM[BALANS.bronnen[b.soort].stof]} over`; }
  }
  doet(e) { const k = e.taak; if (!k) return 'Heeft geen werk'; if (k.soort === 'loop') return 'Loopt'; if (k.soort === 'val') return 'Vecht'; if (k.soort === 'bouw') return 'Bouwt'; if (k.soort === 'lever' || k.fase === 'terug') return 'Brengt weg'; return WERK[k.bij]; }
}

// Het paneel onderin: wat is gekozen, wat kun je ermee, en wat kost het.
import { BALANS } from '../balans.js';

const NAAM = { voedsel: 'voedsel', hout: 'hout', steen: 'steen', goud: 'goud' };
const WERK = { boom: 'Hakt hout', bes: 'Plukt bessen', schaap: 'Slacht een schaap', hert: 'Jaagt', steen: 'Hakt steen', goud: 'Delft goud', akker: 'Bewerkt de akker', vis: 'Vist' };
const ROM = ['I', 'II', 'III', 'IV'];
const GROEP = { zwaard: 'zwaardvolk', speer: 'speervolk', schutter: 'schutters', ruiter: 'ruiters', beleg: 'belegering', gebouw: 'gebouwen', burger: 'dorpelingen', schip: 'schepen' };
const P = (d) => `<path d="${d}"/>`, ST = (l) => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="currentColor" stroke="none"/>`).join('');
const TEKEN = {
  opruk: P('M4 20L18 6M18 6v5M18 6h-5M4 15l5 5'), patrouille: P('M4 8h15M15.5 4.5L19 8l-3.5 3.5M20 16H5M8.5 12.5L5 16l3.5 3.5'), stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  linie: ST([[3, 9], [7.5, 9], [12, 9], [16.5, 9], [21, 9], [7.5, 15], [12, 15], [16.5, 15]]), blok: ST([[6, 6], [12, 6], [18, 6], [6, 12], [12, 12], [18, 12], [6, 18], [12, 18], [18, 18]]), verspreid: ST([[4, 5], [12, 5], [20, 5], [8, 12], [16, 12], [4, 19], [12, 19], [20, 19]]), los: ST([[6, 8], [11, 5], [15, 10], [9, 13], [18, 15], [13, 18], [6, 18]]),
  aanval: P('M5 5l7 7-7 7M12 5l7 7-7 7'), verdedig: P('M12 3l7 2.5v6c0 4.5-3 7.5-7 9.5-4-2-7-5-7-9.5v-6z'), stand: P('M12 3v13M7 8h10M6 20h12M9 16h6v4H9z'),
  los: P('M12 3v11M7.5 9.5L12 14l4.5-4.5M3 19c2 1.6 4 1.6 6 0 2 1.6 4 1.6 6 0 2 1.6 4 1.6 6 0'), punt: P('M7 21V4M7 5l10 3-10 4'), kruis: P('M6 6l12 12M18 6L6 18'), groep: P('M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3.5 2.5-5 5.5-5s5.5 1.5 5.5 5M18 9v7M14.5 12.5h7').replaceAll('500', '5'), sloop: P('M5 20h14M8 20l1-9M16 20l-2-7M7 9l4-5 3 4 4-2'),
  zwaard: P('M5 19l3-3M6 13l5 5M9 15L19 5l1-1-1 1M9 15l10-11'), schild: P('M12 3l7 2.5v6c0 4.5-3 7.5-7 9.5-4-2-7-5-7-9.5v-6z'), pijl: P('M4 20L17 7M12 5l7 0 0 7M4 20l0-4M4 20l4 0'), boog: P('M6 4c10 2 14 6 14 14M6 4l14 14M4 20L14 10M14 10l-4 0M14 10l0 4'), zak: P('M9 7l-2-3h10l-2 3M9 7c-4 3-5 6-5 9 0 3 3 4 8 4s8-1 8-4c0-3-1-6-5-9z'), huis: P('M4 12l8-7 8 7M6 11v9h12v-9'),
};
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; };

const D0 = (e) => BALANS.eenheden[e.soort];

export class Paneel {
  // vak: opdrachten links; midden: gegevens over de keuze; uitleg: het kaartje dat verschijnt als je een knop vasthoudt.
  constructor(vak, midden, uitleg, bed, iconen, meld) { Object.assign(this, { vak, midden, uitleg, bed, ic: iconen, meld }); this.sleutel = ''; }
  rijtjes(l) { const t = el('table', 'gegevens'); for (const [a, b] of l) if (b !== '' && b != null) { const r = el('tr'); r.append(el('td', '', a), el('td', '', b)); t.append(r); } return t; }
  gegevens() {
    const B = this.bed, s = B.spel, e = B.eenheden()[0], g = B.gebouw && s.gebouwen.get(B.gebouw), n = (v) => (Math.round(v * 10) / 10).toLocaleString('nl-NL'), vecht = (V) => [['Schade', n(V.schade) + (V.tempo ? `, elke ${n(V.tempo)} s` : '')], ['Extra tegen', Object.entries(V.bonus || {}).filter(([, v]) => v > 0).map(([k, v]) => `${GROEP[k]} +${n(v)}`).join(', ')], ['Bereik', V.bereik > 2 ? n(V.bereik) + ' vakken' : '']];
    if (e) { const D = BALANS.eenheden[e.soort], E = s.eig(e); return [D.naam, D.uitleg, [['Leven', `${Math.ceil(e.leven)} van ${n(E.leven)}`], ...(D.weerloos ? [] : vecht(E.val)), ['Pantser', `${n(E.pantser.slag)} tegen slagen, ${n(E.pantser.pijl)} tegen pijlen`], ['Snelheid', n(E.snelheid)], ['Draagt', E.draagt ? n(E.draagt) : ''], ['Laadruim', D.laadruim || ''], ['Hoort bij', D.leger ? GROEP[D.groep] : '']]]; }
    if (g) { const D = BALANS.gebouwen[g.soort], E = s.eig(g); return [D.naam, D.uitleg, [['Leven', `${Math.ceil(g.leven)} van ${n(E.leven)}`], ['Woonruimte', D.plaatsen || ''], ['Levert in', D.inlever?.map((k) => NAAM[k]).join(', ')], ...(E.val ? vecht(E.val) : []), ['Pantser', E.pantser ? `${n(E.pantser.slag)} tegen slagen, ${n(E.pantser.pijl)} tegen pijlen` : '']]]; }
    return null;
  }
  toonGegevens() { const q = this.gegevens(); if (!q) { this.uitleg.hidden = true; return; } this.uitleg.replaceChildren(el('h2', '', q[0]), el('p', '', q[1]), this.rijtjes(q[2])); this.uitleg.hidden = false; this.uitleg.dataset.info = '1'; }
  icoonVan(e) { return e.soort === 'dorpeling' ? (e.vrouw ? 'vrouw' : 'man') : e.soort; }
  beeld(naam) { const i = el('img'); i.src = this.ic[naam]; i.alt = ''; i.draggable = false; return i; }
  teken_(svg, klas = '') { const s = el('span', klas); s.innerHTML = `<svg viewBox="0 0 24 24">${svg}</svg>`; return s; }
  kosten(k) { const d = el('span', 'kosten'); for (const [a, b] of Object.entries(k)) { const s = el('span', this.bed.spel.spelers[0].voorraad[a] < b ? 'arm' : ''); s.dataset.stof = a; s.dataset.nodig = b; s.append(this.beeld(a), document.createTextNode(b)); d.append(s); } return d; }

  // Opdrachtknop: tikken voert uit, vasthouden toont naam, kosten en uitleg. Te duur is te zien aan een rode gloed.
  knop({ icoon, svg, naam, kosten, uitleg, doe, klas = '', dicht = 0, bij = '' }) { // dicht: pas vanaf dit tijdperk
    if (dicht) { klas += ' dicht'; const T = BALANS.tijdperken[dicht].naam; uitleg = `Vanaf de ${T}. ${uitleg}`; doe = () => this.meld('Vanaf de ' + T); }
    const b = el('button', 'opdracht ' + klas); b.type = 'button'; b.setAttribute('aria-label', naam); if (icoon) b.append(this.beeld(icoon)); if (svg) b.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24">${svg}</svg>`); if (bij) b.append(el('span', 'prijsje', bij)); if (dicht) b.append(el('span', 'slot', ROM[dicht])); else if (kosten) b.kosten = kosten;
    let w = 0, lang = false; b.addEventListener('pointerdown', () => { lang = false; w = setTimeout(() => { lang = true; this.bed.vastgehouden = true; this.toonUitleg(naam, kosten, uitleg); }, 300); });
    const stop = () => { clearTimeout(w); if (lang) setTimeout(() => { if (!this.uitleg.dataset.info) this.uitleg.hidden = true; }, 250); }; for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
    b.addEventListener('click', () => { if (!lang) doe(); lang = false; }); return b;
  }
  toonUitleg(naam, kosten, tekst) { delete this.uitleg.dataset.info; this.uitleg.replaceChildren(el('h2', '', naam)); if (kosten) this.uitleg.append(this.kosten(kosten)); this.uitleg.append(el('p', '', tekst)); this.uitleg.hidden = false; }
  tekort(k, naam) { const te = this.bed.spel.tekort(0, k); if (te.length) this.meld(`${naam}: ${te.map((t) => `${k[t]} ${NAAM[t]}`).join(' en ')} nodig`); return te.length > 0; }

  // Het midden: naam, portret, leven en een paar kerncijfers met een tekentje.
  naamvak(icoon, titel, klas = '') {
    const B = this.bed, kan = B.wie.size || B.gebouw, i = el(kan ? 'button' : 'div', 'naamvak ' + klas); i.append(this.titel = el('h2', '', titel)); if (icoon) i.append(this.portret = this.beeld(icoon));
    if (kan) { i.type = 'button'; i.setAttribute('aria-label', 'Gegevens van ' + titel); i.onclick = () => { B.info = !B.info; if (B.info) this.toonGegevens(); else this.uitleg.hidden = true; }; } return i;
  }
  levenbalk() { const v = el('span', 'leven'), b = el('i'), t = el('b'); v.append(b, t); this.lv = { b, t }; return v; }
  cijferrij(l) { const r = el('span', 'cijfers'); this.cf = {}; for (const [k, svg, naam] of l) { const c = this.teken_(svg), b = el('b'); c.setAttribute('aria-label', naam); c.append(b); r.append(c); this.cf[k] = b; } return r; }
  balk() { const b = el('div', 'balk'), i = el('i'); b.append(i); this.balkje = i; return b; }

  teken() { // bouwt opnieuw op zodra de keuze verandert, en werkt anders alleen de cijfers bij
    const B = this.bed, s = B.spel, g = B.gebouw && s.gebouwen.get(B.gebouw), P = s.spelers[0], sl = [B.versie, P.tijdperk, P.kennis.length, g?.soort === 'hof' ? s.volgendTijdperk(0)?.mist : '', B.gebouwen.map((id) => s.gebouwen.get(id)?.rij.map((q) => q.onderzoek || q.soort).join('/')).join('|'), B.wie.size && B.eenheden().map((e) => e.soort).join().length + (B.beladen().length ? 'b' : ''), B.wie.size && this.houdingVan(), B.wie.size && s.vormVan(B.soldaten()), g ? g.bouw >= 1 : '', g?.rij.length, g?.soort === 'markt' ? Object.values(s.markt).join('/') : ''].join();
    if (sl !== this.sleutel) { this.sleutel = sl; if (!B.info) { this.uitleg.hidden = true; delete this.uitleg.dataset.info; } this.bouw(g); } if (!B.info && this.uitleg.dataset.info) { this.uitleg.hidden = true; delete this.uitleg.dataset.info; } this.cijfers(g); if (B.info && this.uitleg.dataset.info) this.toonGegevens();
  }
  houdingVan() { const h = new Set(this.bed.soldaten().map((e) => e.houding || 'aanval')); return h.size === 1 ? [...h][0] : h.size ? 'aanval' : ''; }
  // Knoppen voor soldaten: vier opdrachten en, voor een groep, vier formaties.
  legerknoppen(stop) {
    const B = this.bed, s = B.spel, L = B.soldaten(), wie = L.map((e) => e.id), h = this.houdingVan(), H = Object.keys(BALANS.houdingen), D = BALANS.houdingen[h], daarna = H[(H.indexOf(h) + 1) % H.length], vorm = s.vormVan(L);
    const k = [this.knop({ svg: TEKEN.opruk, naam: 'Oprukken', klas: B.modus === 'opruk' ? 'aan' : '', uitleg: 'Tik hierna op de kaart. Je soldaten lopen erheen en vallen onderweg alles aan wat ze tegenkomen.', doe: () => B.zetModus('opruk', 'Oprukken: tik op de kaart') }),
      this.knop({ svg: TEKEN.patrouille, naam: 'Patrouille', klas: B.modus === 'patrouille' ? 'aan' : '', uitleg: 'Tik hierna op de kaart. Je soldaten lopen heen en weer tussen hier en daar en vallen vijanden onderweg aan.', doe: () => B.zetModus('patrouille', 'Patrouille: tik op het verste punt') }),
      this.knop({ svg: TEKEN[h], naam: 'Houding: ' + D.naam.toLowerCase(), uitleg: `${D.naam}: ${D.uitleg.charAt(0).toLowerCase() + D.uitleg.slice(1)} Tik voor ${BALANS.houdingen[daarna].naam.toLowerCase()}.`, doe: () => { s.opdracht({ doe: 'houding', wie, houding: daarna }); B.versie++; B.zeg(BALANS.houdingen[daarna].naam); } }), stop];
    if (L.length > 1) for (const [id, F] of Object.entries(BALANS.formaties)) k.push(this.knop({ svg: TEKEN[id], naam: F.naam, klas: vorm === id ? 'aan' : '', uitleg: F.uitleg, doe: () => { s.opdracht({ doe: 'formatie', wie, vorm: id }); B.versie++; B.zeg('Formatie: ' + F.naam.toLowerCase()); } }));
    return k;
  }
  // Zet knoppen links en gegevens in het midden. Lege plekken blijven als vakje zichtbaar, zodat de balk altijd even groot is.
  zet(knoppen, midden, klas = '') { this.midden.className = klas; this.midden.replaceChildren(...midden); const l = [...knoppen]; for (let n = l.length; n < 9; n++) l.push(el('span', 'leeg')); this.vak.className = ''; this.vak.replaceChildren(...l); }
  bouw(g) {
    const B = this.bed, s = B.spel, T = s.spelers[0].tijdperk; this.balkje = this.lv = this.cf = this.regel = null; const regel = () => (this.regel = el('p', 'regel'));
    if (B.plaats) {
      const D = BALANS.gebouwen[B.plaats.soort]; this.prijs = el('span', 'prijs'); this.prijsN = -1; const ja = el('button', 'hoofd'), nee = el('button'); ja.type = nee.type = 'button'; ja.id = 'bouwJa'; ja.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 13l5.5 6L20 6"/></svg>'.replace('500', '5'); ja.append('Bouw hier'); ja.onclick = () => B.bevestig(); nee.id = 'bouwNee'; nee.append('Annuleer'); nee.onclick = () => { B.plaats = null; B.versie++; }; this.ja = ja;
      this.midden.className = ''; this.midden.replaceChildren(this.naamvak(B.plaats.soort, D.naam), this.prijs, regel()); this.vak.className = 'plaatsen'; this.vak.replaceChildren(ja, nee); return;
    }
    if (B.wie.size) {
      const w = B.eenheden(); if (!w.length) return this.zet([], []); const burgers = B.dorpelingen().length, soorten = new Map(), DE = BALANS.eenheden[w[0].soort]; for (const e of w) soorten.set(e.soort, [...(soorten.get(e.soort) || []), e]);
      const stop = this.knop({ svg: TEKEN.stop, naam: 'Stoppen', uitleg: 'Laat alles vallen en blijf staan. Soldaten letten zelf op vijanden in de buurt.', doe: () => s.opdracht({ doe: 'stop', wie: [...B.wie] }) }), al = B.gelijkeGroep(), vrij = B.vrijeGroep();
      const groep = w.length > 1 && !al && vrij ? [this.knop({ svg: TEKEN.groep, naam: 'Vaste groep maken', uitleg: `Onthoudt deze ${w.length} als groep ${vrij}. De groep staat daarna als knop boven de balk.`, doe: () => B.maakGroep(vrij) })] : [];
      let k; if (!B.soldaten().length && burgers < w.length) k = [...(w.some((e) => e.aanBoord?.length) ? [this.knop({ svg: TEKEN.los, naam: 'Aan land zetten', klas: B.modus === 'los' ? 'aan' : '', uitleg: 'Tik hierna op het land. Het schip vaart naar de dichtstbijzijnde kant en iedereen stapt uit.', doe: () => B.zetModus('los', 'Aan land zetten: tik op het land') })] : []), stop, ...groep]; else if (burgers < w.length) k = [...this.legerknoppen(stop), ...groep]; else {
        const L = BALANS.bouwlijsten, nu = L[B.tab % L.length], daarna = L[(B.tab + 1) % L.length]; const lijst = nu.lijst.map((q) => { const D = BALANS.gebouwen[q], op = (D.tijdperk || 0) > T ? D.tijdperk : 0; return this.knop({ icoon: q, naam: D.naam, kosten: s.kostG(0, q), dicht: op, uitleg: `${D.uitleg} Bouwtijd ${D.tijd} seconden voor één bouwer${D.muur && !D.poort ? ' per stuk' : ''}.`, doe: () => { if (!this.tekort(s.kostG(0, q), D.naam)) B.beginPlaats(q); } }); });
        while (lijst.length < 6) lijst.push(el('span', 'leeg')); k = [...lijst, this.knop({ icoon: daarna.icoon, svg: '<path d="M9 5l7 7-7 7"/>', naam: daarna.naam, klas: 'wissel', uitleg: 'Bladert verder naar andere gebouwen: dorp, leger, muren en torens, en haven en handel.', doe: () => { B.tab = (B.tab + 1) % L.length; B.versie++; B.zeg(L[B.tab].naam); } }), stop, ...groep];
      }
      if (soorten.size > 1) { // gemengde groep: per soort een knop met het aantal; een tik houdt alleen die soort over
        const r = el('div', 'soorten'); for (const [q, l] of soorten) { const b = el('button', 'soort'), D = BALANS.eenheden[q]; b.type = 'button'; b.setAttribute('aria-label', `Alleen ${D.meer.toLowerCase()} kiezen`); b.append(this.beeld(this.icoonVan(l[0])), el('b', '', l.length)); b.onclick = () => B.kies({ wie: l.map((e) => e.id) }); r.append(b); }
        return this.zet(k, [r, el('p', 'regel totaal', `${w.length} samen`)], 'gemengd');
      }
      const v = this.naamvak(this.icoonVan(w[0]), w.length === 1 ? DE.naam : `${w.length} ${DE.meer.toLowerCase()}`), V = s.eig(w[0]); v.append(this.levenbalk()); const c = [['schade', TEKEN.zwaard, 'Schade'], ['slag', TEKEN.schild, 'Pantser tegen slagen'], ['pijl', TEKEN.pijl, 'Pantser tegen pijlen']]; if (V.val.bereik > 2) c.push(['bereik', TEKEN.boog, 'Bereik']);
      if (burgers || DE.weerloos) v.append(regel()); else v.append(this.cijferrij(c)); return this.zet(k, [v]);
    }
    if (g) {
      const D = BALANS.gebouwen[g.soort], samen = B.gebouwen.map((id) => s.gebouwen.get(id)).filter((q) => q && q.speler === 0 && q.bouw >= 1), kortste = () => samen.reduce((a, q) => (q.rij.length < a.rij.length ? q : a), samen[0]), titel = samen.length > 1 ? `${samen.length} × ${D.naam}` : D.naam;
      const sloop = () => this.knop({ svg: TEKEN.sloop, naam: 'Slopen', klas: B.sloopZeker ? 'aan' : '', uitleg: 'Breekt het gebouw af. Je krijgt niets terug. Tik twee keer.', doe: () => { if (!B.sloopZeker) { B.sloopZeker = true; B.versie++; this.meld('Tik nog eens om te slopen'); return; } s.opdracht({ doe: 'sloop', gebouw: g.id }); B.wis(); } });
      if (g.speler !== 0) { const v = this.naamvak(g.soort, D.naam); v.append(this.levenbalk(), regel()); return this.zet([], [v]); }
      if (g.bouw < 1) { const v = this.naamvak(g.soort, D.naam); v.append(this.levenbalk(), regel()); return this.zet([this.knop({ svg: TEKEN.kruis, naam: 'Afbreken', uitleg: 'Stopt de bouw. Je krijgt de kosten terug.', doe: () => { s.opdracht({ doe: 'sloop', gebouw: g.id }); B.wis(); } })], [v]); }
      const k = (D.traint || []).map((q0) => { const q = s.vorm(0, q0), E = BALANS.eenheden[q], V = s.eigS[0][q]; return this.knop({ icoon: q === 'dorpeling' ? 'man' : q, naam: E.naam, kosten: s.kostE(0, q), dicht: (E.tijdperk || 0) > T ? E.tijdperk : 0, uitleg: `${E.uitleg}${E.leger ? ` Leven ${V.leven}, schade ${V.val.schade}, pantser ${V.pantser.slag} tegen slagen en ${V.pantser.pijl} tegen pijlen.` : ''} Kost ${E.tijd} seconden en ${E.plaats === 1 ? '1 plaats' : E.plaats + ' plaatsen'} aan woonruimte.`, doe: () => { if (this.tekort(s.kostE(0, q), E.naam)) return; const r = s.opdracht({ doe: 'train', gebouw: kortste().id, soort: q }); if (r.fout) this.meld(r.fout); } }); });
      const begin = (id, O) => () => { if (!O.mist && this.tekort(O.kosten, O.naam)) return; const r = s.opdracht({ doe: 'onderzoek', gebouw: g.id, id }); if (r.fout) this.meld(r.fout); };
      const V = g.soort === 'hof' && !s.bezigMet(0, 'tijdperk') && s.volgendTijdperk(0); if (V) k.push(this.knop({ icoon: 'hof@' + V.nr, naam: V.naam, klas: 'onderzoek tijd' + (V.mist ? ' mist' : ''), kosten: V.kosten, uitleg: `Ga naar het volgende tijdperk. ${V.tekst} Al je gebouwen worden mooier en sterker.${V.mist ? ` Bouw eerst nog ${V.mist === 1 ? 'één' : 'twee'}: ${s.ontbreekt(0, V)}.` : ''}`, doe: begin('tijdperk', V) }));
      for (const O of s.onderzoekVan(g)) k.push(this.knop({ icoon: O.icoon, naam: O.naam, klas: 'onderzoek', kosten: O.kosten, dicht: O.tijdperk > T ? O.tijdperk : 0, uitleg: `${O.uitleg} Kost ${O.tijd} seconden.`, doe: begin(O.id, O) }));
      if (g.soort === 'markt') for (const koop of [false, true]) for (const id of ['voedsel', 'hout', 'steen']) { const N = BALANS.markt.partij, p = s.marktPrijs(id)[koop ? 'koop' : 'verkoop'], ruil = { [koop ? 'goud' : id]: koop ? p : N }; k.push(this.knop({ icoon: id, naam: `${N} ${NAAM[id]} ${koop ? 'kopen' : 'verkopen'}`, bij: (koop ? '−' : '+') + p, klas: 'ruil' + (koop ? ' koop' : ''), kosten: ruil, uitleg: koop ? `Je betaalt ${p} goud en krijgt ${N} ${NAAM[id]}. Hoe meer er gekocht wordt, hoe duurder het wordt.` : `Je krijgt ${p} goud voor ${N} ${NAAM[id]}. Hoe meer er verkocht wordt, hoe minder het opbrengt.`, doe: () => { if (this.tekort(ruil, koop ? 'Kopen' : 'Verkopen')) return; const r = s.opdracht({ doe: 'ruil', stof: id, koop }); if (r.fout) this.meld(r.fout); } })); }
      if (D.traint) k.push(this.knop({ svg: TEKEN.punt, naam: 'Verzamelpunt', klas: B.modus === 'punt' ? 'aan' : '', uitleg: 'Tik hierna op de kaart. Wie hier getraind wordt, loopt erheen. Dorpelingen gaan er meteen aan het werk.', doe: () => B.zetModus('punt', 'Verzamelpunt: tik op de kaart') }));
      if (g.soort !== 'hof' && samen.length < 2) k.push(sloop());
      const rijen = samen.flatMap((q) => q.rij.map((r, plek) => ({ q, r, plek })));
      if (rijen.length) { // wachtrij: gelijke soorten op één knop met het aantal; tikken haalt de laatste eruit en geeft de kosten terug
        const w = el('div', 'wachtrij'), soort = new Map(); for (const o of rijen) { const sl = o.r.onderzoek || o.r.soort; soort.set(sl, [...(soort.get(sl) || []), o]); }
        for (const l of soort.values()) { l.sort((a, b) => a.plek - b.plek || a.q.rij.length - b.q.rij.length); const { q: gb, r: q, plek } = l[l.length - 1], b = el('button', 'wacht'); b.type = 'button'; b.setAttribute('aria-label', 'Annuleer ' + s.rijDing(0, q).naam); b.append(this.beeld(q.onderzoek === 'tijdperk' ? 'hof@' + q.nr : q.onderzoek ? BALANS.onderzoek[q.onderzoek].icoon : q.soort === 'dorpeling' ? 'man' : q.soort)); if (l.length > 1) b.append(el('b', '', l.length)); b.append(el('i', '', '×')); b.onclick = () => { s.opdracht({ doe: 'annuleer', gebouw: gb.id, plek }); }; w.append(b); }
        return this.zet(k, [this.naamvak(null, titel, 'smal'), regel(), this.balk(), w], 'bezig');
      }
      const v = this.naamvak(g.soort, titel); v.append(this.levenbalk()); const E = s.eig(g), c = []; if (E.val) c.push(['schade', TEKEN.zwaard, 'Schade'], ['bereik', TEKEN.boog, 'Bereik']); if (D.plaatsen) c.push(['plaatsen', TEKEN.huis, 'Woonruimte']);
      if (c.length && g.sinds === undefined) v.append(this.cijferrij(c)); else v.append(regel()); return this.zet(k, [v]);
    }
    if (B.bron != null) { const b = s.bron(B.bron), i = { boom: 'hout', schaap: 'schaap', hert: 'hert', bes: 'bes', steen: 'steen', goud: 'goud', vis: 'net' }[b?.soort], v = this.naamvak(i, s.bronNaam(B.bron)); v.append(regel()); return this.zet([], [v]); }
    const v = this.naamvak('hof', BALANS.tijdperken[T].naam); v.append(regel()); this.zet([], [v]);
  }
  leven(nu, max) { if (!this.lv) return; const d = Math.max(0, Math.min(1, nu / max)); this.lv.b.style.width = d * 100 + '%'; this.lv.b.style.background = d > 0.6 ? '#4ea83c' : d > 0.3 ? '#d99a24' : '#c23b22'; this.lv.t.textContent = `${Math.ceil(nu)}/${Math.round(max)}`; }
  cijfers(g) {
    const B = this.bed, s = B.spel, v = s.spelers[0].voorraad, n = (q) => (Math.round(q * 10) / 10).toLocaleString('nl-NL'); for (const q of document.querySelectorAll('#keuze [data-stof],#uitleg [data-stof]')) q.className = v[q.dataset.stof] < +q.dataset.nodig ? 'arm' : ''; for (const q of this.vak.children) if (q.kosten) q.classList.toggle('duur', Object.entries(q.kosten).some(([a, b]) => v[a] < b));
    if (B.plaats) { const P = B.plaats, D = BALANS.gebouwen[P.soort], m = P.lijn ? P.aantal || 0 : 1; if (this.prijsN !== m) { this.prijsN = m; this.prijs.replaceChildren(this.kosten(Object.fromEntries(Object.entries(s.kostG(0, P.soort)).map(([k, q]) => [k, q * Math.max(1, m)])))); } this.regel.textContent = !P.ok ? P.reden : P.lijn ? (m === 1 ? 'Sleep een lijn' : `${m} vakken`) : D.poort ? 'Kies een stuk muur' : 'Sleep of tik'; this.regel.className = 'regel' + (P.ok ? '' : ' arm'); this.ja.disabled = !P.ok; return; }
    const cf = (E) => { if (!this.cf) return; const w = { schade: E.val?.schade, slag: E.pantser?.slag, pijl: E.pantser?.pijl, bereik: E.val?.bereik }; for (const k of Object.keys(w)) if (this.cf[k]) this.cf[k].textContent = n(w[k]); };
    if (B.wie.size) { const w = B.eenheden(), e = w[0]; if (!e) return; const E = s.eig(e); this.leven(w.reduce((a, q) => a + q.leven, 0) / w.length, E.leven); cf(E); if (this.regel && this.lv) { const vrij = w.filter((q) => !q.taak).length; this.regel.textContent = w.length === 1 ? this.doet(e) + (D0(e).laadruim ? `, ${e.aanBoord?.length || 0} van ${D0(e).laadruim} aan boord` : '') + (e.lading && e.lading.aantal >= 1 ? `, ${Math.floor(e.lading.aantal)} ${NAAM[e.lading.soort]}` : '') : vrij ? `${vrij} zonder werk` : 'Aan het werk'; } return; }
    if (g) {
      this.leven(g.leven, s.eig(g).leven); cf(s.eig(g)); if (this.cf?.plaatsen) this.cf.plaatsen.textContent = BALANS.gebouwen[g.soort].plaatsen; if (!this.regel) return;
      if (g.speler !== 0) this.regel.textContent = s.andere(0).length > 1 ? `${s.naamVan(g.speler)}, ${{ vijand: 'vijand', vrede: 'vrede', bondgenoot: 'bondgenoot' }[s.rel[0][g.speler]]}` : 'Vijandelijk';
      else if (g.bouw < 1) this.regel.textContent = `In aanbouw, ${Math.floor(g.bouw * 100)}%`;
      else if (g.soort === 'akker') this.regel.textContent = `${Math.ceil(g.rest)} voedsel${s.boerVan(g) ? '' : ', geen boer'}`;
      else if (g.soort === 'markt') this.regel.textContent = `Per ${BALANS.markt.partij}: +\u00a0verkoopt, −\u00a0koopt`;
      else if (g.sinds !== undefined) this.regel.textContent = 'Houd hem overeind';
      else if (this.balkje) { const h = B.gebouwen.map((id) => s.gebouwen.get(id)).find((q) => q?.rij.length); if (!h) return; const q = h.rij[0], D = s.rijDing(0, q); this.regel.textContent = h.wacht ? 'Bouw een huis' : `${q.onderzoek ? D.naam : 'Traint'}, ${Math.max(0, Math.ceil(q.rest / (D.leger ? s.eigW[0].training : 1)))} s`; this.balkje.style.width = (1 - Math.max(0, q.rest) / D.tijd) * 100 + '%'; }
      else this.regel.textContent = '';
    } else if (B.bron != null) { const b = s.bron(B.bron); if (b) this.regel.textContent = `${Math.ceil(b.rest)} ${NAAM[BALANS.bronnen[b.soort].stof]}`; }
    else if (this.regel) { const t = Math.floor(s.tik / BALANS.tikkenPerSeconde); this.regel.textContent = `${BALANS.volken[s.spelers[0].volk]?.naam || ''} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`.trim(); }
  }
  doet(e) { const k = e.taak; if (!k) return D0(e).laadruim ? 'Ligt stil' : 'Heeft geen werk'; if (k.soort === 'instap') return 'Gaat aan boord'; if (k.soort === 'los') return 'Zet aan land'; if (k.soort === 'loop') return 'Loopt'; if (k.soort === 'val') return 'Vecht'; if (k.soort === 'bouw') return 'Bouwt'; if (k.soort === 'lever' || k.fase === 'terug') return 'Brengt weg'; return WERK[k.bij]; }
}

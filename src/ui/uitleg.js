// De uitleg: een naslag met korte hoofdstukken, en 'Eerste stappen' die tijdens het spelen meekijken.
import { BALANS } from '../balans.js';
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, $ = (id) => document.getElementById(id);
const p = (t) => el('p', '', t), lijst = (l) => { const u = el('ul'); for (const [a, b] of l) { const i = el('li'); i.append(el('b', '', a + ' '), document.createTextNode(b)); u.append(i); } return u; };
const tabel = (kop, l) => { const t = el('table', 'gegevens'), r = el('tr'); for (const k of kop) r.append(el('th', '', k)); t.append(r); for (const q of l) { const s = el('tr'); for (const c of q) s.append(el('td', '', c)); t.append(s); } return t; };
const B = BALANS;

const HOOFDSTUKKEN = [
  { naam: 'Besturen', icoon: 'man', maak: () => [lijst([['Tik', 'op iemand of een gebouw om te kiezen. Tik daarna op de kaart: je groep loopt, werkt of valt aan.'], ['Dubbeltik', 'kiest alles van dezelfde soort in beeld.'], ['Vasthouden en slepen', 'trekt een kader om een groep. De knop met de hoekjes naast de minikaart doet hetzelfde.'], ['Knop vasthouden', 'toont wat iets kost, doet en nodig heeft.'], ['Portret', 'in het midden: tik erop voor alle gegevens.'], ['Lijntjes met een plus', 'geef opdrachten achter elkaar; elke tik komt achteraan.'], ['Kaart', 'schuif met één vinger, zoom met twee, of tik op de minikaart.']])] },
  { naam: 'Je dorp', icoon: 'hof', maak: () => [lijst([['Voedsel', 'uit bessen, schapen, herten, vis en later akkers.'], ['Hout', 'uit het bos. Zet een houtloods dichtbij.'], ['Steen en goud', 'uit groeven en aders. Zet er een mijnhut naast.'], ['Huizen', `geven ruimte voor ${B.gebouwen.huis.plaatsen} mensen. Het maximum is ${B.begin.maxBevolking}.`], ['Markt', 'ruilt voedsel, hout en steen tegen goud, en andersom.']]), p('Blijf dorpelingen trainen. Het rode getal bij de minikaart laat zien hoeveel er zonder werk zijn; een tik brengt je erheen.')] },
  { naam: 'Tijdperken', icoon: 'banier', maak: () => [p('In je Hof ga je naar het volgende tijdperk. Je gebouwen worden dan sterker en er komt van alles bij.'), lijst(B.tijdperken.slice(1).map((t) => [t.naam + ':', `${t.tekst} Kost ${Object.entries(t.kosten).map(([k, n]) => `${n} ${k}`).join(' en ')}, en ${t.nodig.aantal === 2 ? 'twee' : t.nodig.aantal} van deze gebouwen: ${t.nodig.uit.map((q) => B.gebouwen[q].naam.toLowerCase()).join(', ')}.`])), p('Verbeteringen onderzoek je in het gebouw waar ze bij horen, zoals pantser in de smederij.')] },
  { naam: 'Vechten', icoon: 'zwaardvechter', maak: () => [tabel(['Groep', 'Sterk tegen', 'Pas op voor'], [['Speervolk', 'ruiters', 'zwaardvolk'], ['Schutters', 'zwaardvolk', 'ruiters, speervolk'], ['Ruiters', 'schutters, belegering', 'speervolk'], ['Zwaardvolk', 'speervolk, gebouwen', 'schutters, ridders'], ['Belegering', 'gebouwen en muren', 'ruiters']]), lijst([['Oprukken', 'loopt en valt onderweg alles aan.'], ['Houding', 'bepaalt hoe ver soldaten achter een vijand aan gaan.'], ['Formatie', 'houdt je leger bij elkaar.'], ['Vaste groep', 'komt als knop boven de balk te staan.']])] },
  { naam: 'Op het water', icoon: 'kogge', maak: () => [p('Een haven zet je in het water tegen de kant, op een kaart met een zee.'), lijst([['Vissersboot', 'haalt voedsel uit visgronden.'], ['Veerschip', `neemt ${B.eenheden.veerschip.laadruim} mensen mee. Kies je groep en tik op het schip. Kies daarna het schip en tik op land.`], ['Oorlogskogge', 'beschiet schepen en de kust.'], ['Brander', 'verslaat koggen van dichtbij.'], ['Kanonkogge', 'beschiet gebouwen vanaf zee.']])] },
  { naam: 'Andere rijken', icoon: 'schietgat', maak: () => [p('Met twee of meer computers staat in het menu de knop Diplomatie.'), lijst([['Vrede', 'niemand valt aan. De ander moet instemmen; geschenken helpen.'], ['Bond', 'jullie delen zicht en poorten en winnen samen. Dat kan pas als er vrede is en jullie dezelfde vijand hebben.'], ['Oorlog', 'verklaar je direct.']])] },
  { naam: 'Winnen', icoon: 'kathedraal', maak: () => [lijst([['Verover', 'elk vijandelijk Hof en versla het leger dat erbij hoort.'], ['Of bouw een kathedraal', `in de Hertogentijd en houd die ${B.kathedraalTijd / 60} minuten overeind. Iedereen ziet waar hij staat.`]]), p('Het spel bewaart zichzelf. Via het menu kun je ook op vijf eigen plekken opslaan.')] },
];
export function toonUitleg(iconen) {
  let nu = 0; const teken = () => { $('hoofdstukken').replaceChildren(...HOOFDSTUKKEN.map((h, n) => { const b = el('button', 'hoofdstuk'), i = el('img'); b.type = 'button'; i.src = iconen[h.icoon]; i.alt = ''; b.append(i, el('span', '', h.naam)); b.setAttribute('aria-pressed', n === nu); b.onclick = () => { nu = n; teken(); }; return b; })); $('uitlegtekst').replaceChildren(el('h3', '', HOOFDSTUKKEN[nu].naam), ...HOOFDSTUKKEN[nu].maak()); $('uitlegtekst').scrollTop = 0; }; teken();
}

// Elke stap: wat je doet en waaraan het spel ziet dat het gelukt is.
const mijn = (s, m) => [...m.values()].filter((o) => o.speler === 0), heeft = (s, soort, klaar) => mijn(s, s.gebouwen).some((g) => g.soort === soort && (!klaar || g.bouw >= 1));
const STAPPEN = [
  { tekst: 'Tik op een dorpeling om hem te kiezen.', klaar: (s, bed) => bed.dorpelingen().length > 0 },
  { tekst: 'Tik nu op een schaap, een bessenstruik of een boom. Je dorpeling gaat aan het werk.', klaar: (s) => mijn(s, s.eenheden).some((e) => e.taak?.soort === 'verzamel') },
  { tekst: 'Geef ook de anderen werk: twee naar voedsel, twee naar hout. Het getal bij de minikaart brengt je naar wie nog niets doet.', klaar: (s) => mijn(s, s.eenheden).filter((e) => e.taak?.soort === 'verzamel').length > 3 },
  { tekst: 'Tik op je Hof en train een dorpeling. Meer handen, meer oogst.', klaar: (s) => s.spelers[0].telling.getraind > 0 || mijn(s, s.gebouwen).some((g) => g.rij.length) },
  { tekst: 'Houd een knop onderin vast. Je ziet dan wat het kost en wat je eraan hebt.', klaar: (s, bed) => bed.vastgehouden },
  { tekst: 'Je hebt snel woonruimte nodig. Kies een dorpeling, tik op het huis en dan op Bouw hier.', klaar: (s) => heeft(s, 'huis') },
  { tekst: 'Zet een houtloods bij het bos en een molen bij de bessen. Dan hoeven ze minder ver te lopen.', klaar: (s) => heeft(s, 'houtloods') || heeft(s, 'molen') },
  { tekst: 'Tijd voor soldaten: blader met de pijl naar Krijgsgebouwen en bouw een kazerne.', klaar: (s) => heeft(s, 'kazerne', true) },
  { tekst: 'Train een paar knuppelaars of speerdragers in de kazerne.', klaar: (s) => mijn(s, s.eenheden).some((e) => B.eenheden[e.soort].leger) },
  { tekst: `Spaar ${B.tijdperken[1].kosten.voedsel} voedsel en ga in je Hof naar de ${B.tijdperken[1].naam}. Meer lees je in het menu onder Uitleg.`, klaar: (s) => s.spelers[0].tijdperk > 0 || s.bezigMet(0, 'tijdperk') },
];
export class EersteStappen {
  constructor(inst, bewaar) { this.inst = inst; this.bewaar = bewaar; $('lesWeg').onclick = () => this.stop(); }
  get aan() { return this.inst.les !== 'klaar'; }
  opnieuw() { this.inst.les = 0; this.nr = -1; this.bewaar(); }
  stop() { this.inst.les = 'klaar'; this.bewaar(); $('les').hidden = true; }
  // Loopt mee met het spel. Wat al gedaan is, wordt overgeslagen.
  werkBij(s, bed, open) {
    if (!this.aan) { if (!$('les').hidden) $('les').hidden = true; return; } let n = +this.inst.les || 0; if (n < STAPPEN.length && STAPPEN[n].klaar(s, bed)) { n++; this.inst.les = n; this.bewaar(); }
    if (n >= STAPPEN.length) return this.stop(); if (s.uitslag) { $('les').hidden = true; return; } if (this.nr !== n) { this.nr = n; bed.vastgehouden = false; $('lesNr').textContent = `${n + 1} van ${STAPPEN.length}`; $('lesTekst').textContent = STAPPEN[n].tekst; } $('les').hidden = !!open;
  }
}

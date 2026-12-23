// Het scherm voor een nieuw spel: tot vier spelers onder elkaar, de spelregels ernaast en een voorbeeld van de echte kaart.
import { BALANS } from '../balans.js';
import { VERF } from '../gl/levend.js';
import { maakKaart } from '../sim/wereldkaart.js';
import { kaartBeeld } from './minikaart.js';
import { maakKeuze } from './keuzelijst.js';
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, $ = (id) => document.getElementById(id);
const nieuweKiem = () => (Math.random() * 1e9) | 0, NR = ['Jij', 'eerste computer', 'tweede computer', 'derde computer'];

export class NieuwSpel {
  constructor(inst, bewaar) { this.inst = inst; this.bewaar = bewaar; this.kiem = nieuweKiem(); this.vulAan(); $('andereKaart').onclick = () => { this.kiem = nieuweKiem(); this.voorbeeld(); }; }
  // Instellingen van voor 0.8 kenden maar één tegenstander.
  vulAan() { const I = this.inst; if (!Array.isArray(I.spelers) || I.spelers.length !== 4) { const a = I.kleur || 0, b = I.kleur2 ?? (a === 1 ? 0 : 1), rest = [0, 1, 2, 3, 4, 5].filter((k) => k !== a && k !== b); I.spelers = [{ kleur: a, volk: 'friezen', team: 0 }, { kleur: b, volk: 'toeval', team: 0, niveau: I.tegen || 'makkelijk' }, { kleur: rest[0], volk: 'toeval', team: 0, niveau: 'geen' }, { kleur: rest[1], volk: 'toeval', team: 0, niveau: 'geen' }]; } I.soort = BALANS.kaarttypes[I.soort] ? I.soort : 'beekdal'; I.teams ||= 'vrij'; }
  mee() { return this.inst.spelers.filter((p, i) => !i || p.niveau !== 'geen'); }
  grootte() { const I = this.inst, G = BALANS.kaartgroottes, g = G.find((q) => q.id === I.grootte) || G[0], min = this.mee().length > 2 ? BALANS.kaarttypes[I.soort].minimum4 || 0 : 0; return g.tegels < min ? G.find((q) => q.tegels >= min) : g; }
  // Wat het spel nodig heeft om te beginnen; willekeurige volken worden hier geloot.
  opzet() { const I = this.inst, V = Object.keys(BALANS.volken), vrij = V.filter((v) => !this.mee().some((p) => p.volk === v)); return { kiem: this.kiem, tegels: this.grootte().tegels, soort: I.soort, mist: true, voorraad: I.voorraad, tijdperk: I.tijdperk, verkend: I.verkend === 'ja', vasteTeams: I.teams === 'vast', spelers: this.mee().map((p) => ({ niveau: p.niveau, kleur: p.kleur, team: p.team, volk: V.includes(p.volk) ? p.volk : vrij.splice(Math.random() * vrij.length | 0, 1)[0] || V[0] })) }; }
  open() { this.kiem = nieuweKiem(); this.teken(); this.voorbeeld(); }
  teken() {
    const I = this.inst, kleuren = VERF.map((v, id) => ({ id, naam: v.naam, kleur: v.css[0] })), volken = [{ id: 'toeval', naam: 'Willekeurig' }, ...Object.entries(BALANS.volken).map(([id, v]) => ({ id, naam: v.naam, uitleg: v.punten.join('. ') + '.' }))], teams = [{ id: 0, naam: '–', uitleg: 'Geen team' }, { id: 1, naam: 'I', uitleg: 'Eerste team' }, { id: 2, naam: 'II', uitleg: 'Tweede team' }];
    const niveaus = [{ id: 'geen', naam: 'Geen' }, ...Object.entries(BALANS.niveaus).map(([id, n]) => ({ id, naam: n.naam, uitleg: n.uitleg }))], opnieuw = (zelfde) => { this.bewaar(); this.teken(); this.voorbeeld(zelfde); };
    $('spelerslijst').replaceChildren(...I.spelers.map((p, i) => {
      const r = el('div', 'speler'), knop = (naam) => { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `${naam} van ${i ? 'de ' + NR[i] : 'jou'}`); return b; }, weg = i && p.niveau === 'geen', kl = knop('Kleur'), nv = i ? knop('Niveau') : el('b', '', 'Jij'), vk = knop('Volk'), tm = knop('Team');
      maakKeuze(kl, kleuren, p.kleur, (id) => { const q = I.spelers.find((o) => o.kleur === id); if (q) q.kleur = p.kleur; p.kleur = id; opnieuw(true); });
      if (i) maakKeuze(nv, niveaus, p.niveau, (id) => { const voor = this.mee().length; p.niveau = id; opnieuw((voor > 2) === (this.mee().length > 2)); });
      maakKeuze(vk, volken, p.volk, (id) => { p.volk = id; this.bewaar(); }); maakKeuze(tm, teams, p.team, (id) => { p.team = id; this.bewaar(); }); tm.classList.add('team'); for (const b of [kl, vk, tm]) b.classList.toggle('weg', !!weg); r.append(kl, nv, vk, tm); return r;
    }));
    const lijst = (o) => Object.entries(o).map(([id, t]) => ({ id, naam: t.naam, uitleg: t.uitleg })), min = this.mee().length > 2 ? BALANS.kaarttypes[I.soort].minimum4 || 0 : 0;
    const opties = [['Kaart', 'soort', lijst(BALANS.kaarttypes)], ['Grootte', 'grootte', BALANS.kaartgroottes.filter((g) => g.tegels >= min), this.grootte().id], ['Begin in', 'tijdperk', BALANS.tijdperken.map((t, id) => ({ id, naam: t.naam }))], ['Voorraad', 'voorraad', BALANS.voorraden], ['Zicht', 'verkend', [{ id: 'nee', naam: 'Onbekend', uitleg: 'Je ontdekt de kaart zelf' }, { id: 'ja', naam: 'Verkend', uitleg: 'Je kent het land al, maar ziet geen vijanden' }]], ['Bondgenoten', 'teams', [{ id: 'vrij', naam: 'Vrij', uitleg: 'Tijdens het spel mag iedereen vrede sluiten, een bond aangaan of de oorlog verklaren' }, { id: 'vast', naam: 'Vast', uitleg: 'De teams van hierboven blijven zo tot het einde' }]]];
    $('spelopties').replaceChildren(...opties.map(([naam, k, l, nu]) => { const r = el('div', 'optie'), b = el('button'); b.type = 'button'; b.id = 'optie-' + k; b.setAttribute('aria-label', naam); r.append(el('span', '', naam), b); maakKeuze(b, l, nu ?? I[k], (id) => { I[k] = id; this.bewaar(); if (k === 'soort') this.teken(); if (k === 'grootte' || k === 'soort') this.voorbeeld(); }); return r; }));
  }
  voorbeeld(zelfde = false) { // tekent de kaart waarop je echt gaat spelen
    clearTimeout(this.t); const c = $('voorbeeld'); if (!zelfde) c.style.opacity = 0.35; this.t = setTimeout(() => {
      const mee = this.mee(); if (!zelfde || !this.kaart) { this.kaart = maakKaart({ kiem: this.kiem, tegels: this.grootte().tegels, soort: this.inst.soort, plekken: mee.length > 2 ? 4 : 2 }); this.beeld = kaartBeeld(this.kaart); } const N = this.kaart.N, S = c.width = c.height = 300, x = c.getContext('2d');
      x.save(); x.setTransform(S / 2 / N, S / 2 / N, -S / 2 / N, S / 2 / N, S / 2, 0); x.imageSmoothingEnabled = true; x.drawImage(this.beeld, 0, 0); x.restore();
      this.kaart.starts.forEach((s, i) => { if (!mee[i]) return; const px = (s.x - s.z) / N * S / 2 + S / 2, py = (s.x + s.z) / N * S / 2; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fillStyle = VERF[mee[i].kleur].css[0]; x.fill(); x.lineWidth = 3.5; x.strokeStyle = '#1a120b'; x.stroke(); x.fillStyle = '#fff'; x.font = '700 17px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeText(i + 1, px, py + 1); x.fillText(i + 1, px, py + 1); }); c.style.opacity = 1;
    }, 30);
  }
}

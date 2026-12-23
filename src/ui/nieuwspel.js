// Het scherm voor een nieuw spel: spelers onder elkaar, de spelregels ernaast en een voorbeeld van de echte kaart.
import { BALANS } from '../balans.js';
import { VERF } from '../gl/levend.js';
import { maakKaart } from '../sim/kaart.js';
import { kaartBeeld } from './minikaart.js';
import { maakKeuze } from './keuzelijst.js';
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, $ = (id) => document.getElementById(id);
const nieuweKiem = () => (Math.random() * 1e9) | 0;

export class NieuwSpel {
  constructor(inst, bewaar) { this.inst = inst; this.bewaar = bewaar; this.kiem = nieuweKiem(); $('andereKaart').onclick = () => { this.kiem = nieuweKiem(); this.voorbeeld(); }; }
  zet(k, v) { this.inst[k] = v; this.bewaar(); }
  open() { this.kiem = nieuweKiem(); this.teken(); this.voorbeeld(); }
  teken() {
    const I = this.inst, kleuren = VERF.map((v, id) => ({ id, naam: v.naam, kleur: v.css[0] })), rij = (naam, ...k) => { const r = el('div', 'speler'); r.append(...k.slice(0, 1), el('b', '', naam), ...k.slice(1)); return r; };
    const kl = el('button'), kv = el('button'), nv = el('button'); for (const b of [kl, kv, nv]) b.type = 'button'; kl.setAttribute('aria-label', 'Jouw kleur'); kv.setAttribute('aria-label', 'Kleur van de computer'); nv.setAttribute('aria-label', 'Niveau van de computer');
    if (I.kleur2 === I.kleur || I.kleur2 === undefined) I.kleur2 = I.kleur === 1 ? 0 : 1;
    maakKeuze(kl, kleuren, I.kleur, (id) => { if (id === I.kleur2) I.kleur2 = I.kleur; this.zet('kleur', id); this.teken(); this.voorbeeld(true); }); maakKeuze(kv, kleuren, I.kleur2, (id) => { if (id === I.kleur) I.kleur = I.kleur2; this.zet('kleur2', id); this.teken(); this.voorbeeld(true); });
    maakKeuze(nv, [{ id: 'geen', naam: 'Geen', uitleg: 'Alleen bouwen, zonder vijand' }, ...Object.entries(BALANS.niveaus).map(([id, n]) => ({ id, naam: n.naam, uitleg: n.uitleg }))], I.tegen, (id) => { this.zet('tegen', id); this.teken(); this.voorbeeld(true); });
    $('spelerslijst').replaceChildren(rij('Jij', kl), rij('Computer', kv, nv)); kv.hidden = I.tegen === 'geen';
    const opties = [['Grootte', 'grootte', BALANS.kaartgroottes], ['Begin in', 'tijdperk', BALANS.tijdperken.map((t, id) => ({ id, naam: t.naam }))], ['Voorraad', 'voorraad', BALANS.voorraden], ['Kaart', 'verkend', [{ id: 'nee', naam: 'Onbekend' }, { id: 'ja', naam: 'Verkend' }]]];
    $('spelopties').replaceChildren(...opties.map(([naam, k, l]) => { const r = el('div', 'optie'), b = el('button'); b.type = 'button'; b.id = 'optie-' + k; b.setAttribute('aria-label', naam); r.append(el('span', '', naam), b); maakKeuze(b, l, I[k], (id) => { this.zet(k, id); if (k === 'grootte') this.voorbeeld(); }); return r; }));
  }
  voorbeeld(zelfde = false) { // tekent de kaart waarop je echt gaat spelen
    clearTimeout(this.t); const c = $('voorbeeld'); if (!zelfde) c.style.opacity = 0.35; this.t = setTimeout(() => {
      const g = BALANS.kaartgroottes.find((q) => q.id === this.inst.grootte) || BALANS.kaartgroottes[0]; if (!zelfde || !this.kaart) { this.kaart = maakKaart({ kiem: this.kiem, tegels: g.tegels }); this.beeld = kaartBeeld(this.kaart); } const N = this.kaart.N, S = c.width = c.height = 300, x = c.getContext('2d');
      x.save(); x.setTransform(S / 2 / N, S / 2 / N, -S / 2 / N, S / 2 / N, S / 2, 0); x.imageSmoothingEnabled = true; x.drawImage(this.beeld, 0, 0); x.restore();
      this.kaart.starts.forEach((s, i) => { if (i && this.inst.tegen === 'geen') return; const px = (s.x - s.z) / N * S / 2 + S / 2, py = (s.x + s.z) / N * S / 2; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fillStyle = VERF[i ? this.inst.kleur2 : this.inst.kleur].css[0]; x.fill(); x.lineWidth = 3.5; x.strokeStyle = '#1a120b'; x.stroke(); x.fillStyle = '#fff'; x.font = '700 17px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeText(i + 1, px, py + 1); x.fillText(i + 1, px, py + 1); }); c.style.opacity = 1;
    }, 30);
  }
}

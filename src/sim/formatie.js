// Formaties: wie staat waar als een groep samen optrekt. Hoort bij Spel (zie spel.js).
import { BALANS } from '../balans.js';
import { tegelVan } from './kaart.js';

const ROL = { zwaard: 0, speer: 0, ruiter: 1, schutter: 2, beleg: 3, burger: 4, schip: 0 };
const groep = (e) => BALANS.eenheden[e.soort].groep, maat = (e) => BALANS.tussenruimte[groep(e)] || BALANS.tussenruimte.anders;
const midden = (l, x, z) => [l.reduce((a, e) => a + x(e), 0) / l.length, l.reduce((a, e) => a + z(e), 0) / l.length];

export const formatie = {
  vormVan(wie) { const l = wie.find((e) => BALANS.eenheden[e.soort].leger); return l ? l.formatie || this.spelers[l.speler].formatie || 'los' : 'los'; },

  // Plekken ten opzichte van het midden: u is opzij, v is naar voren. Per rol een eigen lijst.
  formatiePlekken(wie, vorm) {
    const F = BALANS.formaties[vorm], n = wie.length, B = Math.max(vorm === 'linie' ? Math.min(n, 3) : 1, Math.ceil(Math.sqrt(n * F.breed))), rollen = [[], [], [], [], []]; for (const e of wie) rollen[ROL[groep(e)]].push(e); const uit = [];
    if (vorm === 'blok') { // voetvolk buitenom, daarna ruiters, en de rest in het midden
      const s = Math.max(...wie.map(maat)), p = []; for (let i = 0; i < n; i++) { const r = Math.floor(i / B), rij = Math.min(B, n - r * B); p.push([((i % B) - (rij - 1) / 2) * s, ((Math.ceil(n / B) - 1) / 2 - r) * s]); }
      p.sort((a, b) => Math.max(Math.abs(b[0]), Math.abs(b[1])) - Math.max(Math.abs(a[0]), Math.abs(a[1])) || b[1] - a[1]); let k = 0; for (const l of rollen) { uit.push({ l, p: p.slice(k, k + l.length) }); k += l.length; } return uit;
    }
    let v = 0; for (const l of rollen) { const p = []; for (let i = 0, r = 0; i < l.length; i += B, r++) { const rij = Math.min(B, l.length - i), s = maat(l[0]) * F.ruimte; v -= s / 2; for (let q = 0; q < rij; q++) p.push([(q - (rij - 1) / 2 + (vorm === 'verspreid' && r % 2 ? 0.5 : 0)) * s, v]); v -= s / 2; } uit.push({ l, p }); }
    for (const o of uit) for (const p of o.p) p[1] -= v / 2; return uit;
  },

  inFormatie(wie, x, z, vorm, hoek, stuur) {
    let begin = tegelVan(this.kaart, x, z); if (begin < 0 || !this.vrij(begin)) { begin = this.dichtsteVrij(x, z, 40); if (begin < 0) return; x = begin % this.N + 0.5; z = ((begin / this.N) | 0) + 0.5; }
    const [mx, mz] = midden(wie, (e) => e.x, (e) => e.z); if (hoek === undefined) hoek = Math.hypot(x - mx, z - mz) > 1.5 ? Math.atan2(x - mx, z - mz) : this.kijkrichting(wie);
    const s = Math.sin(hoek), c = Math.cos(hoek), gebied = this.gebiedVan(begin), tempo = Math.min(...wie.map((e) => this.eig(e).snelheid)), bezet = new Set(), over = [];
    for (const { l, p } of this.formatiePlekken(wie, vorm)) {
      const rest = [...l]; for (const [u, v] of p) { // wie nu al ongeveer op die plek in de groep loopt, krijgt hem
        const dx = u * c + v * s, dz = -u * s + v * c; let b = 0, bd = 1e9; rest.forEach((e, k) => { const d = Math.hypot(e.x - mx - dx, e.z - mz - dz); if (d < bd) { bd = d; b = k; } });
        const e = rest.splice(b, 1)[0], t = tegelVan(this.kaart, x + dx, z + dz); if (t >= 0 && this.vrij(t) && this.gebiedVan(t) === gebied) { bezet.add(t); stuur(e, x + dx, z + dz, { richt: hoek, tempo }); } else over.push(e);
      }
    }
    // Geen plek door water, bos of gebouwen: dan ernaast op de dichtstbijzijnde vrije tegels.
    const N = this.N, rij = [begin], gezien = new Set(rij); for (let q = 0; q < rij.length && over.length; q++) { const t = rij[q], i = t % N, j = (t / N) | 0; if (!bezet.has(t)) stuur(over.shift(), i + 0.5, j + 0.5, { richt: hoek, tempo }); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const ni = i + a, nj = j + b, m = nj * N + ni; if (ni >= 0 && nj >= 0 && ni < N && nj < N && !gezien.has(m) && this.vrij(m)) { gezien.add(m); rij.push(m); } } }
  },
  kijkrichting(wie) { return Math.atan2(wie.reduce((a, e) => a + Math.sin(e.kijk), 0), wie.reduce((a, e) => a + Math.cos(e.kijk), 0)); },

  // Een andere formatie kiezen werkt meteen: wie stilstaat stelt zich op, wie onderweg is verlegt zijn eindplek.
  zetFormatie(wie, vorm, s) {
    if (!BALANS.formaties[vorm]) return; this.spelers[s].formatie = vorm; const L = wie.filter((e) => BALANS.eenheden[e.soort].leger); for (const e of L) e.formatie = vorm;
    const stil = L.filter((e) => !e.taak && !e.rij?.length && !e.ronde); if (stil.length > 1 && vorm !== 'los') this.loopGroep(stil, ...midden(stil, (e) => e.x, (e) => e.z), 'loop', { vorm, hoek: this.kijkrichting(stil) });
    for (const soort of ['loop', 'opruk']) { const l = L.filter((e) => e.taak?.soort === soort && !e.rij?.length && !e.ronde && !stil.includes(e)); if (l.length > 1) { const [x, z] = midden(l, (e) => e.taak.x, (e) => e.taak.z); this.loopGroep(l, x, z, soort, { vorm }); } }
  },
};

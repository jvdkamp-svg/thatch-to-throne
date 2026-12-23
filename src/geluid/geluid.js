// Speelt alle geluid af: effecten op hun plek in het beeld, omgevingsgeluid en muziek die meegaat met tijdperk en strijd.
import { SR } from './golf.js';
import { maakEffect, VARIANTEN } from './effecten.js';
import { STUKKEN, TIJDPERKSTUK, INSTRUMENT, SLAGGAIN, speelDeel, maakNoot, basisnoot, hz } from './muziek.js';
import { GROND } from '../sim/kaart.js';
import { BALANS } from '../balans.js';

const WERKCODE = '__WERKER__';
const STERK = { knop: 0.3, bevel: 0.32, kiesvolk: 0.34, kiesleger: 0.45, aanval: 0.5, fout: 0.45, hak: 0.42, mijn: 0.34, bouw: 0.36, zaai: 0.2, pluk: 0.24, slacht: 0.35, lever: 0.3, hoef: 0.3, vogel: 0.11, koekoek: 0.13, schaap: 0.3, kip: 0.18, eend: 0.22, hert: 0.35, paard: 0.3, zwaard: 0.38, klap: 0.5, schild: 0.42, boog: 0.4, pijlraak: 0.42, kruisboog: 0.42, val: 0.5, poort: 0.35, tijdperk: 0.75, alarm: 0.6, klaar: 0.5, geleerd: 0.45, getraind: 0.35, getraindleger: 0.4, klok: 0.55, aambeeld: 0.35, plons: 0.24, golf: 0.2, vlam: 0.5, schip: 0.45, munt: 0.34 };
const STIL = { knop: 0.03, hak: 0.05, bouw: 0.05, zwaard: 0.07, klap: 0.06, schild: 0.07, boog: 0.06, pijlraak: 0.05, hoef: 0.16, alarm: 8, getraind: 0.4, getraindleger: 0.6, klaar: 0.5, val: 0.1, plons: 0.2, golf: 0.7, vlam: 0.35 };
const KIES = { smederij: 'aambeeld', kathedraal: 'klok', stal: 'paard', hof: 'poort', huis: 'poort', burcht: 'poort', poort: 'poort', stadspoort: 'poort', kazerne: 'kiesleger', schietbaan: 'boog', houtloods: 'hak', mijnhut: 'mijn', werkplaats: 'bouw', molen: 'lever', akker: 'zaai', haven: 'schip', markt: 'munt' };
const METAAL = new Set(['zwaardvechter', 'keurling', 'ridder']), SCHUTTER = new Set(['boogschutter', 'kruisboogschutter']);

export class Geluid {
  constructor(sterkte) { this.sterkte = sterkte; this.buf = new Map(); this.laatst = {}; this.actief = 0; this.oor = { x: 0, z: 0, a: 23 }; this.strijd = 0; this.stukNu = null; this.wil = null; this.lussen = {}; this.omgT = 0; this.beestT = 3; this.verslag = []; }

  // Een browser laat pas geluid toe na een aanraking; dan begint alles.
  begin() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume?.().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* niet overal */ }
    const c = this.ctx = new AC({ latencyHint: 'interactive' }); this.uit = c.createDynamicsCompressor(); Object.assign(this.uit.threshold, { value: -14 }); this.uit.ratio.value = 5; this.uit.attack.value = 0.004; this.uit.release.value = 0.2; this.uit.connect(c.destination);
    const bus = () => { const g = c.createGain(); g.connect(this.uit); return g; }; this.fx = bus(); this.omg = bus(); this.mz = bus(); this.galm = this.maakGalm(); this.zetSterkte(this.sterkte);
    try { this.werker = new Worker(URL.createObjectURL(new Blob([WERKCODE], { type: 'text/javascript' }))); this.werker.onmessage = (e) => this.klaar(e.data.sl, e.data.x); this.werker.onerror = () => { this.werker = null; for (const [sl, b] of this.buf) if (b.vraag) this.reken(sl, b.vraag); }; } catch { this.werker = null; }
    c.resume?.(); for (const n of ['knop', 'bevel', 'kiesvolk', 'fout']) this.haal(n); this.klok = setInterval(() => this.plan(), 110);
  }
  maakGalm() { // zaal: uitstervende ruis, links en rechts verschillend
    const c = this.ctx, n = c.createConvolver(), L = Math.round(c.sampleRate * 1.7), b = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < L; i++) { const t = i / L; l += (Math.random() * 2 - 1 - l) * (0.7 - 0.5 * t); d[i] = l * (1 - t) ** 3.2; } } n.buffer = b; const g = c.createGain(); g.gain.value = 0.55; n.connect(g); g.connect(this.uit); return n;
  }
  zetSterkte(s) { this.sterkte = s; if (!this.ctx) return; const t = this.ctx.currentTime; this.fx.gain.setTargetAtTime(s.effect ** 1.5 * 1.25, t, 0.05); this.omg.gain.setTargetAtTime(s.effect ** 1.5 * (this.dof ? 0.3 : 1), t, 0.3); this.mz.gain.setTargetAtTime(s.muziek ** 1.5 * 1.7, t, 0.05); }
  rust(aan) { if (!this.ctx) return; if (aan) this.ctx.suspend?.().catch(() => {}); else this.ctx.resume?.().catch(() => {}); }
  demp(aan) { if (this.dof !== aan) { this.dof = aan; this.zetSterkte(this.sterkte); } }

  // ---------- Klanken uitrekenen ----------
  haal(naam, n = 0, soort = 'effect') {
    const sl = soort + naam + n, b = this.buf.get(sl); if (b) return b.duration ? b : null; const vraag = { sl, soort, naam, n }; this.buf.set(sl, { vraag }); if (this.werker) this.werker.postMessage(vraag); else setTimeout(() => this.reken(sl, vraag), 5); return null;
  }
  reken(sl, v) { this.klaar(sl, v.soort === 'noot' ? maakNoot(v.naam, v.n) : maakEffect(v.naam, v.n)); }
  klaar(sl, x) { const b = this.ctx.createBuffer(1, x.length, SR); b.copyToChannel ? b.copyToChannel(x, 0) : b.getChannelData(0).set(x); this.buf.set(sl, b); }

  // ---------- Effecten ----------
  // Zonder plek klinkt het gewoon; met plek hangt het af van waar je kijkt en hoe ver je bent uitgezoomd.
  speel(naam, { x, z, v = 1, snel = 1 } = {}) {
    const c = this.ctx; this.verslag.push(naam); if (this.verslag.length > 60) this.verslag.shift(); if (!c || c.state !== 'running' || !this.sterkte.effect) return; const t = c.currentTime; let g = v * (STERK[naam] ?? 0.6), pan = 0;
    if (x !== undefined) { const o = this.oor, dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) / (o.a * 0.55); g *= 1 / (1 + d * d * 1.6) * Math.min(1.25, 26 / o.a) ** 0.8; if (d > 2.6 || g < 0.012) return; pan = Math.max(-0.75, Math.min(0.75, (dx - dz) * 0.707 / (o.a * 0.5))); }
    if (t - (this.laatst[naam] ?? -99) < (STIL[naam] ?? 0.04) || (this.actief > 22 && g < 0.4)) return; const b = this.haal(naam, Math.random() * (VARIANTEN[naam] || 1) | 0); if (!b) return; this.laatst[naam] = t;
    const s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.playbackRate.value = snel * (0.95 + Math.random() * 0.1 * (naam === 'tijdperk' || naam === 'alarm' || naam.startsWith('kies') ? 0.1 : 1)); k.gain.value = g; s.connect(k); let l = k; if (pan && c.createStereoPanner) { l = c.createStereoPanner(); l.pan.value = pan; k.connect(l); } l.connect(this.fx); if (['tijdperk', 'alarm', 'klok', 'geleerd', 'klaar', 'kanon', 'getraindleger'].includes(naam)) l.connect(this.galm); this.actief++; s.onended = () => { this.actief--; l.disconnect(); }; s.start();
  }
  kies(o) { if (o.maat !== undefined) this.speel(o.bouw < 1 ? 'bouw' : KIES[o.soort] || 'knop'); else this.speel(BALANS.eenheden[o.soort].vaart ? 'schip' : BALANS.eenheden[o.soort].groep === 'ruiter' ? 'paard' : BALANS.eenheden[o.soort].leger ? 'kiesleger' : 'kiesvolk'); }

  gebeurtenis(v, spel) {
    const ziet = (x, z) => spel.ziet(0, x, z) === 2, op = (n, o, vv = 1) => { if (ziet(o.x, o.z)) this.speel(n, { x: o.x, z: o.z, v: vv }); };
    if (v.soort === 'raak') { const d = v.d, van = v.van; if (d.speler === 0 || v.speler === 0) this.strijd = Math.min(12, this.strijd + 1); if (v.schot) return; if (v.pijl) op('pijlraak', d); else if (van === 'stormram') op('ram', d); else if (van === 'knuppelaar' || van === 'dorpeling') op(d.maat ? 'hak' : 'klap', d); else op(d.maat ? 'schild' : METAAL.has(d.soort) || METAAL.has(van) ? (Math.random() < 0.75 ? 'zwaard' : 'schild') : Math.random() < 0.5 ? 'schild' : 'klap', d); }
    else if (v.soort === 'schiet') op(v.van.soort === 'kruisboogschutter' ? 'kruisboog' : 'boog', v.van, SCHUTTER.has(v.van.soort) ? 1 : 0.8);
    else if (v.soort === 'schot') op(v.p.V.schot === 'kogel' ? 'kanon' : 'blijde', v.van, 1.2);
    else if (v.soort === 'inslag') op('inslag', v);
    else if (v.soort === 'instap' || v.soort === 'uitstap') op('lever', v.s, 0.7);
    else if (v.soort === 'relatie' && (v.a === 0 || v.b === 0)) this.speel(v.r === 'vijand' ? 'alarm' : 'klaar');
    else if (v.soort === 'ruil' && v.speler === 0) this.speel('munt');
    else if (v.soort === 'geschenk' && (v.aan === 0 || v.van === 0)) this.speel('lever');
    else if (v.soort === 'dood') { if (BALANS.eenheden[v.e.soort].vaart) return op('plons', v.e, 2.4); op('val', v.e); if (BALANS.eenheden[v.e.soort].groep === 'ruiter') op('paard', v.e); }
    else if (v.soort === 'weg') { if (v.ingestort) op(v.g.maat === 1 ? 'inslag' : 'instort', v.g, v.g.maat > 2 ? 1.2 : 0.9); }
    else if (v.soort === 'boomOm') { const b = spel.kaart.bomen[v.boom]; op('boomval', b); }
    else if (v.soort === 'lever' && v.e.speler === 0) op('lever', v.e);
    else if (v.soort === 'klaar' && v.g.speler === 0) { if (v.g.maat === 1 && v.g.soort !== 'poort') op('bouw', v.g); else if (v.g.soort === 'kathedraal') this.speel('klok'); else this.speel('klaar', { v: 0.9 }); }
    else if (v.soort === 'getraind' && v.e.speler === 0) this.speel(BALANS.eenheden[v.e.soort].leger ? 'getraindleger' : 'getraind');
    else if (v.soort === 'geleerd' && v.speler === 0) this.speel('geleerd'); else if (v.soort === 'tijdperk' && v.speler === 0) this.speel('tijdperk');
  }

  // ---------- Omgeving ----------
  lus(naam, g) {
    let l = this.lussen[naam]; if (!l) { if (g < 0.01) return; const b = this.haal(naam); if (!b) return; const s = this.ctx.createBufferSource(), k = this.ctx.createGain(); s.buffer = b; s.loop = true; k.gain.value = 0; s.connect(k); k.connect(this.omg); s.start(0, Math.random() * b.duration); l = this.lussen[naam] = { k, g: 0 }; }
    if (Math.abs(l.g - g) > 0.004) { l.g = g; l.k.gain.setTargetAtTime(g, this.ctx.currentTime, 0.5); }
  }
  omgeving(dt, spel, levend) {
    this.beestT -= dt; if ((this.omgT -= dt) <= 0) { // wat is er in de buurt?
      this.omgT = 0.4; const K = spel.kaart, N = K.N, o = this.oor, R = Math.min(16, o.a * 0.5); let w = 0, n = 0, bos = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const p = Math.floor(o.x + i / 4 * R), q = Math.floor(o.z + j / 4 * R); if (p < 0 || q < 0 || p >= N || q >= N) continue; n++; const t = q * N + p; if (K.grond[t] === GROND.DIEP || K.grond[t] === GROND.ONDIEP) w++; if (K.boomOp[t] >= 0) bos++; }
      let vuur = 0; for (const g of spel.gebouwen.values()) if (g.bouw >= 1 && g.leven < spel.eig(g).leven * 0.62 && Math.hypot(g.x - o.x, g.z - o.z) < R && spel.ziet(0, g.x, g.z) === 2) vuur++; this.bos = bos / Math.max(1, n); this.nat = w / Math.max(1, n); const ver = Math.min(1, o.a / 45); this.lus('wind', 0.07 + 0.13 * ver); this.lus('water', Math.min(0.24, this.nat * 0.7) * (1.15 - ver * 0.6)); this.lus('vuur', Math.min(0.4, vuur * 0.2) * (1.2 - ver * 0.7));
    }
    if (this.beestT <= 0) { this.beestT = 1.4 + Math.random() * 3.6; const o = this.oor, r = Math.random(), bij = () => ({ x: o.x + (Math.random() - 0.5) * o.a * 0.8, z: o.z + (Math.random() - 0.5) * o.a * 0.8 }), dier = (s) => { const l = [...spel.bronnen.values()].filter((b) => b.soort === s && b.levend && Math.hypot(b.x - o.x, b.z - o.z) < o.a * 0.5 && spel.ziet(0, b.x, b.z)); return l.length ? l[Math.random() * l.length | 0] : null; };
      if (this.strijd > 3) return; if (r < 0.2) { const s = dier('schaap'); if (s) return this.speel('schaap', s); } else if (r < 0.26) { const s = dier('hert'); if (s) return this.speel('hert', s); } else if (r < 0.42) { const k = levend.kipBij?.(o.x, o.z, o.a * 0.4); if (k) return this.speel('kip', k); } else if (r < 0.5 && this.nat > 0.06) return this.speel('eend', bij()); if (this.bos > 0.03) { if (this.bos > 0.2 && Math.random() < 0.05) { const p = bij(); this.speel('koekoek', p); setTimeout(() => this.speel('koekoek', p), 1150); } else this.speel('vogel', { ...bij(), v: 0.5 + Math.random() * 0.5 }); } }
  }

  // Per beeld: waar kijkt de speler, en welke muziek hoort daarbij?
  stap(dt, { toestand, cam, spel, levend, stil }) {
    if (!this.ctx) return; this.demp(toestand !== 'spel' || stil); if (toestand === 'spel') { this.oor.x = cam.x; this.oor.z = cam.z; this.oor.a = cam.afstand; if (!stil) { this.strijd = Math.max(0, this.strijd - dt * 0.55); this.omgeving(dt, spel, levend); if (this.strijd > 6) this.vechtT = 11; else this.vechtT = Math.max(0, (this.vechtT || 0) - dt); } } else { for (const n of Object.keys(this.lussen)) this.lus(n, 0); this.strijd = this.vechtT = 0; }
    this.kiesStuk(this.slotstuk || (toestand !== 'spel' ? 'titel' : this.vechtT > 0 && !spel.uitslag ? 'gevecht' : TIJDPERKSTUK[spel.spelers[0].tijdperk]));
  }

  // ---------- Muziek ----------
  slot(gewonnen) { this.slotstuk = gewonnen ? 'winst' : 'verlies'; }
  kiesStuk(naam) {
    if (this.wil === naam) return; const c = this.ctx, t = c.currentTime; if (this.stukNu) { const g = this.stukNu.g; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, naam === 'gevecht' ? 0.35 : 0.9); const oud = this.stukNu; setTimeout(() => oud.g.disconnect(), 6000); }
    this.wil = naam; const g = c.createGain(); g.gain.value = naam === 'gevecht' ? 0.62 : 1; g.connect(this.mz); const w = c.createGain(); w.gain.value = 0.42; g.connect(w); w.connect(this.galm2 ??= this.muziekGalm()); this.stukNu = { naam, g, deel: this.vorig === naam ? 1 : 0, t: t + (naam === 'gevecht' || STUKKEN[naam].eenmaal ? 0.25 : this.vorig ? 2.2 : 0.5), noten: [], n: 0, einde: false }; this.vorig = naam;
    for (let d = 0; d < STUKKEN[naam].delen.length; d++) for (const q of speelDeel(naam, d, Math.random).noten) this.noot(q); // alvast laten uitrekenen
  }
  muziekGalm() { const g = this.ctx.createGain(); g.connect(this.galm); const v = () => { g.gain.value = Math.min(1, this.sterkte.muziek ** 1.5 * 1.7); }; v(); this.galmBij = v; return g; }
  noot(q) { return INSTRUMENT[q.i] ? this.haal(q.i, basisnoot(q.i, q.m), 'noot') : this.haal(q.i, 0, 'noot'); }
  plan() { // elke tiende seconde de noten voor het komende stukje klaarzetten
    const c = this.ctx, S = this.stukNu; if (!S || c.state !== 'running') return; const nu = c.currentTime; this.galmBij?.();
    if (S.n >= S.noten.length) {
      if (S.einde) { this.slotstuk = null; return; } if (nu < S.t - 1.2) return; const X = STUKKEN[S.naam], D = speelDeel(S.naam, S.deel, Math.random); if (D.noten.some((q) => !this.noot(q))) { S.t = Math.max(S.t, nu + 0.3); return; }
      const t0 = Math.max(S.t, nu + 0.08); S.noten = D.noten.map((q) => ({ ...q, t: t0 + q.t })); S.n = 0; S.t = t0 + D.lang; S.deel++; if (S.deel % X.delen.length === 0) { if (X.eenmaal) S.einde = true; else S.t += S.naam === 'gevecht' ? 0 : 9 + Math.random() * 14; } // even stilte na elk stuk
    }
    while (S.n < S.noten.length && S.noten[S.n].t < nu + 0.45) this.speelNoot(S.noten[S.n++], S.g);
  }
  speelNoot(q, naar) {
    const c = this.ctx, I = INSTRUMENT[q.i], b = this.noot(q), t = Math.max(q.t, c.currentTime + 0.005); if (!b) return; const s = c.createBufferSource(), g = c.createGain(), v = (I ? I.gain : SLAGGAIN[q.i]) * q.v; s.buffer = b; if (I) s.playbackRate.value = hz(q.m) / hz(basisnoot(q.i, q.m)); g.gain.setValueAtTime(v, t);
    s.connect(g); let u = g; if (c.createStereoPanner) { u = c.createStereoPanner(); u.pan.value = I ? I.plek : 0.08; g.connect(u); } u.connect(naar); s.start(t); if (I) { g.gain.setValueAtTime(v, t + q.l); g.gain.setTargetAtTime(0, t + q.l, I.los / 3); s.stop(t + q.l + I.los * 1.6); } s.onended = () => u.disconnect();
  }
}

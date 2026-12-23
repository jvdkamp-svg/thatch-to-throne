// Tekent alles wat beweegt of verandert: mensen, dieren, gebouwen, bronnen, rook en selectieringen.
import { programma } from './gl.js';
import * as S from './schaders.js';
import { figuurModellen, mensHouding, schaapHouding, wiekHouding, pijlHouding, paardHouding, paardOp, belegHouding, kipHouding, vogelHouding, HERTMAAT, BOTTEN, FVELD } from './figuren.js';
import { gebouwModellen, gebouwModel, BEDRIJF } from './gebouwen.js';
import { dingModel, DINGEN } from './dingen.js';
import { schipModel, SCHEPEN, school } from './scheepswerf.js';
import { MARKT } from './markt.js';
import { VELDEN } from './modellen.js';
import { hoogteOpKaart, GROND } from '../sim/kaart.js';
import { BALANS } from '../balans.js';
import { M4, V3 } from './wiskunde.js';

const RIJEN = 1024;
// De zes wapenkleuren: kl voor de 3D-wereld, css voor knoppen en minikaart (vlak, licht, donker).
export const VERF = [
  { naam: 'Blauw', kl: [0.075, 0.16, 0.47], css: ['#5f8cf0', '#c3d3ff', '#0c1a40'] }, { naam: 'Rood', kl: [0.5, 0.05, 0.04], css: ['#f0503c', '#ffb9ac', '#400d08'] },
  { naam: 'Groen', kl: [0.05, 0.3, 0.09], css: ['#35b04f', '#b9f0bf', '#06280f'] }, { naam: 'Geel', kl: [0.78, 0.46, 0.03], css: ['#f0b429', '#ffe7a3', '#3d2a04'] },
  { naam: 'Paars', kl: [0.26, 0.06, 0.4], css: ['#a565e0', '#e3c7fb', '#26093a'] }, { naam: 'Wit', kl: [0.72, 0.7, 0.64], css: ['#e8e3d6', '#ffffff', '#38342a'] },
];
export const KLEUREN = VERF.map((v) => v.kl);
export function zetKleuren(spelers) { spelers.forEach((s, i) => { KLEUREN[i] = (VERF[s.kleur] || VERF[i]).kl; }); }
const WIT = [1, 1, 1];
// Per soldaat: wapenmodel, houding bij de aanval, en hoe hij het draagt.
// Waar het dak brandt: midden, hoogte en spreiding langs de nok.
// Schepen: maat ten opzichte van het model, diepgang en waar de bemanning staat [wie, x, y, z, kijkrichting].
const SM = { vissersboot: 1, veerschip: 1.12, kogge: 1.12, brander: 1.08, kanonkogge: 1.12 }, WATER = -0.07;
const DEKVOLK = { vissersboot: [['man', 0, 0.06, -0.36, 1.2]], veerschip: [['man', 0, 0.12, -0.92, 0]], kogge: [['boogschutter', 0.16, 0.98, -0.88, 0], ['boogschutter', 0, 0.94, 0.92, 0], ['boogschutter', -0.2, 0.26, 0.42, 0]], brander: [['man', 0, 0.12, 0.02, 0]], kanonkogge: [['man', 0.12, 1.24, -1.1, 0], ['man', 0.1, 1.14, 1.12, 0]] };
void MARKT;
const BRAND = { markt: [-0.35, 1.7, -0.8, 0.7, 0.15], haven: [-0.5, 1.6, -0.8, 0.6, 0.15], hof: [-0.2, 1.8, -0.05, 1.1, 0.2], huis: [0, 1.15, -0.05, 0.5, 0.15], houtloods: [-0.2, 1.0, -0.35, 0.5, 0.25], molen: [0, 2.0, 0, 0.15, 0.4], mijnhut: [-0.3, 1.05, -0.38, 0.45, 0.12], stal: [-0.1, 1.45, -0.8, 1.0, 0.15], smederij: [-0.1, 1.25, -0.2, 0.2, 0.4], werkplaats: [-0.4, 1.9, -0.5, 0.7, 0.2], burcht: [-0.25, 2.9, -0.3, 0.6, 0.5], kathedraal: [0, 2.7, -0.3, 0.2, 1.1], kazerne: [-0.15, 1.42, -0.78, 1.0, 0.15], schietbaan: [-0.9, 1.3, -0.1, 0.15, 1.0], toren: [0, 2.9, 0.1, 0.4, 0.4], akker: [0, 0.2, 0, 1, 1] };
export const WAPEN = { knuppelaar: ['tuig-knuppel', 'slag', 'knuppel'], speerdrager: ['tuig-speer', 'steek', 'speer'], boogschutter: ['tuig-boog', 'schiet', 'boog'], dorpeling: ['tuig-hak', 'slag', null],
  zwaardvechter: ['tuig-zwaard', 'slag', 'knuppel'], keurling: ['tuig-grootzwaard', 'slag', 'knuppel'], piekenier: ['tuig-piek', 'steek', 'speer'], kruisboogschutter: ['tuig-kruisboog', 'kruis', 'knuppel'], ruiter: ['tuig-speer', 'steek', 'speer', 'paard'], ridder: ['tuig-lans', 'steek', 'speer', 'strijdros'] };
const METAAL = new Set(['zwaardvechter', 'keurling', 'ridder', 'piekenier']);
const BELEG = { stormram: { r: 0.3, ploeg: [[-0.55, -1.0], [0.55, -1.0]] }, blijde: { r: 0.34, ploeg: [[-0.62, -0.75], [0.62, -0.2]] }, bombarde: { r: 0.48, ploeg: [[-0.5, -0.45], [0.48, -0.7]] } }, ZADEL = 0.5;
const RICHTING = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

// Lijst met exemplaren die elk beeld opnieuw gevuld wordt.
class Rij {
  constructor(gl, vao, buf, n, veld) { Object.assign(this, { gl, vao, buf, n, veld, data: new Float32Array(veld * 16), aantal: 0, cap: 0 }); }
  leeg() { this.aantal = 0; }
  zet(...v) { const o = this.aantal++ * this.veld; if (o + this.veld > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; } this.data.set(v, o); }
  stuur() { if (!this.aantal) return; const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); if (this.cap < this.data.length) { gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); this.cap = this.data.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.aantal * this.veld); }
  teken() { if (this.aantal) { this.gl.bindVertexArray(this.vao); this.gl.drawElementsInstanced(this.gl.TRIANGLES, this.n, this.gl.UNSIGNED_SHORT, 0, this.aantal); } }
}

function kader(p, v) { const a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < p.length; i += v) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[i + k]); b[k] = Math.max(b[k], p[i + k]); } return { m: a.map((q, k) => (Math.max(k === 1 ? -0.1 : -9, q) + b[k]) / 2), r: Math.hypot(...a.map((q, k) => b[k] - Math.max(k === 1 ? -0.1 : -9, q))) / 2 }; }

export class Levend {
  constructor(gl, wereld) {
    this.gl = gl; this.w = wereld; this.pF = programma(gl, S.FIGUUR_VS, S.FIGUUR_FS); this.pFS = programma(gl, S.FIGUUR_SCHADUW_VS, S.SCHADUW_TERREIN_FS); this.pSil = programma(gl, S.SILHOUET_VS, S.SILHOUET_FS); this.pR = programma(gl, S.ROOK_VS, S.ROOK_FS);
    const f = figuurModellen(), g = gebouwModellen();
    this.fig = {}; for (const [k, m] of Object.entries(f)) if (m.p) this.fig[k] = this.figuur(m);
    for (const [k, m] of Object.entries(f.tuig)) this.fig['tuig-' + k] = this.figuur(m); for (const [k, m] of Object.entries(f.last)) this.fig['last-' + k] = this.figuur(m);
    this.geb = {}; this.ding = {};
    this.graan = this.model(g.graan); this.steiger = { 2: this.model(g.steiger[2]), 3: this.model(g.steiger[3]), 4: this.model(g.steiger[4]) }; this.puin = { 1: this.model(g.puin[1]), 2: this.model(g.puin[2]), 3: this.model(g.puin[3]), 4: this.model(g.puin[4]) }; this.bes = this.model(g.bes); this.steen = this.model(g.steen); this.goud = this.model(g.goud); this.stronk = this.model(g.stronk); this.stapel = this.model(g.stapel);
    this.bomen = wereld.m.bomen.map((v) => v.map((s) => this.model(null, s)));
    this.vast = [...Object.values(this.steiger), ...Object.values(this.puin), this.steen, this.goud, this.stronk]; this.blad = [this.bes, ...this.bomen.flat()];
    // Bottentextuur: elke figuur een rij.
    this.botData = new Float32Array(RIJEN * BOTTEN * 12); this.botT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.botT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, BOTTEN * 3, RIJEN);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    // Rook
    const vao = gl.createVertexArray(), b = gl.createBuffer(), ib = gl.createBuffer(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW); const inst2 = gl.createBuffer(), vao2 = gl.createVertexArray();
    for (const [va, ins] of [[vao, inst], [vao2, inst2]]) { gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindBuffer(gl.ARRAY_BUFFER, ins); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } } gl.bindVertexArray(null);
    this.rookRij = new Rij(gl, vao, inst, 6, 8); this.balkRij = new Rij(gl, vao2, inst2, 6, 8); this.pB = programma(gl, S.BALK_VS, S.BALK_FS); this.lijken = []; this.instort = []; this.gekozen = new Set(); this.deeltjes = []; this.vallend = []; this.spel = null; this.spook = null; this.ringen = [];
  }
  // Gebouw in de stijl van een tijdperk; wordt gemaakt zodra het voor het eerst nodig is.
  schip(soort) { const n = 'schip-' + soort; if (!this.geb[n]) this.vast.push(this.geb[n] = this.model(schipModel(soort))); return this.geb[n]; }
  gebouw(soort, t = 0, deel = 'knoop') {
    if (soort === 'akker' || soort === 'palissade' || soort === 'poort') t = 0; const sl = `${soort}/${t}/${deel}`; let m = this.geb[sl]; if (m) return m;
    const b = gebouwModel(soort, t, deel); m = this.geb[sl] = Object.assign(this.model(b.g), { hoogte: b.hoogte, rook: b.rook, wieken: b.wieken, paard: b.paard }); if (soort === 'akker') this.akkerM = m; else this.vast.push(m); return m;
  }
  tijdvan(s) { return this.spel ? this.spel.spelers[s].tijdperk : 0; }
  // Tijdens het onderzoek naar een nieuw tijdperk worden de nieuwe gebouwen vast stuk voor stuk gemaakt, zodat het beeld straks niet hapert.
  bereidVoor() {
    if (this.klaarVoor === undefined) this.klaarVoor = {}; for (const g of this.spel.gebouwen.values()) if (g.rij.length && g.rij[0].onderzoek === 'tijdperk') { const t = this.tijdvan(g.speler) + 1; for (const q of this.spel.gebouwen.values()) if (q.speler === g.speler) for (const deel of q.soort === 'stadsmuur' ? ['knoop', 'recht', 'schuin', 'hoek'] : q.soort.endsWith('poort') ? ['knoop', 'deur'] : ['knoop']) { const n = Object.keys(this.geb).length; this.gebouw(q.soort, t, deel); if (Object.keys(this.geb).length > n) return; } }
  }
  figuur(m) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.p, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [3, 6], [4, 9], [4, 13]].forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, FVELD * 4, o * 4); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (const l of [5, 6]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 5) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return Object.assign(new Rij(gl, vao, inst, m.i.length, 8), { kader: kader(m.p, FVELD) });
  }
  model(g, soort) { // eigen exemplarenlijst; vormgegevens zijn nieuw of gedeeld met een bestaande soort
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); let vb = soort?.vb, ib = soort?.ib;
    if (g) { vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.p, gl.STATIC_DRAW); ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW); }
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); [[3, 0], [3, 3], [4, 6], [4, 10]].forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, VELDEN * 4, o * 4); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (const l of [4, 5, 6]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, (l - 4) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    return Object.assign(new Rij(gl, vao, inst, g ? g.i.length : soort.n, 12), { kader: g && kader(g.p, VELDEN) });
  }

  laad(spel) {
    this.spel = spel; this.deeltjes.length = 0; this.vallend.length = 0; this.lijken = []; this.instort = []; this.spook = null; this.ringen = []; this.stronken = []; this.vogels = null; this.vogelT = 4; this.kippen = []; const K = spel.kaart, rd = (n) => (Math.abs(Math.sin(n * 12.9898) * 43758.5453)) % 1; this.eenden = []; for (let q = 0; q < 900 && this.eenden.length < K.N / 7; q++) { const x = rd(q + K.kiem % 97) * K.N, z = rd(q * 1.7 + 5) * K.N, h = this.y(x, z); if (h < -0.35 && h > -1.1) this.eenden.push({ x, z, f: rd(q + 9) * 6, r: 0.5 + rd(q + 3) * 0.7 }); }
    spel.boomHout.forEach((h, n) => { if (h <= 0) { this.w.wisBoom(n); this.stronken.push(n); } });
    for (const g of spel.gebouwen.values()) this.w.maakErf(g); for (const b of spel.bronnen.values()) if (!BALANS.bronnen[b.soort].dier) this.w.wisPlanten(b.x - 0.6, b.z - 0.6, b.x + 0.6, b.z + 0.6);
  }
  gebeurtenis(v) {
    const ziet = (x, z) => this.spel.ziet(0, x, z) === 2;
    if (v.soort === 'gebouw') this.w.maakErf(v.g);
    else if (v.soort === 'dood') { if (ziet(v.e.x, v.e.z)) this.lijken.push({ e: v.e, t: 0 }); }
    else if (v.soort === 'weg') { if (v.ingestort && v.g.soort !== 'akker' && this.spel.zietDing(0, v.g)) { this.instort.push({ g: v.g, t: 0, y: this.grondY(v.g) }); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = Math.random() * v.g.maat * 0.7; this.stof(v.g.x + Math.cos(a) * r, this.y(v.g.x, v.g.z) + Math.random() * 1.2, v.g.z + Math.sin(a) * r, 0.7); } } }
    else if (v.soort === 'tijdperk') { for (const g of this.spel.gebouwen.values()) if (g.speler === v.speler && g.bouw >= 1 && g.soort !== 'akker' && this.spel.zietDing(0, g)) for (let i = 0; i < g.maat * 5; i++) { const a = Math.random() * 6.28, r = g.maat * 0.6; this.stof(g.x + Math.cos(a) * r, this.y(g.x, g.z) + Math.random() * 0.8, g.z + Math.sin(a) * r, 0.45); } }
    else if (v.soort === 'schot') { if (!ziet(v.van.x, v.van.z) || v.p.V.schot !== 'kogel') return; const a = Math.atan2(v.p.nx - v.p.x, v.p.nz - v.p.z), x = v.p.x + Math.sin(a) * 0.8, z = v.p.z + Math.cos(a) * 0.8, y = this.y(v.p.x, v.p.z) + 0.6; for (let i = 0; i < 16; i++) { const s = Math.random() * 2.2; this.deeltjes.push({ x, y, z, vx: Math.sin(a) * s + (Math.random() - 0.5) * 0.5, vy: 0.2 + Math.random() * 0.5, vz: Math.cos(a) * s + (Math.random() - 0.5) * 0.5, m: 0.12, g: 0.4, t: 0, d: 1.1 + Math.random() * 0.8, k: i < 4 ? [1, 0.7, 0.25] : [0.86, 0.85, 0.82], a: i < 4 ? 0.95 : 0.55 }); } }
    else if (v.soort === 'inslag') { if (!ziet(v.x, v.z)) return; for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = Math.random() * 0.4; this.stof(v.x + Math.cos(a) * r, this.y(v.x, v.z) + 0.15 + Math.random() * 0.5, v.z + Math.sin(a) * r, 0.28); } for (let i = 0; i < 7; i++) this.deeltjes.push({ x: v.x, y: this.y(v.x, v.z) + 0.3, z: v.z, vx: (Math.random() - 0.5) * 2.6, vy: 1 + Math.random(), vz: (Math.random() - 0.5) * 2.6, m: 0.05, g: 0, t: 0, d: 0.6, k: [0.4, 0.34, 0.27], a: 0.95 }); }
    else if (v.soort === 'raak') { const d = v.d; if (!ziet(d.x, d.z)) return; if (d.maat) this.stof(d.x + (Math.random() - 0.5) * d.maat, this.y(d.x, d.z) + 0.4 + Math.random() * 0.7, d.z + (Math.random() - 0.2) * d.maat * 0.8, 0.12); else if (!v.pijl && v.van && METAAL.has(d.soort)) for (let i = 0; i < 5; i++) this.deeltjes.push({ x: d.x + (Math.random() - 0.5) * 0.2, y: this.y(d.x, d.z) + 0.62, z: d.z + (Math.random() - 0.5) * 0.2, vx: (Math.random() - 0.5) * 2, vy: 0.4 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 2, m: 0.016, g: 0, t: 0, d: 0.28, k: [1, 0.86, 0.5], a: 1 }); else for (let i = 0; i < 3; i++) this.deeltjes.push({ x: d.x, y: this.y(d.x, d.z) + 0.55, z: d.z, vx: (Math.random() - 0.5) * 1.1, vy: 0.5 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 1.1, m: 0.03, g: 0.03, t: 0, d: 0.35, k: [0.75, 0.68, 0.55], a: 0.8 }); }
    else if (v.soort === 'boomOm') { this.w.wisBoom(v.boom); this.vallend.push({ n: v.boom, t: 0 }); this.stronken.push(v.boom); }
    else if (v.soort === 'klaar') { const g = v.g; for (let i = 0; i < (g.maat === 1 ? 5 : 26); i++) { const a = Math.random() * 6.28, r = g.maat * 0.55; this.stof(g.x + Math.cos(a) * r, this.y(g.x, g.z) + 0.15, g.z + Math.sin(a) * r, 0.5); } }
  }
  y(x, z) { return hoogteOpKaart(this.spel.kaart, x, z); }
  stof(x, y, z, m = 0.2) { this.deeltjes.push({ x, y, z, vx: (Math.random() - 0.5) * 0.5, vy: 0.25 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.5, m, g: 0.5, t: 0, d: 0.9, k: [0.72, 0.62, 0.46], a: 0.4 }); }
  grondY(g) { if (BALANS.gebouwen[g.soort]?.water) return 0; let h = -9; for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) h = Math.max(h, this.y(g.i + a * g.maat, g.j + b * g.maat)); return h; }

  vul(alfa, dt, tijd, zicht) {
    const s = this.spel; for (const q of [...Object.values(this.fig), ...this.vast, ...this.blad, ...(this.akkerM ? [this.akkerM] : []), this.graan, this.rookRij, this.balkRij]) q.leeg(); if (!s) return; this.bereidVoor();
    const balk = (x, y, z, br, deel, sp) => this.balkRij.zet(x, y, z, br, ...(sp ? [0.86, 0.16, 0.12] : deel > 0.55 ? [0.3, 0.78, 0.25] : deel > 0.28 ? [0.92, 0.68, 0.14] : [0.9, 0.26, 0.12]), Math.max(0.02, deel));
    let rij = 0; const D = this.botData, botten = (h, n) => { const o = rij * BOTTEN * 12; for (let b = 0; b < n; b++) D.set(h[b], o + b * 12); return rij++; };
    const boten = []; for (const e of s.eenheden.values()) {
      const x = e.px + (e.x - e.px) * alfa, z = e.pz + (e.z - e.pz) * alfa; if (!zicht(x, z, 1.2) || rij >= RIJEN - 90 || (e.speler && !s.bond(0, e.speler) && s.ziet(0, e.x, e.z) !== 2)) continue;
      const beweegt = Math.abs(e.x - e.px) + Math.abs(e.z - e.pz) > 0.012, last = !e.werk && e.lading && e.lading.aantal >= 1, t = e.anim + alfa / BALANS.tikkenPerSeconde + e.id * 0.37;
      const E = BALANS.eenheden[e.soort], L = s.eig(e).leven, y = Math.max(-0.24, this.y(x, z)), k = KLEUREN[e.speler], vecht = !beweegt && e.werk === 'val', fase = vecht ? 1 - Math.max(0, e.klok - alfa / BALANS.tikkenPerSeconde) / E.val.tempo : t, gekozen = this.gekozen.has(e.id) && E.leger;
      if (e.leven < L || gekozen) balk(x, y + (E.groep === 'ruiter' ? 1.75 : E.groep === 'beleg' ? 1.6 : E.vaart ? { vissersboot: 1.85, veerschip: 2.6, brander: 2.3, kogge: 3.5, kanonkogge: 4 }[e.soort] : 1.24), z, E.groep === 'burger' || E.dik === undefined ? 0.3 : 0.42, e.leven / L, s.vijand(0, e.speler));
      if (E.vaart) { boten.push([e, E, x, z, k, t, dt, beweegt, vecht, fase, L, tijd, botten]); continue; }
      if (E.groep === 'beleg') { // wapen met twee man bemanning
        const W = BELEG[e.soort], c = Math.cos(e.kijk), q = Math.sin(e.kijk); e.rol = (e.rol || 0) + (beweegt ? dt * E.snelheid / (W.r * 0.48) : 0); this.fig[e.soort].zet(x, y, z, e.kijk, ...k, botten(belegHouding(e.soort, vecht, fase, e.rol), 4));
        W.ploeg.forEach(([a, b], n) => { const mx = x + a * c + b * q, mz = z - a * q + b * c; this.fig.man.zet(mx, Math.max(-0.24, this.y(mx, mz)), mz, e.kijk + (beweegt || !vecht ? 0 : a > 0 ? -1.2 : 1.2), ...k, botten(mensHouding(beweegt ? 'loop' : vecht && fase > 0.55 ? 'bouw' : 'stil', t + n * 0.4, false, false), BOTTEN)); }); continue;
      }
      const wp = WAPEN[e.soort], paard = wp[3], doe = beweegt ? 'loop' : vecht ? wp[1] : e.werk || 'stil', vaart = E.snelheid / 2.3; if (paard) this.fig[paard].zet(x, y, z, e.kijk, ...k, botten(paardHouding(beweegt ? 'loop' : vecht ? 'steek' : 'stil', t, vaart), 12));
      if (vecht) { if (fase < (e.vf || 0) - 0.3) e.sw = !e.sw; e.vf = fase; } const doe2 = doe === 'slag' && e.sw && !paard ? 'slag2' : doe === 'jaag' ? 'schiet' : !beweegt && !e.werk && E.leger && s.uitslag?.mee?.includes(e.speler) && !paard ? 'juich' : doe, r = botten(mensHouding(doe2, doe === 'jaag' ? 1 - Math.max(0, e.klok) / BALANS.bronnen.hert.jachttempo : fase, last, e.vrouw, E.leger && wp[2], paard ? ZADEL + paardOp(doe, t, vaart) : 0), BOTTEN) + ((e.id * 0.618) % 1 - 0.5) * 0.8;
      this.fig[E.leger ? e.soort : e.vrouw ? 'vrouw' : 'man'].zet(x, y, z, e.kijk, k[0], k[1], k[2], r); const erbij = (n) => this.fig[n].zet(x, y, z, e.kijk, ...k, r);
      if (E.leger || vecht) erbij(wp[0]); else if (e.werk === 'jaag') erbij('tuig-boog'); else if (!beweegt && e.werk) erbij('tuig-' + e.werk); if (last) erbij('last-' + (BALANS.bronnen[e.lading.van]?.dier ? 'vlees' : e.lading.soort));
      if (e.werk === 'mijn' || e.werk === 'hak' || e.werk === 'bouw') { const f = e.werk === 'hak' ? 0.92 : e.werk === 'mijn' ? 0.78 : 1.7, p = (t * f) % 1; if (p > 0.66 && p < 0.66 + dt * f * 1.02) { this.klank?.(e.werk, x, z); for (let i = 0; i < 3; i++) this.stof(x + Math.sin(e.kijk) * 0.4, y + (e.werk === 'mijn' ? 0.15 : 0.34), z + Math.cos(e.kijk) * 0.4, 0.05); } }
      else if (e.werk === 'zaai' || e.werk === 'pluk' || e.werk === 'slacht') { if (!beweegt && Math.random() < dt * 0.9) this.klank?.(e.werk, x, z); } else if (beweegt && E.groep === 'ruiter') { if (Math.random() < dt * 3) this.klank?.('hoef', x, z); if (Math.random() < dt * 7) this.deeltjes.push({ x: x - Math.sin(e.kijk) * 0.4, y: y + 0.06, z: z - Math.cos(e.kijk) * 0.4, vx: 0, vy: 0.18, vz: 0, m: 0.07, g: 0.22, t: 0, d: 0.8, k: [0.66, 0.58, 0.42], a: 0.26 }); }
    }
    for (const q of Object.values(this.fig)) q.echt = q.aantal; // tot hier echte mensen: alleen die krijgen een silhouet
    for (const b of boten) if (rij < RIJEN - 110) this.vaar(...b);
    for (const p of s.pijlen) { if (s.ziet(0, p.x, p.z) !== 2 && s.ziet(0, p.nx, p.nz) !== 2) continue; const q = Math.min(1, (p.t + alfa / BALANS.tikkenPerSeconde) / p.duur), L = Math.hypot(p.nx - p.x, p.nz - p.z), y0 = this.y(p.x, p.z) + p.h, y1 = this.y(p.nx, p.nz) + p.nh, S = p.V.schot, b = L * (S === 'steen' ? 0.34 : S ? 0.04 : 0.16); this.fig[S === 'steen' ? 'steenkogel' : S || 'pijl'].zet(p.x + (p.nx - p.x) * q, y0 + (y1 - y0) * q + 4 * b * q * (1 - q), p.z + (p.nz - p.z) * q, Math.atan2(p.nx - p.x, p.nz - p.z), 1, 1, 1, botten(pijlHouding(Math.atan2(y1 - y0 + 4 * b * (1 - 2 * q), L)), 1)); }
    this.lijken = this.lijken.filter((l) => (l.t += dt) < 9); for (const { e, t } of this.lijken) { if (!zicht(e.x, e.z, 1.2) || rij >= RIJEN - 80) continue; const E = BALANS.eenheden[e.soort], L = E.leger, k = KLEUREN[e.speler], y = this.y(e.x, e.z) - Math.max(0, t - 6.5) * 0.12, wp = WAPEN[e.soort];
      if (E.vaart) { const q = Math.min(1, t / 6); this.schip(e.soort).zet(e.x, WATER - q * q * 2.1, e.z, e.kijk, ...k, SM[e.soort], 9, 1, -Math.min(0.75, t * 0.17), 0.5); if (t < 5 && Math.random() < dt * 14) this.spetter(e.x + (Math.random() - 0.5) * 1.6, e.z + (Math.random() - 0.5) * 1.6, 3, 1); if (t < 1.5) this.stof(e.x + (Math.random() - 0.5), 0.6, e.z + (Math.random() - 0.5), 0.3); continue; }
      if (E.groep === 'beleg') { this.fig[e.soort].zet(e.x, y - Math.min(0.55, t * 0.5), e.z, e.kijk + Math.min(0.2, t * 0.3), 0.08, 0.07, 0.06, botten(belegHouding(e.soort, false, 0, 0), 4)); if (t < 0.8) this.stof(e.x + (Math.random() - 0.5) * 1.2, y + 0.4, e.z + (Math.random() - 0.5) * 1.2, 0.3); continue; }
      let mx = e.x, mz = e.z; if (wp[3]) { this.fig[wp[3]].zet(e.x, y, e.z, e.kijk, ...k, botten(paardHouding('dood', t), 12)); mx += Math.cos(e.kijk) * 0.62; mz -= Math.sin(e.kijk) * 0.62; }
      const r = botten(mensHouding(['dood', 'dood2', 'dood3'][e.id % 3], Math.min(1, t / 0.8), false, e.vrouw), BOTTEN) + ((e.id * 0.618) % 1 - 0.5) * 0.8; this.fig[L ? e.soort : e.vrouw ? 'vrouw' : 'man'].zet(mx, y, mz, e.kijk, ...k, r); if (L) this.fig[wp[0]].zet(mx, y, mz, e.kijk, ...k, r); }
    for (const b of s.bronnen.values()) {
      if (!zicht(b.x, b.z, 1.2) || !s.ziet(0, b.x, b.z)) continue; const deel = Math.max(0, b.rest / BALANS.bronnen[b.soort].aantal);
      if (b.soort === 'schaap') { const x = b.px + (b.x - b.px) * alfa, z = b.pz + (b.z - b.pz) * alfa, h = schaapHouding(tijd + b.id, b.levend && b.loopt, !b.levend, b.levend && !b.loopt && Math.sin(tijd * 0.3 + b.id) > -0.2); this.fig.schaap.zet(x, this.y(x, z), z, b.draai, 1, 1, 1, botten(h, 6)); }
      else if (b.soort === 'hert') { const x = b.px + (b.x - b.px) * alfa, z = b.pz + (b.z - b.pz) * alfa, d = b.levend ? null : Math.min(1, (s.tik - b.dood) / 16); this.fig.hert.zet(x, this.y(x, z), z, b.draai, 1, 1, 1, botten(paardHouding(!b.levend ? 'dood' : b.loopt ? 'loop' : Math.sin(tijd * 0.23 + b.id) > 0.1 ? 'graast' : 'stil', b.levend ? tijd + b.id * 0.7 : d, b.rent > 0 ? 1.15 : 0.55, HERTMAAT), 12)); }
      else if (b.soort === 'vis') { if (!this.visM) this.vast.push(this.visM = this.model(school())); this.visM.zet(b.x, WATER + 0.035 + Math.sin(tijd * 1.3 + b.id) * 0.03, b.z, tijd * 0.35 + b.id, 1, 1, 1, 0.55 + deel * 0.5, 9, 1, 0, 0); if (s.ziet(0, b.x, b.z) === 2 && Math.random() < dt * 1.1) this.spetter(b.x + (Math.random() - 0.5) * 1.1, b.z + (Math.random() - 0.5) * 1.1, 3); }
      else if (b.soort === 'bes') this.bes.zet(b.x, this.y(b.x, b.z) - 0.04, b.z, b.draai, 1, 1, 1, 0.92 + (b.id % 5) * 0.05, 9, 1, 0, 0);
      else this[b.soort].zet(b.x, this.y(b.x, b.z) - 0.06 - (1 - deel) * 0.18, b.z, b.draai, 1, 1, 1, 0.82 + deel * 0.3, 9, 1, 0, 0);
    }
    for (const g of s.gebouwen.values()) {
      if (!zicht(g.x, g.z, g.maat + 1.5) || (g.speler && !s.zietDing(0, g))) continue; const G = BALANS.gebouwen[g.soort], heel = g.leven / s.eig(g).leven, sch = g.bouw < 1 ? 0 : Math.max(0, 1 - heel) * 0.95; const k = KLEUREN[g.speler], T = this.tijdvan(g.speler); if (G.muur) { this.muur(g, T, k, sch, heel, dt, tijd, balk); continue; } const m = this.gebouw(g.soort, T);
      if (g.soort === 'akker') { m.zet(g.x, 0, g.z, 0, ...k, 1, g.bouw >= 1 ? 9 : g.bouw, 1, 0, 0); if (g.bouw >= 1 && g.rest > 0) this.graan.zet(g.x, 0, g.z, 0, 1, 1, 1, 1, g.rest / BALANS.bronnen.akker.aantal, 1, 0, 0); continue; }
      const y = this.grondY(g); m.zet(g.x, y, g.z, 0, ...k, 1, g.bouw >= 1 ? 9 : 0.08 + g.bouw * 0.94, m.hoogte, 0, sch); if (g.bouw < 1 || heel < 0.995) balk(g.x, y + Math.min(3, m.hoogte) + 0.35, g.z, g.maat * 0.32, g.bouw < 1 ? g.bouw : heel, s.vijand(0, g.speler));
      if (heel < 0.62 && g.bouw >= 1 && s.ziet(0, g.x, g.z) === 2) this.vlammen(g, y, heel, dt, m); if (g.bouw < 1) this.steiger[g.maat]?.zet(g.x, y, g.z, 0, 1, 1, 1, 1, 9, 1, 0, 0);
      if (m.wieken && g.bouw >= 1) this.fig.wieken.zet(g.x + m.wieken[0], y + m.wieken[1], g.z + m.wieken[2], 0, 1, 1, 1, botten(wiekHouding(tijd * 0.75 + g.id), 1));
      if (m.paard && g.bouw >= 1) this.fig.paard.zet(g.x + m.paard[0], y, g.z + m.paard[1], 1.1 + Math.sin(tijd * 0.13 + g.id) * 0.5, ...k, botten(paardHouding('stil', tijd + g.id), 12));
      if (g.bouw >= 1 && this.dichtbij && rij < RIJEN - 90) this.bedrijf(g, T, k, y, tijd, dt, botten);
      if (g.bouw >= 1) for (const [a, b, c] of m.rook) if (Math.random() < dt * 5) this.deeltjes.push({ x: g.x + a, y: y + b, z: g.z + c, vx: 0.13 + Math.random() * 0.06, vy: 0.42 + Math.random() * 0.12, vz: -0.03, m: 0.09, g: 0.14, t: 0, d: 4.2, k: [0.78, 0.77, 0.75], a: 0.34 });
    }
    if (this.dichtbij) this.kleinLeven(tijd, dt, zicht, botten, () => rij < RIJEN - 20);
    this.instort = this.instort.filter((i) => (i.t += dt) < 40); for (const i of this.instort) { const g = i.g, m = this.gebouw(g.soort, this.tijdvan(g.speler)), q = Math.min(1, i.t / 1.3); if (!zicht(g.x, g.z, g.maat + 1)) continue; if (q < 1) m.zet(g.x, i.y - q * q * m.hoogte * 0.5, g.z, 0, ...KLEUREN[g.speler], 1, 1.02 - q * 0.75, m.hoogte, q * q * 0.12, 1); if (i.t > 0.5) this.puin[g.maat].zet(g.x, i.y - (1 - Math.min(1, (i.t - 0.5) * 1.6)) * 0.3 - Math.max(0, i.t - 32) * 0.06, g.z, 0, 1, 1, 1, 1, 9, 1, 0, 0); }
    // Vlag op het verzamelpunt van het gekozen gebouw.
    if (this.vlaggen?.length) { if (!this.vlagM) this.vast.push(this.vlagM = this.model(dingModel('banier'))); for (const v of this.vlaggen) this.vlagM.zet(v.x, this.y(v.x, v.z) + 0.82, v.z, Math.PI / 4, ...KLEUREN[0], 1.15, 9, 1, 0, 0); }
    for (const n of this.stronken) { const b = s.kaart.bomen[n]; if (zicht(b.x, b.z, 1)) this.stronk.zet(b.x, this.y(b.x, b.z), b.z, b.draai, 1, 1, 1, b.maat, 9, 1, 0, 0); }
    this.vallend = this.vallend.filter((v) => (v.t += dt) < 3.2);
    for (const v of this.vallend) { const b = s.kaart.bomen[v.n], r = this.w.boomRef[v.n], q = Math.min(1, v.t / 1.15); if (v.t > 1.1 && !v.plof) { v.plof = true; for (let i = 0; i < 14; i++) this.stof(b.x + Math.sin(b.draai) * Math.random() * 2, this.y(b.x, b.z) + 0.1, b.z + Math.cos(b.draai) * Math.random() * 2, 0.3); } this.bomen[b.soort][r.q].zet(b.x, this.y(b.x, b.z) - Math.max(0, v.t - 2.2) * 0.9, b.z, b.draai, r.t[0], r.t[1], r.t[2], b.maat * this.w.boomSchaal, 9, 1, q * q * 1.48, 0); }
    this.deeltjes = this.deeltjes.filter((p) => (p.t += dt) < p.d);
    for (const p of this.deeltjes) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = p.t / p.d; this.rookRij.zet(p.x, p.y, p.z, p.m + p.g * p.t, ...p.k, p.a * Math.min(1, q * 8) * (1 - q)); }
    for (const q of [...Object.values(this.fig), ...this.vast, ...this.blad, ...(this.akkerM ? [this.akkerM] : []), this.graan, this.rookRij, this.balkRij]) q.stuur();
    const gl = this.gl; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.botT); if (rij) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BOTTEN * 3, rij, gl.RGBA, gl.FLOAT, D);
  }
  // Druppels en schuim op het water.
  spetter(x, z, n = 6, kracht = 0.7) { for (let i = 0; i < n; i++) this.deeltjes.push({ x: x + (Math.random() - 0.5) * 0.2, y: WATER + 0.04, z: z + (Math.random() - 0.5) * 0.2, vx: (Math.random() - 0.5) * kracht, vy: kracht * (0.6 + Math.random() * 0.7), vz: (Math.random() - 0.5) * kracht, m: 0.035, g: 0.08, t: 0, d: 0.55, k: [0.9, 0.96, 0.98], a: 0.7 }); }
  vaar(e, E, x, z, k, t, dt, beweegt, vecht, fase, L, tijd, botten) {
    const mt = SM[e.soort], c = Math.cos(e.kijk), q = Math.sin(e.kijk), op = WATER + Math.sin(tijd * 1.5 + e.id) * 0.03, rol = Math.sin(tijd * 1.1 + e.id * 1.7) * 0.02 - (beweegt ? 0.015 : 0), P = (a, h, b) => [x + (a * c + b * q) * mt, op + h * mt, z + (b * c - a * q) * mt];
    this.schip(e.soort).zet(x, op, z, e.kijk, ...k, mt, 9, 1, rol, Math.max(0, 0.75 - e.leven / L) * 0.9);
    const zet = (wie, a, h, b, kijk, doe, f, tuig, wapen, vrouw = false) => { const r = botten(mensHouding(doe, f, false, vrouw, wapen), BOTTEN), p = P(a, h, b); this.fig[wie].zet(...p, kijk, ...k, r); if (tuig) this.fig[tuig].zet(...p, kijk, ...k, r); };
    if (this.dichtbij !== false) (DEKVOLK[e.soort] || []).forEach(([wie, a, h, b, d], n) => { const w = WAPEN[wie], vis = e.werk === 'vis'; zet(wie, a, h, b, e.kijk + (vis ? 1.4 : d), wie === 'boogschutter' ? (vecht ? 'schiet' : 'wacht') : vis || (vecht && n === 1) ? 'pluk' : 'stil', wie === 'boogschutter' && vecht ? (fase + n * 0.17) % 1 : t + n, w?.[0], w?.[2]); });
    if (e.aanBoord) e.aanBoord.slice(0, 8).forEach((p, n) => { const w = WAPEN[p.soort], ros = w?.[3], B = BALANS.eenheden[p.soort], a = (n % 2 ? 0.24 : -0.24), b = -0.3 + (n >> 1) * 0.34; if (B.groep === 'beleg') return; zet(B.leger ? p.soort : p.vrouw ? 'vrouw' : 'man', a, ros ? 0.1 : 0.1, b, e.kijk, B.leger ? 'wacht' : 'stil', t + n * 0.7, B.leger ? w[0] : null, B.leger ? w[2] : null, p.vrouw); });
    const ziet = this.spel.ziet(0, x, z) === 2; if (beweegt && ziet && Math.random() < dt * 22) for (const s of [-1, 1]) { const p = P(s * E.dik * 0.2, 0.02, -0.75 * E.dik * 0.6 + Math.random() * 0.3), b = P(s * 0.12, 0.02, 0.62 * E.dik); this.deeltjes.push({ x: p[0], y: WATER + 0.02, z: p[2], vx: c * s * 0.16, vy: 0, vz: -q * s * 0.16, m: 0.06, g: 0.13, t: 0, d: 1.7, k: [0.86, 0.94, 0.96], a: 0.36 }); if (Math.random() < 0.6) this.deeltjes.push({ x: b[0], y: WATER + 0.03, z: b[2], vx: c * s * 0.3, vy: 0.1, vz: -q * s * 0.3, m: 0.05, g: 0.1, t: 0, d: 0.7, k: [0.93, 0.98, 1], a: 0.5 }); }
    if (e.werk === 'vis' && ziet) { if (Math.random() < dt * 0.9) { const p = P(0.62, 0, 0); this.spetter(p[0], p[2], 6); this.klank?.('plons', x, z); } }
    if (beweegt && ziet && Math.random() < dt * 0.5) this.klank?.('golf', x, z);
    if (e.soort === 'brander' && ziet) { const p = P(0, vecht ? 0.74 : 0.5, vecht ? 1.34 : 0.42); if (vecht && fase > 0.25) for (let i = 0; i < 4; i++) { const w = i < 2, o = Math.random() * 0.9; this.deeltjes.push({ x: p[0] + (w ? 0 : q * o + (Math.random() - 0.5) * 0.6), y: p[1] + (w ? 0.05 : 0.35), z: p[2] + (w ? 0 : c * o + (Math.random() - 0.5) * 0.6), vx: q * (w ? 1.6 + Math.random() : 0.3) + (Math.random() - 0.5) * 0.4, vy: (w ? 0.9 : 1.1) + Math.random() * 0.7, vz: c * (w ? 1.6 + Math.random() : 0.3) + (Math.random() - 0.5) * 0.4, m: w ? 0.11 : 0.2, g: w ? 0.3 : -0.16, t: 0, d: w ? 0.55 : 0.7, k: Math.random() < 0.6 ? [1, 0.52, 0.1] : [1, 0.84, 0.35], a: 0.9 }); } else if (Math.random() < dt * 9) this.deeltjes.push({ x: p[0], y: p[1], z: p[2], vx: 0.04, vy: 0.5, vz: 0, m: 0.1, g: -0.1, t: 0, d: 0.5, k: [1, 0.62, 0.16], a: 0.9 }); if (vecht && fase < 0.1 && Math.random() < 0.3) this.klank?.('vlam', x, z); }
    if (e.leven / L < 0.5 && ziet) { const p = P((Math.random() - 0.5) * 0.4, 0.5, (Math.random() - 0.5) * 0.8); if (Math.random() < dt * 12) this.deeltjes.push({ x: p[0], y: p[1], z: p[2], vx: 0.04, vy: 0.6, vz: 0, m: 0.13, g: -0.1, t: 0, d: 0.65, k: [1, 0.6, 0.16], a: 0.9 }); if (Math.random() < dt * 3) this.deeltjes.push({ x: p[0], y: p[1] + 0.4, z: p[2], vx: 0.16, vy: 0.6, vz: -0.05, m: 0.13, g: 0.2, t: 0, d: 2.4, k: [0.17, 0.15, 0.14], a: 0.5 }); }
  }
  // Bedrijvigheid bij gebouwen: de smid smeedt, rekruten oefenen terwijl er getraind wordt, wachters kijken uit.
  bedrijf(g, T, k, y, tijd, dt, botten) {
    const L = BEDRIJF[g.soort]?.(T); if (!L) return; const t = tijd + g.id * 1.3, q0 = g.rij[0];
    L.forEach((D, n) => {
      let wie = D.wie, doe = D.doe, f = t + n * 2.1, tuig = null, wapen; if (wie === 'rij') { if (!q0?.soort || (n && g.rij.length < 2)) return; wie = q0.soort; tuig = WAPEN[wie]?.[0]; doe = WAPEN[wie]?.[1] || 'stil'; f = (t * 0.55 + n * 0.4) % 1; if (Math.abs(f - 0.5) < dt * 0.3) this.klank?.(doe === 'schiet' || doe === 'kruis' ? 'boog' : 'klap', g.x + D.x, g.z + D.z, 0.4); }
      else if (doe === 'smeed') { const druk = q0 || Math.sin(t * 0.21) > -0.2; doe = druk ? 'bouw' : 'stil'; tuig = druk ? 'tuig-bouw' : null; if (druk) { const p = (f * 1.7) % 1; if (p > 0.66 && p < 0.66 + dt * 1.75) { if (q0 || Math.random() < 0.35) this.klank?.('aambeeld', g.x, g.z, q0 ? 0.5 : 0.25); for (let i = 0; i < 4; i++) this.deeltjes.push({ x: g.x + 0.14, y: y + 0.4, z: g.z + 0.76, vx: (Math.random() - 0.3) * 1.2, vy: 0.5 + Math.random() * 0.8, vz: (Math.random() - 0.3) * 1.2, m: 0.018, g: 0, t: 0, d: 0.35, k: [1, 0.72, 0.25], a: 1 }); } } }
      else if (doe === 'bouw') { if (!q0) return; tuig = 'tuig-bouw'; } else if (doe === 'wacht') { tuig = WAPEN[wie][0]; wapen = WAPEN[wie][2]; }
      const r = botten(mensHouding(doe, f, false, false, wapen), BOTTEN) + ((g.id * 0.37 + n * 0.29) % 1 - 0.5) * 0.8, a = [g.x + D.x, y + D.y, g.z + D.z, D.kijk]; if (!D.y) a[1] = Math.max(this.y(a[0], a[2]), y - 0.3); this.fig[wie].zet(...a, ...k, r); if (tuig) this.fig[tuig].zet(...a, ...k, r);
    });
  }
  // Kippen op het erf, eenden op het water en af en toe een vlucht vogels.
  kipBij(x, z, r) { const l = this.kippen.filter((k) => Math.hypot(k.x - x, k.z - z) < r); return l[Math.random() * l.length | 0]; }
  kleinLeven(tijd, dt, zicht, botten, mag) {
    const s = this.spel; this.kippen.length = 0;
    for (const g of s.gebouwen.values()) { if (g.soort !== 'huis' || g.bouw < 1 || !zicht(g.x, g.z, 2) || (g.speler && s.ziet(0, g.x, g.z) !== 2) || !mag()) continue; const n = 1 + g.id % 3;
      for (let i = 0; i < n; i++) { // stapt van plekje naar plekje rond het huis
        const T = tijd / 3.4 + g.id * 0.77 + i * 0.41, b = Math.floor(T), f = T - b, P = (q) => { const h = Math.abs(Math.sin((q + g.id * 7 + i * 131) * 78.233) * 43758.54) % 1, o = 0.2 + h * 1.7; return h < 0.5 ? [g.x - 1 + o * 1.1, g.z + 1.02 + (h * 37 % 1) * 0.5] : [g.x + 1.0 + (h * 53 % 1) * 0.45, g.z - 1 + (o - 1) * 1.6]; }, a = P(b), c = P(b + 1), l = Math.min(1, f / 0.35), x = a[0] + (c[0] - a[0]) * l, z = a[1] + (c[1] - a[1]) * l; if (s.op[Math.floor(z) * s.N + Math.floor(x)] > 0) continue; this.kippen.push({ x, z });
        this.fig[(g.id + i) % 2 ? 'kip' : 'kipbruin'].zet(x, this.y(x, z), z, Math.atan2(c[0] - a[0], c[1] - a[1]), 1, 1, 1, botten(kipHouding(l < 1 ? 'loop' : Math.sin(T * 9) > -0.2 ? 'pikt' : 'stil', tijd + i), 4)); } }
    for (const e of this.eenden) if (zicht(e.x, e.z, 2) && mag() && s.ziet(0, e.x, e.z)) { const a = tijd * 0.16 + e.f; this.fig.eend.zet(e.x + Math.cos(a) * e.r, -0.1 + Math.sin(tijd * 2 + e.f) * 0.012, e.z + Math.sin(a) * e.r, -a, 1, 1, 1, botten(kipHouding('stil', tijd + e.f), 4)); }
    if (this.vogels) { const V = this.vogels; V.t += dt; const x0 = V.x + V.vx * V.t, z0 = V.z + V.vz * V.t; if (V.t > 26) this.vogels = null; else V.l.forEach((q, n) => { if (mag()) this.fig.vogel.zet(x0 + q[0], 6.2 + q[2] + Math.sin(tijd + n) * 0.2, z0 + q[1], Math.atan2(V.vx, V.vz), 1, 1, 1, botten(vogelHouding(tijd + n * 0.37, Math.sin(tijd * 0.7 + n * 0.3) > 0.55), 3)); }); }
    else if ((this.vogelT -= dt) <= 0) { this.vogelT = 14 + Math.random() * 26; const h = Math.random() * 6.28, v = 2.6, c = this.oog || { x: s.N / 2, z: s.N / 2 }; this.vogels = { t: 0, vx: Math.cos(h) * v, vz: Math.sin(h) * v, x: c.x - Math.cos(h) * v * 13 + (Math.random() - 0.5) * 8, z: c.z - Math.sin(h) * v * 13 + (Math.random() - 0.5) * 8, l: Array.from({ length: 5 + (Math.random() * 6 | 0) }, (_, i) => { const k = Math.ceil(i / 2), d = i % 2 ? 1 : -1; return [-Math.cos(h) * k * 0.7 - Math.sin(h) * k * d * 0.6 + Math.random() * 0.3, -Math.sin(h) * k * 0.7 + Math.cos(h) * k * d * 0.6 + Math.random() * 0.3, Math.random() * 0.4]; }) }; }
  }
  // Wie achter een boom of gebouw staat, schemert er in zijn eigen kleur doorheen.
  silhouetten(cam) { const gl = this.gl, P = this.pSil; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, cam.vp); gl.uniform1i(P.u.uBot, 5); gl.depthFunc(gl.GREATER); gl.depthMask(false); for (const [n, q] of Object.entries(this.fig)) if (q.echt && !n.startsWith('last') && !n.startsWith('tuig')) { gl.bindVertexArray(q.vao); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, q.echt); } gl.depthFunc(gl.LESS); gl.depthMask(true); }
  // Muren groeien aan elkaar: een knoop per vak en halve stukken naar elke buur. Hoeken en einden van een stadsmuur worden torens.
  muur(g, T, k, sch, heel, dt, tijd, balk) {
    const s = this.spel, y = this.y(g.x, g.z) - 0.02, poort = BALANS.gebouwen[g.soort].poort, knip = g.bouw >= 1 ? 9 : 0.1 + g.bouw * 0.9; if (g.bouw < 1 || heel < 0.995) balk(g.x, y + (poort ? 2.5 : 1.5), g.z, 0.4, g.bouw < 1 ? g.bouw : heel, s.vijand(0, g.speler));
    if (poort) {
      const hoek = [0, -Math.PI / 2, -Math.PI / 4, Math.PI / 4][s.poortStand(g.i, g.j, g.speler)], m = this.gebouw(g.soort, T); m.zet(g.x, y, g.z, hoek, ...k, 1, knip, m.hoogte, 0, sch);
      if (g.bouw >= 1) { let wie = false; for (const e of s.eenheden.values()) if (e.speler === g.speler && Math.abs(e.x - g.x) < 1.7 && Math.abs(e.z - g.z) < 1.7) { wie = true; break; } g.open = Math.max(0, Math.min(1, (g.open || 0) + (wie ? dt : -dt) * 2.4)); const d = this.gebouw(g.soort, T, 'deur'); d.zet(g.x, y + g.open * (g.soort === 'poort' ? 1.0 : 1.05), g.z, hoek, 1, 1, 1, 1, (2.35 - g.open) / 1.75, 1.5, 0, 0); if (heel < 0.5 && s.ziet(0, g.x, g.z) === 2) this.vlammen(g, y, heel, dt, m); } return;
    }
    const er = RICHTING.map(([a, b]) => !!s.muurOp((g.j + b) * s.N + g.i + a, g.speler)); for (let n = 4; n < 8; n++) if (er[n] && (er[n - 4] || er[(n - 3) % 4])) er[n] = false; // schuin alleen als er geen rechte weg is
    const tel = er.filter(Boolean).length, recht = tel === 2 && [0, 1, 4, 5].some((n) => er[n] && er[n < 4 ? n + 2 : n + 2]), t = Math.max(BALANS.gebouwen[g.soort].tijdperk, T), kn = this.gebouw(g.soort, t, g.soort === 'stadsmuur' && !recht && tel < 3 ? 'hoek' : 'knoop'), langs = er.findIndex(Boolean), draai = langs < 0 ? 0 : Math.atan2(-RICHTING[langs][1], RICHTING[langs][0]);
    kn.zet(g.x, y, g.z, draai, ...k, 1, knip, kn.hoogte, 0, sch); RICHTING.forEach(([a, b], n) => { if (!er[n]) return; const m = this.gebouw(g.soort, t, n < 4 ? 'recht' : 'schuin'); m.zet(g.x, y, g.z, Math.atan2(-b, a), ...k, 1, knip, m.hoogte, 0, sch); });
  }
  // Tekent een model los op een doorzichtige achtergrond: zo komen alle knopiconen uit het spel zelf.
  icoon(naam, S = 144) {
    const gl = this.gl, [kaal, tp] = naam.split('@'), los = DINGEN.includes(kaal); if (los && !this.ding[kaal]) this.ding[kaal] = this.model(dingModel(kaal)); const hoofd = kaal === 'paardenhoofd'; if (hoofd) naam = 'paard';
    const boot = SCHEPEN.includes(kaal), fig = this.fig[naam], bouwt = !!BALANS.gebouwen[kaal], q = fig || (los ? this.ding[kaal] : boot ? this.schip(kaal) : bouwt ? this.gebouw(kaal, +tp || 0, kaal === 'stadsmuur' ? 'hoek' : 'knoop') : this[naam] || this.puin[naam.slice(4)]), krijger = WAPEN[naam], beleg = BELEG[naam], mens = naam === 'man' || naam === 'vrouw' || !!krijger, ros = krijger?.[3], K = hoofd ? { m: [0, 0.95, 0.42] } : ros ? { m: [0, 0.86, 0.1] } : mens ? { m: [0, 0.76, 0] } : los ? { m: [0, 0, 0] } : q.kader, r = hoofd ? 0.4 : ros ? 0.68 : krijger ? 0.4 : mens ? 0.33 : los ? 0.92 : K.r * (fig ? 0.86 : 0.8), klein = kaal === 'palissade';
    if (!this.icFb) { const ms = gl.createRenderbuffer(), d = gl.createRenderbuffer(), t = gl.createRenderbuffer(); this.icFb = gl.createFramebuffer(); this.icUit = gl.createFramebuffer(); const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER, ms); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, S, S); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icFb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.bindRenderbuffer(gl.RENDERBUFFER, t); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icUit); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t); }
    const naakt = naam === 'bes', VP = M4.keer(M4.recht(-r, r, -r, r, 0.1, 40), M4.kijk(V3.plus(K.m, los ? [1.2, 1.5, 14] : ros || hoofd ? [12, 5, 9] : naam === 'stapel' ? [7, 6, 14] : boot ? [13, 5, 7] : fig ? [7, 6, 14] : [10, 11, 10]), K.m, [0, 1, 0])), ver = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 9, 9, 9, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.icFb); gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = fig ? this.pF : this.w.pM, u = P.u; gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.w.schaduw.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.w.stof); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.w.hoogteT);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSchVP, false, ver); gl.uniform3f(u.uZon, -0.35, 0.72, 0.6); gl.uniform1f(u.uTijd, 0); gl.uniform1f(u.uN, 99); gl.uniform1i(u.uSchaduw, 0); gl.uniform1f(u.uTexel, 0); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.w.witT); gl.uniform1i(u.uMist, 6); gl.uniform1i(u.uStof, 1); gl.uniform4f(u.uSpook, 0, 0, 0, 0);
    q.leeg(); const k = KLEUREN[0], stuurBot = () => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BOTTEN * 3, 1, gl.RGBA, gl.FLOAT, this.botData);
    if (ros) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.botT); gl.uniform1i(u.uBot, 5); gl.uniform1f(u.uBlad, 0); const p = this.fig[ros], h = paardHouding('stil', 0.4); for (let b = 0; b < 12; b++) this.botData.set(h[b], b * 12); stuurBot(); p.leeg(); p.zet(0, 0, 0, 0.3, ...k, 0); p.stuur(); p.teken(); p.leeg(); }
    if (fig) { const h = beleg ? belegHouding(naam, false, 0, 0) : hoofd ? paardHouding('stil', 0.4) : mensHouding('stil', 0.3, false, naam === 'vrouw', krijger?.[2], ros ? ZADEL : 0); if ((naam.startsWith('last') || naam === 'hert')) for (let b = 0; b < BOTTEN; b++) this.botData.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], b * 12); else for (let b = 0; b < BOTTEN; b++) this.botData.set(h[b], b * 12); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.botT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BOTTEN * 3, 1, gl.RGBA, gl.FLOAT, this.botData); gl.uniform1i(u.uBot, 5); gl.uniform1f(u.uBlad, 0); q.zet(0, 0, 0, naam === 'blijde' ? 1.9 : naam === 'stormram' ? 1.1 : 0.3, ...k, 0); }
    else { gl.uniform1i(u.uHoogte, 3); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); gl.uniform1f(u.uTeam, naakt ? 0 : 1); gl.uniform1f(u.uBlad, naakt ? 1 : 0); q.zet(0, 0, 0, 0, ...(naakt ? WIT : k), 1, 9, 1, 0, 0); if (klein) { const h = this.gebouw('palissade', 0, 'recht'); h.leeg(); h.zet(0, 0, 0, 0, ...k, 1, 9, 1, 0, 0); h.zet(0, 0, 0, Math.PI, ...k, 1, 9, 1, 0, 0); h.stuur(); h.teken(); h.leeg(); } }
    q.stuur(); q.teken(); if (krijger) { const w = this.fig[krijger[0]]; w.leeg(); w.zet(0, 0, 0, 0.3, ...k, 0); w.stuur(); w.teken(); w.leeg(); } if (kaal === 'akker') { this.graan.leeg(); this.graan.zet(0, 0, 0, 0, 1, 1, 1, 1, 9, 1, 0, 0); this.graan.stuur(); gl.uniform1f(u.uBlad, 1); gl.uniform1f(u.uTeam, 0); this.graan.teken(); this.graan.leeg(); } q.leeg();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.icFb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.icUit); gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icUit);
    const px = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S); for (let y = 0; y < S; y++) for (let i = 0; i < S * 4; i += 4) { const o = (S - 1 - y) * S * 4 + i, a = px[o + 3]; for (let n = 0; n < 3; n++) d.data[y * S * 4 + i + n] = a ? Math.min(255, px[o + n] * 255 / a) : 0; d.data[y * S * 4 + i + 3] = a; }
    x.putImageData(d, 0, 0); return c.toDataURL('image/png');
  }
  // Brand op een beschadigd gebouw: vlammen op vaste plekken en donkere rook erboven.
  vlammen(g, y, heel, dt, m) {
    const n = heel < 0.3 ? 4 : heel < 0.45 ? 3 : 2, [bx, h, bz, sx, sz] = BRAND[g.soort] || [0, m.hoogte * 0.7, 0, 0.3, 0.3]; for (let i = 0; i < n; i++) { const a = g.id * 1.7 + i * 2.4, x = g.x + bx + Math.cos(a) * sx, z = g.z + bz + Math.sin(a) * sz;
      if (Math.random() < dt * 15) this.deeltjes.push({ x: x + (Math.random() - 0.5) * 0.24, y: y + h, z: z + (Math.random() - 0.5) * 0.24, vx: 0.05, vy: 0.75 + Math.random() * 0.4, vz: 0, m: 0.2, g: -0.17, t: 0, d: 0.75, k: Math.random() < 0.5 ? [1, 0.55, 0.12] : [1, 0.82, 0.3], a: 0.95 });
      if (Math.random() < dt * 4) this.deeltjes.push({ x, y: y + h + 0.5, z, vx: 0.2, vy: 0.65, vz: -0.05, m: 0.16, g: 0.2, t: 0, d: 2.8, k: [0.16, 0.14, 0.13], a: 0.5 }); }
  }
  // Schaduwronde: modelprogramma staat al aan.
  schaduwModellen(u) { const gl = this.gl; for (const q of [...this.vast, ...this.blad]) q.teken(); gl.uniform1f(u.uVolg, 1); gl.uniform1f(u.uKnipZ, 1); this.graan.teken(); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); }
  schaduwFiguren(schVP) { const gl = this.gl; gl.useProgram(this.pFS.p); gl.uniformMatrix4fv(this.pFS.u.uSchVP, false, schVP); gl.uniform1i(this.pFS.u.uBot, 5); for (const q of Object.values(this.fig)) q.teken(); }
  modellen(u) {
    const gl = this.gl; gl.uniform1f(u.uTeam, 1); for (const q of this.vast) q.teken(); gl.uniform1f(u.uVolg, 1); this.akkerM?.teken(); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uTeam, 0);
    gl.uniform1f(u.uBlad, 1); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const q of this.blad) q.teken(); gl.uniform1f(u.uVolg, 1); gl.uniform1f(u.uKnipZ, 1); this.graan.teken(); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(u.uBlad, 0);
  }
  figuren(begin) { const gl = this.gl, u = begin(this.pF); gl.uniform1i(u.uStof, 1); gl.uniform1i(u.uBot, 5); gl.uniform1f(u.uBlad, 0); gl.uniform4f(u.uSpook, 0, 0, 0, 0); for (const q of Object.values(this.fig)) q.teken(); }
  rook(cam) { if (!this.rookRij.aantal) return; const gl = this.gl, P = this.pR, V = cam.V; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, cam.vp); gl.uniform3f(P.u.uRe, V[0], V[4], V[8]); gl.uniform3f(P.u.uOp, V[1], V[5], V[9]); this.rookRij.teken(); }
  balken(cam) { if (!this.balkRij.aantal) return; const gl = this.gl, P = this.pB, V = cam.V; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, cam.vp); gl.uniform3f(P.u.uRe, V[0], V[4], V[8]); gl.uniform3f(P.u.uOp, V[1], V[5], V[9]); gl.uniform1f(P.u.uMaat, Math.max(0.9, cam.afstand / 26)); gl.disable(gl.DEPTH_TEST); this.balkRij.teken(); gl.enable(gl.DEPTH_TEST); }
  // Doorschijnend voorbeeld van een te plaatsen gebouw.
  spookbeeld(begin) {
    const p = this.spook; if (!p) return; const gl = this.gl, B = BALANS.gebouwen[p.soort], T = Math.max(B.tijdperk || 0, this.tijdvan(0)), m = this.gebouw(p.soort, T), g = { i: p.i, j: p.j, maat: B.maat, soort: p.soort }, u = begin(this.w.pM), oud = m.aantal, k = p.ok ? [0.35, 0.95, 0.4] : [1, 0.2, 0.12];
    m.leeg(); if (p.lijn) for (const q of p.lijn) { if (q.ok) m.zet(q.i + 0.5, this.y(q.i + 0.5, q.j + 0.5), q.j + 0.5, 0, ...KLEUREN[0], 1, 9, 1, 0, 0); } else { const hoek = B.poort ? [0, -Math.PI / 2, -Math.PI / 4, Math.PI / 4][this.spel.poortStand(p.i, p.j, 0)] : 0; m.zet(p.i + B.maat / 2, B.plat ? 0 : B.muur ? this.y(p.i + 0.5, p.j + 0.5) : this.grondY(g), p.j + B.maat / 2, hoek, ...KLEUREN[0], 1, 9, 1, 0, 0); } m.stuur(); gl.uniform1i(u.uStof, 1); gl.uniform1f(u.uTeam, 1); gl.uniform1f(u.uBlad, 0); gl.uniform1f(u.uVolg, B.plat ? 1 : 0);
    // Eerst alleen diepte, dan kleur: zo schijnt de achterkant niet door de voorkant.
    gl.depthMask(true); gl.colorMask(false, false, false, false); gl.uniform4f(u.uSpook, 0, 0, 0, 0); m.teken(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); gl.uniform4f(u.uSpook, k[0], k[1], k[2], 0.78); m.teken(); gl.depthFunc(gl.LESS); gl.depthMask(false); gl.uniform4f(u.uSpook, 0, 0, 0, 0); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uTeam, 0); m.aantal = oud;
  }
}

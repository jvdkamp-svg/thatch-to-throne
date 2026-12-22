// Tekent alles wat beweegt of verandert: mensen, dieren, gebouwen, bronnen, rook en selectieringen.
import { programma } from './gl.js';
import * as S from './schaders.js';
import { figuurModellen, mensHouding, schaapHouding, wiekHouding, BOTTEN, FVELD } from './figuren.js';
import { gebouwModellen } from './gebouwen.js';
import { VELDEN } from './modellen.js';
import { hoogteOpKaart } from '../sim/kaart.js';
import { BALANS } from '../balans.js';
import { M4, V3 } from './wiskunde.js';

const RIJEN = 1024;
export const KLEUREN = [[0.075, 0.16, 0.47], [0.5, 0.05, 0.04], [0.9, 0.56, 0.06], [0.08, 0.42, 0.16]];
const WIT = [1, 1, 1];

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
    this.gl = gl; this.w = wereld; this.pF = programma(gl, S.FIGUUR_VS, S.FIGUUR_FS); this.pFS = programma(gl, S.FIGUUR_SCHADUW_VS, S.SCHADUW_TERREIN_FS); this.pR = programma(gl, S.ROOK_VS, S.ROOK_FS);
    const f = figuurModellen(), g = gebouwModellen();
    this.fig = { man: this.figuur(f.man), vrouw: this.figuur(f.vrouw), schaap: this.figuur(f.schaap), wieken: this.figuur(f.wieken) };
    for (const [k, m] of Object.entries(f.tuig)) this.fig['tuig-' + k] = this.figuur(m); for (const [k, m] of Object.entries(f.last)) this.fig['last-' + k] = this.figuur(m);
    this.geb = {}; for (const [k, m] of Object.entries(g.gebouwen)) this.geb[k] = Object.assign(this.model(m.g), { hoogte: m.hoogte, rook: m.rook, wieken: m.wieken });
    this.graan = this.model(g.graan); this.steiger = { 2: this.model(g.steiger[2]), 4: this.model(g.steiger[4]) }; this.bes = this.model(g.bes); this.steen = this.model(g.steen); this.zilver = this.model(g.zilver); this.stronk = this.model(g.stronk); this.stapel = this.model(g.stapel);
    this.bomen = wereld.m.bomen.map((v) => v.map((s) => this.model(null, s)));
    this.vast = [...Object.values(this.geb).filter((q) => q !== this.geb.akker), ...Object.values(this.steiger), this.steen, this.zilver, this.stronk]; this.blad = [this.bes, ...this.bomen.flat()];
    // Bottentextuur: elke figuur een rij.
    this.botData = new Float32Array(RIJEN * BOTTEN * 12); this.botT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.botT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, BOTTEN * 3, RIJEN);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    // Rook
    const vao = gl.createVertexArray(), b = gl.createBuffer(), ib = gl.createBuffer(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    this.rookRij = new Rij(gl, vao, inst, 6, 8); this.deeltjes = []; this.vallend = []; this.spel = null; this.spook = null; this.ringen = [];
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
    this.spel = spel; this.deeltjes.length = 0; this.vallend.length = 0; this.spook = null; this.ringen = []; this.stronken = [];
    spel.boomHout.forEach((h, n) => { if (h <= 0) { this.w.wisBoom(n); this.stronken.push(n); } });
    for (const g of spel.gebouwen.values()) this.w.maakErf(g); for (const b of spel.bronnen.values()) if (b.soort !== 'schaap') this.w.wisPlanten(b.x - 0.6, b.z - 0.6, b.x + 0.6, b.z + 0.6);
  }
  gebeurtenis(v) {
    if (v.soort === 'gebouw') this.w.maakErf(v.g);
    else if (v.soort === 'boomOm') { this.w.wisBoom(v.boom); this.vallend.push({ n: v.boom, t: 0 }); this.stronken.push(v.boom); }
    else if (v.soort === 'klaar') { const g = v.g; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = g.maat * 0.55; this.stof(g.x + Math.cos(a) * r, this.y(g.x, g.z) + 0.15, g.z + Math.sin(a) * r, 0.5); } }
  }
  y(x, z) { return hoogteOpKaart(this.spel.kaart, x, z); }
  stof(x, y, z, m = 0.2) { this.deeltjes.push({ x, y, z, vx: (Math.random() - 0.5) * 0.5, vy: 0.25 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.5, m, g: 0.5, t: 0, d: 0.9, k: [0.72, 0.62, 0.46], a: 0.4 }); }
  grondY(g) { let h = -9; for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) h = Math.max(h, this.y(g.i + a * g.maat, g.j + b * g.maat)); return h; }

  vul(alfa, dt, tijd, zicht) {
    const s = this.spel; for (const q of [...Object.values(this.fig), ...this.vast, ...this.blad, this.geb.akker, this.graan, this.rookRij]) q.leeg(); if (!s) return;
    let rij = 0; const D = this.botData, botten = (h, n) => { const o = rij * BOTTEN * 12; for (let b = 0; b < n; b++) D.set(h[b], o + b * 12); return rij++; };
    for (const e of s.eenheden.values()) {
      const x = e.px + (e.x - e.px) * alfa, z = e.pz + (e.z - e.pz) * alfa; if (!zicht(x, z, 1.2) || rij >= RIJEN - 8) continue;
      const beweegt = Math.abs(e.x - e.px) + Math.abs(e.z - e.pz) > 0.012, last = !e.werk && e.lading && e.lading.aantal >= 1, t = e.anim + alfa / BALANS.tikkenPerSeconde + e.id * 0.37;
      const doe = beweegt ? 'loop' : e.werk || 'stil', r = botten(mensHouding(doe, t, last, e.vrouw), BOTTEN), y = Math.max(-0.24, this.y(x, z)), k = KLEUREN[e.speler];
      this.fig[e.vrouw ? 'vrouw' : 'man'].zet(x, y, z, e.kijk, k[0], k[1], k[2], r); const erbij = (n) => this.fig[n].zet(x, y, z, e.kijk, 1, 1, 1, r);
      if (!beweegt && e.werk) erbij('tuig-' + e.werk); if (last) erbij('last-' + (e.lading.van === 'schaap' ? 'vlees' : e.lading.soort));
      if (e.werk === 'mijn' || e.werk === 'hak' || e.werk === 'bouw') { const f = e.werk === 'hak' ? 0.92 : e.werk === 'mijn' ? 0.78 : 1.7, p = (t * f) % 1; if (p > 0.66 && p < 0.66 + dt * f * 1.02) for (let i = 0; i < 3; i++) this.stof(x + Math.sin(e.kijk) * 0.4, y + (e.werk === 'mijn' ? 0.15 : 0.34), z + Math.cos(e.kijk) * 0.4, 0.05); }
    }
    for (const b of s.bronnen.values()) {
      if (!zicht(b.x, b.z, 1.2)) continue; const deel = Math.max(0, b.rest / BALANS.bronnen[b.soort].aantal);
      if (b.soort === 'schaap') { const x = b.px + (b.x - b.px) * alfa, z = b.pz + (b.z - b.pz) * alfa, h = schaapHouding(tijd + b.id, b.levend && b.loopt, !b.levend, b.levend && !b.loopt && Math.sin(tijd * 0.3 + b.id) > -0.2); this.fig.schaap.zet(x, this.y(x, z), z, b.draai, 1, 1, 1, botten(h, 6)); }
      else if (b.soort === 'bes') this.bes.zet(b.x, this.y(b.x, b.z) - 0.04, b.z, b.draai, 1, 1, 1, 0.92 + (b.id % 5) * 0.05, 9, 1, 0, 0);
      else this[b.soort].zet(b.x, this.y(b.x, b.z) - 0.06 - (1 - deel) * 0.18, b.z, b.draai, 1, 1, 1, 0.82 + deel * 0.3, 9, 1, 0, 0);
    }
    for (const g of s.gebouwen.values()) {
      if (!zicht(g.x, g.z, g.maat + 1.5)) continue; const m = this.geb[g.soort], k = KLEUREN[g.speler];
      if (g.soort === 'akker') { m.zet(g.x, 0, g.z, 0, ...k, 1, g.bouw >= 1 ? 9 : g.bouw, 1, 0, 0); if (g.bouw >= 1 && g.rest > 0) this.graan.zet(g.x, 0, g.z, 0, 1, 1, 1, 1, g.rest / BALANS.bronnen.akker.aantal, 1, 0, 0); continue; }
      const y = this.grondY(g); m.zet(g.x, y, g.z, 0, ...k, 1, g.bouw >= 1 ? 9 : 0.08 + g.bouw * 0.94, m.hoogte, 0, 0); if (g.bouw < 1) this.steiger[g.maat]?.zet(g.x, y, g.z, 0, 1, 1, 1, 1, 9, 1, 0, 0);
      if (m.wieken && g.bouw >= 1) this.fig.wieken.zet(g.x + m.wieken[0], y + m.wieken[1], g.z + m.wieken[2], 0, 1, 1, 1, botten(wiekHouding(tijd * 0.75 + g.id), 1));
      if (g.bouw >= 1) for (const [a, b, c] of m.rook) if (Math.random() < dt * 5) this.deeltjes.push({ x: g.x + a, y: y + b, z: g.z + c, vx: 0.13 + Math.random() * 0.06, vy: 0.42 + Math.random() * 0.12, vz: -0.03, m: 0.09, g: 0.14, t: 0, d: 4.2, k: [0.78, 0.77, 0.75], a: 0.34 });
    }
    for (const n of this.stronken) { const b = s.kaart.bomen[n]; if (zicht(b.x, b.z, 1)) this.stronk.zet(b.x, this.y(b.x, b.z), b.z, b.draai, 1, 1, 1, b.maat, 9, 1, 0, 0); }
    this.vallend = this.vallend.filter((v) => (v.t += dt) < 3.2);
    for (const v of this.vallend) { const b = s.kaart.bomen[v.n], r = this.w.boomRef[v.n], q = Math.min(1, v.t / 1.15); if (v.t > 1.1 && !v.plof) { v.plof = true; for (let i = 0; i < 14; i++) this.stof(b.x + Math.sin(b.draai) * Math.random() * 2, this.y(b.x, b.z) + 0.1, b.z + Math.cos(b.draai) * Math.random() * 2, 0.3); } this.bomen[b.soort][r.q].zet(b.x, this.y(b.x, b.z) - Math.max(0, v.t - 2.2) * 0.9, b.z, b.draai, r.t[0], r.t[1], r.t[2], b.maat * this.w.boomSchaal, 9, 1, q * q * 1.48, 0); }
    this.deeltjes = this.deeltjes.filter((p) => (p.t += dt) < p.d);
    for (const p of this.deeltjes) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = p.t / p.d; this.rookRij.zet(p.x, p.y, p.z, p.m + p.g * p.t, ...p.k, p.a * Math.min(1, q * 8) * (1 - q)); }
    for (const q of [...Object.values(this.fig), ...this.vast, ...this.blad, this.geb.akker, this.graan, this.rookRij]) q.stuur();
    const gl = this.gl; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.botT); if (rij) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BOTTEN * 3, rij, gl.RGBA, gl.FLOAT, D);
  }
  // Tekent een model los op een doorzichtige achtergrond: zo komen alle knopiconen uit het spel zelf.
  icoon(naam, S = 144) {
    const gl = this.gl, fig = this.fig[naam], q = fig || this.geb[naam] || this[naam], mens = naam === 'man' || naam === 'vrouw', K = mens ? { m: [0, 0.76, 0] } : q.kader, r = mens ? 0.33 : K.r * (fig ? 0.86 : 0.8);
    if (!this.icFb) { const ms = gl.createRenderbuffer(), d = gl.createRenderbuffer(), t = gl.createRenderbuffer(); this.icFb = gl.createFramebuffer(); this.icUit = gl.createFramebuffer(); const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER, ms); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, S, S); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icFb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.bindRenderbuffer(gl.RENDERBUFFER, t); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icUit); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t); }
    const naakt = naam === 'bes', VP = M4.keer(M4.recht(-r, r, -r, r, 0.1, 40), M4.kijk(V3.plus(K.m, naam === 'stapel' ? [7, 6, 14] : fig ? [7, 6, 14] : [10, 11, 10]), K.m, [0, 1, 0])), ver = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 9, 9, 9, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.icFb); gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = fig ? this.pF : this.w.pM, u = P.u; gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.w.schaduw.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.w.stof); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.w.hoogteT);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSchVP, false, ver); gl.uniform3f(u.uZon, -0.35, 0.72, 0.6); gl.uniform1f(u.uTijd, 0); gl.uniform1f(u.uN, 99); gl.uniform1i(u.uSchaduw, 0); gl.uniform1f(u.uTexel, 0); gl.uniform1i(u.uStof, 1); gl.uniform4f(u.uSpook, 0, 0, 0, 0);
    q.leeg(); const k = KLEUREN[0];
    if (fig) { const h = mensHouding('stil', 0.3, false, naam === 'vrouw'); if (naam.startsWith('last')) for (let b = 0; b < BOTTEN; b++) this.botData.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], b * 12); else for (let b = 0; b < BOTTEN; b++) this.botData.set(h[b], b * 12); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.botT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BOTTEN * 3, 1, gl.RGBA, gl.FLOAT, this.botData); gl.uniform1i(u.uBot, 5); gl.uniform1f(u.uBlad, 0); q.zet(0, 0, 0, 0.3, ...k, 0); }
    else { gl.uniform1i(u.uHoogte, 3); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); gl.uniform1f(u.uTeam, naakt ? 0 : 1); gl.uniform1f(u.uBlad, naakt ? 1 : 0); q.zet(0, 0, 0, 0, ...(naakt ? WIT : k), 1, 9, 1, 0, 0); }
    q.stuur(); q.teken(); if (naam === 'akker') { this.graan.leeg(); this.graan.zet(0, 0, 0, 0, 1, 1, 1, 1, 9, 1, 0, 0); this.graan.stuur(); gl.uniform1f(u.uBlad, 1); gl.uniform1f(u.uTeam, 0); this.graan.teken(); this.graan.leeg(); } q.leeg();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.icFb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.icUit); gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icUit);
    const px = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S); for (let y = 0; y < S; y++) for (let i = 0; i < S * 4; i += 4) { const o = (S - 1 - y) * S * 4 + i, a = px[o + 3]; for (let n = 0; n < 3; n++) d.data[y * S * 4 + i + n] = a ? Math.min(255, px[o + n] * 255 / a) : 0; d.data[y * S * 4 + i + 3] = a; }
    x.putImageData(d, 0, 0); return c.toDataURL('image/png');
  }
  // Schaduwronde: modelprogramma staat al aan.
  schaduwModellen(u) { const gl = this.gl; for (const q of [...this.vast, ...this.blad]) q.teken(); gl.uniform1f(u.uVolg, 1); gl.uniform1f(u.uKnipZ, 1); this.graan.teken(); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); }
  schaduwFiguren(schVP) { const gl = this.gl; gl.useProgram(this.pFS.p); gl.uniformMatrix4fv(this.pFS.u.uSchVP, false, schVP); gl.uniform1i(this.pFS.u.uBot, 5); for (const q of Object.values(this.fig)) q.teken(); }
  modellen(u) {
    const gl = this.gl; gl.uniform1f(u.uTeam, 1); for (const q of this.vast) q.teken(); gl.uniform1f(u.uVolg, 1); this.geb.akker.teken(); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uTeam, 0);
    gl.uniform1f(u.uBlad, 1); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const q of this.blad) q.teken(); gl.uniform1f(u.uVolg, 1); gl.uniform1f(u.uKnipZ, 1); this.graan.teken(); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(u.uBlad, 0);
  }
  figuren(begin) { const gl = this.gl, u = begin(this.pF); gl.uniform1i(u.uStof, 1); gl.uniform1i(u.uBot, 5); gl.uniform1f(u.uBlad, 0); gl.uniform4f(u.uSpook, 0, 0, 0, 0); for (const q of Object.values(this.fig)) q.teken(); }
  rook(cam) { if (!this.rookRij.aantal) return; const gl = this.gl, P = this.pR, V = cam.V; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, cam.vp); gl.uniform3f(P.u.uRe, V[0], V[4], V[8]); gl.uniform3f(P.u.uOp, V[1], V[5], V[9]); this.rookRij.teken(); }
  // Doorschijnend voorbeeld van een te plaatsen gebouw.
  spookbeeld(begin) {
    const p = this.spook; if (!p) return; const gl = this.gl, B = BALANS.gebouwen[p.soort], m = this.geb[p.soort], g = { i: p.i, j: p.j, maat: B.maat }, u = begin(this.w.pM), oud = m.aantal, k = p.ok ? [0.35, 0.95, 0.4] : [1, 0.2, 0.12];
    m.leeg(); m.zet(p.i + B.maat / 2, B.plat ? 0 : this.grondY(g), p.j + B.maat / 2, 0, ...KLEUREN[0], 1, 9, 1, 0, 0); m.stuur(); gl.uniform1i(u.uStof, 1); gl.uniform1f(u.uTeam, 1); gl.uniform1f(u.uBlad, 0); gl.uniform1f(u.uVolg, B.plat ? 1 : 0);
    // Eerst alleen diepte, dan kleur: zo schijnt de achterkant niet door de voorkant.
    gl.depthMask(true); gl.colorMask(false, false, false, false); gl.uniform4f(u.uSpook, 0, 0, 0, 0); m.teken(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); gl.uniform4f(u.uSpook, k[0], k[1], k[2], 0.78); m.teken(); gl.depthFunc(gl.LESS); gl.depthMask(false); gl.uniform4f(u.uSpook, 0, 0, 0, 0); gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uTeam, 0); m.aantal = oud;
  }
}

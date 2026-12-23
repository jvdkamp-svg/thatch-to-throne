// Zet een kaart uit de simulatie om in teken-klare gegevens en tekent de wereld.
import { programma, textuurReeks, textuur2D, schaduwDoel } from './gl.js';
import * as S from './schaders.js';
import { grondTexturen, stofTexturen, golfTextuur } from './texturen.js';
import { natuurModellen, VELDEN } from './modellen.js';
import { hoogteOpKaart } from '../sim/kaart.js';
import { M4, V3 } from './wiskunde.js';
import { maakRng, glad } from '../kern/rng.js';
import { Levend } from './levend.js';

const BLOK = 8; // tegels per blok; alleen zichtbare blokken worden getekend
export const ZON = V3.norm([-0.62, 1.0, 0.72]);

export class Wereld {
  constructor(gl) {
    this.gl = gl;
    this.pT = programma(gl, S.TERREIN_VS, S.TERREIN_FS);
    this.pM = programma(gl, S.MODEL_VS, S.MODEL_FS);
    this.pW = programma(gl, S.WATER_VS, S.WATER_FS);
    this.pS = programma(gl, S.SCHADUW_VS, S.SCHADUW_FS);
    this.pST = programma(gl, S.SCHADUW_TERREIN_VS, S.SCHADUW_TERREIN_FS);
    this.pK = programma(gl, S.MARK_VS, S.MARK_FS);
    this.grond = textuurReeks(gl, 512, grondTexturen(512));
    this.stof = textuurReeks(gl, 256, stofTexturen(256));
    this.golf = textuur2D(gl, 256, 256, golfTextuur(256), { intern: gl.RGBA8, formaat: gl.RGBA, type: gl.UNSIGNED_BYTE, herhaal: true, mips: true });
    this.schaduw = schaduwDoel(gl, 2048);
    this.soorten = [];
    const m = natuurModellen();
    const maak = (lijst, opt) => lijst.map((v) => v.map((g) => { const s = this.maakSoort(g, opt); this.soorten.push(s); return s; }));
    this.m = {
      bomen: maak(m.bomen, { blad: true, schaduw: true, ver: 999 }),
      rotsen: maak(m.rotsen, { blad: false, schaduw: true, ver: 999 }),
      riet: maak(m.riet, { blad: true, schaduw: false, ver: 999 }),
      planten: maak(m.planten, { blad: true, schaduw: false, ver: 36 }),
    };
    this.witT = textuur2D(gl, 1, 1, new Uint8Array([255, 255, 255, 255]), { intern: gl.RGBA8, formaat: gl.RGBA, type: gl.UNSIGNED_BYTE }); this.mistT = null;
    this.boomSchaal = 1.3; this.levend = new Levend(gl, this);
    this.markering = null; this.markT = 0; this.ringen = [];
    const b = gl.createBuffer(); this.markVao = gl.createVertexArray();
    gl.bindVertexArray(this.markVao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  maakSoort(g, opt) {
    const gl = this.gl, vao = gl.createVertexArray(), f = 4;
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.p, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [4, 6], [4, 10]].forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, VELDEN * f, o * f); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
    const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (const l of [4, 5]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 4) * 16); gl.vertexAttribDivisor(l, 1); }
    gl.bindVertexArray(null);
    return { vao, vb, ib, inst, n: g.i.length, deel: (f) => g.vast + Math.round((g.i.length - g.vast) * f / 6) * 6, ...opt, blokken: null, aantal: 0, buf: null, cap: 0 };
  }

  laad(kaart) {
    const gl = this.gl; this.kaart = kaart;
    if (this.stukken) for (const s of this.stukken) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.vb); }
    for (const t of [this.hoogteT]) if (t) gl.deleteTexture(t);
    const { breed: b, hoogte: h, splat, RAND, R, N } = kaart;
    this.nb = Math.ceil(N / BLOK);

    this.hoogteT = textuur2D(gl, b, b, h, { intern: gl.R16F, formaat: gl.RED, type: gl.FLOAT });

    // Terrein in stukken van 32 roosterpunten.
    const Q = 32, st = Math.ceil((b - 1) / Q); this.stukken = [];
    if (!this.idx) {
      const ix = new Uint16Array(Q * Q * 6); let k = 0;
      for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const p = j * (Q + 1) + i, q = p + Q + 1; ix.set([p, q, q + 1, p, q + 1, p + 1], k); k += 6; }
      this.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.idxN = ix.length;
    }
    for (let sj = 0; sj < st; sj++) for (let si = 0; si < st; si++) {
      const d = new ArrayBuffer((Q + 1) * (Q + 1) * 28), fv = new Float32Array(d), uv = new Uint8Array(d); let o = 0;
      for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++, o += 7) {
        const x = Math.min(b - 1, si * Q + i), z = Math.min(b - 1, sj * Q + j), p = z * b + x;
        const dx = (h[z * b + Math.min(b - 1, x + 1)] - h[z * b + Math.max(0, x - 1)]) * R / 2, dz = (h[Math.min(b - 1, z + 1) * b + x] - h[Math.max(0, z - 1) * b + x]) * R / 2;
        const l = Math.hypot(dx, 1, dz);
        fv[o] = x / R - RAND; fv[o + 1] = h[p]; fv[o + 2] = z / R - RAND; fv[o + 3] = -dx / l; fv[o + 4] = 1 / l; fv[o + 5] = -dz / l;
        for (let k = 0; k < 4; k++) uv[o * 4 + 24 + k] = splat[p * 4 + k];
      }
      const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bindVertexArray(null);
      const m = Q / R; this.stukken.push({ vao, vb, d, si, sj, x: si * m - RAND + m / 2, z: sj * m - RAND + m / 2, r: m * 0.72 });
    }
    // Water: één vlak ter grootte van de kaart met rand.
    if (!this.waterVao) { this.waterVao = gl.createVertexArray(); this.waterB = gl.createBuffer(); }
    gl.bindVertexArray(this.waterVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.waterB);
    const a = -RAND, e = N + RAND; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([a, a, a, e, e, a, e, e]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);

    // Begroeiing per blok klaarzetten.
    const rng = maakRng(kaart.kiem + 5);
    const vul = (groepen, lijst, tintAfwijking, diepte = 0, schaal = 1, ref = null) => {
      const bak = groepen.map((v) => v.map(() => Array.from({ length: this.nb * this.nb }, () => [])));
      for (const o of lijst) {
        const v = groepen[o.soort], q = (rng() * v.length) | 0, bl = Math.min(this.nb - 1, (o.z / BLOK) | 0) * this.nb + Math.min(this.nb - 1, (o.x / BLOK) | 0);
        const t = 1 + (rng() - 0.5) * tintAfwijking, w = (rng() - 0.5) * tintAfwijking * 0.8;
        if (ref) ref.push({ q, bl, o: bak[o.soort][q][bl].length, t: [t + w, t, t - w] });
        bak[o.soort][q][bl].push(o.x, hoogteOpKaart(kaart, o.x, o.z) - diepte, o.z, o.draai, t + w, t, t - w, o.maat * schaal);
      }
      groepen.forEach((v, s) => v.forEach((soort, q) => { soort.blokken = bak[s][q].map((l) => new Float32Array(l)); }));
    };
    this.boomRef = []; vul(this.m.bomen, kaart.bomen, 0.34, 0, this.boomSchaal, this.boomRef); vul(this.m.rotsen, kaart.rotsen, 0.12, 0.04);
    vul(this.m.riet, kaart.riet, 0.2); vul(this.m.planten, kaart.bloemen, 0.2);
    this.sleutel = '';
  }

  // Nevel: het zicht van de speler, zacht overvloeiend in de tijd.
  werkMist(spel, dt) {
    const gl = this.gl, N = this.kaart.N; if (!spel?.mist || spel.uitslag) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.witT); return; }
    if (this.mistVan !== spel) { this.mistVan = spel; this.mistF = new Float32Array(N * N); this.mistB = new Uint8Array(N * N); if (this.mistT) gl.deleteTexture(this.mistT); this.mistT = textuur2D(gl, N, N, this.mistB, { intern: gl.R8, formaat: gl.RED, type: gl.UNSIGNED_BYTE }); dt = 9; this.mistTel = 0; }
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.mistT); if (dt < 1 && ++this.mistTel % 3) return;
    const z = spel.spelers[0].zicht, F = this.mistF, B = this.mistB, q = Math.min(1, dt * 9); for (let t = 0; t < z.length; t++) { const d = z[t] === 2 ? 1 : z[t] ? 0.5 : 0; F[t] += (d - F[t]) * q; B[t] = F[t] * 255; }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RED, gl.UNSIGNED_BYTE, B);
  }
  wisBoom(n) { const r = this.boomRef[n]; this.m.bomen[this.kaart.bomen[n].soort][r.q].blokken[r.bl][r.o + 7] = 0; this.sleutel = ''; }
  wisPlanten(x0, z0, x1, z1) {
    for (let j = Math.max(0, (z0 / BLOK) | 0); j <= Math.min(this.nb - 1, (z1 / BLOK) | 0); j++) for (let i = Math.max(0, (x0 / BLOK) | 0); i <= Math.min(this.nb - 1, (x1 / BLOK) | 0); i++)
      for (const v of this.m.planten) for (const s of v) { const d = s.blokken[j * this.nb + i]; for (let o = 0; o < d.length; o += 8) if (d[o] > x0 && d[o] < x1 && d[o + 2] > z0 && d[o + 2] < z1) d[o + 7] = 0; }
    this.sleutel = '';
  }
  // Rond een gebouw slijt het gras weg tot aangestampte aarde.
  maakErf(g) {
    if (g.soort === 'haven') return;
    const plat = g.soort === 'akker', r = g.maat / 2, m = plat || g.maat === 1 ? 0.1 : 0.35; this.wisPlanten(g.i - m, g.j - m, g.i + g.maat + m, g.j + g.maat + m); if (plat || g.maat === 1) return;
    const { splat, breed: b, RAND, R } = this.kaart, van = (v) => Math.max(0, Math.floor((v + RAND) * R)), i0 = van(g.i - 1.5), i1 = van(g.i + g.maat + 1.5), j0 = van(g.j - 1.5), j1 = van(g.j + g.maat + 1.5);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i / R - RAND - g.x, z = j / R - RAND - g.z, d = Math.max(Math.abs(x), Math.abs(z)) - r + Math.sin(i * 1.7 + j * 2.3) * 0.16, p = (j * b + i) * 4; splat[p] = Math.max(splat[p], 235 * (1 - glad(0, 1.1, d))); splat[p + 3] = Math.min(splat[p + 3], 255 * glad(0, 1, d)); }
    const gl = this.gl, Q = 32; for (const s of this.stukken) { if (s.si * Q > i1 || (s.si + 1) * Q < i0 || s.sj * Q > j1 || (s.sj + 1) * Q < j0) continue; const u = new Uint8Array(s.d); let o = 0; for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++, o += 28) { const p = (Math.min(b - 1, s.sj * Q + j) * b + Math.min(b - 1, s.si * Q + i)) * 4; for (let k = 0; k < 4; k++) u[o + 24 + k] = splat[p + k]; } gl.bindBuffer(gl.ARRAY_BUFFER, s.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.d); }
  }

  // Bepaalt welke blokken binnen beeld (plus schaduwmarge) vallen en vult de buffers.
  kiesZichtbaar(zicht, afstand) {
    const gl = this.gl, nb = this.nb, blokken = [];
    for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) if (zicht((i + 0.5) * BLOK, (j + 0.5) * BLOK, BLOK * 0.72 + 2.4)) blokken.push(j * nb + i);
    const sleutel = blokken.join() + (afstand < 36 ? 'd' : 'v');
    if (sleutel === this.sleutel) return;
    this.sleutel = sleutel;
    for (const s of this.soorten) {
      let n = 0; if (afstand < s.ver) for (const b of blokken) n += s.blokken[b].length;
      s.aantal = n / 8; if (!n) continue;
      if (!s.buf || s.buf.length < n) s.buf = new Float32Array(Math.ceil(n * 1.3 / 8) * 8);
      let o = 0; for (const b of blokken) { s.buf.set(s.blokken[b], o); o += s.blokken[b].length; }
      gl.bindBuffer(gl.ARRAY_BUFFER, s.inst);
      if (s.cap < s.buf.length) { gl.bufferData(gl.ARRAY_BUFFER, s.buf.byteLength, gl.DYNAMIC_DRAW); s.cap = s.buf.length; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.buf, 0, n);
    }
  }

  teken(cam, tijd, b, h, alfa = 1, dt = 0) {
    const gl = this.gl, k = this.kaart;
    const vlakken = cam.zijvlakken();
    const zicht = (x, z, r) => vlakken.every((v) => v[0] * x + v[1] * 0.6 + v[2] * z + v[3] > -r);
    this.kiesZichtbaar(zicht, cam.afstand); const ver = cam.afstand > 36, L = this.levend; L.dichtbij = cam.afstand < 42; L.oog = cam; L.vul(alfa, dt, tijd, zicht);

    this.werkMist(L.spel, dt);
    // Schaduwkaart rond het beeld, vastgezet op hele texels tegen flikkeren.
    const c = cam.beeldKader(), st = Math.min(46, c.straal + 2.5);
    const sv0 = M4.kijk(V3.maal(ZON, 60), [0, 0, 0], [0, 1, 0]);
    const lx = sv0[0] * c.x + sv0[4] * 0.6 + sv0[8] * c.z, ly = sv0[1] * c.x + sv0[5] * 0.6 + sv0[9] * c.z, lz = sv0[2] * c.x + sv0[6] * 0.6 + sv0[10] * c.z;
    const tx = st * 2 / this.schaduw.maat, sx = Math.round(lx / tx) * tx, sy = Math.round(ly / tx) * tx;
    const zp = -(lz + sv0[14]);
    const schVP = M4.keer(M4.recht(sx - st, sx + st, sy - st, sy + st, zp - st * 1.1 - 6, zp + st * 1.1 + 6), sv0);

    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.schaduw.fb); gl.viewport(0, 0, this.schaduw.maat, this.schaduw.maat);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.uSchVP, false, schVP); gl.uniform1f(this.pS.u.uTijd, tijd);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.stof); gl.uniform1i(this.pS.u.uStof, 1);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.hoogteT); gl.uniform1i(this.pS.u.uHoogte, 3); gl.uniform2f(this.pS.u.uRandN, k.RAND + 0.5 / k.R, k.breed / k.R); gl.uniform1f(this.pS.u.uVolg, 0); gl.uniform1f(this.pS.u.uKnipZ, 0); gl.vertexAttrib4f(6, 9, 1, 0, 0);
    for (const s of this.soorten) if (s.schaduw && s.aantal) { gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.deel(ver ? 0.4 : 0.62), gl.UNSIGNED_SHORT, 0, s.aantal); }
    L.schaduwModellen(this.pS.u); L.schaduwFiguren(schVP);
    gl.useProgram(this.pST.p); gl.uniformMatrix4fv(this.pST.u.uSchVP, false, schVP);
    const zichtbaar = this.stukken.filter((s) => zicht(s.x, s.z, s.r + 2));
    for (const s of zichtbaar) { gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, this.idxN, gl.UNSIGNED_SHORT, 0); }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, b, h);
    gl.clearColor(0.045, 0.06, 0.085, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.schaduw.t);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.grond);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.hoogteT);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.golf);
    const begin = (P) => {
      gl.useProgram(P.p); const u = P.u;
      gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uSchVP, false, schVP);
      gl.uniform3fv(u.uZon, ZON); if (u.uOog) gl.uniform3fv(u.uOog, cam.oog);
      gl.uniform1f(u.uTijd, tijd); gl.uniform1f(u.uN, k.N); gl.uniform1i(u.uSchaduw, 0); gl.uniform1i(u.uMist, 6); gl.uniform1f(u.uTexel, 1 / this.schaduw.maat);
      if (u.uHoogte) { gl.uniform1i(u.uHoogte, 3); gl.uniform2f(u.uRandN, k.RAND + 0.5 / k.R, k.breed / k.R); } if (u.uVolg) { gl.uniform1f(u.uVolg, 0); gl.uniform1f(u.uKnipZ, 0); gl.uniform1f(u.uTeam, 0); gl.uniform4f(u.uSpook, 0, 0, 0, 0); }
      return u;
    };
    // Bomen en gebouwen eerst: die dekken veel terrein af, dat scheelt rekenwerk per pixel. Daarna de silhouetten van wie erachter staat.
    const loof = (kies) => { gl.uniform1i(u.uStof, 1); gl.uniform1f(u.uBlad, 1); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const s of this.soorten) if (s.blad && s.aantal && kies(s)) { gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, ver ? s.deel(0.7) : s.n, gl.UNSIGNED_SHORT, 0, s.aantal); } gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(u.uBlad, 0); };
    let u = begin(this.pM); loof((s) => s.schaduw);
    for (const s of this.soorten) if (!s.blad && s.aantal) { gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, s.aantal); }
    L.modellen(u); L.silhouetten(cam); u = begin(this.pM); loof((s) => !s.schaduw); L.figuren(begin);

    u = begin(this.pT); gl.uniform1i(u.uGrond, 2);
    for (const s of zichtbaar) { gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, this.idxN, gl.UNSIGNED_SHORT, 0); }

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    this.tekenRingen(cam);
    u = begin(this.pW); gl.uniform1i(u.uGolf, 4);
    gl.uniform2f(u.uStroom, 0.8, 0.6);
    gl.bindVertexArray(this.waterVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    L.spookbeeld(begin); L.rook(cam); L.balken(cam);
    if (this.markering && this.markT > 0) { gl.disable(gl.DEPTH_TEST); this.tekenMark(cam, this.markering.x, this.markering.z, 0.35 + 0.35 * this.markT, 0, this.markering.kl || [1, 0.86, 0.45], Math.min(1, this.markT * 1.6)); gl.enable(gl.DEPTH_TEST); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  tekenMark(cam, x, z, r, vorm, kl, dek = 1) {
    const gl = this.gl, k = this.kaart, P = this.pK, d = Math.max(0.3, r), y = (a, b) => Math.max(0, hoogteOpKaart(k, a, b)); gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, cam.vp);
    gl.uniform4f(P.u.uPlek, x, y(x, z), z, r); gl.uniform4f(P.u.uH, (y(x + d, z) - y(x - d, z)) / (2 * d), (y(x, z + d) - y(x, z - d)) / (2 * d), 0, 0);
    gl.uniform1i(P.u.uVorm, vorm); gl.uniform3fv(P.u.uKl, kl); gl.uniform1f(P.u.uDek, dek); gl.bindVertexArray(this.markVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  tekenRingen(cam) { for (const r of this.ringen) this.tekenMark(cam, r.x, r.z, r.r, r.vorm, r.kl, r.dek ?? 1); }
}

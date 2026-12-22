// Schildert de menubeelden: het tafereel (leger bij zonsopkomst) en de titel. Draait alleen bij het maken, niet in het spel.
import { figuurModellen, mensHouding, FVELD, BOTTEN } from '../src/gl/figuren.js';
import { programma, textuurReeks, textuur2D } from '../src/gl/gl.js';
import { stofTexturen } from '../src/gl/texturen.js';
import { M4, V3 } from '../src/gl/wiskunde.js';
import { maakRng, fbm, klem, glad } from '../src/kern/rng.js';

const KOP = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
`;
const RUIS = `
float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; mat2 m = mat2(.8,.6,-.6,.8); for (int i = 0; i < 7; i++) { s += a * ru(p); p = m * p * 2.03 + 7.1; a *= .5; } return s; }
`;
const HEMEL = `
uniform vec2 uZon; // richting van de zon: x opzij, y omhoog (tangens)
vec3 gloed(vec2 d){ // kleur van de lucht zonder wolken
  float h = d.y; vec3 c = mix(vec3(.80,.33,.09), vec3(.46,.17,.075), smoothstep(.05,.36,h)); c = mix(c, vec3(.13,.075,.07), smoothstep(.26,.66,h)); c = mix(c, vec3(.03,.026,.034), smoothstep(.5,1.05,h));
  float r = length((d - uZon) * vec2(1.,1.25)); c += vec3(1.,.46,.12) * .62 * exp(-r * 4.6) + vec3(1.,.72,.34) * 1.9 * exp(-r * 17.) + vec3(1.,.74,.36) * 3. * smoothstep(.034,.026,r); return c;
}`;
const HEMEL_FS = KOP + RUIS + HEMEL + `
in vec2 vP; out vec4 uit; uniform vec2 uTan; uniform float uPitch, uKasteel;
float dichtheid(vec2 q){ vec2 w = vec2(fb(q * .9 + 3.), fb(q * .9 + 9.)); return fb(q + w * 1.15); }
float rug(float x, float f, float k){ return fb(vec2(x * f + k, k * 1.7)) ; }
float blok(vec2 p, vec2 m, vec2 h){ vec2 q = abs(p - m) - h; return step(max(q.x, q.y), 0.); }
float toren(vec2 p, float x, float b, float h, float y0){ float a = blok(p, vec2(x, y0 + h * .5), vec2(b, h * .5)); a = max(a, blok(p, vec2(x, y0 + h), vec2(b * 1.22, b * .32))); for (int i = -1; i <= 1; i++) a = max(a, blok(p, vec2(x + float(i) * b * .85, y0 + h + b * .5), vec2(b * .24, b * .34))); return a; }
void main(){
  float pi = uPitch; vec3 v = normalize(vec3(vP * uTan, -1.)); v = vec3(v.x, v.y * cos(pi) - v.z * sin(pi), v.y * sin(pi) + v.z * cos(pi)); vec2 d = v.xy / -min(v.z, -.05);
  vec3 c = gloed(d);
  // Twee wolkenlagen die naar de einder toe platter worden; randen naar de zon toe lichten op.
  for (int L = 0; L < 2; L++) {
    float s = L == 0 ? 1. : 1.9, y = max(d.y, .0) + (L == 0 ? .17 : .1); vec2 q = vec2(d.x / y * .62, 1.35 / y) * s + float(L) * 13.7; q.y *= .8;
    float n = dichtheid(q), a = smoothstep(L == 0 ? .47 : .50, L == 0 ? .70 : .72, n);
    vec2 naar = normalize(uZon - d + 1e-4); vec2 stap = vec2(naar.x / y * .62, -naar.y * 1.0 / (y * y)) * .035 * s; float dik = 0.; for (int i = 1; i <= 5; i++) dik += smoothstep(.46, .72, dichtheid(q + stap * float(i)));
    float licht = exp(-dik * .62), nabij = exp(-length(d - uZon) * 1.5);
    vec3 don = mix(vec3(.04,.029,.034), vec3(.17,.07,.045), nabij * .9), lic = mix(vec3(.42,.19,.10), vec3(1.7,.82,.27), nabij); vec3 k = mix(don, lic, licht * (.32 + .95 * nabij)); k += lic * .55 * smoothstep(.02,.3,a) * (1. - smoothstep(.3,.75,a)) * (.25 + nabij);
    c = mix(c, k, a * (L == 0 ? .93 : .7) * smoothstep(-.02, .1, d.y));
  }
  // Verre heuvels in de nevel, met een burcht.
  for (int i = 0; i < 4; i++) { float f = float(i), h = .155 - f * .024 + (i < 3 ? (.185 - f * .035) * exp(-pow((d.x - uKasteel) / (.2 + f * .06), 2.)) : 0.) + (rug(d.x, 2.1 + f * 1.3, f * 5. + 2.) - .5) * (.15 - f * .018); vec3 k = mix(vec3(.27,.115,.06), vec3(.045,.028,.025), f / 3.2); k = mix(k, vec3(.85,.38,.12), exp(-abs(d.x - uZon.x) * 4.) * (.5 - f * .12));
    float m = smoothstep(.0016, -.0016, d.y - h);
    if (i == 1) { float x = uKasteel, y0 = .155 - .024 + .15 + (rug(x, 3.4, 7.) - .5) * .132 - .014; vec2 p = d; float b = max(blok(p, vec2(x, y0 + .022), vec2(.075, .026)), toren(p, x - .072, .013, .066, y0)); b = max(b, toren(p, x + .074, .014, .058, y0)); b = max(b, toren(p, x + .012, .019, .112, y0)); b = max(b, toren(p, x - .03, .011, .083, y0)); b = max(b, toren(p, x + .046, .010, .078, y0)); m = max(m, b); }
    float nevel = smoothstep(h - .085, h, d.y); c = mix(c, mix(k * 1.1 + vec3(.05,.022,.008), k, nevel), m); }
  uit = vec4(c, 1.);
}`;
const VLAK_VS = KOP + `layout(location=0) in vec2 aPos; out vec2 vP; void main(){ vP = aPos; gl_Position = vec4(aPos, .9999, 1.); }`;
const LICHT = HEMEL + `
uniform vec3 uOog; in vec3 vW, vN;
vec3 belicht(vec3 alb, vec3 n, float ao, float glans){
  vec3 L = normalize(vec3(uZon.x, uZon.y + .10, -1.)), v = normalize(uOog - vW); if (dot(n, v) < 0.) n = -n;
  float d = max(dot(n, L), 0.), ra = pow(1. - max(dot(n, v), 0.), 3.), door = max(dot(-v, L), 0.);
  vec3 c = alb * (vec3(.075,.06,.07) * (n.y * .5 + .75) + vec3(.15,.075,.045) * max(dot(n, normalize(vec3(.3,.5,.9))), 0.)) * ao;
  c += alb * vec3(1.,.5,.18) * 3.1 * d * ao + vec3(1.,.5,.18) * 1.25 * ra * pow(door, 5.) * (.85 + glans) * smoothstep(-.35, .4, dot(n, L) + .35) * ao; return c;
}
vec3 waas(vec3 c){ float z = -(vW.z - uOog.z); vec2 d = (vW.xy - uOog.xy) / z; return mix(c, gloed(vec2(d.x, max(d.y, .06))) * .5, smoothstep(6.5, 24., z) * .7); }
`;
const MENS_VS = KOP + `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aUv; layout(location=3) in vec4 aK; layout(location=4) in vec4 aBot;
uniform mat4 uVP; uniform mat3x4 uB[${BOTTEN}]; uniform vec4 uPlek; uniform vec3 uKleur; out vec3 vW, vN, vUv; out vec4 vK; out float vM;
vec3 dr(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c); }
void main(){ mat3x4 m = uB[int(aBot.x + .5)] * (1. - aBot.z) + uB[int(aBot.y + .5)] * aBot.z; vec3 p = dr(vec4(aPos, 1.) * m, uPlek.w) + uPlek.xyz; vW = p; vN = dr(vec4(aNor, 0.) * m, uPlek.w); vUv = aUv; vK = vec4(aK.rgb * aK.rgb * mix(vec3(1.), uKleur, aBot.w), aK.a); vM = aBot.w; gl_Position = uVP * vec4(p, 1.); }`;
const MENS_FS = KOP + LICHT + `uniform sampler2DArray uStof; in vec3 vUv; in vec4 vK; in float vM; out vec4 uit; void main(){ vec3 t = texture(uStof, vUv).rgb; uit = vec4(waas(belicht(t * vK.rgb, normalize(vN), vK.a, abs(vUv.z) < .5 ? .5 : .1)), 1.); }`;
const LAND_VS = KOP + `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aK; uniform mat4 uVP; out vec3 vW, vN; out vec4 vK; void main(){ vW = aPos; vN = aNor; vK = aK; gl_Position = uVP * vec4(aPos, 1.); }`;
const LAND_FS = KOP + RUIS + LICHT + `in vec4 vK; out vec4 uit; void main(){ vec3 a = vK.rgb; if (vK.a < 0.) { float n = fb(vW.xz * 3.), m = fb(vW.xz * vec2(22., 9.)); a = mix(vec3(.02,.02,.009), vec3(.055,.042,.018), n * .6 + m * .4); } vec3 c = belicht(a, normalize(vN), 1., 0.); if (vK.a > 0.) c += a * vec3(1.,.6,.22) * 1.5 * vK.a * pow(max(dot(normalize(vW - uOog), normalize(vec3(uZon, -1.))), 0.), 7.); uit = vec4(waas(c), 1.); }`;
const VLAG_FS = KOP + LICHT + `in vec4 vK; uniform sampler2D uDoek; out vec4 uit; void main(){ vec4 t = texture(uDoek, vK.xy); if (t.a < .5) discard; vec3 a = t.rgb; vec3 c = belicht(a, normalize(vN), 1., 0.); c += a * vec3(1.,.5,.2) * .8 * pow(max(dot(normalize(vW - uOog), normalize(vec3(uZon, -1.))), 0.), 3.); uit = vec4(waas(c), 1.); }`;

const heuvel = (x, z) => { const t = glad(-0.5, -6.2, z), n = glad(-6.2, -15, z); return 1.28 * t - 1.0 * n + fbm(x * 0.35, z * 0.35, 5, 3) * 0.2 * t - 0.022 * x * x * (0.4 + 0.6 * t) + x * 0.02; };

function banierDoek() { // vermiljoen doek met kroon boven een gevel, gerafelde onderkant
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#7d1c12'; x.beginPath(); x.moveTo(0, 0); x.lineTo(256, 0); x.lineTo(256, 400); x.lineTo(192, 505); x.lineTo(128, 425); x.lineTo(64, 505); x.lineTo(0, 400); x.fill(); x.save(); x.clip();
  x.strokeStyle = '#d49a35'; x.lineWidth = 26; x.stroke(); x.fillStyle = '#e0a83e'; x.beginPath(); x.moveTo(62, 170); x.lineTo(54, 92); x.lineTo(92, 128); x.lineTo(128, 72); x.lineTo(164, 128); x.lineTo(202, 92); x.lineTo(194, 170); x.fill(); x.fillRect(60, 180, 136, 16);
  x.lineWidth = 24; x.beginPath(); x.moveTo(50, 312); x.lineTo(128, 236); x.lineTo(206, 312); x.stroke(); x.fillRect(84, 306, 88, 50); x.restore(); return x.getImageData(0, 0, 256, 512).data;
}

export function schilderTafereel(c, B, H, { brandpunt, pitch, zon, kasteel, breedte, kiem = 3 }) {
  c.width = B; c.height = H; const gl = c.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false }), rng = maakRng(kiem);
  const tan = [B / 2 / brandpunt, H / 2 / brandpunt], oog = [0, 0.55, 0], kijk = [0, 0.55 + Math.sin(pitch), -Math.cos(pitch)], VP = M4.keer(M4.perspectief(2 * Math.atan(tan[1]), B / H, 0.2, 80), M4.kijk(oog, kijk, [0, 1, 0]));
  const zet = (P, extra = {}) => { gl.useProgram(P.p); if (P.u.uVP) gl.uniformMatrix4fv(P.u.uVP, false, VP); if (P.u.uZon) gl.uniform2fv(P.u.uZon, zon); if (P.u.uOog) gl.uniform3fv(P.u.uOog, oog); for (const [k, v] of Object.entries(extra)) gl.uniform1f(P.u[k], v); return P.u; };
  const vao = (data, ind, velden, st) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); velden.forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st * 4, o * 4); }); if (ind) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ind, gl.STATIC_DRAW); } return a; };
  gl.viewport(0, 0, B, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // Hemel
  const pH = programma(gl, VLAK_VS, HEMEL_FS); let u = zet(pH, { uPitch: pitch, uKasteel: kasteel }); gl.uniform2fv(u.uTan, tan); gl.bindVertexArray(vao(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), null, [[2, 0]], 2)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // Heuvel met gras
  const d = [], ix = [], NX = 160, NZ = 120, BR = breedte + 3, nor = (x, z) => V3.norm([heuvel(x - 0.03, z) - heuvel(x + 0.03, z), 0.06, heuvel(x, z - 0.03) - heuvel(x, z + 0.03)]);
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = (i / NX * 2 - 1) * BR, z = -0.3 - j / NZ * 17; d.push(x, heuvel(x, z), z, ...nor(x, z), 0, 0, 0, -1); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = j * (NX + 1) + i; ix.push(p, p + 1, p + NX + 2, p, p + NX + 2, p + NX + 1); }
  const pL = programma(gl, LAND_VS, LAND_FS), V3K = [[3, 0], [3, 3], [4, 6]]; zet(pL); gl.bindVertexArray(vao(new Float32Array(d), new Uint16Array(ix), V3K, 10)); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
  const g = []; for (let i = 0; i < 230000; i++) { const q = rng(), z = -0.42 * Math.exp(q * Math.log(7.9 / 0.42)), x = (rng() * 2 - 1) * Math.min(BR, 0.15 - z * tan[0] * 1.3), y = heuvel(x, z), n = fbm(x * 0.8, z * 0.8, 9, 2), h = (0.05 + rng() * 0.075) * klem(-z / 5.2, 0.1, 1) * (1 + n * 1.2) * (rng() < 0.04 ? 2.1 : 1), a = rng() * 6.28, b = (0.003 + rng() * 0.0025) * klem(-z / 5.2, 0.12, 1), bx = (rng() - 0.35) * h * 0.8, bz = (rng() - 0.5) * h * 0.5, f = 0.6 + rng() * 0.8, k = rng() < 0.3 ? [0.17 * f, 0.105 * f, 0.036 * f] : [0.055 * f, 0.055 * f, 0.018 * f], N = V3.norm([Math.cos(a), 0.4, Math.sin(a)]), cx = Math.cos(a) * b, cz = Math.sin(a) * b;
    const A = [x - cx, y - 0.01, z - cz], C = [x + cx, y - 0.01, z + cz], M = [x + bx * 0.4, y + h * 0.6, z + bz * 0.4], T = [x + bx, y + h, z + bz]; for (const [p, w] of [[A, 0.1], [C, 0.1], [M, 0.5], [M, 0.5], [C, 0.1], [T, 1]]) g.push(...(w === 0.5 ? [p[0] + cx * 0.6, p[1], p[2]] : p), ...N, ...k, w); }
  gl.bindVertexArray(vao(new Float32Array(g), null, V3K, 10)); gl.drawArrays(gl.TRIANGLES, 0, g.length / 10);
  // Leger
  const F = figuurModellen(), pM = programma(gl, MENS_VS, MENS_FS), st = textuurReeks(gl, 256, stofTexturen(256)), M = {}; for (const [n, m] of Object.entries({ knuppelaar: F.knuppelaar, speerdrager: F.speerdrager, boogschutter: F.boogschutter, speer: F.tuig.speer, knuppel: F.tuig.knuppel, boog: F.tuig.boog })) M[n] = { v: vao(m.p, m.i, [[3, 0], [3, 3], [3, 6], [4, 9], [4, 13]], FVELD), n: m.i.length };
  u = zet(pM); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, st); gl.uniform1i(u.uStof, 1); const bot = gl.getUniformLocation(pM.p, 'uB[0]'), vlaggen = [], stap = 0.62;
  for (let r = 0; r < 9; r++) { const z = -5.75 - r * 0.72, n = Math.ceil((breedte * (1 + r * 0.12)) / stap); for (let i = -n; i <= n; i++) {
    if (r === 0 && rng() < 0.12) continue; const x = (i + (r % 2) * 0.5) * stap + (rng() - 0.5) * 0.17, zz = z + (rng() - 0.5) * 0.2, w = rng(), soort = r > 0 && w < 0.72 ? 'speerdrager' : r === 0 ? (w < 0.5 ? 'speerdrager' : w < 0.78 ? 'knuppelaar' : 'boogschutter') : 'boogschutter', wp = { speerdrager: 'speer', knuppelaar: 'knuppel', boogschutter: 'boog' }[soort], y = heuvel(x, zz) - 0.015;
    const h = mensHouding(rng() < 0.25 ? 'loop' : 'stil', rng() * 20, false, false, wp), m = new Float32Array(BOTTEN * 12); for (let b = 0; b < BOTTEN; b++) m.set(h[b], b * 12);
    gl.uniformMatrix3x4fv(bot, false, m); gl.uniform4f(u.uPlek, x, y, zz, 0.5 + (rng() - 0.5) * 0.7); gl.uniform3f(u.uKleur, 0.36, 0.055, 0.035); for (const q of [M[soort], M[wp]]) { gl.bindVertexArray(q.v); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0); }
    if (r > 0 && r % 2 && ((i + r * 2) % 5 === 0)) vlaggen.push([x + 0.22, y, zz]); } }
  // Banieren
  const pV = programma(gl, LAND_VS, VLAG_FS), dk = textuur2D(gl, 256, 512, new Uint8Array(banierDoek().buffer), { intern: gl.SRGB8_ALPHA8, formaat: gl.RGBA, type: gl.UNSIGNED_BYTE, mips: true });
  for (const [x, y, z] of vlaggen) {
    const p = [], hoog = 2.15 + rng() * 0.35, br = 0.44, lg = 0.86, f0 = rng() * 6, NN = 14, P = (a, b) => [x + 0.03 + a * br, y + hoog - b * lg - a * 0.03, z + Math.sin(a * 4.2 + b * 2.4 + f0) * 0.075 * (0.25 + a) + b * 0.1 * Math.sin(f0)];
    for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const s = P(a / NN, b / NN), t = V3.min(P(a / NN + 0.01, b / NN), s), v = V3.min(P(a / NN, b / NN + 0.01), s); return [...s, ...V3.norm(V3.kruis(t, v)), a / NN, b / NN, 0, 0]; }); p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    zet(pV); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, dk); gl.uniform1i(pV.u.uDoek, 2); gl.bindVertexArray(vao(new Float32Array(p), null, V3K, 10)); gl.drawArrays(gl.TRIANGLES, 0, p.length / 10);
    const s = [], stok = (a, b, ra, rb, k) => { const as = V3.norm(V3.min(b, a)), X = V3.norm(V3.kruis([0.1, 0.2, 1], as)), Y = V3.kruis(as, X); for (let i = 0; i < 7; i++) { const R = (t, c0, r) => { const n = V3.plus(V3.maal(X, Math.cos(t)), V3.maal(Y, Math.sin(t))); return [...V3.plus(c0, V3.maal(n, r)), ...n, ...k, 0.3]; }, t0 = i / 7 * 6.283, t1 = (i + 1) / 7 * 6.283; s.push(...R(t0, a, ra), ...R(t1, a, ra), ...R(t1, b, rb), ...R(t0, a, ra), ...R(t1, b, rb), ...R(t0, b, rb)); } };
    stok([x, y, z], [x, y + hoog + 0.12, z], 0.017, 0.015, [0.12, 0.07, 0.04]); stok([x - 0.05, y + hoog + 0.0, z], [x + br + 0.07, y + hoog - 0.02, z], 0.012, 0.012, [0.12, 0.07, 0.04]); stok([x, y + hoog + 0.1, z], [x, y + hoog + 0.28, z], 0.035, 0.002, [0.55, 0.36, 0.12]);
    zet(pL); gl.bindVertexArray(vao(new Float32Array(s), null, V3K, 10)); gl.drawArrays(gl.TRIANGLES, 0, s.length / 10);
  }
  gl.finish();
  // Nabewerking: tegenlicht dat uitvloeit, warme filmkleur en donkere randen.
  const uit = document.createElement('canvas'); uit.width = B; uit.height = H; const x = uit.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); const im = x.getImageData(0, 0, B, H), a = im.data;
  for (let i = 0; i < a.length; i += 4) { let r = a[i] / 255, q = a[i + 1] / 255, b = a[i + 2] / 255; const f = (v) => Math.pow(klem(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 0, 1), 1 / 2.05); r = f(r * 0.7); q = f(q * 0.67); b = f(b * 0.66); const l = r * 0.3 + q * 0.59 + b * 0.11; a[i] = (l + (r - l) * 0.94) * 255; a[i + 1] = (l + (q - l) * 0.94) * 255; a[i + 2] = (l + (b - l) * 0.94) * 255; }
  x.putImageData(im, 0, 0); const bl = document.createElement('canvas'); bl.width = B; bl.height = H; const y = bl.getContext('2d'); y.filter = `brightness(.62) contrast(2.1) blur(${B * 0.022}px)`; y.drawImage(uit, 0, 0); x.globalCompositeOperation = 'screen'; x.globalAlpha = 0.42; x.drawImage(bl, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; return uit;
}

// ---------- Titel ----------
// Romeinse kapitalen met uitlopende stammen, als gevulde vormen in een vak van hoogte 1.
const stam = (P, x0, y0, x1, y1, w, f0 = 1.65, f1 = 1.65) => { // stam van onder naar boven die aan de uiteinden uitloopt
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, h = w / 2, p = (t, s) => [x0 + dx * t + nx * s, y0 + dy * t + ny * s]; const q = (a, b) => P.quadraticCurveTo(a[0], a[1], b[0], b[1]);
  P.moveTo(...p(0, -h * f0)); q(p(0.14, -h * 1.02), p(0.42, -h * 0.94)); P.lineTo(...p(0.58, -h * 0.94)); q(p(0.86, -h * 1.02), p(1, -h * f1)); q(p(0.975, 0), p(1, h * f1)); q(p(0.86, h * 1.02), p(0.58, h * 0.94)); P.lineTo(...p(0.42, h * 0.94)); q(p(0.14, h * 1.02), p(0, h * f0)); q(p(0.025, 0), p(0, -h * f0)); P.closePath(); };
const LETTERS = {
  T: [0.82, (P) => { stam(P, 0.41, 0, 0.41, 0.97, 0.21); stam(P, 0.0, 0.9, 0.82, 0.9, 0.145, 2.1, 2.1); }],
  H: [0.86, (P) => { stam(P, 0.15, 0, 0.15, 1, 0.205); stam(P, 0.71, 0, 0.71, 1, 0.205); stam(P, 0.12, 0.52, 0.74, 0.52, 0.13, 1, 1); }],
  A: [0.9, (P) => { stam(P, 0.09, 0, 0.42, 1.02, 0.14, 1.9, 1.1); stam(P, 0.8, 0, 0.45, 1.02, 0.215, 1.6, 0.9); stam(P, 0.2, 0.31, 0.68, 0.31, 0.12, 1, 1); }],
  O: [0.92, (P) => ring(P, 0.46, 0.5, 0.45, 0.515, 0.255, 0.375)],
  C: [0.86, (P) => { ring(P, 0.46, 0.5, 0.45, 0.515, 0.25, 0.375, 0.86); stam(P, 0.79, 0.62, 0.79, 0.95, 0.075, 0.8, 1.9); }],
  R: [0.84, (P) => { stam(P, 0.15, 0, 0.15, 1, 0.205); bocht(P, 0.13, 0.98, 0.46, 0.5); stam(P, 0.84, -0.02, 0.4, 0.5, 0.19, 1.5, 0.9); }],
  N: [0.92, (P) => { stam(P, 0.13, 0, 0.13, 1, 0.15); stam(P, 0.79, 0, 0.79, 1, 0.15); stam(P, 0.78, -0.01, 0.13, 1.0, 0.215, 0.9, 1.2); }],
  E: [0.72, (P) => { stam(P, 0.15, 0, 0.15, 1, 0.205); stam(P, 0.1, 0.925, 0.66, 0.925, 0.13, 1, 2.3); stam(P, 0.1, 0.5, 0.58, 0.5, 0.115, 1, 2.1); stam(P, 0.1, 0.075, 0.7, 0.075, 0.13, 1, 2.4); }],
};
function ring(P, x, y, rx, ry, ix, iy, open = 0) { const a = open ? 0.62 : 0; P.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); P.ellipse(x, y, rx, ry, 0, a, 6.2832 - a); if (open) { P.ellipse(x + 0.035, y, ix, iy, 0, 6.2832 - a * 1.1, a * 1.1, true); P.closePath(); } else { P.closePath(); P.moveTo(x + ix, y); P.ellipse(x, y, ix, iy, 0, 6.2832, 0, true); P.closePath(); } }
function bocht(P, x, y1, b, h) { const y0 = y1 - h - 0.05; P.moveTo(x, y1); P.lineTo(x + b * 0.45, y1); P.bezierCurveTo(x + b * 1.62, y1, x + b * 1.62, y0, x + b * 0.45, y0); P.lineTo(x, y0); P.lineTo(x, y0 + 0.115); P.lineTo(x + b * 0.4, y0 + 0.115); P.bezierCurveTo(x + b * 1.0, y0 + 0.115, x + b * 1.0, y1 - 0.115, x + b * 0.4, y1 - 0.115); P.lineTo(x, y1 - 0.115); P.closePath(); }

function afstand(m, B, H) { // exacte afstand tot de dichtstbijzijnde nul (Felzenszwalb)
  const G = 1e12, f = new Float64Array(B * H), D = (n, lees, schrijf) => { const v = new Int32Array(n), z = new Float64Array(n + 1), q = new Float64Array(n); for (let i = 0; i < n; i++) q[i] = lees(i); let k = 0; v[0] = 0; z[0] = -G; z[1] = G; for (let i = 1; i < n; i++) { let s; do { const r = v[k]; s = (q[i] + i * i - q[r] - r * r) / (2 * i - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = i; z[k] = s; z[k + 1] = G; } k = 0; for (let i = 0; i < n; i++) { while (z[k + 1] < i) k++; schrijf(i, (i - v[k]) ** 2 + q[v[k]]); } };
  for (let i = 0; i < B * H; i++) f[i] = m[i] ? G / 1e3 : 0; for (let x = 0; x < B; x++) D(H, (y) => f[y * B + x], (y, w) => { f[y * B + x] = w; }); for (let y = 0; y < H; y++) D(B, (x) => f[y * B + x], (x, w) => { f[y * B + x] = w; }); const uit = new Float32Array(B * H); for (let i = 0; i < uit.length; i++) uit[i] = Math.sqrt(f[i]); return uit;
}

function vaag(d, B, H, S) { let a = d; for (let k = 0; k < 2; k++) { const r = Math.max(1, Math.round(S * 0.55)), t = new Float32Array(a.length), u = new Float32Array(a.length); for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { let s = 0; for (let i = -r; i <= r; i++) s += a[y * B + klem(x + i, 0, B - 1)]; t[y * B + x] = s / (2 * r + 1); } for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[klem(y + i, 0, H - 1) * B + x]; u[y * B + x] = s / (2 * r + 1); } a = u; } return a; }

export function schilderTitel(S = 4, breed = 1120) {
  const B = 700 * S, H = 560 * S, N = B * H, nieuw = () => { const c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(S, S); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; return x; };
  const masker = (f) => { const x = nieuw(); f(x); const d = x.getImageData(0, 0, B, H).data, m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0; return m; };
  const woord = (x, w, mid, y, h, sp, boog = 0) => { const br = [...w].reduce((s, c) => s + LETTERS[c][0] * h + sp, -sp); let px = mid - br / 2; for (const c of w) { const P = new Path2D(); LETTERS[c][1](P); const lb = LETTERS[c][0] * h, t = (px + lb / 2 - mid) / (br / 2), dy = boog * t * t; const q = new Path2D(); q.addPath(P, new DOMMatrix([h, boog * 2 * t / (br / 2) * h * 0.55, 0, -h, px, y + dy - boog * 2 * t / (br / 2) * lb * 0.25])); x.fill(q, 'nonzero'); px += lb + sp; } return br; };
  const letters = masker((x) => { woord(x, 'THATCH', 350, 318, 118, 9, 13); woord(x, 'TO', 350, 372, 34, 5); woord(x, 'THRONE', 350, 506, 118, 9, 0); });
  // Sieraden: kroon, twee gekruiste speren en korenaren.
  const aar = (x, bx, by, r, n, s) => { x.save(); x.translate(bx, by); x.rotate(r); x.lineWidth = 3.4 * s; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -n * 11 * s); x.stroke(); for (let i = 0; i < n; i++) for (const q of [-1, 1]) { x.save(); x.translate(q * 6.5 * s, -(i + 0.6) * 11 * s); x.rotate(q * 0.55); x.beginPath(); x.ellipse(0, 0, 4.1 * s, 9 * s, 0, 0, 7); x.fill(); x.restore(); } x.beginPath(); x.ellipse(0, -(n + 0.45) * 11 * s, 4 * s, 9.5 * s, 0, 0, 7); x.fill(); x.restore(); };
  const speer = (x, a) => { x.save(); x.translate(350, 150); x.rotate(a); x.lineWidth = 7; x.beginPath(); x.moveTo(0, 62); x.lineTo(0, -98); x.stroke(); x.beginPath(); x.moveTo(0, -140); x.quadraticCurveTo(17, -112, 7, -92); x.lineTo(-7, -92); x.quadraticCurveTo(-17, -112, 0, -140); x.fill(); x.fillRect(-9, -92, 18, 7); x.restore(); };
  const wapen = (x) => { x.beginPath(); x.moveTo(282, 78); x.quadraticCurveTo(350, 96, 418, 78); x.lineTo(418, 134); x.quadraticCurveTo(414, 186, 350, 214); x.quadraticCurveTo(286, 186, 282, 134); x.closePath(); };
  const goudA = masker((x) => { speer(x, 0.98); speer(x, -0.98); aar(x, 306, 357, -1.5708, 8, 1.0); aar(x, 394, 357, 1.5708, 8, 1.0); aar(x, 196, 536, -1.5708, 6, 0.8); aar(x, 504, 536, 1.5708, 6, 0.8); x.beginPath(); x.moveTo(350, 520); x.lineTo(372, 536); x.lineTo(350, 552); x.lineTo(328, 536); x.fill(); for (const [a, b] of [[212, 500], [488, 200]]) { x.lineWidth = 4; x.beginPath(); x.moveTo(a < 300 ? 206 : 494, 536); x.lineTo(a < 300 ? 322 : 378, 536); x.stroke(); void b; } });
  const veld = masker((x) => { wapen(x); x.fill(); }), rand_ = masker((x) => { wapen(x); x.lineWidth = 13; x.stroke(); });
  const beeld = masker((x) => { x.beginPath(); x.moveTo(320, 128); x.lineTo(313, 98); x.lineTo(332, 111); x.lineTo(350, 91); x.lineTo(368, 111); x.lineTo(387, 98); x.lineTo(380, 128); x.closePath(); x.fill(); x.fillRect(319, 131, 62, 6); x.lineWidth = 9; x.lineCap = 'butt'; x.beginPath(); x.moveTo(312, 174); x.lineTo(350, 145); x.lineTo(388, 174); x.stroke(); x.fillRect(329, 170, 42, 24); }), deur = masker((x) => { x.beginPath(); x.moveTo(343, 196); x.lineTo(343, 182); x.quadraticCurveTo(350, 174, 357, 182); x.lineTo(357, 196); x.fill(); });
  const alles = new Uint8Array(N); for (let i = 0; i < N; i++) alles[i] = letters[i] ? 0 : 1; const buiten = afstand(alles, B, H), plank = new Uint8Array(N); for (let i = 0; i < N; i++) plank[i] = buiten[i] < 13 * S ? 1 : 0;
  const uit = new Float32Array(N * 4), leg = (i, r, g, b, a = 1) => { const o = i * 4, q = 1 - a; uit[o] = uit[o] * q + r * a; uit[o + 1] = uit[o + 1] * q + g * a; uit[o + 2] = uit[o + 2] * q + b * a; uit[o + 3] = uit[o + 3] * q + a; };
  const nerf = (x, y, k) => { const a = fbm(x * 0.045 / S, y * 0.006 / S, k, 4), b = fbm(x * 0.35 / S, y * 0.018 / S, k + 7, 3), s = Math.abs(((x * 0.021 / S + a * 1.9) % 1 + 1) % 1 - 0.5); return klem(0.62 + a * 0.55 + b * 0.5 - glad(0.045, 0, s) * 0.42, 0.12, 1.3); };
  const L = V3.norm([-0.5, -0.72, 0.62]);
  const goud = (n, x, y, t) => { // glanzend gehamerd bladgoud
    const h = fbm(x * 0.07 / S, y * 0.07 / S, 41, 3) * 0.3, m = V3.norm([n[0] + h, n[1] + fbm(x * 0.09 / S, y * 0.09 / S, 77, 3) * 0.34, n[2]]), d = Math.max(0, V3.punt(m, L)), hv = V3.norm(V3.plus(L, [0, 0, 1])), s = Math.pow(Math.max(0, V3.punt(m, hv)), 26), v = 0.3 + d * 0.92 + (fbm(x * 0.5 / S, y * 0.5 / S, 5, 2)) * 0.12 - t * 0.12; return [klem(v * 0.98 + s * 0.55, 0, 1.2), klem(v * 0.69 + s * 0.5, 0, 1.2), klem(v * 0.27 + s * 0.34, 0, 1.2)]; };
  const relief = (m, breed, vul) => { const d = vaag(afstand(m, B, H), B, H, S), w = breed * S; for (let y = 1; y < H - 1; y++) for (let x = 1; x < B - 1; x++) { const i = y * B + x; if (!m[i]) continue; const gx = (d[i + 1] - d[i - 1]) / 2, gy = (d[i + B] - d[i - B]) / 2, q = d[i] / w, dek = klem(d[i] / 1.4, 0.25, 1); if (q < 1) { const st = 1.25 * (1 - q * 0.35), n = V3.norm([-gx * st, -gy * st, 1]); const c = goud(n, x, y, y / H * 0.6); const k = q > 0.86 ? 0.5 : 1; leg(i, c[0] * k, c[1] * k, c[2] * k, dek); } else vul(i, x, y, d[i] - w, gx, gy); } };
  const hout = (k, t) => (i, x, y, d, gx, gy) => { const n = nerf(x, y, k), sch = 0.42 + 0.58 * glad(0, 7 * S, d), l = 1 - (gx * L[0] + gy * L[1]) * 0.5 * glad(6 * S, 0, d), v = n * sch * l; leg(i, t[0] * v, t[1] * v, t[2] * v); };
  const vol = (i, x, y, d, gx, gy) => { const n = V3.norm([-gx * 0.25, -gy * 0.25, 1]), c = goud(n, x, y, y / H * 0.6); leg(i, c[0], c[1], c[2]); };
  relief(goudA, 5, vol); relief(plank, 3.2, hout(3, [0.2, 0.115, 0.065])); 
  { const d = afstand(veld, B, H); for (let i = 0; i < N; i++) if (veld[i]) { const x = i % B, y = (i / B) | 0, v = (0.55 + fbm(x * 0.05 / S, y * 0.05 / S, 8, 4) * 0.5) * (0.45 + 0.55 * glad(4 * S, 26 * S, d[i])); leg(i, 0.50 * v, 0.075 * v, 0.045 * v); } }
  relief(rand_, 6.5, vol); relief(beeld, 4, vol); { for (let i = 0; i < N; i++) if (deur[i]) leg(i, 0.12, 0.05, 0.02); }
  relief(letters, 5.4, hout(19, [0.66, 0.40, 0.225]));
  const c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d'), im = x.createImageData(B, H); for (let i = 0; i < N; i++) { const a = uit[i * 4 + 3]; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = a ? klem(Math.pow(klem(uit[i * 4 + k] / a, 0, 1), 0.88) * 255, 0, 255) : 0; im.data[i * 4 + 3] = a * 255; }
  const los = document.createElement('canvas'); los.width = B; los.height = H; los.getContext('2d').putImageData(im, 0, 0); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 0; x.clearRect(0, 0, B, H); const k = document.createElement('canvas'), f = breed / 700; k.width = breed; k.height = 560 * f; const y = k.getContext('2d'); y.imageSmoothingQuality = 'high'; y.shadowColor = 'rgba(0,0,0,.85)'; y.shadowBlur = 15 * f; y.shadowOffsetY = 6 * f; const half = document.createElement('canvas'); half.width = B / 2; half.height = H / 2; const z = half.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(los, 0, 0, B / 2, H / 2); y.drawImage(half, 0, 0, k.width, k.height); return k;
}

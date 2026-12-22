// Alle schaderprogramma's. Licht, schaduw en kleurbewerking zijn voor alles gelijk.
const KOP = `#version 300 es
precision highp float; precision highp int; precision mediump sampler2DArray; precision highp sampler2DShadow;
`;
const LICHT = `
uniform vec3 uZon, uOog; uniform float uTijd, uN;
uniform sampler2DShadow uSchaduw; uniform float uTexel; uniform sampler2D uMist;
in vec4 vSch; in vec3 vWereld;
out vec4 uit;
float schaduw(){
  vec3 p = vSch.xyz / vSch.w * .5 + .5;
  if (p.z > 1. || p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float s = 0., t = uTexel;
  s += texture(uSchaduw, p + vec3(-.7,-.35,0.)*t*1.4); s += texture(uSchaduw, p + vec3(.35,-.7,0.)*t*1.4);
  s += texture(uSchaduw, p + vec3(.7,.35,0.)*t*1.4);   s += texture(uSchaduw, p + vec3(-.35,.7,0.)*t*1.4);
  return s * .25;
}
float wolk(vec2 p){
  p = p * .045 + uTijd * vec2(.012, .007);
  float w = sin(p.x*2.1 + sin(p.y*1.7)*1.3) * sin(p.y*2.3 + sin(p.x*1.1)*1.7) + .5*sin(p.x*4.7 + p.y*3.1);
  return 1. - .2 * smoothstep(.35, 1.05, w);
}
const vec3 ZONKL = vec3(1.0, .87, .66) * 2.55;
const vec3 HEMEL = vec3(.47, .60, .82) * .72;
const vec3 AARDE = vec3(.40, .34, .22) * .55;
vec3 belicht(vec3 alb, vec3 n, float s, float ao){
  float d = max(dot(n, uZon), 0.);
  vec3 om = mix(AARDE, HEMEL, n.y * .5 + .5) * ao;
  return alb * (ZONKL * d * s * wolk(vWereld.xz) + om);
}
vec3 rand(vec3 c){ // buiten de kaart vervaagt de wereld in het donker
  vec2 q = max(max(-vWereld.xz, vWereld.xz - uN), 0.);
  // Nevel: onbekend land is donker, verkend maar onbewaakt land is flets.
  float m = texture(uMist, vWereld.xz / uN).r, l = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(.0045,.0065,.0105), mix(mix(vec3(l) * vec3(.85,.95,1.1), c, .4), c, smoothstep(.5, .95, m)) * pow(m, 1.35), smoothstep(.02, .4, m));
  return mix(c, vec3(.0045,.0065,.0105), smoothstep(0., 6.5, length(q)));
}
vec3 toon(vec3 c){
  c = rand(c);
  c = c * (2.51*c + .03) / (c * (2.43*c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1./2.2));
  float l = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(l), c, 1.03);
  return c;
}
`;
const ZWAAI = `
vec3 zwaai(vec3 p, float hoeveel, vec3 inst){
  float f = uTijd * 1.35 + inst.x * .55 + inst.z * .4;
  float w = (sin(f) * .6 + sin(f * 2.3 + p.y * 2.) * .25) * hoeveel;
  return p + vec3(w * .05, 0., w * .035);
}
// Vlaggen: een golf die van de mast naar de punt loopt.
vec3 wapper(vec3 p, float ver, vec3 inst){ float f = uTijd * 5.2 - ver * 4.2 + inst.x * 1.3 + inst.z; return p + vec3(.55, 0., .83) * sin(f) * .1 * ver + vec3(0., sin(f * .7 + 1.) * .035 * ver, 0.); }
`;

export const TERREIN_VS = KOP + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aVerf;
uniform mat4 uVP, uSchVP; out vec4 vSch; out vec3 vWereld; out vec3 vNor; out vec4 vVerf;
void main(){ vWereld = aPos; vNor = aNor; vVerf = aVerf; vSch = uSchVP * vec4(aPos + aNor * .05, 1.); gl_Position = uVP * vec4(aPos, 1.); }`;

export const TERREIN_FS = KOP + LICHT + `
uniform sampler2DArray uGrond; in vec3 vNor; in vec4 vVerf;
void main(){
  vec2 p = vWereld.xz;
  vec3 g1 = texture(uGrond, vec3(p * .27, 0.)).rgb;
  vec3 g2 = texture(uGrond, vec3(p.yx * .105 + .3, 0.)).rgb;
  vec4 dr = texture(uGrond, vec3(p * .24, 1.));
  vec4 aa = texture(uGrond, vec3(p * .19, 2.));
  vec4 za = texture(uGrond, vec3(p * .21, 3.));
  vec4 ro = texture(uGrond, vec3(p * .13, 4.));
  vec4 bo = texture(uGrond, vec3(p * .2, 5.));
  float grof = sin(p.x*.13 + sin(p.y*.09)*2.) * sin(p.y*.11 + sin(p.x*.07)*2.2);
  float fijn = sin(p.x*.41 + p.y*.23 + sin(p.y*.31)*1.7);
  vec3 c = mix(g1, g2, .38);
  c = mix(c, dr.rgb, smoothstep(.1, 1.15, grof * .75 + fijn * .22 + dr.a * .5));
  c *= .93 + .1 * fijn * grof + .05;
  // Weiden verkleuren over grote stukken: droog en geel, of vochtig en diep groen.
  float wei = sin(p.x*.052 + sin(p.y*.041)*1.9) * sin(p.y*.047 + sin(p.x*.038)*2.1); c *= mix(vec3(.88,.99,.9), vec3(1.09,1.02,.88), smoothstep(-.7, .7, wei + fijn * .12));
  // Overgangen volgen de korrel van het materiaal in plaats van een zachte waas.
  vec4 v = vVerf; vec4 m = smoothstep(vec4(.34), vec4(.62), v + (vec4(aa.a, za.a, ro.a, bo.a) - .5) * .62);
  c = mix(c, bo.rgb, m.w * .92); c = mix(c, aa.rgb, m.x); c = mix(c, za.rgb, m.y); c = mix(c, ro.rgb, m.z);
  float nat = 1. - smoothstep(-.02, .13, vWereld.y);
  c *= mix(1., .52, nat);
  if (vWereld.y < 0.) c = mix(c, c * vec3(.5,.72,.66), clamp(-vWereld.y * 1.6, 0., 1.));
  vec3 n = normalize(vNor + (vec3(g1.g - .2, 0., g2.g - .2)) * .35 * (1. - m.y));
  uit = vec4(toon(belicht(c, n, schaduw(), 1.)), 1.);
}`;

const INST = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aUv; layout(location=3) in vec4 aKleur;
layout(location=4) in vec4 iPlek; layout(location=5) in vec4 iTint; layout(location=6) in vec4 iExtra; // knip, hoogte, kantel
uniform float uTijd, uVolg, uKnipZ; uniform sampler2D uHoogte; uniform vec2 uRandN;
vec3 draai(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c); }
vec3 kantel(vec3 p){ float c = cos(iExtra.z), s = sin(iExtra.z); return vec3(p.x, p.y*c - p.z*s, p.y*s + p.z*c); }
` + ZWAAI + `
vec3 plaats(){
  vec3 p0 = draai(kantel(aPos * iTint.w), iPlek.w), p = (abs(aUv.z - 11.) < .5 ? wapper(p0, aUv.w, iPlek.xyz) : zwaai(p0, aUv.w, iPlek.xyz)) + iPlek.xyz;
  if (uVolg > .5) p.y += textureLod(uHoogte, (p.xz + uRandN.x) / uRandN.y, 0.).r;
  return p;
}
float knip(){ return (uKnipZ > .5 ? aPos.z / 2.9 + .5 : (aPos.y + .25) / (iExtra.y + .25)) - iExtra.x; }
`;

export const MODEL_VS = KOP + INST + `
uniform mat4 uVP, uSchVP; uniform float uTeam; out vec4 vSch; out vec3 vWereld; out vec3 vNor; out vec3 vUv; out vec4 vKleur; out vec3 vTint; out float vKnip; out float vSchade;
void main(){
  vec3 p = plaats(); vSchade = iExtra.w;
  vNor = draai(kantel(aNor), iPlek.w); vWereld = p; vUv = aUv.xyz; vKleur = aKleur; vKnip = knip();
  vTint = uTeam < .5 || abs(aUv.z - 11.) < .5 ? iTint.rgb : vec3(1.);
  vSch = uSchVP * vec4(p + vNor * .06, 1.); gl_Position = uVP * vec4(p, 1.);
}`;

const STOF_FS = `
uniform sampler2DArray uStof; uniform float uBlad; uniform vec4 uSpook;
in vec3 vNor; in vec3 vUv; in vec4 vKleur; in vec3 vTint;
void verf(){
  vec4 t = texture(uStof, vUv);
  float a = t.a;
  if (uBlad > .5) { a = clamp((a - .42) / max(fwidth(a), .0001) + .5, 0., 1.); if (a < .08) discard; }
  vec3 c = t.rgb * vKleur.rgb * vKleur.rgb * vTint;
  vec3 n = normalize(vNor);
  float s = schaduw();
  vec3 l = belicht(c, n, s, vKleur.a);
  // Zon die door het blad schijnt.
  if (uBlad > .5) l += c * vec3(.85,.9,.4) * max(dot(-n, uZon) * .5 + .3, 0.) * .4 * s * vKleur.a;
  uit = vec4(toon(l), a);
  if (uSpook.a > 0.) uit = vec4(mix(uit.rgb, uSpook.rgb, .42), uSpook.a);
}
`;
export const MODEL_FS = KOP + LICHT + STOF_FS.replace('void verf(){', 'in float vSchade; void verf(){').replace('vec3 n = normalize(vNor);', `vec3 n = normalize(vNor);
  if (vSchade > .01) { vec3 q = vWereld * 3.1; float r = sin(q.x + sin(q.y * 1.7) * 1.4) * sin(q.z * 1.2 + sin(q.x * .8) * 1.6) * .5 + .5 + .25 * sin(q.y * 3. + q.x * 2.); c *= mix(1., .16, smoothstep(1. - vSchade * 1.05, 1.25 - vSchade * .8, r)); }`) + `in float vKnip; void main(){ if (vKnip > 0.) discard; verf(); }`;

export const SCHADUW_VS = KOP + INST + `
uniform mat4 uSchVP; out vec3 vUv; out float vKnip;
void main(){ vUv = aUv.xyz; vKnip = knip(); gl_Position = uSchVP * vec4(plaats(), 1.); }`;
export const SCHADUW_FS = KOP + `uniform sampler2DArray uStof; in vec3 vUv; in float vKnip; void main(){ if (vKnip > 0. || texture(uStof, vUv).a < .4) discard; }`;

// Mensen en dieren: elk hoekpunt volgt een of twee botten uit een textuur.
const BOTTEN = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aUv; layout(location=3) in vec4 aKleur; layout(location=4) in vec4 aBot;
layout(location=5) in vec4 iPlek; layout(location=6) in vec4 iKleur; // spelerskleur + rij in de bottentextuur
uniform sampler2D uBot;
// Haar en kleding verschillen per persoon; het nummer zit verstopt achter de komma van de rij.
vec3 kies(float z, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){ return z < .2 ? a : z < .4 ? b : z < .6 ? c : z < .8 ? d : e; }
vec3 tint(float s){ if (s < .5) return vec3(1.); float z = iKleur.w - floor(iKleur.w + .5) + .5; if (s < 1.5) return iKleur.rgb * (.8 + fract(z * 9.1) * .42);
  if (s < 2.5) return kies(fract(z * 3.7), vec3(.07,.04,.022), vec3(.19,.095,.04), vec3(.5,.3,.11), vec3(.3,.1,.035), vec3(.38,.36,.33));
  if (s < 3.5) return kies(fract(z * 5.3), vec3(.78,.68,.5), vec3(.42,.29,.15), vec3(.34,.38,.2), vec3(.6,.42,.18), vec3(.52,.5,.46));
  return kies(fract(z * 7.9), vec3(.26,.18,.1), vec3(.33,.31,.27), vec3(.17,.13,.09), vec3(.4,.28,.15), vec3(.21,.23,.14)); }
vec3 draai(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c); }
mat3x4 bot(float b){ int x = int(b + .5) * 3, y = int(iKleur.w + .5); return mat3x4(texelFetch(uBot, ivec2(x, y), 0), texelFetch(uBot, ivec2(x + 1, y), 0), texelFetch(uBot, ivec2(x + 2, y), 0)); }
mat3x4 mengBot(){ return bot(aBot.x) * (1. - aBot.z) + bot(aBot.y) * aBot.z; }
`;
export const FIGUUR_VS = KOP + BOTTEN + `
uniform mat4 uVP, uSchVP; out vec4 vSch; out vec3 vWereld; out vec3 vNor; out vec3 vUv; out vec4 vKleur; out vec3 vTint;
void main(){
  mat3x4 m = mengBot(); vec3 p = draai(vec4(aPos, 1.) * m, iPlek.w) + iPlek.xyz;
  vNor = draai(vec4(aNor, 0.) * m, iPlek.w); vWereld = p; vUv = aUv; vKleur = aKleur; vTint = tint(aBot.w);
  vSch = uSchVP * vec4(p + normalize(vNor) * .035, 1.); gl_Position = uVP * vec4(p, 1.);
}`;
export const FIGUUR_FS = KOP + LICHT + STOF_FS + `void main(){ verf(); }`;
// Silhouet van wie achter een boom of gebouw staat.
export const SILHOUET_VS = KOP + BOTTEN + `uniform mat4 uVP; out vec3 vK; void main(){ vK = iKleur.rgb; gl_Position = uVP * vec4(draai(vec4(aPos, 1.) * mengBot(), iPlek.w) + iPlek.xyz, 1.); }`;
export const SILHOUET_FS = KOP + `in vec3 vK; out vec4 uit; void main(){ uit = vec4(pow(vK, vec3(.4)) * 1.12 + .04, 1.); }`;
export const FIGUUR_SCHADUW_VS = KOP + BOTTEN + `uniform mat4 uSchVP; void main(){ gl_Position = uSchVP * vec4(draai(vec4(aPos, 1.) * mengBot(), iPlek.w) + iPlek.xyz, 1.); }`;

// Rook en stof: zachte bolletjes die altijd naar de camera kijken.
// Levensbalkjes boven eenheden en gebouwen.
export const BALK_VS = KOP + `layout(location=0) in vec2 aPos; layout(location=1) in vec4 iPlek; layout(location=2) in vec4 iKleur; uniform mat4 uVP; uniform vec3 uRe, uOp; uniform float uMaat; out vec2 vP; flat out vec4 vK; flat out float vB;
void main(){ vP = aPos; vK = iKleur; vB = iPlek.w; gl_Position = uVP * vec4(iPlek.xyz + uRe * aPos.x * iPlek.w + uOp * aPos.y * .046 * uMaat, 1.); }`;
export const BALK_FS = KOP + `in vec2 vP; flat in vec4 vK; flat in float vB; uniform float uMaat; out vec4 uit; void main(){ vec2 q = abs(vP); bool rand = q.y > .55 || q.x > 1. - .03 * uMaat / vB; vec3 c = vP.x * .5 + .5 < vK.a ? vK.rgb * (1.1 + vP.y * .5) : vec3(.12,.05,.04); uit = vec4(rand ? vec3(.03,.02,.02) : c, .94); }`;

export const ROOK_VS = KOP + `layout(location=0) in vec2 aPos; layout(location=1) in vec4 iPlek; layout(location=2) in vec4 iKleur; uniform mat4 uVP; uniform vec3 uRe, uOp; out vec2 vP; out vec4 vK;
void main(){ vP = aPos; vK = iKleur; gl_Position = uVP * vec4(iPlek.xyz + (uRe * aPos.x + uOp * aPos.y) * iPlek.w, 1.); }`;
export const ROOK_FS = KOP + `in vec2 vP; in vec4 vK; out vec4 uit; void main(){ float r = length(vP); float a = 1. - smoothstep(.1, 1., r); uit = vec4(vK.rgb * (1. + .22 * (vP.y - vP.x)), vK.a * a); }`;

export const SCHADUW_TERREIN_VS = KOP + `layout(location=0) in vec3 aPos; uniform mat4 uSchVP; void main(){ gl_Position = uSchVP * vec4(aPos, 1.); }`;
export const SCHADUW_TERREIN_FS = KOP + `void main(){}`;

export const WATER_VS = KOP + `
layout(location=0) in vec2 aPos; uniform mat4 uVP, uSchVP; out vec4 vSch; out vec3 vWereld;
void main(){ vWereld = vec3(aPos.x, 0., aPos.y); vSch = uSchVP * vec4(vWereld, 1.); gl_Position = uVP * vec4(vWereld, 1.); }`;
export const WATER_FS = KOP + LICHT + `
uniform sampler2D uHoogte, uGolf; uniform vec2 uStroom, uRandN;
void main(){
  vec2 p = vWereld.xz;
  float d = -texture(uHoogte, (p + uRandN.x) / uRandN.y).r;
  if (d < -.06) discard;
  vec2 st = uStroom * uTijd;
  vec3 g1 = texture(uGolf, p * .16 + st * .05).xyz * 2. - 1.;
  vec3 g2 = texture(uGolf, p.yx * .31 + st.yx * .085 + .37).xyz * 2. - 1.;
  vec3 n = normalize(vec3((g1.x + g2.x) * .33, 1., (g1.y + g2.y) * .33));
  float s = schaduw();
  float diep = smoothstep(0., .95, d);
  vec3 c = mix(vec3(.105,.20,.155), vec3(.018,.07,.088), diep);
  vec3 kijk = normalize(uOog - vWereld);
  float fr = .05 + .95 * pow(1. - max(dot(n, kijk), 0.), 4.);
  vec3 l = c * (ZONKL * (.45 + .3 * g1.x) * mix(.45, 1., s) * wolk(p) + HEMEL);
  l += HEMEL * fr * 1.15;
  l += ZONKL * pow(max(dot(n, normalize(uZon + kijk)), 0.), 190.) * 1.1 * s;
  // Schuim langs de oever.
  float kr = texture(uGolf, p * .55 - st * .06).z;
  float sch = (1. - smoothstep(.0, .11, d + (kr - .5) * .16 + sin(uTijd * .9 + p.x * .8 + p.y * .6) * .018));
  l = mix(l, vec3(.62,.66,.6) * (HEMEL + ZONKL * .4 * s), sch * .5);
  uit = vec4(toon(l), max(smoothstep(-.05, .02, d) * mix(.5, .93, diep), sch * .5));
}`;

export const MARK_VS = KOP + `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec4 uPlek; out vec2 vP;
uniform vec4 uH; void main(){ vP = aPos; vec2 q = aPos * uPlek.w; float h = uPlek.y + dot(q, uH.xy);
gl_Position = uVP * vec4(uPlek.x + q.x, h + .05, uPlek.z + q.y, 1.); gl_Position.z -= .0012 * gl_Position.w; }`;
// Vorm 0: tikdoel, 1: ring om een eenheid, 2: hoekstukken om een gebouw, 3: gevulde tegel.
export const MARK_FS = KOP + `in vec2 vP; uniform float uDek; uniform int uVorm; uniform vec3 uKl; out vec4 uit; void main(){
  float r = length(vP), a, o;
  if (uVorm == 0) { a = smoothstep(.62, .7, r) * (1. - smoothstep(.86, .94, r)) + (1. - smoothstep(.1, .17, r)); o = smoothstep(.5, .6, r) * (1. - smoothstep(.93, 1., r)) + (1. - smoothstep(.17, .3, r)); }
  else if (uVorm == 1) { a = smoothstep(.66, .74, r) * (1. - smoothstep(.84, .92, r)); o = smoothstep(.54, .66, r) * (1. - smoothstep(.92, 1., r)); }
  else if (uVorm == 2) { vec2 q = abs(vP); float e = max(q.x, q.y), h = min(q.x, q.y); float w = fwidth(e) * 2.2 + .02; a = step(1. - w, e) * step(.62, h); o = step(1. - w * 1.8, e) * step(.58, h); }
  else if (uVorm == 4) { a = 1. - smoothstep(.55, .7, r); o = 1. - smoothstep(.85, 1., r); }
  else { vec2 q = abs(vP); float e = max(q.x, q.y); a = e < .94 ? .42 : .0; o = 0.; }
  uit = vec4(mix(vec3(.1,.05,.02), uKl, a / max(max(a, o * .7), .001)), max(a, o * .7) * uDek); }`;

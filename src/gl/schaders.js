// Alle schaderprogramma's. Licht, schaduw en kleurbewerking zijn voor alles gelijk.
const KOP = `#version 300 es
precision highp float; precision highp int; precision mediump sampler2DArray; precision highp sampler2DShadow;
`;
const LICHT = `
uniform vec3 uZon, uOog; uniform float uTijd, uN;
uniform sampler2DShadow uSchaduw; uniform float uTexel;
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
layout(location=4) in vec4 iPlek; layout(location=5) in vec4 iTint;
uniform float uTijd;
vec3 draai(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c); }
` + ZWAAI;

export const MODEL_VS = KOP + INST + `
uniform mat4 uVP, uSchVP; out vec4 vSch; out vec3 vWereld; out vec3 vNor; out vec3 vUv; out vec4 vKleur; out vec3 vTint;
void main(){
  vec3 p = zwaai(draai(aPos * iTint.w, iPlek.w), aUv.w, iPlek.xyz) + iPlek.xyz;
  vNor = draai(aNor, iPlek.w); vWereld = p; vUv = aUv.xyz; vKleur = aKleur; vTint = iTint.rgb;
  vSch = uSchVP * vec4(p + vNor * .06, 1.); gl_Position = uVP * vec4(p, 1.);
}`;

export const MODEL_FS = KOP + LICHT + `
uniform sampler2DArray uStof; uniform float uBlad;
in vec3 vNor; in vec3 vUv; in vec4 vKleur; in vec3 vTint;
void main(){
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
}`;

export const SCHADUW_VS = KOP + INST + `
uniform mat4 uSchVP; out vec3 vUv;
void main(){ vec3 p = zwaai(draai(aPos * iTint.w, iPlek.w), aUv.w, iPlek.xyz) + iPlek.xyz; vUv = aUv.xyz; gl_Position = uSchVP * vec4(p, 1.); }`;
export const SCHADUW_FS = KOP + `uniform sampler2DArray uStof; in vec3 vUv; void main(){ if (texture(uStof, vUv).a < .4) discard; }`;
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
gl_Position = uVP * vec4(uPlek.x + q.x, h + .06, uPlek.z + q.y, 1.); }`;
export const MARK_FS = KOP + `in vec2 vP; uniform float uDek; out vec4 uit; void main(){ float r = length(vP);
float a = smoothstep(.62, .7, r) * (1. - smoothstep(.86, .94, r)); a += (1. - smoothstep(.1, .17, r)); float o = smoothstep(.5, .6, r) * (1. - smoothstep(.93, 1., r)) + (1. - smoothstep(.17, .3, r)); uit = vec4(mix(vec3(.16,.06,.02), vec3(1., .86, .45), a), max(a, o * .7) * uDek); }`;

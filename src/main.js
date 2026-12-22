// Start van de app: laden, startscherm, spelen, opslaan.
import { BALANS } from './balans.js';
import { Spel, DT } from './sim/spel.js';
import { maakGL } from './gl/gl.js';
import { Wereld } from './gl/wereld.js';
import { Camera } from './gl/camera.js';
import { maakInvoer } from './invoer.js';
import { Bediening } from './bediening.js';
import { Paneel } from './ui/paneel.js';
import { Minikaart } from './ui/minikaart.js';
import { Geluid } from './geluid/geluid.js';
import { maakVonken } from './ui/vonken.js';
import { tekenEmbleem } from './ui/embleem.js';
import { app, startApp, kijkNaarUpdate, VERSIE } from './pwa.js';
import { bewaard, bewaar } from './opslag.js';

const $ = (id) => document.getElementById(id);
const KWALITEIT = [{ id: 'auto', naam: 'Automatisch' }, { id: 'mooi', naam: 'Mooi' }, { id: 'zuinig', naam: 'Zuinig' }];
const TEGEN = [{ id: 'geen', naam: 'Geen' }, ...Object.entries(BALANS.niveaus).map(([id, n]) => ({ id, naam: n.naam }))];
const TEGENTEKST = { geen: 'Alleen bouwen, zonder vijand.', makkelijk: 'Bouwt rustig op. De eerste aanval komt na ongeveer tien minuten.', gewoon: 'Bouwt stevig door en valt na ongeveer acht minuten met een echt leger aan.' };
const inst = { grootte: 'klein', tegen: 'makkelijk', kwaliteit: 'auto', muziek: 0.55, effect: 0.75, ...bewaard('instellingen', {}) };
const geluid = new Geluid({ muziek: inst.muziek, effect: inst.effect });
const vonken = maakVonken($('vonken')), cam = new Camera(), canvas = $('wereld');
// Knopiconen komen uit het spel zelf en worden gemaakt als ze voor het eerst nodig zijn; gebouwen in de stijl van je tijdperk.
const ICOON = { voedsel: 'last-voedsel', hout: 'stapel', volk: 'man', puin: 'puin4' }, icoonDoos = {};
const iconen = new Proxy({}, { get: (_, k) => { let n = ICOON[k] || k; if (BALANS.gebouwen[n]) n += '@' + Math.max(BALANS.gebouwen[n].tijdperk || 0, spel?.spelers[0].tijdperk || 0); return icoonDoos[n] ??= wereld.levend.icoon(n); } });
let gl, wereld, spel, invoer, bed, paneel, mini, toestand = 'laden', tijd = 0, schaal = 1, duur = 16, vorige = 0, telling = 0, pauze = false, rest = 0, paneelT = 0, bewaarT = 0, menuOpen = false;

const rust = () => new Promise((r) => setTimeout(r, 20));
const voortgang = async (t, d) => { $('laadtekst').textContent = t; $('laadbalk').style.width = d * 100 + '%'; await rust(); };
const kiem = () => (Math.random() * 1e9) | 0;
let meldT = 0;
function meld(t, groot = false) { if (!groot && $('melding').classList.contains('feest') && !$('melding').hidden) return; $('melding').textContent = t; $('melding').classList.toggle('feest', groot); $('melding').hidden = false; clearTimeout(meldT); meldT = setTimeout(() => { $('melding').hidden = true; }, groot ? 5200 : 2600); }

const meldFout = (t) => { meld(t); geluid.speel('fout'); };

function pasMaat() {
  const b = innerWidth, h = innerHeight, d = devicePixelRatio || 1;
  const max = inst.kwaliteit === 'mooi' ? Math.min(d, 2.5) : inst.kwaliteit === 'zuinig' ? Math.min(d, 1) : Math.min(d, 2) * schaal;
  canvas.width = Math.round(b * max); canvas.height = Math.round(h * max); cam.b = b; cam.h = h; cam.werkBij();
}

function gebruik(s) {
  spel = s; wereld.laad(s.kaart); wereld.levend.laad(s); mini.laad(s); bed.spel = s; bed.wis(); eindT = 0; wereld.levend.klank = (n, x, z, v = 1) => geluid.speel(n, { x, z, v }); geluid.slotstuk = null; cam.kaart = s.kaart; cam.y = undefined; rest = 0; wereld.markering = null;
  const h = [...s.gebouwen.values()].find((g) => g.speler === 0 && g.soort === 'hof') || s.kaart.starts[0]; cam.x = h.x + 0.6; cam.z = h.z + 1.6; cam.afstand = BALANS.camera.afstandStart; cam.werkBij();
}
// Een klein dorp om alvast alles warm te draaien tijdens het laden.
function voorbeeldDorp(k) {
  const s = new Spel({ kiem: k, tegels: 96 }), w = [...s.eenheden.values()]; ['boom', 'bes', 'boom', 'schaap'].forEach((soort, n) => { const r = s.dichtsteBron(w[n], [soort], w[n].x, w[n].z, 30); if (r != null) s.opdracht({ doe: 'verzamel', wie: [w[n].id], doel: r }); });
  for (let i = 0; i < 160; i++) s.stap(); s.gebeurtenissen.length = 0; gebruik(s);
}
function nieuwDorp() { const g = BALANS.kaartgroottes.find((q) => q.id === inst.grootte) || BALANS.kaartgroottes[0]; gebruik(new Spel({ kiem: kiem(), tegels: g.tegels, tegenstander: inst.tegen === 'geen' ? null : inst.tegen, mist: true })); toon('spel'); slaOp(); }
function gaDoor() { try { gebruik(Spel.laad(bewaard('opslag', null))); toon('spel'); } catch (e) { console.error(e); meld('Dit opgeslagen dorp kan niet geopend worden'); bewaar('opslag', null); toon('start'); } }
function slaOp() { if (toestand === 'spel' && spel && !spel.uitslag) { bewaarT = 0; if (!bewaar('opslag', spel.bewaar())) meld('Opslaan lukt niet op dit toestel'); } }

// ---------- Eindscherm ----------
let eindT = 0;
function toonEinde() {
  const u = spel.uitslag, w = u.winnaar === 0, [a, b] = spel.spelers, som = (p) => Object.values(p.verzameld).reduce((x, y) => x + y, 0); bewaar('opslag', null); bed.wis(); menuOpen = false; $('menu').hidden = true;
  $('eindTitel').textContent = w ? 'Overwinning' : 'Verslagen'; $('eindBeeld').src = w ? iconen.hof : iconen.puin; const min = Math.floor(u.tik / 1200), sec = Math.floor(u.tik / 20) % 60;
  $('eindTekst').textContent = (u.reden === 'kathedraal' ? (w ? 'Je kathedraal hield tien minuten stand' : 'De kathedraal van je tegenstander hield stand') : u.reden === 'opgegeven' ? (w ? 'Je tegenstander gaf zich over' : 'Je gaf je over') : w ? 'De vijand heeft geen Hof en geen leger meer' : 'Je Hof en je leger zijn verloren') + `, na ${min}:${String(sec).padStart(2, '0')}.`;
  $('stand').tBodies[0].replaceChildren(...[['Tijdperk', ...[a, b].map((p) => ['I', 'II', 'III', 'IV'][p.tijdperk])], ['Grondstoffen', som(a), som(b)], ['Meeste inwoners', a.telling.top, b.telling.top], ['Getraind', a.telling.getraind, b.telling.getraind], ['Vijanden verslagen', a.telling.verslagen, b.telling.verslagen], ['Gebouwd', a.telling.gebouwd, b.telling.gebouwd], ['Gebouwen verwoest', a.telling.verwoest, b.telling.verwoest]].map(([n, x, y]) => { const r = document.createElement('tr'); for (const [t, k] of [[n, ''], [x, x > y ? 'meer' : ''], [y, y > x ? 'meer' : '']]) { const c = document.createElement('td'); c.textContent = typeof t === 'number' ? t.toLocaleString('nl-NL') : t; c.className = k; r.append(c); } return r; }));
  $('einde').hidden = false; geluid.slot(w);
}

function toon(s) {
  toestand = s; $('start').hidden = s === 'spel'; $('start').dataset.stap = s === 'titel' ? 'titel' : 'menu'; $('spel').hidden = s !== 'spel'; document.documentElement.dataset.toestand = s;
  if (s !== 'spel') { const op = bewaard('opslag', null), er = !!op; if (er) { try { const d = JSON.parse(op), t = Math.floor(d.tik / 20); $('waar').textContent = `${BALANS.niveaus[d.niveau]?.naam || 'Zonder tegenstander'}, ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} gespeeld`; } catch { $('waar').textContent = ''; } } $('doorgaan').hidden = !er; $('nieuw').classList.toggle('hoofd', !er); $('nieuwSpel').hidden = true; $('einde').hidden = true; $('status').textContent = app.status; }
}
function openMenu(inSpel) {
  menuOpen = true; $('menu').hidden = false; $('menuTitel').textContent = inSpel ? 'Menu' : 'Instellingen'; $('menuKnoppen').hidden = !inSpel; $('geefOp').hidden = !inSpel || !spel.spelers[1].actief || !!spel.uitslag; $('geefOp').textContent = 'Geef je over'; $('geefOp').classList.remove('hoofd'); $('sluitMenu').hidden = inSpel; $('menu').firstElementChild.classList.toggle('metknoppen', inSpel);
  $('zoekUpdate').textContent = 'Zoek update'; $('meting').textContent = `${Math.round(1000 / duur)} beelden per seconde`; if (inSpel) slaOp();
}
const sluit = () => { menuOpen = false; $('menu').hidden = true; };
function keuzes(vak, lijst, huidig, kies) {
  vak.replaceChildren(...lijst.map((o) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.naam; b.setAttribute('aria-pressed', o.id === huidig); b.onclick = () => { for (const q of vak.children) q.setAttribute('aria-pressed', q === b); kies(o.id); }; return b; }));
}

// ---------- Balk bovenin en knoppen opzij ----------
const teller = {};
function maakVoorraad() {
  for (const [k, naam] of [...BALANS.grondstoffen.map((g) => [g.id, g.naam]), ['volk', 'Inwoners']]) { const s = document.createElement('span'), i = document.createElement('img'), t = document.createElement('b'); s.setAttribute('aria-label', naam); i.src = iconen[k]; i.alt = naam; s.append(i, t); $('voorraad').append(s); teller[k] = t; }
}
let werklozeNr = 0;
const werklozen = () => [...spel.eenheden.values()].filter((e) => e.speler === 0 && e.soort === 'dorpeling' && !e.taak && e.stil > 0.6);
const soldaten = () => [...spel.eenheden.values()].filter((e) => e.speler === 0 && BALANS.eenheden[e.soort].leger);
function werkBalkBij() {
  const s = spel.spelers[0]; for (const g of BALANS.grondstoffen) teller[g.id].textContent = Math.floor(s.voorraad[g.id]); $('voorraad').classList.toggle('vol', BALANS.grondstoffen.some((g) => s.voorraad[g.id] >= 1000)); teller.volk.textContent = `${s.bevolking}/${s.ruimte}`; teller.volk.className = s.bevolking >= s.ruimte ? 'arm' : '';
  const n = werklozen().length; $('werkloos').hidden = !n; $('werkloos').lastElementChild.textContent = n; $('kaderknop').setAttribute('aria-pressed', bed.kaderModus);
  const kr = spel.uitslag ? null : spel.kathedraalRest(); $('klok').hidden = !kr; if (kr) { $('klok').className = kr.speler ? 'paneel vijand' : 'paneel'; const r = Math.ceil(kr.rest); $('klok').lastElementChild.textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; }
  const L = soldaten().length; $('legerknop').hidden = !L; $('legerknop').lastElementChild.textContent = L;
}

function beeld(nu) {
  requestAnimationFrame(beeld); if (pauze || document.hidden) { vorige = nu; return; }
  const ruw = nu - vorige, dt = Math.min(0.1, ruw / 1000); vorige = nu; stap(dt);
  // Automatische kwaliteit: haalt de telefoon het niet, dan iets minder beeldpunten.
  if (ruw > 0 && ruw < 1000) duur += (ruw - duur) * 0.05;
  if (inst.kwaliteit === 'auto' && ++telling > 50) { telling = 0; if (duur > 25 && schaal > 0.5) { schaal = Math.max(0.5, schaal * 0.85); duur = 18; pasMaat(); } }
}
function stap(dt) {
  geluid.stap(dt, { toestand, cam, spel, levend: wereld.levend, stil: menuOpen });
  if (toestand !== 'spel') { vonken.stap(dt); return; } // achter het menu staat een schildering, dat spaart de accu
  const stil = menuOpen && toestand === 'spel'; if (!stil) { rest += dt; tijd += dt; let n = 0; while (rest >= DT && n++ < 6) { spel.stap(); rest -= DT; } if (rest > DT) rest = 0; }
  for (const v of spel.gebeurtenissen) { wereld.levend.gebeurtenis(v); geluid.gebeurtenis(v, spel); if (v.soort === 'einde') eindT = 2.2; if (v.soort === 'gebouw' || v.soort === 'weg' || v.soort === 'boomOm' || v.soort === 'bronOp') mini.oud = true; } spel.gebeurtenissen.length = 0;
  for (const m of spel.meldingen) if (m.speler === 0 && toestand === 'spel') { meld(m.tekst, m.groot); if (m.alarm) { mini.alarm = { x: m.x, z: m.z, t: performance.now() }; navigator.vibrate?.(60); geluid.speel('alarm'); } } spel.meldingen.length = 0;
  if (eindT > 0 && toestand === 'spel') { eindT -= dt; if (eindT <= 0) toonEinde(); }
  if (!stil) invoer.stap(dt);
  cam.werkBij(); const alfa = Math.min(1, rest / DT); wereld.markT = Math.max(0, wereld.markT - dt * 0.9); bed.werkBij(alfa);
  wereld.teken(cam, tijd, canvas.width, canvas.height, alfa, stil ? 0 : dt);
  if (toestand === 'spel') { mini.teken(cam); paneelT += dt; const sl = bed.versie; if (paneelT > 0.15 || sl !== stap.sl) { stap.sl = sl; paneelT = 0; paneel.teken(); werkBalkBij(); } bewaarT += dt; if (bewaarT > 20) slaOp(); }
}

async function begin() {
  document.querySelectorAll('.versie').forEach((e) => { e.textContent = VERSIE; }); tekenEmbleem($('embleem').getContext('2d'), 320);
  await voortgang('Verf mengen', 0.1); gl = maakGL(canvas);
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('OES_texture_float') && gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2) { $('laadtekst').textContent = 'Deze browser kan geen 3D tonen (WebGL2 ontbreekt).'; return; }
  await voortgang('Hout zagen', 0.3); wereld = new Wereld(gl); mini = new Minikaart($('minikaart'), (x, z) => { invoer.stop(); cam.x = x; cam.z = z; });
  bed = new Bediening(cam, wereld, $('kader'), meldFout); bed.geluid = geluid;
  await voortgang('Rivier graven', 0.65); pasMaat(); voorbeeldDorp(3); wereld.teken(cam, 0, 64, 64, 1, 0); await voortgang('Dorpelingen wekken', 0.85);
  for (const k of ['man', 'voedsel', 'hout', 'steen', 'goud', 'hof', 'huis', 'houtloods', 'molen', 'mijnhut', 'akker', 'knuppelaar']) void iconen[k];
  paneel = new Paneel($('keuze'), $('uitleg'), bed, iconen, meldFout); $('werkloos').firstElementChild.src = iconen.man; $('legerknop').firstElementChild.src = iconen.knuppelaar; maakVoorraad();
  invoer = maakInvoer(canvas, cam, { tik: (p) => toestand === 'spel' && bed.tik(p), dubbel: (p) => toestand === 'spel' && bed.dubbel(p), grijp: (p) => (toestand === 'spel' ? bed.grijp(p) : null), lang: (p) => (toestand === 'spel' ? bed.lang(p) : null) });
  addEventListener('resize', pasMaat);
  // Raakt de telefoon het beeldgeheugen kwijt, dan bouwen we alles opnieuw op.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pauze = true; });
  canvas.addEventListener('webglcontextrestored', () => { wereld = new Wereld(gl); bed.wereld = wereld; wereld.laad(spel.kaart); wereld.levend.laad(spel); pauze = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) slaOp(); geluid.rust(document.hidden); });
  // Geluid mag pas na een aanraking; na een telefoongesprek zet een nieuwe aanraking het weer aan.
  for (const t of ['pointerup', 'click', 'keydown']) document.addEventListener(t, () => geluid.begin(), true); document.addEventListener('click', (e) => { if (e.target.closest?.('button')) geluid.speel('knop'); }, true);
  for (const [id, k] of [['muziek', 'muziek'], ['effect', 'effect']]) { const el = $(id); el.value = Math.round(inst[k] * 100); const vul = () => el.style.setProperty('--vol', el.value + '%'); vul(); el.oninput = () => { inst[k] = el.value / 100; vul(); geluid.zetSterkte({ muziek: inst.muziek, effect: inst.effect }); }; el.onchange = () => { bewaar('instellingen', inst); if (k === 'effect') geluid.speel('klaar'); }; } addEventListener('pagehide', slaOp);

  keuzes($('groottes'), BALANS.kaartgroottes, inst.grootte, (id) => { inst.grootte = id; bewaar('instellingen', inst); });
  keuzes($('kwaliteiten'), KWALITEIT, inst.kwaliteit, (id) => { inst.kwaliteit = id; schaal = 1; telling = 0; duur = 16; bewaar('instellingen', inst); pasMaat(); });
  $('doorgaan').onclick = gaDoor;
  keuzes($('niveaus'), TEGEN, inst.tegen, (id) => { inst.tegen = id; bewaar('instellingen', inst); $('niveauTekst').textContent = TEGENTEKST[id]; }); $('niveauTekst').textContent = TEGENTEKST[inst.tegen];
  $('nieuw').onclick = () => { $('vervangt').hidden = !bewaard('opslag', null); $('nieuwSpel').hidden = false; }; $('terug').onclick = () => { $('nieuwSpel').hidden = true; }; $('begin').onclick = () => { $('nieuwSpel').hidden = true; nieuwDorp(); };
  $('geefOp').onclick = () => { if (!$('geefOp').classList.contains('hoofd')) { $('geefOp').classList.add('hoofd'); $('geefOp').textContent = 'Zeker weten?'; return; } sluit(); spel.opdracht({ doe: 'geefOp' }); };
  $('kijkRond').onclick = () => { $('einde').hidden = true; }; $('eindStart').onclick = () => { toon('start'); };
  $('klok').onclick = () => { const k = spel.kathedraalRest(); if (k) { invoer.stop(); cam.x = k.g.x; cam.z = k.g.z; } };
  $('legerknop').onclick = () => { const w = soldaten(); if (!w.length) return; bed.kies({ wie: w.map((e) => e.id) }); invoer.stop(); cam.x = w.reduce((a, e) => a + e.x, 0) / w.length + 1; cam.z = w.reduce((a, e) => a + e.z, 0) / w.length + 1; };
  $('naarInstellingen').onclick = () => openMenu(false); $('menuknop').onclick = () => openMenu(true); $('verder2').onclick = sluit; $('sluitMenu').onclick = sluit;
  $('menu').onclick = (e) => { if (e.target === $('menu')) sluit(); };
  $('naarStart').onclick = () => { slaOp(); sluit(); toon('start'); };
  $('kaderknop').onclick = () => { bed.kaderModus = !bed.kaderModus; bed.versie++; if (bed.kaderModus) meld('Sleep een kader om je dorpelingen'); };
  $('werkloos').onclick = () => { const w = werklozen(); if (!w.length) return; const e = w[werklozeNr++ % w.length]; bed.kies({ wie: [e.id] }); invoer.stop(); cam.x = e.x + 1.2; cam.z = e.z + 1.2; };
  $('zoekUpdate').onclick = async () => { $('zoekUpdate').textContent = 'Zoeken'; const r = await kijkNaarUpdate(); $('zoekUpdate').textContent = { nieuw: 'Update gevonden', actueel: 'Je bent bij', offline: 'Geen verbinding', 'geen-app': 'Alleen in de app' }[r]; };
  app.bijStatus = (s) => { $('status').textContent = s; }; app.bijUpdate = (v) => { $('nieuweVersie').textContent = v; $('update').hidden = false; }; app.bijInstalleer = () => { $('installeer').hidden = false; };
  $('installeer').onclick = async () => { await app.vraag?.prompt(); $('installeer').hidden = true; }; $('vernieuw').onclick = () => { slaOp(); location.reload(); };

  await voortgang('Klaar', 1); $('tik').onclick = () => toon('start'); $('start').addEventListener('click', () => { if (toestand === 'titel') toon('start'); }); toon('titel'); requestAnimationFrame(beeld); $('laden').style.opacity = 0; setTimeout(() => { $('laden').hidden = true; }, 500); startApp();
  // Aanknopingspunt voor de automatische tests.
  window.__spel = { cam, stap, geluid, get wereld() { return wereld; }, get iconen() { return icoonDoos; }, icoon: (k) => iconen[k], gebruik: (s) => { gebruik(s); toon('spel'); }, Spel, get spel() { return spel; }, get kaart() { return spel.kaart; }, get toestand() { return toestand; }, get bed() { return bed; }, pauze(v) { pauze = v; }, begin: (k, t = 96, opt = {}) => { gebruik(new Spel({ kiem: k, tegels: t, ...opt })); toon('spel'); }, slaOp, versie: VERSIE, gl };
}
begin().catch((e) => { $('laadtekst').textContent = 'Laden mislukt: ' + e.message; console.error(e); });

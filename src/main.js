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
import { bewaard, bewaar, zetPlek, wisPlek, bladVan, gegevens, omschrijving, schuifDoor } from './opslag.js';
import { toonPlekken, ietsBewaard } from './ui/plekken.js';
import { VERF, zetKleuren } from './gl/levend.js';

const $ = (id) => document.getElementById(id);
const KWALITEIT = [{ id: 'auto', naam: 'Automatisch' }, { id: 'mooi', naam: 'Mooi' }, { id: 'zuinig', naam: 'Zuinig' }];
const TEGEN = [{ id: 'geen', naam: 'Geen' }, ...Object.entries(BALANS.niveaus).map(([id, n]) => ({ id, naam: n.naam }))];
const TEGENTEKST = { geen: 'Alleen bouwen, zonder vijand.', makkelijk: 'Bouwt rustig op en valt na tien minuten aan.', gewoon: 'Komt na acht minuten met een echt leger.' };
const inst = { voorraad: 'gewoon', tijdperk: 0, verkend: 'nee', kleur: 0, tempo: 'gewoon', grootte: 'klein', tegen: 'makkelijk', kwaliteit: 'auto', muziek: 0.55, effect: 0.75, ...bewaard('instellingen', {}) };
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

// Knopiconen dragen je eigen kleur; na een wissel worden ze opnieuw gemaakt.
let icoonKleur = 0;
function pasKleur(s) { zetKleuren(s.spelers); if (icoonKleur === s.spelers[0].kleur) return; icoonKleur = s.spelers[0].kleur; for (const k of Object.keys(icoonDoos)) delete icoonDoos[k]; vasteIconen(); }
function vasteIconen() { $('werkloos').firstElementChild.src = iconen.man; $('legerknop').firstElementChild.src = iconen.knuppelaar; if (teller.volk) teller.volk.previousSibling.src = iconen.volk; if (paneel) paneel.sleutel = ''; }
function gebruik(s) {
  spel = s; wereld.laad(s.kaart); wereld.levend.laad(s); mini.laad(s); bed.spel = s; bed.wis(); eindT = 0; wereld.levend.klank = (n, x, z, v = 1) => geluid.speel(n, { x, z, v }); geluid.slotstuk = null; cam.kaart = s.kaart; cam.y = undefined; rest = 0; wereld.markering = null;
  pasKleur(s); const h = [...s.gebouwen.values()].find((g) => g.speler === 0 && g.soort === 'hof') || s.kaart.starts[0]; cam.x = h.x + 0.6; cam.z = h.z + 1.6; cam.afstand = BALANS.camera.afstandStart; cam.werkBij();
}
// Een klein dorp om alvast alles warm te draaien tijdens het laden.
function voorbeeldDorp(k) {
  const s = new Spel({ kiem: k, tegels: 96 }), w = [...s.eenheden.values()]; ['boom', 'bes', 'boom', 'schaap'].forEach((soort, n) => { const r = s.dichtsteBron(w[n], [soort], w[n].x, w[n].z, 30); if (r != null) s.opdracht({ doe: 'verzamel', wie: [w[n].id], doel: r }); });
  for (let i = 0; i < 160; i++) s.stap(); s.gebeurtenissen.length = 0; gebruik(s);
}
function nieuwDorp() { schuifDoor(); beeldje = null; const g = BALANS.kaartgroottes.find((q) => q.id === inst.grootte) || BALANS.kaartgroottes[0]; gebruik(new Spel({ kiem: kiem(), tegels: g.tegels, tegenstander: inst.tegen === 'geen' ? null : inst.tegen, mist: true, voorraad: inst.voorraad, tijdperk: inst.tijdperk, verkend: inst.verkend === 'ja', kleur: inst.kleur })); toon('spel'); stap(0.02); beeldje = maakBeeldje(); slaOp(); }
// Klein plaatje van het spel voor de lijst met opgeslagen spellen.
let beeldje = null;
function maakBeeldje() { try { wereld.teken(cam, tijd, canvas.width, canvas.height, 1, 0); const c = document.createElement('canvas'); c.width = 144; c.height = 96; const v = c.width / c.height, b = Math.min(canvas.width, canvas.height * v) * 0.9, h = b / v; c.getContext('2d').drawImage(canvas, (canvas.width - b) / 2, Math.max(0, (canvas.height - h) * 0.42), b, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.72); } catch { return null; } }
function slaOp(plek = 'opslag') { if (toestand !== 'spel' || !spel || spel.uitslag) return false; bewaarT = 0; const ok = zetPlek(plek, spel.bewaar(), bladVan(spel, beeldje)); if (!ok) meld('Opslaan lukt niet: de opslag van dit toestel is vol'); return ok; }
function laadPlek(plek) { // het lopende spel schuift door naar 'Vorig spel', behalve als je juist dat opent
  const t = bewaard(plek, null); if (!t) return; let s; try { s = Spel.laad(t); } catch (e) { console.error(e); meldFout('Dit spel kan niet geopend worden'); return false; }
  const b = gegevens(plek)?.beeld || null; if (plek !== 'opslag') { if (toestand === 'spel') slaOp(); schuifDoor(); } gebruik(s); beeldje = b; sluitAlles(); toon('spel'); slaOp(); return false;
}

// ---------- Eindscherm ----------
let eindT = 0;
function toonEinde() {
  const u = spel.uitslag, w = u.winnaar === 0, [a, b] = spel.spelers, som = (p) => Object.values(p.verzameld).reduce((x, y) => x + y, 0); wisPlek('opslag'); bed.wis(); sluitAlles(); 
  $('eindTitel').textContent = w ? 'Overwinning' : 'Verslagen'; $('eindBeeld').src = w ? iconen.hof : iconen.puin; const min = Math.floor(u.tik / 1200), sec = Math.floor(u.tik / 20) % 60;
  $('eindTekst').textContent = (u.reden === 'kathedraal' ? (w ? 'Je kathedraal hield tien minuten stand' : 'De kathedraal van je tegenstander hield stand') : u.reden === 'opgegeven' ? (w ? 'Je tegenstander gaf zich over' : 'Je gaf je over') : w ? 'De vijand heeft geen Hof en geen leger meer' : 'Je Hof en je leger zijn verloren') + `, na ${min}:${String(sec).padStart(2, '0')}.`;
  for (const [c, i] of [[1, 0], [2, 1]]) $('stand').tHead.rows[0].cells[c].style.color = VERF[spel.spelers[i].kleur].css[i ? 0 : 1]; $('stand').tBodies[0].replaceChildren(...[['Tijdperk', ...[a, b].map((p) => ['I', 'II', 'III', 'IV'][p.tijdperk])], ['Grondstoffen', som(a), som(b)], ['Meeste inwoners', a.telling.top, b.telling.top], ['Getraind', a.telling.getraind, b.telling.getraind], ['Vijanden verslagen', a.telling.verslagen, b.telling.verslagen], ['Gebouwd', a.telling.gebouwd, b.telling.gebouwd], ['Gebouwen verwoest', a.telling.verwoest, b.telling.verwoest]].map(([n, x, y]) => { const r = document.createElement('tr'); for (const [t, k] of [[n, ''], [x, x > y ? 'meer' : ''], [y, y > x ? 'meer' : '']]) { const c = document.createElement('td'); c.textContent = typeof t === 'number' ? t.toLocaleString('nl-NL') : t; c.className = k; r.append(c); } return r; }));
  $('einde').hidden = false; geluid.slot(w);
}

function toon(s) {
  toestand = s; $('start').hidden = s === 'spel'; $('start').dataset.stap = s === 'titel' ? 'titel' : 'menu'; $('spel').hidden = s !== 'spel'; document.documentElement.dataset.toestand = s;
  if (s !== 'spel') { sluitAlles(); const b = gegevens('opslag'); $('waar').textContent = b ? (({ kop, tijd }) => `${kop}, ${tijd}`)(omschrijving(b)) : ''; $('doorgaan').hidden = !b; $('naarLaden').hidden = !ietsBewaard(); $('nieuw').classList.toggle('hoofd', !b); $('einde').hidden = true; $('status').textContent = app.status; }
}
// Vensters liggen op elkaar: sluiten brengt je terug bij het vorige.
const stapel = [];
function open(id) { $(stapel.at(-1))?.setAttribute('hidden', ''); stapel.push(id); $(id).hidden = false; menuOpen = true; }
function sluit() { const id = stapel.pop(); if (id) $(id).hidden = true; $(stapel.at(-1))?.removeAttribute('hidden'); menuOpen = stapel.length > 0; }
function sluitAlles() { while (stapel.length) $(stapel.pop()).hidden = true; menuOpen = false; }
function openMenu() { if (!spel.uitslag) { beeldje = maakBeeldje(); slaOp(); } $('geefOp').hidden = !spel.spelers[1].actief || !!spel.uitslag; $('menuOpslaan').hidden = !!spel.uitslag; $('geefOp').textContent = 'Geef je over'; $('geefOp').classList.remove('hoofd'); $('meting').textContent = `${Math.round(1000 / duur)} beelden per seconde`; open('menu'); }
function openInstellingen() { $('zoekUpdate').textContent = 'Zoek update'; open('instellingen'); }
function openOpslag(opslaan) { $('opslagTitel').textContent = opslaan ? 'Opslaan' : 'Laden'; toonPlekken($('plekken'), opslaan, (p) => { if (!opslaan) return laadPlek(p); if (slaOp(p)) { $('opslagTitel').textContent = 'Opgeslagen'; geluid.speel('klaar'); } }); open('opslagscherm'); }
function keuzes(vak, lijst, huidig, kies) {
  vak.replaceChildren(...lijst.map((o) => { const b = document.createElement('button'); b.type = 'button'; if (o.kleur) { b.setAttribute('aria-label', o.naam); b.style.setProperty('--kl', o.kleur[0]); b.style.setProperty('--kd', o.kleur[2]); } else b.textContent = o.naam; b.setAttribute('aria-pressed', o.id === huidig); b.onclick = () => { for (const q of vak.children) q.setAttribute('aria-pressed', q === b); kies(o.id); }; return b; }));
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
  const n = werklozen().length; $('werkloos').hidden = !n; $('werkloos').lastElementChild.textContent = n; $('kaderknop').setAttribute('aria-pressed', bed.kaderModus); $('erna').hidden = !bed.wie.size; $('erna').setAttribute('aria-pressed', bed.erna); werkGroepenBij();
  const kr = spel.uitslag ? null : spel.kathedraalRest(); $('klok').hidden = !kr; if (kr) { $('klok').className = kr.speler ? 'paneel vijand' : 'paneel'; const r = Math.ceil(kr.rest); $('klok').lastElementChild.textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; }
  const L = soldaten().length; $('legerknop').hidden = !L; $('legerknop').lastElementChild.textContent = L;
}

// Vaste groepen links in beeld: tik kiest, nog een tik gaat erheen, vasthouden vervangt.
let groepNu = 0;
function maakGroepen() {
  for (let n = 1; n <= BALANS.vasteGroepen + 1; n++) { const plus = n > BALANS.vasteGroepen, b = document.createElement('button'); b.type = 'button'; b.className = 'rond groep'; b.hidden = true; $('groepen').append(b); if (plus) { b.id = 'nieuweGroep'; b.setAttribute('aria-label', 'Maak een vaste groep van je keuze'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'; b.onclick = () => { const v = bed.vrijeGroep(); if (v) { bed.maakGroep(v); groepNu = v; werkBalkBij(); } }; continue; }
    b.append(document.createElement('img'), document.createElement('i'), document.createElement('b')); b.children[1].textContent = n; let w = 0, lang = false; b.addEventListener('pointerdown', () => { lang = false; w = setTimeout(() => { lang = true; bed.maakGroep(n); werkBalkBij(); }, 550); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => clearTimeout(w));
    b.onclick = () => { if (lang) { lang = false; return; } const l = bed.vasteGroep(n); if (!l.length) return; const al = groepNu === n && l.length === bed.wie.size && l.every((e) => bed.wie.has(e.id)); if (al) { invoer.stop(); cam.x = l.reduce((a, e) => a + e.x, 0) / l.length + 1; cam.z = l.reduce((a, e) => a + e.z, 0) / l.length + 1; } else bed.kies({ wie: l.map((e) => e.id) }); groepNu = n; }; }
}
function werkGroepenBij() {
  const k = $('groepen').children; let vrij = 0, zelfde = false; for (let n = 1; n <= BALANS.vasteGroepen; n++) { const l = bed.vasteGroep(n), b = k[n - 1]; b.hidden = !l.length; if (!l.length) { vrij ||= n; continue; } const vol = l.length === bed.wie.size && l.every((e) => bed.wie.has(e.id)); zelfde ||= vol; b.setAttribute('aria-pressed', vol); b.setAttribute('aria-label', `Groep ${n}, ${l.length} eenheden`); b.lastChild.textContent = l.length; const ic = iconen[paneel.icoonVan(l.find((e) => e.soort !== 'dorpeling') || l[0])]; if (b.firstChild.src !== ic) b.firstChild.src = ic; }
  $('nieuweGroep').hidden = !vrij || zelfde || bed.wie.size < 2;
}
const tempo = () => BALANS.tempos.find((t) => t.id === inst.tempo)?.maal || 1;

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
  const stil = menuOpen && toestand === 'spel'; const sdt = dt * tempo(); if (!stil) { rest += sdt; tijd += sdt; let n = 0; while (rest >= DT && n++ < 8) { spel.stap(); rest -= DT; } if (rest > DT) rest = 0; }
  for (const v of spel.gebeurtenissen) { wereld.levend.gebeurtenis(v); geluid.gebeurtenis(v, spel); if (v.soort === 'einde') eindT = 2.2; if (v.soort === 'gebouw' || v.soort === 'weg' || v.soort === 'boomOm' || v.soort === 'bronOp') mini.oud = true; } spel.gebeurtenissen.length = 0;
  for (const m of spel.meldingen) if (m.speler === 0 && toestand === 'spel') { meld(m.tekst, m.groot); if (m.alarm) { mini.alarm = { x: m.x, z: m.z, t: performance.now() }; navigator.vibrate?.(60); geluid.speel('alarm'); } } spel.meldingen.length = 0;
  if (eindT > 0 && toestand === 'spel') { eindT -= dt; if (eindT <= 0) toonEinde(); }
  if (!stil) invoer.stap(dt);
  cam.werkBij(); const alfa = Math.min(1, rest / DT); wereld.markT = Math.max(0, wereld.markT - dt * 0.9); bed.werkBij(alfa);
  wereld.teken(cam, tijd, canvas.width, canvas.height, alfa, stil ? 0 : sdt);
  if (toestand === 'spel') { mini.teken(cam); paneelT += dt; const sl = bed.versie; if (paneelT > 0.15 || sl !== stap.sl) { stap.sl = sl; paneelT = 0; paneel.teken(); werkBalkBij(); } bewaarT += dt; if (bewaarT > 20) slaOp(); }
}

async function begin() {
  document.querySelectorAll('.versie').forEach((e) => { e.textContent = VERSIE; }); tekenEmbleem($('embleem').getContext('2d'), 320);
  await voortgang('Verf mengen', 0.1); gl = maakGL(canvas);
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('OES_texture_float') && gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2) { $('laadtekst').textContent = 'Deze browser kan geen 3D tonen (WebGL2 ontbreekt).'; return; }
  await voortgang('Hout zagen', 0.3); wereld = new Wereld(gl); mini = new Minikaart($('minikaart'), (x, z) => { invoer.stop(); cam.x = x; cam.z = z; });
  bed = new Bediening(cam, wereld, $('kader'), meldFout, meld); bed.geluid = geluid;
  await voortgang('Rivier graven', 0.65); pasMaat(); voorbeeldDorp(3); wereld.teken(cam, 0, 64, 64, 1, 0); await voortgang('Dorpelingen wekken', 0.85);
  for (const k of ['man', 'voedsel', 'hout', 'steen', 'goud', 'hof', 'huis', 'houtloods', 'molen', 'mijnhut', 'akker', 'knuppelaar']) void iconen[k];
  paneel = new Paneel($('keuze'), $('uitleg'), bed, iconen, meldFout); maakVoorraad(); vasteIconen(); maakGroepen(); new ResizeObserver(() => document.documentElement.style.setProperty('--paneel', $('onder').offsetHeight + 'px')).observe($('onder'));
  invoer = maakInvoer(canvas, cam, { tik: (p) => { if (toestand === 'spel') { bed.info = false; bed.tik(p); bed.versie++; } }, dubbel: (p) => toestand === 'spel' && bed.dubbel(p), grijp: (p) => (toestand === 'spel' ? bed.grijp(p) : null), lang: (p) => (toestand === 'spel' ? bed.lang(p) : null) });
  addEventListener('resize', pasMaat);
  // Raakt de telefoon het beeldgeheugen kwijt, dan bouwen we alles opnieuw op.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pauze = true; });
  canvas.addEventListener('webglcontextrestored', () => { wereld = new Wereld(gl); bed.wereld = wereld; wereld.laad(spel.kaart); wereld.levend.laad(spel); pauze = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) slaOp(); geluid.rust(document.hidden); });
  // Geluid mag pas na een aanraking; na een telefoongesprek zet een nieuwe aanraking het weer aan.
  for (const t of ['pointerup', 'click', 'keydown']) document.addEventListener(t, () => geluid.begin(), true); document.addEventListener('click', (e) => { if (e.target.closest?.('button')) geluid.speel('knop'); }, true);
  for (const [id, k] of [['muziek', 'muziek'], ['effect', 'effect']]) { const el = $(id); el.value = Math.round(inst[k] * 100); const vul = () => el.style.setProperty('--vol', el.value + '%'); vul(); el.oninput = () => { inst[k] = el.value / 100; vul(); geluid.zetSterkte({ muziek: inst.muziek, effect: inst.effect }); }; el.onchange = () => { bewaar('instellingen', inst); if (k === 'effect') geluid.speel('klaar'); }; } addEventListener('pagehide', () => slaOp());

  keuzes($('groottes'), BALANS.kaartgroottes, inst.grootte, (id) => { inst.grootte = id; bewaar('instellingen', inst); });
  keuzes($('kwaliteiten'), KWALITEIT, inst.kwaliteit, (id) => { inst.kwaliteit = id; schaal = 1; telling = 0; duur = 16; bewaar('instellingen', inst); pasMaat(); });
  for (const [vak, lijst, k] of [['tempos', BALANS.tempos, 'tempo'], ['voorraden', BALANS.voorraden, 'voorraad'], ['tijdperken', BALANS.tijdperken.map((t, id) => ({ id, naam: t.naam.replace('tijd', '') })), 'tijdperk'], ['verkend', [{ id: 'nee', naam: 'Onbekend' }, { id: 'ja', naam: 'Verkend' }], 'verkend'], ['kleuren', VERF.map((v, id) => ({ id, naam: v.naam, kleur: v.css })), 'kleur']]) keuzes($(vak), lijst, inst[k], (id) => { inst[k] = id; bewaar('instellingen', inst); });
  $('doorgaan').onclick = () => { if (laadPlek('opslag') === false && toestand !== 'spel') { schuifDoor(); toon('start'); } };
  keuzes($('niveaus'), TEGEN, inst.tegen, (id) => { inst.tegen = id; bewaar('instellingen', inst); $('niveauTekst').textContent = TEGENTEKST[id]; }); $('niveauTekst').textContent = TEGENTEKST[inst.tegen];
  $('nieuw').onclick = () => open('nieuwSpel'); $('terug').onclick = sluit; $('begin').onclick = () => { sluitAlles(); nieuwDorp(); }; $('naarLaden').onclick = $('menuLaden').onclick = () => openOpslag(false); $('menuOpslaan').onclick = () => openOpslag(true); $('sluitOpslag').onclick = () => { sluit(); if (toestand !== 'spel') toon('start'); };
  $('geefOp').onclick = () => { if (!$('geefOp').classList.contains('hoofd')) { $('geefOp').classList.add('hoofd'); $('geefOp').textContent = 'Zeker weten?'; return; } sluitAlles(); spel.opdracht({ doe: 'geefOp' }); };
  $('kijkRond').onclick = () => { $('einde').hidden = true; }; $('eindStart').onclick = () => { toon('start'); };
  $('klok').onclick = () => { const k = spel.kathedraalRest(); if (k) { invoer.stop(); cam.x = k.g.x; cam.z = k.g.z; } };
  $('legerknop').onclick = () => { const w = soldaten(); if (!w.length) return; bed.kies({ wie: w.map((e) => e.id) }); invoer.stop(); cam.x = w.reduce((a, e) => a + e.x, 0) / w.length + 1; cam.z = w.reduce((a, e) => a + e.z, 0) / w.length + 1; };
  $('naarInstellingen').onclick = $('menuInstellingen').onclick = openInstellingen; $('menuknop').onclick = openMenu; $('verder2').onclick = $('sluitInstellingen').onclick = sluit;
  for (const id of ['menu', 'instellingen', 'opslagscherm', 'nieuwSpel']) $(id).onclick = (e) => { if (e.target === $(id)) sluit(); };
  $('erna').onclick = () => { bed.erna = !bed.erna; bed.versie++; if (bed.erna) meld('Achter elkaar: elke tik komt achteraan in de rij'); };
  $('naarStart').onclick = () => { slaOp(); sluitAlles(); toon('start'); };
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

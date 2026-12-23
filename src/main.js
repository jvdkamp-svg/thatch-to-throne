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
import { zetMateriaal } from './ui/materiaal.js';
import { NieuwSpel } from './ui/nieuwspel.js';
import { toonUitleg, EersteStappen } from './ui/uitleg.js';
import { toonGezant, heeftDiplomatie, openVoorstellen } from './ui/gezant.js';
import { maakKeuze, sluitLijst } from './ui/keuzelijst.js';

const $ = (id) => document.getElementById(id);
const KWALITEIT = [{ id: 'auto', naam: 'Automatisch' }, { id: 'mooi', naam: 'Mooi' }, { id: 'zuinig', naam: 'Zuinig' }];
const inst = { les: bewaard('instellingen', null) ? 'klaar' : 0, voorraad: 'gewoon', tijdperk: 0, verkend: 'nee', tempo: 'gewoon', grootte: 'klein', soort: 'beekdal', teams: 'vrij', kwaliteit: 'auto', muziek: 0.55, effect: 0.75, ...bewaard('instellingen', {}) };
const geluid = new Geluid({ muziek: inst.muziek, effect: inst.effect });
const vonken = maakVonken($('vonken')), cam = new Camera(), canvas = $('wereld');
// Knopiconen komen uit het spel zelf en worden gemaakt als ze voor het eerst nodig zijn; gebouwen in de stijl van je tijdperk.
const ICOON = { voedsel: 'last-voedsel', hout: 'stapel', volk: 'man', puin: 'puin4' }, icoonDoos = {};
const iconen = new Proxy({}, { get: (_, k) => { let n = ICOON[k] || k; if (BALANS.gebouwen[n]) n += '@' + Math.max(BALANS.gebouwen[n].tijdperk || 0, spel?.spelers[0].tijdperk || 0); return icoonDoos[n] ??= wereld.levend.icoon(n); } });
let les, nieuwScherm, gl, wereld, spel, invoer, bed, paneel, mini, toestand = 'laden', tijd = 0, schaal = 1, duur = 16, vorige = 0, telling = 0, pauze = false, rest = 0, paneelT = 0, bewaarT = 0, menuOpen = false;

const rust = () => new Promise((r) => setTimeout(r, 20));
const voortgang = async (t, d) => { $('laadtekst').textContent = t; $('laadbalk').style.width = d * 100 + '%'; await rust(); };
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
function nieuwDorp() { schuifDoor(); beeldje = null; gebruik(new Spel(nieuwScherm.opzet())); toon('spel'); stap(0.02); beeldje = maakBeeldje(); slaOp(); }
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
  const u = spel.uitslag, w = u.winnaar === 0, L = spel.spelers.filter((p, i) => !i || p.actief), veel = L.length > 2, som = (p) => Object.values(p.verzameld).reduce((x, y) => x + y, 0), mee = (u.mee || []).filter((n) => n && w), min = Math.floor(u.tik / 1200), sec = Math.floor(u.tik / 20) % 60; wisPlek('opslag'); bed.wis(); sluitAlles();
  const de = veel ? spel.naamVan(u.winnaar) : 'je tegenstander'; $('eindTitel').textContent = w ? 'Overwinning' : 'Verslagen'; $('eindBeeld').src = w ? iconen.hof : iconen.puin;
  $('eindTekst').textContent = (u.reden === 'kathedraal' ? (w ? 'De kathedraal hield tien minuten stand' : `De kathedraal van ${de.replace(/^De/, 'de')} hield stand`) : spel.spelers[0].uit ? (u.reden === 'opgegeven' ? 'Je gaf je over' : 'Je Hof en je leger zijn verloren') : veel ? (mee.length ? `Samen met ${mee.map((n) => spel.naamVan(n).replace(/^De/, 'de')).join(' en ')} heb je iedereen verslagen` : 'Geen enkel ander rijk staat nog overeind') : u.reden === 'opgegeven' ? 'Je tegenstander gaf zich over' : 'De vijand heeft geen Hof en geen leger meer') + `, na ${min}:${String(sec).padStart(2, '0')}.`;
  const cel = (t, k = '', soort = 'td') => { const c = document.createElement(soort); c.textContent = typeof t === 'number' ? t.toLocaleString('nl-NL') : t; c.className = k; return c; }; $('stand').className = veel ? 'veel' : '';
  $('stand').tHead.rows[0].replaceChildren(cel('', '', 'th'), ...L.map((p, i) => { const c = cel(i ? (veel ? BALANS.volken[p.volk].naam : 'Tegenstander') : 'Jij', '', 'th'); c.style.color = VERF[p.kleur].css[i ? 0 : 1]; return c; }));
  $('stand').tBodies[0].replaceChildren(...[['Tijdperk', (p) => p.tijdperk + 1, (p) => ['I', 'II', 'III', 'IV'][p.tijdperk]], ['Grondstoffen', som], ['Meeste inwoners', (p) => p.telling.top], ['Getraind', (p) => p.telling.getraind], ['Vijanden verslagen', (p) => p.telling.verslagen], ['Gebouwd', (p) => p.telling.gebouwd], ['Gebouwen verwoest', (p) => p.telling.verwoest]].map(([n, f, toonF]) => { const r = document.createElement('tr'), top = Math.max(...L.map(f)), gelijk = L.every((p) => f(p) === top); r.append(cel(n), ...L.map((p) => cel((toonF || f)(p), !gelijk && f(p) === top ? 'meer' : ''))); return r; }));
  $('einde').hidden = false; geluid.slot(w);
}

function toon(s) {
  zetMateriaal(s === 'spel' ? spel.spelers[0].tijdperk : 3); toestand = s; $('start').hidden = s === 'spel'; $('start').dataset.stap = s === 'titel' ? 'titel' : 'menu'; $('spel').hidden = s !== 'spel'; document.documentElement.dataset.toestand = s;
  if (s !== 'spel') { sluitAlles(); const b = gegevens('opslag'); $('waar').textContent = b ? (({ kop, tijd }) => `${kop}, ${tijd}`)(omschrijving(b)) : ''; $('doorgaan').hidden = !b; $('naarLaden').hidden = !ietsBewaard();  $('einde').hidden = true; $('status').textContent = app.status; }
}
// Vensters liggen op elkaar: sluiten brengt je terug bij het vorige.
const stapel = [];
function open(id) { $(stapel.at(-1))?.setAttribute('hidden', ''); stapel.push(id); $(id).hidden = false; menuOpen = true; }
function sluit() { const id = stapel.pop(); if (id) $(id).hidden = true; $(stapel.at(-1))?.removeAttribute('hidden'); menuOpen = stapel.length > 0; }
function sluitAlles() { sluitLijst(); while (stapel.length) $(stapel.pop()).hidden = true; menuOpen = false; }
function openMenu() { if (!spel.uitslag) { beeldje = maakBeeldje(); slaOp(); } $('geefOp').hidden = !spel.andere(0).length || !!spel.uitslag; $('menuGezant').hidden = !heeftDiplomatie(spel); $('menuOpslaan').hidden = !!spel.uitslag; $('geefOp').firstChild.textContent = 'Geef je over'; $('geefOp').classList.remove('gevaar'); $('meting').textContent = `${Math.round(1000 / duur)} beelden per seconde`; open('menu'); }
function openGezant() { toonGezant(spel, iconen, meld); open('gezant'); }
function openUitleg() { $('lesOpnieuw').textContent = les.aan ? 'Eerste stappen verbergen' : 'Eerste stappen tonen'; toonUitleg(iconen); open('handboek'); }
function openInstellingen() { $('zoekUpdate').textContent = 'Zoek update'; open('instellingen'); }
function openOpslag(opslaan) { $('opslagTitel').textContent = opslaan ? 'Opslaan' : 'Laden'; toonPlekken(opslaan, (p) => { if (!opslaan) { laadPlek(p); return false; } if (!slaOp(p)) return false; $('opslagTitel').textContent = 'Opgeslagen'; geluid.speel('klaar'); return true; }); open('opslagscherm'); }
// ---------- Balk bovenin en knoppen opzij ----------
const teller = {};
function maakVoorraad() {
  for (const [k, naam] of [...BALANS.grondstoffen.map((g) => [g.id, g.naam]), ['volk', 'Inwoners']]) { const s = document.createElement('span'), i = document.createElement('img'), t = document.createElement('b'); s.setAttribute('aria-label', naam); i.src = iconen[k]; i.alt = naam; s.append(i, t); $('voorraad').append(s); teller[k] = t; }
}
let werklozeNr = 0;
const werklozen = () => [...spel.eenheden.values()].filter((e) => e.speler === 0 && (e.soort === 'dorpeling' || e.soort === 'vissersboot') && !e.taak && e.stil > 0.6);
const soldaten = () => [...spel.eenheden.values()].filter((e) => e.speler === 0 && BALANS.eenheden[e.soort].leger);
function werkBalkBij() {
  const s = spel.spelers[0]; zetMateriaal(s.tijdperk); $('tijdnaam').textContent = BALANS.tijdperken[s.tijdperk].naam; for (const g of BALANS.grondstoffen) teller[g.id].textContent = Math.floor(s.voorraad[g.id]); $('voorraad').classList.toggle('vol', BALANS.grondstoffen.some((g) => s.voorraad[g.id] >= 1000)); teller.volk.textContent = `${s.bevolking}/${s.ruimte}`; teller.volk.className = s.bevolking >= s.ruimte ? 'arm' : '';
  const n = werklozen().length; $('werkloos').hidden = !n; $('werkloos').lastElementChild.textContent = n; $('kaderknop').setAttribute('aria-pressed', bed.kaderModus); const iets = !!(bed.wie.size || bed.gebouw || bed.bron != null); $('losknop').hidden = !iets; $('kaderknop').hidden = iets; $('erna').hidden = !bed.wie.size; $('erna').setAttribute('aria-pressed', bed.erna); werkGroepenBij();
  const kr = spel.uitslag ? null : spel.kathedraalRest(); $('klok').hidden = !kr; if (kr) { $('klok').className = kr.speler && spel.vijand(0, kr.speler) ? 'paneel vijand' : 'paneel'; const r = Math.ceil(kr.rest); $('klok').lastElementChild.textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; }
  const vr = heeftDiplomatie(spel) && !menuOpen ? openVoorstellen(spel) : []; $('gezantknop').hidden = !vr.length; if (vr.length) $('gezantknop').lastElementChild.textContent = vr[0].wat === 'bond' ? 'Bond?' : 'Vrede?';
  les.werkBij(spel, bed, menuOpen || !$('gezantknop').hidden); const L = soldaten().length; $('legerknop').hidden = !L; $('legerknop').lastElementChild.textContent = L;
}

// Vaste groepen links in beeld: tik kiest, nog een tik gaat erheen, vasthouden vervangt.
let groepNu = 0;
function maakGroepen() {
  for (let n = 1; n <= BALANS.vasteGroepen; n++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'groep'; b.hidden = true; $('groepen').append(b);
    b.append(document.createElement('img'), document.createElement('i'), document.createElement('b')); b.children[1].textContent = n; let w = 0, lang = false; b.addEventListener('pointerdown', () => { lang = false; w = setTimeout(() => { lang = true; bed.maakGroep(n); werkBalkBij(); }, 550); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => clearTimeout(w));
    b.onclick = () => { if (lang) { lang = false; return; } const l = bed.vasteGroep(n); if (!l.length) return; const al = groepNu === n && l.length === bed.wie.size && l.every((e) => bed.wie.has(e.id)); if (al) { invoer.stop(); cam.x = l.reduce((a, e) => a + e.x, 0) / l.length + 1; cam.z = l.reduce((a, e) => a + e.z, 0) / l.length + 1; } else bed.kies({ wie: l.map((e) => e.id) }); groepNu = n; }; }
}
function werkGroepenBij() {
  const k = $('groepen').children; for (let n = 1; n <= BALANS.vasteGroepen; n++) { const l = bed.vasteGroep(n), b = k[n - 1]; b.hidden = !l.length; if (!l.length) continue; const vol = l.length === bed.wie.size && l.every((e) => bed.wie.has(e.id)); b.setAttribute('aria-pressed', vol); b.setAttribute('aria-label', `Groep ${n}, ${l.length} eenheden`); b.lastChild.textContent = l.length; const ic = iconen[paneel.icoonVan(l.find((e) => e.soort !== 'dorpeling') || l[0])]; if (b.firstChild.src !== ic) b.firstChild.src = ic; }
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
  paneel = new Paneel($('opdrachten'), $('keuze'), $('uitleg'), bed, iconen, meldFout); maakVoorraad(); vasteIconen(); for (const b of document.querySelectorAll('[data-icoon]')) { const i = document.createElement('img'); i.alt = ''; i.src = iconen[b.dataset.icoon]; b.prepend(i); } maakGroepen(); $('losknop').onclick = () => { bed.plaats = null; bed.wis(); }; new ResizeObserver(() => document.documentElement.style.setProperty('--paneel', $('onder').offsetHeight + 'px')).observe($('onder'));
  invoer = maakInvoer(canvas, cam, { tik: (p) => { if (toestand === 'spel') { bed.info = false; bed.tik(p); bed.versie++; } }, dubbel: (p) => toestand === 'spel' && bed.dubbel(p), grijp: (p) => (toestand === 'spel' ? bed.grijp(p) : null), lang: (p) => (toestand === 'spel' ? bed.lang(p) : null) });
  addEventListener('resize', pasMaat);
  // Raakt de telefoon het beeldgeheugen kwijt, dan bouwen we alles opnieuw op.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pauze = true; });
  canvas.addEventListener('webglcontextrestored', () => { wereld = new Wereld(gl); bed.wereld = wereld; wereld.laad(spel.kaart); wereld.levend.laad(spel); pauze = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) slaOp(); geluid.rust(document.hidden); });
  // Geluid mag pas na een aanraking; na een telefoongesprek zet een nieuwe aanraking het weer aan.
  for (const t of ['pointerup', 'click', 'keydown']) document.addEventListener(t, () => geluid.begin(), true); document.addEventListener('click', (e) => { if (e.target.closest?.('button')) geluid.speel('knop'); }, true);
  for (const [id, k] of [['muziek', 'muziek'], ['effect', 'effect']]) { const el = $(id); el.value = Math.round(inst[k] * 100); const vul = () => el.style.setProperty('--vol', el.value + '%'); vul(); el.oninput = () => { inst[k] = el.value / 100; vul(); geluid.zetSterkte({ muziek: inst.muziek, effect: inst.effect }); }; el.onchange = () => { bewaar('instellingen', inst); if (k === 'effect') geluid.speel('klaar'); }; } addEventListener('pagehide', () => slaOp());

  const bewaarInst = () => bewaar('instellingen', inst); nieuwScherm = new NieuwSpel(inst, bewaarInst); les = new EersteStappen(inst, bewaarInst);
  maakKeuze($('tempo'), BALANS.tempos, inst.tempo, (id) => { inst.tempo = id; bewaarInst(); }); maakKeuze($('kwaliteit'), KWALITEIT, inst.kwaliteit, (id) => { inst.kwaliteit = id; schaal = 1; telling = 0; duur = 16; bewaarInst(); pasMaat(); });
  $('doorgaan').onclick = () => { if (laadPlek('opslag') === false && toestand !== 'spel') { schuifDoor(); toon('start'); } };
  $('nieuw').onclick = () => { open('nieuwSpel'); nieuwScherm.open(); }; $('terug').onclick = sluit; $('begin').onclick = () => { sluitAlles(); nieuwDorp(); }; $('naarLaden').onclick = $('menuLaden').onclick = () => openOpslag(false); $('menuOpslaan').onclick = () => openOpslag(true); $('sluitOpslag').onclick = () => { sluit(); if (toestand !== 'spel') toon('start'); };
  $('geefOp').onclick = () => { if (!$('geefOp').classList.contains('gevaar')) { $('geefOp').classList.add('gevaar'); $('geefOp').firstChild.textContent = 'Zeker weten?'; return; } sluitAlles(); spel.opdracht({ doe: 'geefOp' }); };
  $('kijkRond').onclick = () => { $('einde').hidden = true; }; $('eindStart').onclick = () => { toon('start'); };
  $('menuGezant').onclick = $('gezantknop').onclick = openGezant; $('sluitGezant').onclick = sluit; $('naarUitleg').onclick = $('menuUitleg').onclick = openUitleg; $('sluitUitleg').onclick = sluit; $('lesOpnieuw').onclick = () => { if (les.aan) les.stop(); else les.opnieuw(); $('lesOpnieuw').textContent = les.aan ? 'Eerste stappen verbergen' : 'Eerste stappen tonen'; }; $('klok').onclick = () => { const k = spel.kathedraalRest(); if (k) { invoer.stop(); cam.x = k.g.x; cam.z = k.g.z; } };
  $('legerknop').onclick = () => { const w = soldaten(); if (!w.length) return; bed.kies({ wie: w.map((e) => e.id) }); invoer.stop(); cam.x = w.reduce((a, e) => a + e.x, 0) / w.length + 1; cam.z = w.reduce((a, e) => a + e.z, 0) / w.length + 1; };
  $('naarInstellingen').onclick = $('menuInstellingen').onclick = openInstellingen; $('menuknop').onclick = openMenu; $('verder2').onclick = $('sluitInstellingen').onclick = sluit;
  for (const id of ['menu', 'instellingen', 'opslagscherm', 'nieuwSpel', 'gezant', 'handboek']) $(id).onclick = (e) => { if (e.target === $(id)) sluit(); };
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

// Start van de app: laden, startscherm, verkennen.
import { BALANS } from './balans.js';
import { maakKaart, tegelVan, hoogteOpKaart, GROND, GRONDNAAM, BOOMNAAM } from './sim/kaart.js';
import { maakGL } from './gl/gl.js';
import { Wereld } from './gl/wereld.js';
import { Camera } from './gl/camera.js';
import { maakInvoer } from './invoer.js';
import { Minikaart } from './ui/minikaart.js';
import { tekenTitel } from './ui/letters.js';
import { tekenEmbleem } from './ui/embleem.js';
import { app, startApp, kijkNaarUpdate, VERSIE } from './pwa.js';
import { bewaard, bewaar } from './opslag.js';

const $ = (id) => document.getElementById(id);
const KWALITEIT = [{ id: 'auto', naam: 'Automatisch' }, { id: 'mooi', naam: 'Mooi' }, { id: 'zuinig', naam: 'Zuinig' }];
const inst = { grootte: 'klein', kwaliteit: 'auto', ...bewaard('instellingen', {}) };
const cam = new Camera(), canvas = $('wereld');
let gl, wereld, kaart, invoer, mini, toestand = 'laden', tijd = 0, schaal = 1, duur = 16, vorige = 0, telling = 0, pauze = false;

const rust = () => new Promise((r) => setTimeout(r, 20));
const voortgang = async (t, d) => { $('laadtekst').textContent = t; $('laadbalk').style.width = d * 100 + '%'; await rust(); };

function pasMaat() {
  const b = innerWidth, h = innerHeight, d = devicePixelRatio || 1;
  const max = inst.kwaliteit === 'mooi' ? Math.min(d, 2.5) : inst.kwaliteit === 'zuinig' ? Math.min(d, 1) : Math.min(d, 2) * schaal;
  canvas.width = Math.round(b * max); canvas.height = Math.round(h * max); cam.b = b; cam.h = h; cam.werkBij();
  if (toestand === 'start') maakTitel();
}
function maakTitel() { const lig = innerWidth > innerHeight && innerHeight <= 560; tekenTitel($('titel'), Math.floor(Math.min(lig ? innerWidth - 420 : innerWidth - 24, 560))); }

function nieuweWereld(kiem) {
  const g = BALANS.kaartgroottes.find((q) => q.id === inst.grootte) || BALANS.kaartgroottes[0];
  kaart = maakKaart({ kiem, tegels: g.tegels }); wereld.laad(kaart); mini.laad(kaart); cam.kaart = kaart; cam.y = undefined;
  cam.x = kaart.starts[0].x; cam.z = kaart.starts[0].z; cam.afstand = BALANS.camera.afstandStart; wereld.markering = null; cam.werkBij();
  $('infoNaam').textContent = 'Beekdal'; $('infoTekst').textContent = 'Tik op het land om te zien wat er ligt.';
}
const kiem = () => (Math.random() * 1e9) | 0;

function toon(s) {
  toestand = s; $('start').hidden = s !== 'start'; $('spel').hidden = s !== 'spel';
  if (s === 'start') { maakTitel(); $('status').textContent = app.status; }
}
function openMenu(inSpel) {
  $('menu').hidden = false; $('menuTitel').textContent = inSpel ? 'Menu' : 'Instellingen';
  $('menuKnoppen').hidden = !inSpel; $('sluitMenu').hidden = inSpel; $('menu').firstElementChild.classList.toggle('metknoppen', inSpel);
  $('zoekUpdate').textContent = 'Zoek naar een nieuwe versie'; $('meting').textContent = `${Math.round(1000 / duur)} beelden per seconde`;
}
const sluit = () => { $('menu').hidden = true; };

function keuzes(vak, lijst, huidig, kies) {
  vak.replaceChildren(...lijst.map((o) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = o.naam; b.setAttribute('aria-pressed', o.id === huidig);
    b.onclick = () => { for (const q of vak.children) q.setAttribute('aria-pressed', q === b); kies(o.id); }; return b;
  }));
}

const meter = (h) => (Math.max(0.1, h * 2)).toFixed(1).replace('.', ',') + ' m';
function tik(sx, sy) {
  if (toestand !== 'spel') return;
  const p = cam.prik(sx, sy); if (!p) return; const t = tegelVan(kaart, p.x, p.z);
  if (t < 0) { $('infoNaam').textContent = 'Einde van de kaart'; $('infoTekst').textContent = 'Verder kun je niet.'; wereld.markering = null; return; }
  const boom = kaart.boomOp[t], g = kaart.grond[t], h = hoogteOpKaart(kaart, p.x, p.z);
  $('infoNaam').textContent = boom >= 0 ? BOOMNAAM[kaart.bomen[boom].soort] : GRONDNAAM[g];
  $('infoTekst').textContent = (h < 0 ? `Diepte ${meter(-h)}. ` : `Hoogte ${meter(h)}. `)
    + (kaart.vrij[t] ? 'Te voet begaanbaar.' : g === GROND.DIEP ? 'Alleen per schip.' : 'Hier kom je niet door.');
  wereld.markering = p; wereld.markT = 1;
}

function beeld(nu) {
  requestAnimationFrame(beeld);
  if (pauze || document.hidden) { vorige = nu; return; }
  const ruw = nu - vorige, dt = Math.min(0.1, ruw / 1000); vorige = nu; stap(dt);
  // Automatische kwaliteit: haalt de telefoon het niet, dan iets minder beeldpunten.
  if (ruw > 0 && ruw < 1000) duur += (ruw - duur) * 0.05;
  if (inst.kwaliteit === 'auto' && ++telling > 50) {
    telling = 0;
    if (duur > 25 && schaal > 0.5) { schaal = Math.max(0.5, schaal * 0.85); duur = 18; pasMaat(); }
  }
}
function stap(dt) {
  tijd += dt;
  if (toestand === 'start') { // rustige rondvlucht achter het startscherm
    const N = kaart.N, a = tijd * 0.035; cam.x = N / 2 + Math.cos(a) * N * 0.17; cam.z = N / 2 + Math.sin(a) * N * 0.17; cam.afstand = 25;
  } else invoer.stap(dt);
  cam.werkBij(); wereld.markT = Math.max(0, wereld.markT - dt * 0.9);
  wereld.teken(cam, tijd, canvas.width, canvas.height);
  if (toestand === 'spel') mini.teken(cam);
}

async function begin() {
  document.querySelectorAll('.versie').forEach((e) => { e.textContent = VERSIE; });
  tekenEmbleem($('embleem').getContext('2d'), 320);
  await voortgang('Verf mengen', 0.1);
  gl = maakGL(canvas);
  if (!gl) { $('laadtekst').textContent = 'Deze browser kan geen 3D tonen (WebGL2 ontbreekt).'; return; }
  await voortgang('Bomen planten', 0.35);
  wereld = new Wereld(gl); mini = new Minikaart($('minikaart'), (x, z) => { invoer.stop(); cam.x = x; cam.z = z; });
  await voortgang('Rivier graven', 0.75);
  nieuweWereld(kiem());
  invoer = maakInvoer(canvas, cam, { tik }); pasMaat(); cam.werkBij();
  addEventListener('resize', pasMaat);
  // Raakt de telefoon het beeldgeheugen kwijt, dan bouwen we alles opnieuw op.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pauze = true; });
  canvas.addEventListener('webglcontextrestored', () => { wereld = new Wereld(gl); wereld.laad(kaart); pauze = false; });

  keuzes($('groottes'), BALANS.kaartgroottes, inst.grootte, (id) => { inst.grootte = id; bewaar('instellingen', inst); });
  keuzes($('kwaliteiten'), KWALITEIT, inst.kwaliteit, (id) => { inst.kwaliteit = id; schaal = 1; telling = 0; duur = 16; bewaar('instellingen', inst); pasMaat(); });
  $('verken').onclick = () => { nieuweWereld(kiem()); toon('spel'); };
  $('naarInstellingen').onclick = () => openMenu(false);
  $('menuknop').onclick = () => openMenu(true);
  $('verder2').onclick = sluit; $('sluitMenu').onclick = sluit;
  $('menu').onclick = (e) => { if (e.target === $('menu')) sluit(); };
  $('nieuweKaart').onclick = () => { nieuweWereld(kiem()); sluit(); };
  $('naarStart').onclick = () => { sluit(); toon('start'); };
  $('dichter').onclick = () => invoer.zoom(0.78); $('verder').onclick = () => invoer.zoom(1.28);
  $('zoekUpdate').onclick = async () => {
    $('zoekUpdate').textContent = 'Zoeken'; const r = await kijkNaarUpdate();
    $('zoekUpdate').textContent = { nieuw: 'Nieuwe versie gevonden', actueel: 'Je hebt de nieuwste versie', offline: 'Geen verbinding', 'geen-app': 'Alleen in de app zelf' }[r];
  };
  app.bijStatus = (s) => { $('status').textContent = s; };
  app.bijUpdate = (v) => { $('nieuweVersie').textContent = v; $('update').hidden = false; };
  app.bijInstalleer = () => { $('installeer').hidden = false; };
  $('installeer').onclick = async () => { await app.vraag?.prompt(); $('installeer').hidden = true; };
  $('vernieuw').onclick = () => location.reload();

  await voortgang('Klaar', 1); toon('start'); requestAnimationFrame(beeld);
  $('laden').style.opacity = 0; setTimeout(() => { $('laden').hidden = true; }, 500);
  startApp();
  // Aanknopingspunt voor de automatische tests.
  window.__spel = { cam, stap, get kaart() { return kaart; }, get toestand() { return toestand; }, get invoer() { return invoer; }, pauze(v) { pauze = v; }, wereld: (k) => nieuweWereld(k), versie: VERSIE, gl };
}
begin().catch((e) => { $('laadtekst').textContent = 'Laden mislukt: ' + e.message; console.error(e); });

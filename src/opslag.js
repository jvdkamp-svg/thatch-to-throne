// Lokale opslag op het toestel; het spel blijft werken als de browser dit weigert.
import { BALANS } from './balans.js';
const VOOR = 'thatch-to-throne/';
export function bewaard(naam, anders) { try { return JSON.parse(localStorage.getItem(VOOR + naam)) ?? anders; } catch { return anders; } }
export function bewaar(naam, w) { try { if (w === null) localStorage.removeItem(VOOR + naam); else localStorage.setItem(VOOR + naam, JSON.stringify(w)); return true; } catch { return false; } }

// Opslagplekken. 'opslag' wordt vanzelf bijgehouden, 'vorig' is het spel daarvoor, en vijf plekken zijn van de speler.
// Naast elk spel staat een klein gegevensblad, zodat de lijst zonder rekenwerk te tonen is.
export const EIGEN = ['plek1', 'plek2', 'plek3', 'plek4', 'plek5'];
export const VANZELF = ['opslag', 'vorig'];
const blad = (d, extra) => ({ niveau: d.niveau || null, tegels: d.tegels, tik: d.tik, tijdperk: d.spelers[0].tijdperk || 0, volk: d.spelers[0].bevolking || 0, soort: d.soort || 'beekdal', tegen: d.spelers.filter((p, i) => i && (p.actief ?? !!d.niveau)).length, eigen: d.spelers[0].volk || null, ...extra });
export function bladVan(spel, beeld) { return blad({ niveau: spel.niveau, tegels: spel.N, tik: spel.tik, spelers: spel.spelers, soort: spel.kaart.soort }, { wanneer: Date.now(), beeld }); }
export function gegevens(plek) { const b = bewaard(plek + '-blad', null); if (b) return bewaard(plek, null) ? b : null; const t = bewaard(plek, null); if (!t) return null; try { return blad(JSON.parse(t), {}); } catch { return null; } } // spellen van voor 0.6 hebben nog geen blad
export function zetPlek(plek, tekst, b) { const oud = bewaard(plek, null); if (!bewaar(plek, tekst)) { if (oud) bewaar(plek, oud); return false; } return bewaar(plek + '-blad', b) || (bewaar(plek + '-blad', { ...b, beeld: undefined }), true); }
export function wisPlek(plek) { bewaar(plek, null); bewaar(plek + '-blad', null); }
// Het lopende spel maakt plaats voor een ander en blijft als 'vorig' te openen.
export function schuifDoor() { const t = bewaard('opslag', null); if (!t) return; const b = gegevens('opslag'); if (b && zetPlek('vorig', t, b)) wisPlek('opslag'); }
export function omschrijving(b) { const s = Math.floor(b.tik / BALANS.tikkenPerSeconde), k = BALANS.kaartgroottes.find((q) => q.tegels === b.tegels); return { tijdperk: BALANS.tijdperken[b.tijdperk].naam, kop: `${BALANS.tijdperken[b.tijdperk].naam}, ${b.volk} inwoners`, spel: `${b.tegen > 1 ? `${b.tegen} tegenstanders` : BALANS.niveaus[b.niveau]?.naam || 'Zonder tegenstander'}, ${(BALANS.kaarttypes[b.soort] || BALANS.kaarttypes.beekdal).naam.toLowerCase()}${k ? ', ' + k.naam.toLowerCase() : ''}`, tijd: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} gespeeld`, wanneer: b.wanneer ? new Date(b.wanneer).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '' }; }

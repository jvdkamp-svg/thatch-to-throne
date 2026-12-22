// Lokale opslag op het toestel; het spel blijft werken als de browser dit weigert.
const VOOR = 'thatch-to-throne/';
export function bewaard(naam, anders) { try { return JSON.parse(localStorage.getItem(VOOR + naam)) ?? anders; } catch { return anders; } }
export function bewaar(naam, w) { try { localStorage.setItem(VOOR + naam, JSON.stringify(w)); return true; } catch { return false; } }

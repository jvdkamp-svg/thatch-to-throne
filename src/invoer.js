// Vingers en muis. Slepen schuift de kaart, knijpen zoomt, tikken wijst aan, lang drukken en slepen trekt een kader.
import { BALANS } from './balans.js';
import { klem } from './kern/rng.js';

// haak: tik(p), dubbel(p), grijp(p) -> null of {sleep(p), los(p), breek()}, lang(p) -> idem
export function maakInvoer(el, cam, haak) {
  const v = new Map(); let greep = null, knijp = null, stil = null, vaart = { x: 0, z: 0 }, laatste = 0, vast = null, wekker = 0, vorigeTik = null;
  const plek = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const pak = (p) => { greep = cam.opVlak(p.x, p.y); };
  const grens = (a) => klem(a, BALANS.camera.afstandMin, BALANS.camera.afstandMax);
  const zoomOp = (p, afstand) => { // het punt onder de vingers blijft op zijn plek
    const a = cam.opVlak(p.x, p.y); cam.afstand = grens(afstand); cam.werkBij(); const b = cam.opVlak(p.x, p.y); cam.schuif(a.x - b.x, a.z - b.z); cam.werkBij();
  };
  const midden = () => { const [a, b] = [...v.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };

  el.addEventListener('pointerdown', (e) => {
    try { el.setPointerCapture(e.pointerId); } catch { /* mag mislukken */ }
    const p = plek(e); v.set(e.pointerId, p); vaart = { x: 0, z: 0 }; clearTimeout(wekker);
    if (v.size === 1) {
      vast = haak.grijp(p); stil = { ...p, t: performance.now() }; if (!vast) { pak(p); wekker = setTimeout(() => { if (stil && v.size === 1) { vast = haak.lang(p); if (vast) stil = null; } }, 380); }
    } else if (v.size === 2) { vast?.breek(); vast = null; stil = null; const m = midden(); knijp = { d: m.d, afstand: cam.afstand }; pak(m); }
  });
  el.addEventListener('pointermove', (e) => {
    if (!v.has(e.pointerId)) return; const p = plek(e); v.set(e.pointerId, p);
    if (stil && Math.hypot(p.x - stil.x, p.y - stil.y) > 9) { stil = null; clearTimeout(wekker); if (!vast) pak(p); }
    if (v.size === 1 && vast) { if (!stil) vast.sleep(p); return; }
    if (v.size === 1 && greep && !stil) {
      const q = cam.opVlak(p.x, p.y), dx = greep.x - q.x, dz = greep.z - q.z, nu = performance.now(), dt = Math.max(4, nu - laatste) / 1000; laatste = nu;
      cam.schuif(dx, dz); cam.werkBij(); vaart = { x: vaart.x * 0.6 + dx / dt * 0.4, z: vaart.z * 0.6 + dz / dt * 0.4 };
    } else if (v.size === 2 && knijp) {
      const m = midden(); cam.afstand = grens(knijp.afstand * knijp.d / m.d); cam.werkBij(); const q = cam.opVlak(m.x, m.y); cam.schuif(greep.x - q.x, greep.z - q.z); cam.werkBij();
    }
  });
  const los = (e) => {
    if (!v.has(e.pointerId)) return; const p = plek(e), nu = performance.now(); v.delete(e.pointerId); clearTimeout(wekker);
    if (e.type === 'pointerup' && stil && v.size === 0 && nu - stil.t < 700) {
      if (vorigeTik && nu - vorigeTik.t < 330 && Math.hypot(p.x - vorigeTik.x, p.y - vorigeTik.y) < 28) { vorigeTik = null; haak.dubbel(p); } else { vorigeTik = { ...p, t: nu }; haak.tik(p); }
    } else if (vast) { if (e.type === 'pointerup') vast.los(p); else vast.breek(); }
    if (nu - laatste > 70) vaart = { x: 0, z: 0 };
    vast = null; stil = null; knijp = null; greep = null; if (v.size === 1) pak([...v.values()][0]);
  };
  el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoomOp(plek(e), cam.afstand * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault());
  const toets = new Set(); addEventListener('keydown', (e) => toets.add(e.key)); addEventListener('keyup', (e) => toets.delete(e.key)); addEventListener('blur', () => toets.clear());
  return {
    zoom(f) { zoomOp({ x: cam.b / 2, y: cam.h / 2 }, cam.afstand * f); },
    stop() { vaart = { x: 0, z: 0 }; },
    stap(dt) {
      if (v.size === 0 && Math.hypot(vaart.x, vaart.z) > 0.05) { cam.schuif(vaart.x * dt, vaart.z * dt); const r = Math.exp(-5.5 * dt); vaart.x *= r; vaart.z *= r; }
      const s = cam.afstand * dt * 0.6; let a = 0, b = 0; if (toets.has('ArrowLeft')) a--; if (toets.has('ArrowRight')) a++; if (toets.has('ArrowUp')) b--; if (toets.has('ArrowDown')) b++;
      if (a || b) cam.schuif((a + b) * s * 0.7, (b - a) * s * 0.7);
    },
  };
}

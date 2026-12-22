// Vingers en muis: slepen schuift de kaart, knijpen zoomt, tikken wijst aan.
import { BALANS } from './balans.js';
import { klem } from './kern/rng.js';

export function maakInvoer(el, cam, { tik }) {
  const v = new Map(); let greep = null, knijp = null, stil = null, vaart = { x: 0, z: 0 }, laatste = 0;
  const plek = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const pak = (p) => { greep = cam.opVlak(p.x, p.y); };
  const zoomOp = (p, afstand) => { // het punt onder de vingers blijft op zijn plek
    const a = cam.opVlak(p.x, p.y); cam.afstand = klem(afstand, BALANS.camera.afstandMin, BALANS.camera.afstandMax);
    cam.werkBij(); const b = cam.opVlak(p.x, p.y); cam.schuif(a.x - b.x, a.z - b.z); cam.werkBij();
  };
  const midden = () => { const [a, b] = [...v.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };

  el.addEventListener('pointerdown', (e) => {
    try { el.setPointerCapture(e.pointerId); } catch { /* mag mislukken */ }
    const p = plek(e); v.set(e.pointerId, p); vaart = { x: 0, z: 0 };
    if (v.size === 1) { pak(p); stil = { ...p, t: performance.now() }; } else if (v.size === 2) { stil = null; const m = midden(); knijp = { d: m.d, afstand: cam.afstand }; pak(m); }
  });
  el.addEventListener('pointermove', (e) => {
    if (!v.has(e.pointerId)) return; const p = plek(e); v.set(e.pointerId, p);
    if (v.size === 1 && greep) {
      if (stil && Math.hypot(p.x - stil.x, p.y - stil.y) < 9) return;
      if (stil) { stil = null; pak(p); }
      const q = cam.opVlak(p.x, p.y), dx = greep.x - q.x, dz = greep.z - q.z, nu = performance.now(), dt = Math.max(4, nu - laatste) / 1000; laatste = nu;
      cam.schuif(dx, dz); cam.werkBij();
      vaart = { x: vaart.x * 0.6 + dx / dt * 0.4, z: vaart.z * 0.6 + dz / dt * 0.4 };
    } else if (v.size === 2 && knijp) {
      const m = midden(); cam.afstand = klem(knijp.afstand * knijp.d / m.d, BALANS.camera.afstandMin, BALANS.camera.afstandMax);
      cam.werkBij(); const q = cam.opVlak(m.x, m.y); cam.schuif(greep.x - q.x, greep.z - q.z); cam.werkBij();
    }
  });
  const los = (e) => {
    if (!v.has(e.pointerId)) return; const p = plek(e); v.delete(e.pointerId);
    if (e.type === 'pointerup' && stil && v.size === 0 && performance.now() - stil.t < 600) tik(p.x, p.y);
    if (performance.now() - laatste > 70) vaart = { x: 0, z: 0 };
    stil = null; knijp = null; greep = null; if (v.size === 1) pak([...v.values()][0]);
  };
  el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoomOp(plek(e), cam.afstand * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault());
  const toets = new Set();
  addEventListener('keydown', (e) => toets.add(e.key)); addEventListener('keyup', (e) => toets.delete(e.key)); addEventListener('blur', () => toets.clear());

  return {
    zoom(f) { zoomOp({ x: cam.b / 2, y: cam.h / 2 }, cam.afstand * f); },
    bezig: () => v.size > 0 || Math.hypot(vaart.x, vaart.z) > 0.05,
    stop() { vaart = { x: 0, z: 0 }; },
    stap(dt) {
      if (v.size === 0 && Math.hypot(vaart.x, vaart.z) > 0.05) { cam.schuif(vaart.x * dt, vaart.z * dt); const r = Math.exp(-5.5 * dt); vaart.x *= r; vaart.z *= r; }
      const s = cam.afstand * dt * 0.6; let a = 0, b = 0;
      if (toets.has('ArrowLeft')) a--; if (toets.has('ArrowRight')) a++; if (toets.has('ArrowUp')) b--; if (toets.has('ArrowDown')) b++;
      if (a || b) cam.schuif((a + b) * s * 0.7, (b - a) * s * 0.7);
    },
  };
}

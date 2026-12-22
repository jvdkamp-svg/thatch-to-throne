// Gloeiende vonkjes die over het beginscherm omhoog zweven.
export function maakVonken(c) {
  const x = c.getContext('2d'), rust = matchMedia('(prefers-reduced-motion:reduce)').matches, nieuw = (y) => ({ x: Math.random(), y: y ?? 1.03, v: 0.018 + Math.random() * 0.035, r: 0.7 + Math.random() * 1.5, f: Math.random() * 6.28, d: 0.35 + Math.random() * 0.65 }), v = Array.from({ length: 30 }, () => nieuw(Math.random())); let t = 0;
  return { stap(dt) {
    const d = Math.min(2, devicePixelRatio || 1), b = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!b || (rust && t)) return; if (c.width !== b || c.height !== h) { c.width = b; c.height = h; } t += dt; x.clearRect(0, 0, b, h);
    v.forEach((p, i) => { p.y -= p.v * dt; if (p.y < -0.03) p = v[i] = nieuw(); const px = (p.x + Math.sin(t * 0.5 + p.f) * 0.018) * b, py = p.y * h, a = p.d * (0.55 + 0.45 * Math.sin(t * 2.1 + p.f * 3)) * Math.min(1, p.y * 5), r = p.r * d; x.globalAlpha = a * 0.28; x.fillStyle = '#ff9c3c'; x.beginPath(); x.arc(px, py, r * 3, 0, 7); x.fill(); x.globalAlpha = a; x.fillStyle = '#ffdf9e'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }); x.globalAlpha = 1;
  } };
}

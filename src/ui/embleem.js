// Het embleem: een kroon die als een zon boven een geploegde akker staat.
// Dit is het app-icoon én het beeld op het laadscherm.
import { maakRng } from '../kern/rng.js';

export function tekenEmbleem(x, S, { veilig = 1 } = {}) {
  const r = maakRng(12), g = (a, b, c, d, st) => { const v = x.createLinearGradient(a, b, c, d); st.forEach(([p, k]) => v.addColorStop(p, k)); return v; };
  x.save(); x.scale(S / 512, S / 512);
  x.fillStyle = g(0, 0, 0, 330, [[0, '#0f2350'], [0.55, '#27508f'], [0.86, '#c98a4c'], [1, '#f3c878']]); x.fillRect(0, 0, 512, 512);
  // Stralen achter de kroon.
  x.save(); x.translate(256, 322);
  for (let i = 0; i < 25; i++) { const a = -Math.PI + (i + 0.5) / 25 * Math.PI; x.fillStyle = `rgba(255,214,130,${i % 2 ? 0.05 : 0.17})`; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 420, a - 0.063, a + 0.063); x.fill(); }
  x.restore();
  // Verre boomrand.
  x.fillStyle = '#26402f';
  x.beginPath(); x.moveTo(0, 332); for (let i = 0; i <= 64; i++) x.lineTo(i * 8, 318 - Math.abs(Math.sin(i * 1.7) * 7 + Math.sin(i * 0.6) * 9) - r() * 4); x.lineTo(512, 332); x.fill();
  // Akker met voren die naar de einder lopen.
  const eind = 326;
  x.fillStyle = '#5d3a1e'; x.fillRect(0, eind, 512, 512 - eind);
  for (let i = -15; i <= 15; i++) {
    const a = i * 6.5, b = i * 58, w0 = 2.3, w1 = 21;
    x.fillStyle = g(0, eind, 0, 512, [[0, '#b98a45'], [0.4, '#a56f34'], [1, '#8a5527']]);
    x.beginPath(); x.moveTo(256 + a - w0, eind); x.lineTo(256 + a + w0, eind); x.lineTo(256 + b + w1, 512); x.lineTo(256 + b - w1, 512); x.fill();
    x.fillStyle = 'rgba(255,214,140,.32)'; x.beginPath(); x.moveTo(256 + a - w0, eind); x.lineTo(256 + a - w0 * 0.3, eind); x.lineTo(256 + b - w1 * 0.45, 512); x.lineTo(256 + b - w1, 512); x.fill();
  }
  x.fillStyle = g(0, eind, 0, eind + 40, [[0, 'rgba(255,214,140,.55)'], [1, 'rgba(255,214,140,0)']]); x.fillRect(0, eind, 512, 40);

  // Kroon.
  x.save(); x.translate(256, 262); x.scale(veilig, veilig); x.translate(-256, -262);
  const goud = g(110, 0, 402, 0, [[0, '#7d4d10'], [0.16, '#e2a838'], [0.34, '#fff0ae'], [0.52, '#e9b03c'], [0.76, '#b57820'], [0.92, '#f0c662'], [1, '#7d4d10']]);
  const lijn = '#40240a';
  x.lineJoin = 'round'; x.shadowColor = 'rgba(30,14,2,.6)'; x.shadowBlur = 20; x.shadowOffsetY = 9;
  x.beginPath(); x.moveTo(126, 330);
  x.lineTo(108, 178); x.quadraticCurveTo(150, 232, 176, 238); x.quadraticCurveTo(190, 196, 180, 148); x.quadraticCurveTo(222, 196, 232, 226);
  x.quadraticCurveTo(250, 176, 256, 108); x.quadraticCurveTo(262, 176, 280, 226); x.quadraticCurveTo(290, 196, 332, 148); x.quadraticCurveTo(322, 196, 336, 238);
  x.quadraticCurveTo(362, 232, 404, 178); x.lineTo(386, 330); x.quadraticCurveTo(256, 366, 126, 330); x.closePath();
  x.fillStyle = goud; x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = lijn; x.lineWidth = 6; x.stroke();
  x.save(); x.clip(); x.fillStyle = g(0, 110, 0, 350, [[0, 'rgba(255,250,210,.5)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(80,35,0,.5)']]); x.fillRect(90, 90, 330, 280); x.restore();
  // Band met stenen.
  x.beginPath(); x.moveTo(119, 276); x.quadraticCurveTo(256, 314, 393, 276); x.lineTo(388, 328); x.quadraticCurveTo(256, 366, 124, 328); x.closePath();
  x.fillStyle = goud; x.fill(); x.strokeStyle = lijn; x.lineWidth = 5; x.stroke();
  x.strokeStyle = 'rgba(255,244,190,.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(124, 284); x.quadraticCurveTo(256, 321, 388, 284); x.stroke();
  const steen = (cx, cy, rx, ry, a, b, ruit) => {
    x.beginPath(); if (ruit) { x.moveTo(cx - rx, cy); x.lineTo(cx, cy - ry); x.lineTo(cx + rx, cy); x.lineTo(cx, cy + ry); x.closePath(); } else x.ellipse(cx, cy, rx, ry, 0, 0, 7);
    x.fillStyle = g(cx - rx, cy - ry, cx + rx, cy + ry, [[0, a], [1, b]]); x.fill(); x.strokeStyle = lijn; x.lineWidth = 4; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(cx - rx * 0.32, cy - ry * 0.36, rx * 0.26, ry * 0.18, -0.5, 0, 7); x.fill();
  };
  steen(256, 324, 22, 17, '#ff6a4a', '#8c1410', false);
  steen(196, 318, 13, 15, '#5a92e0', '#102a66', true); steen(316, 318, 13, 15, '#5a92e0', '#102a66', true);
  steen(150, 308, 9, 11, '#ff6a4a', '#8c1410', false); steen(362, 308, 9, 11, '#ff6a4a', '#8c1410', false);
  for (const [cx, cy, q] of [[108, 172, 13], [180, 142, 14], [256, 100, 17], [332, 142, 14], [404, 172, 13]]) { steen(cx, cy, q, q, '#fff4c4', '#b57820', false); }
  x.restore();

  // Korenaren op de voorgrond.
  const aar = (px, top, buig) => {
    x.strokeStyle = '#6e4a16'; x.lineWidth = 8; x.beginPath(); x.moveTo(px, 520); x.quadraticCurveTo(px, top + 120, px + buig, top + 60); x.stroke();
    x.strokeStyle = '#e2b352'; x.lineWidth = 4; x.stroke();
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const t = i / 8, cy = top + 88 - t * 88, cx = px + buig * (0.86 + t * 0.32), k = 1 - t * 0.35;
      x.save(); x.translate(cx + s * 9 * k, cy); x.rotate(s * 0.55 + buig * 0.008);
      x.fillStyle = i % 2 ? '#f2c763' : '#e0a83e'; x.strokeStyle = '#6e4312'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(0, 0, 7.5 * k, 14.5 * k, 0, 0, 7); x.fill(); x.stroke(); x.restore();
    }
  };
  const d = 1 - veilig;
  aar(66 + d * 170, 330, -16); aar(112 + d * 130, 372, -8); aar(446 - d * 170, 330, 16); aar(400 - d * 130, 372, 8);
  x.restore();
}

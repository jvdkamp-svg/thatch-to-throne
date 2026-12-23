// De computer op het water en aan de onderhandelingstafel. Hoort bij Tegenstander en gebruikt gewone opdrachten.
import { BALANS } from '../balans.js';
import { tegelVan, GROND } from './kaart.js';

export const vloot = {
  // Ligt dit doel op hetzelfde land als het eigen dorp?
  teVoet(hof, d) { const s = this.spel, v = (o) => { const m = (o.maat || 0) / 2 + 0.6, t = s.dichtsteVrij(o.x + m, o.z + m, 8); return t < 0 ? 0 : s.gebiedVan(t); }; s.wiens = this.nr; s.vaar = false; const a = v(hof), b = v(d); return !b || a === b || !this.zeeTussen(hof, d); },
  // Muren tellen niet als zee: alleen het land zelf bepaalt of je moet varen.
  zeeTussen(a, b) { const s = this.spel, K = s.kaart, N = s.N; if (!this.landG) { const G = this.landG = new Int32Array(N * N); let nr = 0; for (let q = 0; q < G.length; q++) { if (G[q] || K.grond[q] === GROND.DIEP) continue; const rij = [q]; G[q] = ++nr; while (rij.length) { const t = rij.pop(), i = t % N; for (const [o, ok] of [[t - 1, i > 0], [t + 1, i < N - 1], [t - N, t >= N], [t + N, t < N * (N - 1)]]) if (ok && !G[o] && K.grond[o] !== GROND.DIEP) { G[o] = nr; rij.push(o); } } } } return this.landG[tegelVan(K, a.x, a.z)] !== this.landG[tegelVan(K, b.x, b.z)]; },

  zee(w, geb, hof, P, tijd) {
    const s = this.spel, B = this.B, M = this.g, soort = BALANS.kaarttypes[s.kaart.soort]; if (!soort?.zee) return;
    const zwaar = Object.keys(BALANS.niveaus).indexOf(this.niveau), havens = geb.filter((g) => g.soort === 'haven' && g.bouw >= 1), eiland = this.eiland ??= s.spelers.some((p) => p.nr !== this.nr && p.actief && this.zeeTussen(s.kaart.starts[this.nr], s.kaart.starts[p.nr]));
    const boot = w.filter((e) => e.soort === 'vissersboot'), veer = w.filter((e) => e.soort === 'veerschip'), oorlog = w.filter((e) => s.vaart(e) && BALANS.eenheden[e.soort].leger); M.boten = boot.length + oorlog.length; M.vissers = boot.length; const kazerne = geb.some((g) => g.soort === 'kazerne' && g.bouw >= 1);
    const wil = eiland ? (tijd > 700 && zwaar > 0 ? 2 : tijd > 100 ? 1 : 0) : tijd > 260 && (zwaar > 0 || tijd > 700) ? 1 : 0;
    if (geb.filter((g) => g.soort === 'haven').length < wil && tijd - (M.havenT || 0) > 6 && s.kanBetalen(this.nr, s.kostG(this.nr, 'haven'))) { M.havenT = tijd; const p = this.havenplek(hof, havens); if (p) { const d = w.filter((e) => e.soort === 'dorpeling' && e.taak?.soort !== 'bouw').sort((a, b) => Math.hypot(a.x - p.i, a.z - p.j) - Math.hypot(b.x - p.i, b.z - p.j)).slice(0, 2); this.doe({ doe: 'plaats', gebouw: 'haven', i: p.i, j: p.j, wie: d.map((e) => e.id) }); } else this.zoekKust(hof, w); }
    for (const e of boot) if (!e.taak && e.stil > 1) { const r = s.dichtsteBron(e, ['vis'], e.x, e.z, 45); if (r != null) this.doe({ doe: 'verzamel', wie: [e.id], doel: r }); }
    if (!havens.length) return;
    const maak = (k, over = 0) => { const g = havens.find((q) => q.rij.length < 2); return g && (BALANS.eenheden[k].tijdperk || 0) <= P.tijdperk && P.voorraad.hout - s.kostE(this.nr, k).hout >= over && this.over(s.kostE(this.nr, k)) && !this.doe({ doe: 'train', gebouw: g.id, soort: k }).fout; }, wacht = (k) => havens.reduce((n, g) => n + g.rij.filter((q) => q.soort === k).length, 0);
    const vis = [...s.bronnen.values()].some((b) => b.soort === 'vis' && Math.hypot(b.x - havens[0].x, b.z - havens[0].z) < 40); if (vis && boot.length + wacht('vissersboot') < (eiland ? 3 : 2) + zwaar) maak('vissersboot', kazerne ? 90 : tijd > 200 ? 160 : 30);
    const legerThuis = w.filter((e) => BALANS.eenheden[e.soort].leger && !s.vaart(e)).length, nodig = Math.min(1 + zwaar, 4); if (!kazerne || P.ruimte - P.bevolking < 2) return;
    if (eiland && tijd > B.eersteAanval - 160 && legerThuis > 3 && veer.length + wacht('veerschip') < nodig) maak('veerschip');
    const wilO = P.tijdperk < 1 || legerThuis < 6 ? 0 : Math.round((eiland ? 2 : 1) * (1 + zwaar) * (0.6 + P.tijdperk * 0.45)); if (oorlog.length + wacht('kogge') + wacht('brander') + wacht('kanonkogge') < wilO) { const tel = (k) => oorlog.filter((e) => e.soort === k).length; if (!(tel('kanonkogge') < 1 + zwaar / 2 && maak('kanonkogge', 100)) && !(tel('brander') < tel('kogge') * 0.7 && maak('brander', 100))) maak('kogge', 100); }

    // Oorlogsschepen: eerst het eigen water veilig houden, dan de kust van de vijand opzoeken.
    let v = null; for (const e of s.eenheden.values()) if (s.vijand(this.nr, e.speler) && s.vaart(e) && s.ziet(this.nr, e.x, e.z) === 2 && geb.some((g) => Math.hypot(g.x - e.x, g.z - e.z) < 16)) { v = e; break; }
    const vrij = oorlog.filter((e) => !e.taak); if (v) { if (vrij.length) this.doe({ doe: 'opruk', wie: vrij.map((e) => e.id), x: v.x, z: v.z }); } else if (vrij.length >= Math.max(3, wilO * 0.7) && tijd - (M.jacht || 0) > B.pauze) { M.jacht = tijd; const d = [...s.gebouwen.values()].filter((g) => g.soort === 'haven' && s.vijand(this.nr, g.speler) && s.zietDing(this.nr, g))[0] || this.doelwit(hof); if (d) this.doe({ doe: 'opruk', wie: vrij.map((e) => e.id), x: d.x, z: d.z }); }
    this.overzetten(w, veer, havens, tijd);
  },
  // Nog geen kust gezien? Dan loopt er iemand het eiland over, steeds een andere kant op.
  zoekKust(hof, w) { const s = this.spel, M = this.g, e = w.filter((q) => q.soort === 'dorpeling' && q.taak?.soort !== 'bouw').at(-1); if (!e) return; const a = (M.kust = (M.kust || 0) + 1) * 2.4; let r = 6; while (r < 40) { const t = tegelVan(s.kaart, hof.x + Math.cos(a) * (r + 2), hof.z + Math.sin(a) * (r + 2)); if (t < 0 || s.kaart.grond[t] === GROND.DIEP || s.kaart.grond[t] === GROND.ONDIEP) break; r++; } M.havenT += 14; this.doe({ doe: 'loop', wie: [e.id], x: hof.x + Math.cos(a) * r, z: hof.z + Math.sin(a) * r }); },
  havenplek(hof, al) { const s = this.spel; let b = null, bd = 1e9; const N = s.N; for (let j = Math.max(1, Math.floor(hof.z) - 34); j < Math.min(N - 4, hof.z + 34); j++) for (let i = Math.max(1, Math.floor(hof.x) - 34); i < Math.min(N - 4, hof.x + 34); i++) { const g = s.kaart.grond[(j + 1) * N + i + 1]; if (g !== GROND.DIEP && g !== GROND.ONDIEP) continue; const d = Math.hypot(i + 1.5 - hof.x, j + 1.5 - hof.z) + ((i * 7 + j * 13) % 5) * 0.4 + (al.some((h) => Math.hypot(h.x - i, h.z - j) < 9) ? 40 : 0); if (d < bd && s.toets('haven', i, j, this.nr).ok && this.randThuis(i, j, 3)) { bd = d; b = { i, j }; } } return b; },
  randThuis(i, j, m) { const s = this.spel; if (!this.thuis) return true; for (let b = -1; b <= m; b++) for (let a = -1; a <= m; a++) { if (a >= 0 && b >= 0 && a < m && b < m) continue; const t = (j + b) * s.N + i + a; if (t >= 0 && t < s.N * s.N && s.vrij(t) && s.gebiedVan(t) === this.thuis) return true; } return false; },

  // Een landing: instappen, oversteken en aan land gaan bij het doel.
  landing(leger, d, tijd) { const s = this.spel, M = this.g; if (M.over) return; const veer = this.mijn(s.eenheden).filter((e) => e.soort === 'veerschip' && !e.aanBoord?.length); if (!veer.length) return; const wie = leger.slice(0, veer.length * BALANS.eenheden.veerschip.laadruim); if (wie.length < Math.min(leger.length, 5)) return;
    M.golf++; M.laatste = tijd; M.over = { fase: 'in', veer: veer.map((e) => e.id), wie: wie.map((e) => e.id), x: d.x, z: d.z, tot: tijd + 80 }; veer.forEach((q, n) => { const l = wie.filter((_, i) => i % veer.length === n); if (l.length) this.doe({ doe: 'instap', wie: l.map((e) => e.id), doel: q.id }); }); },
  overzetten(w, veer, havens, tijd) {
    const s = this.spel, M = this.g, O = M.over; if (!O) { for (const e of veer) if (!e.taak && !e.aanBoord?.length && Math.hypot(e.x - havens[0].x, e.z - havens[0].z) > 12) this.doe({ doe: 'loop', wie: [e.id], x: havens[0].x, z: havens[0].z }); return; }
    const S = O.veer.map((id) => s.eenheden.get(id)).filter(Boolean); if (!S.length) { M.over = null; return; }
    if (O.fase === 'in') { const nog = O.wie.filter((id) => s.eenheden.get(id)?.taak?.soort === 'instap').length; if (nog && tijd < O.tot) return; for (const id of O.wie) if (s.eenheden.get(id)?.taak?.soort === 'instap') this.doe({ doe: 'stop', wie: [id] }); O.fase = 'uit'; O.tot = tijd + 170; const vol = S.filter((e) => e.aanBoord?.length); if (!vol.length) { M.over = null; return; } const mee = w.filter((e) => s.vaart(e) && BALANS.eenheden[e.soort].leger); if (mee.length) this.doe({ doe: 'opruk', wie: mee.map((e) => e.id), x: O.x, z: O.z }); this.doe({ doe: 'los', wie: vol.map((e) => e.id), x: O.x, z: O.z }); return; }
    if (S.every((e) => !e.aanBoord?.length)) { M.over = null; return; } if (tijd > O.tot) { O.tot = tijd + 60; for (const e of S) if (e.aanBoord?.length) this.doe({ doe: 'los', wie: [e.id], x: e.x, z: e.z }); }
  },

  // ---------- Praten ----------
  kracht(p) { let n = 6 + this.spel.spelers[p].tijdperk * 6 + this.spel.spelers[p].bevolking * 0.25; for (const e of this.spel.eenheden.values()) if (e.speler === p && BALANS.eenheden[e.soort].leger) n += BALANS.eenheden[e.soort].plaats; return n; },
  kreeg(van, stof, n) { const g = this.g.gunst ??= {}; g[van] = Math.min(8, (g[van] || 0) + n / 100 * (stof === 'goud' ? 1.5 : 1)); },
  praat(tijd) {
    const s = this.spel, M = this.g, ik = this.nr, mij = this.kracht(ik), G = M.gunst ??= {}, vijanden = s.andere(ik).filter((p) => s.vijand(ik, p));
    for (const v of s.voorstellen.filter((q) => q.aan === ik && s.tik - q.tik > 40)) {
      const rest = vijanden.filter((p) => p !== v.van), sterker = Math.max(-1, Math.min(2, (this.kracht(v.van) - mij) / Math.max(12, mij))); let ja;
      if (v.wat === 'vrede') ja = (G[v.van] || 0) + sterker * 2 + Math.min(2, rest.length) * 0.7 - (rest.length ? 0.5 : 4) > 0.5;
      else { const samen = rest.filter((p) => s.vijand(v.van, p)).length; ja = samen > 0 && s.rel[ik][v.van] === 'vrede' && (G[v.van] || 0) * 0.8 + samen * 0.8 + sterker > 1.4; }
      if (!ja) G[v.van] = (G[v.van] || 0) * 0.7; this.doe({ doe: 'antwoord', van: v.van, wat: v.wat, ja }); if (ja) (M.sinds ??= {})[v.van] = tijd;
    }
    if (tijd - (M.praatT || 0) < 45) return; M.praatT = tijd; for (const k of Object.keys(G)) G[k] *= 0.93; const vrede = s.andere(ik).filter((p) => s.rel[ik][p] === 'vrede');
    // Niemand meer om tegen te vechten, of de vrede heeft lang genoeg geduurd: dan begint het opnieuw.
    for (const p of vrede) if ((!vijanden.length && tijd - (M.sinds?.[p] || 0) > 90) || (tijd - (M.sinds?.[p] || 0) > 600 && (G[p] || 0) < 1)) { this.doe({ doe: 'diplomatie', met: p, wat: 'oorlog' }); return; }
    if (vijanden.length > 1 && tijd > 300) { const sterk = vijanden.sort((a, b) => this.kracht(b) - this.kracht(a))[0]; if (this.kracht(sterk) > mij * 1.35 && s.rng() < 0.5) this.doe({ doe: 'diplomatie', met: sterk, wat: 'vrede' }); }
  },
};

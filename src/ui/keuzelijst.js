// Een uitklaplijst in de stijl van het spel: de knop toont de keuze, tikken opent de lijst.
const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; };
let open = null;
export function sluitLijst() { if (open) { open.remove(); open = null; } }
// opties: [{ id, naam, uitleg?, kleur? }]
export function maakKeuze(knop, opties, huidig, kies) {
  knop.classList.add('keuzeknop'); let nu = huidig; const toon = () => { const o = opties.find((q) => q.id === nu) || opties[0]; knop.replaceChildren(); if (o.kleur) { const v = el('i', 'verf'); v.style.background = o.kleur; knop.append(v); knop.dataset.waarde = o.naam; } else knop.append(el('span', '', o.naam)); knop.classList.toggle('alleenverf', !!o.kleur); }; toon();
  knop.onclick = (e) => {
    e.stopPropagation(); if (open) { sluitLijst(); return; } const v = open = el('div', 'keuzevlak'), l = el('div', 'paneel keuzelijst'); v.append(l); v.onclick = () => sluitLijst();
    for (const o of opties) { const b = el('button', o.id === nu ? 'nu' : ''); b.type = 'button'; b.dataset.id = o.id; if (o.kleur) { const q = el('i', 'verf'); q.style.background = o.kleur; b.append(q); } const t = el('span'); t.append(el('b', '', o.naam)); if (o.uitleg) t.append(el('small', '', o.uitleg)); b.append(t); b.onclick = (f) => { f.stopPropagation(); nu = o.id; toon(); sluitLijst(); kies(o.id); }; l.append(b); }
    document.body.append(v); const r = knop.getBoundingClientRect(), h = l.offsetHeight, w = Math.max(l.offsetWidth, r.width), onder = innerHeight - r.bottom - 10; l.style.minWidth = r.width + 'px'; l.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; l.style.top = Math.max(8, Math.min(innerHeight - h - 8, onder > h ? r.bottom + 4 : r.top - h - 4)) + 'px';
  };
  return (id) => { nu = id; toon(); };
}

// Eén bouwscript, zonder pakketten: node bouw.mjs [--uit map] [--versie x.y.z]
// Voegt alle modules samen en maakt de complete app in docs/ (de map die GitHub Pages toont).
import fs from 'node:fs';
import path from 'node:path';
const hier = path.dirname(new URL(import.meta.url).pathname), arg = (n, a) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : a; };
const lees = (f) => fs.readFileSync(path.join(hier, f), 'utf8');
const versie = arg('versie', JSON.parse(lees('package.json')).version), uit = path.resolve(hier, arg('uit', 'docs'));

let telling = 0;
function bundel(begin) {
  const klaar = new Map(); let code = '';
  function module_(f) {
    if (klaar.has(f)) return klaar.get(f);
    const id = 'm' + klaar.size; klaar.set(f, id); const namen = [];
    let s = lees(f);
    s = s.replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?$/gm, (_, wat, van) => `const {${wat.replace(/ as /g, ': ')}} = ${module_(path.join(path.dirname(f), van))};`);
    s = s.replace(/^import\s*\*\s*as\s+(\w+)\s+from\s*'([^']+)';?$/gm, (_, wat, van) => `const ${wat} = ${module_(path.join(path.dirname(f), van))};`);
    s = s.replace(/^export\s+(async function|function|class|const)\s+(\w+)/gm, (_, k, n) => { namen.push(n); return `${k} ${n}`; });
    if (/^(import|export)\s/m.test(s)) throw new Error('Onbekende import/export in ' + f);
    code += `\n// ===== ${f} =====\nconst ${id} = (() => {\n${s}\nreturn { ${namen.join(', ')} };\n})();\n`;
    return id;
  }
  module_(begin); telling += klaar.size; return `'use strict';\n(() => {${code}})();`;
}
// Het rekenwerk voor geluid draait in een eigen hulpprogramma naast het spel, zodat het beeld niet hapert.
const code = bundel('src/main.js').replace("'__WERKER__'", () => JSON.stringify(bundel('src/geluid/werker.js'))).replaceAll('__VERSIE__', versie).replaceAll('</script', '<\\/script');

// Menubeelden zijn losse bestanden; hun naam hangt af van de inhoud, zodat een nieuw beeld altijd vers binnenkomt.
const beelden = Object.fromEntries(['tafereel-staand', 'tafereel-liggend', 'titel'].map((n) => { const d = fs.readFileSync(path.join(hier, 'assets', n + '.webp')); let h = 2166136261; for (const b of d) h = Math.imul(h ^ b, 16777619) >>> 0; return [n, `${n}-${h.toString(36)}.webp`]; }));
const pagina = (kop) => lees('src/pagina.html').replace('<!--APP-->', () => kop).replace('/*STIJL*/', () => lees('src/ui/stijl.css')).replace(/@@([\w-]+)@@/g, (_, n) => beelden[n]).replace('/*CODE*/', () => code);
// Iconen krijgen het versienummer in de bestandsnaam, zodat een nieuw icoon nooit uit een oude opslag komt.
const icoon = (n) => `${n}-v${versie}.png`;
const KOP = `<link rel="manifest" href="manifest.webmanifest?v=${versie}">
<link rel="icon" href="${icoon('icoon-192')}">
<link rel="apple-touch-icon" href="${icoon('icoon-180')}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Thatch to Throne">`;

fs.rmSync(uit, { recursive: true, force: true }); fs.mkdirSync(uit, { recursive: true });
const zet = (f, d) => fs.writeFileSync(path.join(uit, f), d);
zet('index.html', pagina(KOP)); zet('.nojekyll', ''); zet('versie.json', JSON.stringify({ versie }));
const zetBeelden = (map) => { for (const [n, f] of Object.entries(beelden)) fs.copyFileSync(path.join(hier, 'assets', n + '.webp'), path.join(map, f)); }; zetBeelden(uit);
const iconen = ['icoon-180', 'icoon-192', 'icoon-512', 'icoon-maskeer-512'];
for (const i of iconen) fs.copyFileSync(path.join(hier, 'assets', i + '.png'), path.join(uit, icoon(i)));
zet('manifest.webmanifest', JSON.stringify({
  id: './', name: 'Thatch to Throne', short_name: 'Thatch to Throne', description: 'Middeleeuws strategiespel voor de telefoon', lang: 'nl', start_url: './', scope: './',
  display: 'fullscreen', orientation: 'any', background_color: '#0b0907', theme_color: '#0b0907', categories: ['games'],
  icons: [['icoon-192', 192, 'any'], ['icoon-512', 512, 'any'], ['icoon-maskeer-512', 512, 'maskable']].map(([n, m, p]) => ({ src: icoon(n), sizes: `${m}x${m}`, type: 'image/png', purpose: p })),
}, null, 1));
zet('sw.js', lees('src/sw.js').replaceAll('__VERSIE__', versie).replace('__BESTANDEN__', JSON.stringify(['./', `manifest.webmanifest?v=${versie}`, ...iconen.map(icoon), ...Object.values(beelden)])));
if (!process.argv.includes('--uit')) { fs.rmSync(path.join(hier, 'los'), { recursive: true, force: true }); fs.mkdirSync(path.join(hier, 'los'), { recursive: true }); zetBeelden(path.join(hier, 'los')); fs.writeFileSync(path.join(hier, 'los/index.html'), pagina('')); }
console.log(`Thatch to Throne ${versie}: ${telling} modules, ${(fs.statSync(path.join(uit, 'index.html')).size / 1024).toFixed(0)} kB`);

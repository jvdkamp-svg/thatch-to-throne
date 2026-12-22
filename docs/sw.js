// Service worker van Thatch to Throne. Wordt door bouw.mjs ingevuld.
// De pagina komt altijd eerst van het net; de opslag is alleen het vangnet voor offline.
const VERSIE = '0.5.0', VOOR = 'thatch-to-throne-', OPSLAG = VOOR + VERSIE, BESTANDEN = ["./","manifest.webmanifest?v=0.5.0","icoon-180-v0.5.0.png","icoon-192-v0.5.0.png","icoon-512-v0.5.0.png","icoon-maskeer-512-v0.5.0.png","tafereel-staand-16ke2x3.webp","tafereel-liggend-1uicmf9.webp","titel-uwgssq.webp"];
const vers = (u) => new Request(u, { cache: 'reload' });

async function vul() {
  const c = await caches.open(OPSLAG);
  for (const u of BESTANDEN) if (!(await c.match(u))) { const r = await fetch(vers(u)); if (!r.ok) throw new Error(u); await c.put(u, r); }
}
async function meld() { for (const k of await self.clients.matchAll({ includeUncontrolled: true })) k.postMessage({ soort: 'offline-klaar', versie: VERSIE }); }

self.addEventListener('install', (e) => e.waitUntil(vul().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Alleen eigen oude opslag opruimen: andere spellen op dit adres blijven ongemoeid.
  for (const k of await caches.keys()) if (k.startsWith(VOOR) && k !== OPSLAG) await caches.delete(k);
  await self.clients.claim(); await meld();
})()));
self.addEventListener('message', (e) => { if (e.data?.soort === 'herstel') e.waitUntil(vul().then(meld).catch(() => {})); });

self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/versie.json')) return;
  if (q.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(OPSLAG), oud = () => c.match('./');
      try {
        const r = await Promise.race([fetch(new Request(u.href, { cache: 'no-store' })), new Promise((_, nee) => setTimeout(nee, 5000))]);
        if (!r.ok) return (await oud()) || r;
        c.put('./', r.clone()).catch(() => {}); return r;
      } catch { return (await oud()) || Response.error(); }
    })());
  } else e.respondWith(caches.open(OPSLAG).then((c) => c.match(q)).then((r) => r || fetch(q)));
});

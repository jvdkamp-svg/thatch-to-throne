// App-deel: installeren, offline en updates.
export const VERSIE = '__VERSIE__';
const inApp = () => location.protocol.startsWith('http') && 'serviceWorker' in navigator && !!document.querySelector('link[rel=manifest]');

export const app = { status: 'Speelt in de browser', bijStatus() {}, bijUpdate() {}, bijInstalleer() {}, vraag: null };
const zet = (s) => { app.status = s; app.bijStatus(s); };

export async function startApp() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); app.vraag = e; app.bijInstalleer(); });
  if (!inApp()) return;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.soort === 'offline-klaar') zet('Offline klaar'); });
    zet('Offline kopie wordt gemaakt');
    await navigator.serviceWorker.ready;
    // Een andere app op hetzelfde adres kan onze offline-opslag hebben gewist: laat hem nakijken en herstellen.
    reg.active.postMessage({ soort: 'herstel' });
    navigator.serviceWorker.addEventListener('controllerchange', () => navigator.serviceWorker.controller?.postMessage({ soort: 'herstel' }));
  } catch { zet('Offline spelen lukt hier niet'); return; }
  kijkNaarUpdate();
  let laatst = Date.now();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - laatst > 60000) { laatst = Date.now(); kijkNaarUpdate(); } });
}

// Vraagt het versienummer op, langs elke tussenopslag heen.
export async function kijkNaarUpdate() {
  if (!inApp()) return 'geen-app';
  try {
    const r = await fetch('./versie.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0;
    const { versie } = await r.json();
    if (versie !== VERSIE) { app.bijUpdate(versie); (await navigator.serviceWorker.getRegistration())?.update(); return 'nieuw'; }
    return 'actueel';
  } catch { return 'offline'; }
}

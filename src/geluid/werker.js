// Hulpprogramma dat geluiden uitrekent buiten het spel om.
import { maakEffect } from './effecten.js';
import { maakNoot } from './muziek.js';

self.onmessage = (e) => { const { sl, soort, naam, n } = e.data, x = soort === 'noot' ? maakNoot(naam, n) : maakEffect(naam, n); self.postMessage({ sl, x }, [x.buffer]); };

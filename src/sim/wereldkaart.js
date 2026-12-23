// Kiest de juiste kaartmaker.
import { maakBeekdal } from './kaart.js';
import { maakKaartsoort } from './kaartsoorten.js';
export function maakKaart({ kiem = 1, tegels = 96, soort = 'beekdal', plekken = 2 } = {}) { return soort === 'beekdal' && plekken === 2 ? maakBeekdal({ kiem, tegels }) : maakKaartsoort({ kiem, tegels, soort, plekken }); }

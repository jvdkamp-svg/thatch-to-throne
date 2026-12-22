// Het centrale balansbestand: alle getallen van het spel staan hier.
// Afstanden in tegels, tijden in seconden, tenzij anders vermeld.

export const BALANS = {
  tikkenPerSeconde: 20,

  tijdperken: [
    { id: 'hoeve', naam: 'Hoevetijd', jaar: 800 },
    { id: 'burcht', naam: 'Burchttijd', jaar: 1000 },
    { id: 'steden', naam: 'Stedentijd', jaar: 1200 },
    { id: 'hertogen', naam: 'Hertogentijd', jaar: 1400 },
  ],

  grondstoffen: [
    { id: 'voedsel', naam: 'Voedsel' },
    { id: 'hout', naam: 'Hout' },
    { id: 'steen', naam: 'Steen' },
    { id: 'zilver', naam: 'Zilver' },
  ],

  kaartgroottes: [
    { id: 'klein', naam: 'Klein', tegels: 96 },
    { id: 'middel', naam: 'Middel', tegels: 128 },
    { id: 'groot', naam: 'Groot', tegels: 160 },
    { id: 'enorm', naam: 'Enorm', tegels: 192 },
  ],

  // Kaarttype "Beekdal": een rivier door het midden, voorden als oversteek.
  beekdal: {
    heuvelHoogte: 2.6,
    basisHoogte: 0.55,
    rivierBreedte: 3.4,        // halve breedte van het water
    oeverBreedte: 4.5,
    rivierDiepte: 1.15,
    rivierSlinger: 0.085,      // uitslag als deel van de kaartgrootte
    voorden: [0, 0.27],        // plaats langs de rivier (deel van halve kaart, gespiegeld)
    voordeBreedte: 3.2,
    voordeDiepte: 0.1,
    startAfstand: 0.31,        // afstand start tot midden, als deel van de kaart
    startVlak: 9,              // straal van het vlakke, open startterrein
    startRand: 7,
    bosDrempel: 0.1,           // hoger = minder bos
    bosDichtheid: 0.86,
    losseBomen: 0.012,
    rotsen: 0.006,
    maxHelling: 0.62,          // steiler dan dit is onbegaanbaar
  },

  waterDiep: 0.32,             // dieper water is onbegaanbaar voor voetvolk

  camera: {
    afstandMin: 13, afstandMax: 52, afstandStart: 27,
    kijkhoek: 30, hellingDichtbij: 47, hellingVer: 57,
  },
};

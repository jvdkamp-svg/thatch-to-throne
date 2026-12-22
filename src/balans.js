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

  // Wat elke speler bij het begin krijgt.
  begin: { voedsel: 200, hout: 200, steen: 100, zilver: 100, dorpelingen: 4, maxBevolking: 150 },

  bronnen: {
    boom: { naam: 'Boom', stof: 'hout', aantal: 100, tempo: 0.42, werk: 'hak' },
    bes: { naam: 'Bessenstruik', stof: 'voedsel', aantal: 125, tempo: 0.42, werk: 'pluk' },
    schaap: { naam: 'Schaap', stof: 'voedsel', aantal: 100, tempo: 0.55, werk: 'slacht' },
    steen: { naam: 'Steengroeve', stof: 'steen', aantal: 350, tempo: 0.38, werk: 'mijn' },
    zilver: { naam: 'Zilverader', stof: 'zilver', aantal: 400, tempo: 0.38, werk: 'mijn' },
    akker: { naam: 'Akker', stof: 'voedsel', aantal: 300, tempo: 0.4, werk: 'zaai' },
  },

  eenheden: {
    dorpeling: {
      naam: 'Dorpeling', kosten: { voedsel: 50 }, tijd: 16, leven: 25, snelheid: 1.45, draagt: 10, zicht: 7, plaats: 1,
      uitleg: 'Verzamelt grondstoffen en zet gebouwen neer.',
    },
  },

  // maat = tegels in het vierkant; tijd = seconden voor een enkele bouwer.
  gebouwen: {
    hof: { naam: 'Hof', kosten: { hout: 300, steen: 100 }, tijd: 110, leven: 1200, maat: 4, plaatsen: 8, inlever: ['voedsel', 'hout', 'steen', 'zilver'], traint: ['dorpeling'], uitleg: 'Het hart van je dorp. Traint dorpelingen, neemt alles in ontvangst.' },
    huis: { naam: 'Huis', kosten: { hout: 30 }, tijd: 18, leven: 300, maat: 2, plaatsen: 5, uitleg: 'Woonruimte voor 5 inwoners.' },
    houtloods: { naam: 'Houtloods', kosten: { hout: 80 }, tijd: 22, leven: 350, maat: 2, inlever: ['hout'], werkt: 'hout', uitleg: 'Inleverpunt voor hout. Zet hem vlak bij het bos.' },
    molen: { naam: 'Molen', kosten: { hout: 90 }, tijd: 24, leven: 350, maat: 2, inlever: ['voedsel'], werkt: 'voedsel', uitleg: 'Inleverpunt voor voedsel. Zet hem bij bessen of akkers.' },
    mijnhut: { naam: 'Mijnhut', kosten: { hout: 80 }, tijd: 22, leven: 350, maat: 2, inlever: ['steen', 'zilver'], werkt: 'mijn', uitleg: 'Inleverpunt voor steen en zilver.' },
    akker: { naam: 'Akker', kosten: { hout: 50 }, tijd: 10, leven: 100, maat: 3, plat: true, uitleg: 'Voedsel voor een boer. Zaait zichzelf opnieuw in voor 30 hout.' },
  },
  bouwlijst: ['huis', 'houtloods', 'molen', 'mijnhut', 'akker', 'hof'],
  akkerHerzaai: { hout: 30 },
  extraBouwer: 0.6,            // elke volgende bouwer telt voor dit deel
  wachtrij: 5,
  bouwHelling: 1.0,            // grootste hoogteverschil onder een gebouw

  // Startvoorraad rond elk hof: [soort, aantal, afstand van, tot]
  startBronnen: [
    ['bes', 6, 7.5, 9], ['zilver', 5, 9.5, 12], ['steen', 4, 10, 13], ['schaap', 6, 4.2, 5.5],
    ['bosje', 16, 9, 12], ['bosje', 16, 9, 13],
  ],
  verreBronnen: [['zilver', 5], ['steen', 5], ['bes', 5], ['schaap', 3], ['zilver', 4], ['schaap', 3]],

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
    afstandMin: 13, afstandMax: 52, afstandStart: 23,
    kijkhoek: 30, hellingDichtbij: 47, hellingVer: 57,
  },
};

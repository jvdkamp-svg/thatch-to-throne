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
    { id: 'goud', naam: 'Goud' },
  ],

  kaartgroottes: [
    { id: 'klein', naam: 'Klein', tegels: 96 },
    { id: 'middel', naam: 'Middel', tegels: 128 },
    { id: 'groot', naam: 'Groot', tegels: 160 },
    { id: 'enorm', naam: 'Enorm', tegels: 192 },
  ],

  // Wat elke speler bij het begin krijgt.
  begin: { voedsel: 200, hout: 200, steen: 100, goud: 100, dorpelingen: 4, maxBevolking: 150 },

  bronnen: {
    boom: { naam: 'Boom', stof: 'hout', aantal: 100, tempo: 0.42, werk: 'hak' },
    bes: { naam: 'Bessenstruik', stof: 'voedsel', aantal: 125, tempo: 0.42, werk: 'pluk' },
    schaap: { naam: 'Schaap', stof: 'voedsel', aantal: 100, tempo: 0.55, werk: 'slacht' },
    steen: { naam: 'Steengroeve', stof: 'steen', aantal: 350, tempo: 0.38, werk: 'mijn' },
    goud: { naam: 'Goudader', stof: 'goud', aantal: 400, tempo: 0.38, werk: 'mijn' },
    akker: { naam: 'Akker', stof: 'voedsel', aantal: 300, tempo: 0.4, werk: 'zaai' },
  },

  eenheden: {
    dorpeling: {
      naam: 'Dorpeling', meer: 'Dorpelingen', groep: 'burger', kosten: { voedsel: 50 }, tijd: 16, leven: 25, snelheid: 1.45, draagt: 10, zicht: 8, plaats: 1,
      val: { schade: 3, bereik: 0.35, tempo: 1.6, bonus: {} }, pantser: { slag: 0, pijl: 0 },
      uitleg: 'Verzamelt grondstoffen en zet gebouwen neer.',
    },
    // val: schade per slag, bereik in tegels, tempo = seconden tussen twee slagen, bonus = extra schade tegen een groep.
    knuppelaar: {
      naam: 'Knuppelaar', meer: 'Knuppelaars', groep: 'zwaard', leger: true, kosten: { voedsel: 50, goud: 20 }, tijd: 18, leven: 45, snelheid: 1.4, zicht: 8, plaats: 1,
      val: { schade: 5, bereik: 0.35, tempo: 1.5, bonus: { speer: 3, gebouw: 6 } }, pantser: { slag: 1, pijl: 1 },
      uitleg: 'Sterk tegen speerdragers en gebouwen. Zwak tegen boogschutters.',
    },
    speerdrager: {
      naam: 'Speerdrager', meer: 'Speerdragers', groep: 'speer', leger: true, kosten: { voedsel: 35, hout: 25 }, tijd: 17, leven: 50, snelheid: 1.42, zicht: 8, plaats: 1,
      val: { schade: 4, bereik: 0.75, tempo: 1.7, bonus: { ruiter: 14, schutter: 2 } }, pantser: { slag: 0, pijl: 2 },
      uitleg: 'Goedkoop, kost geen goud. Vangt pijlen goed op en houdt straks ruiters tegen.',
    },
    boogschutter: {
      naam: 'Boogschutter', meer: 'Boogschutters', groep: 'schutter', leger: true, kosten: { hout: 30, goud: 40 }, tijd: 20, leven: 30, snelheid: 1.4, zicht: 9, plaats: 1,
      val: { schade: 5, bereik: 5.5, tempo: 1.9, pijl: true, bonus: { zwaard: 2 } }, pantser: { slag: 0, pijl: 0 },
      uitleg: 'Schiet van een afstand. Sterk tegen knuppelaars, kwetsbaar van dichtbij.',
    },
  },
  gebouwPantser: { slag: 1, pijl: 4 },
  gebouwZicht: 8,
  reparatie: 0.5,              // volledig herstel kost dit deel van de bouwprijs
  achtervolg: 9,               // zo ver gaat een soldaat uit zichzelf achter een vijand aan
  verkenElke: 10,              // tikken tussen twee zichtberekeningen

  // maat = tegels in het vierkant; tijd = seconden voor een enkele bouwer.
  gebouwen: {
    hof: { naam: 'Hof', kosten: { hout: 300, steen: 100 }, tijd: 110, leven: 1200, maat: 4, plaatsen: 8, inlever: ['voedsel', 'hout', 'steen', 'goud'], traint: ['dorpeling'], val: { schade: 5, bereik: 7, tempo: 1.8, pijl: true, bonus: {} }, uitleg: 'Het hart van je dorp. Traint dorpelingen, neemt alles in ontvangst en schiet op vijanden.' },
    huis: { naam: 'Huis', kosten: { hout: 30 }, tijd: 18, leven: 300, maat: 2, plaatsen: 5, uitleg: 'Woonruimte voor 5 inwoners.' },
    houtloods: { naam: 'Houtloods', kosten: { hout: 80 }, tijd: 22, leven: 350, maat: 2, inlever: ['hout'], werkt: 'hout', uitleg: 'Inleverpunt voor hout. Zet hem vlak bij het bos.' },
    molen: { naam: 'Molen', kosten: { hout: 90 }, tijd: 24, leven: 350, maat: 2, inlever: ['voedsel'], werkt: 'voedsel', uitleg: 'Inleverpunt voor voedsel. Zet hem bij bessen of akkers.' },
    mijnhut: { naam: 'Mijnhut', kosten: { hout: 80 }, tijd: 22, leven: 350, maat: 2, inlever: ['steen', 'goud'], werkt: 'mijn', uitleg: 'Inleverpunt voor steen en goud.' },
    akker: { naam: 'Akker', kosten: { hout: 50 }, tijd: 10, leven: 100, maat: 3, plat: true, uitleg: 'Voedsel voor een boer. Zaait zichzelf opnieuw in voor 30 hout.' },
    kazerne: { naam: 'Kazerne', kosten: { hout: 150 }, tijd: 32, leven: 700, maat: 3, traint: ['knuppelaar', 'speerdrager'], uitleg: 'Traint knuppelaars en speerdragers.' },
    schietbaan: { naam: 'Schietbaan', kosten: { hout: 150 }, tijd: 32, leven: 650, maat: 3, traint: ['boogschutter'], uitleg: 'Traint boogschutters.' },
    toren: { naam: 'Wachttoren', kosten: { hout: 60, steen: 100 }, tijd: 40, leven: 550, maat: 2, zicht: 11, val: { schade: 6, bereik: 8, tempo: 1.5, pijl: true, bonus: {} }, uitleg: 'Schiet op vijanden en ziet ver.' },
  },
  bouwlijst: ['huis', 'houtloods', 'molen', 'mijnhut', 'akker', 'hof'],
  krijgslijst: ['kazerne', 'schietbaan', 'toren'],
  akkerHerzaai: { hout: 30 },
  extraBouwer: 0.6,            // elke volgende bouwer telt voor dit deel
  wachtrij: 5,
  bouwHelling: 1.0,            // grootste hoogteverschil onder een gebouw

  // De computer speelt met dezelfde regels en grondstoffen; alleen zijn tempo en plannen verschillen.
  niveaus: {
    makkelijk: { naam: 'Makkelijk', denk: 3, dorpelingen: 18, eersteAanval: 600, golf: 5, groei: 2, pauze: 200, legerMax: 14, torens: 0, kazernes: 1 },
    gewoon: { naam: 'Gewoon', denk: 1.5, dorpelingen: 34, eersteAanval: 480, golf: 13, groei: 5, pauze: 120, legerMax: 44, torens: 2, kazernes: 2 },
  },

  // Startvoorraad rond elk hof: [soort, aantal, afstand van, tot]
  startBronnen: [
    ['bes', 6, 7.5, 9], ['goud', 5, 9.5, 12], ['steen', 4, 10, 13], ['schaap', 6, 4.2, 5.5],
    ['bosje', 16, 9, 12], ['bosje', 16, 9, 13],
  ],
  verreBronnen: [['goud', 5], ['steen', 5], ['bes', 5], ['schaap', 3], ['goud', 4], ['schaap', 3]],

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

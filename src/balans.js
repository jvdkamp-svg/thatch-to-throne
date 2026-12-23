// Het centrale balansbestand: alle getallen van het spel staan hier.
// Afstanden in tegels, tijden in seconden, tenzij anders vermeld.

export const BALANS = {
  tikkenPerSeconde: 20,

  // nodig: zoveel verschillende gebouwen uit de lijst moeten er staan voordat het volgende tijdperk kan beginnen.
  tijdperken: [
    { id: 'hoeve', naam: 'Hoevetijd', jaar: 800, gebouw: 1 },
    { id: 'burcht', naam: 'Burchttijd', jaar: 1000, gebouw: 1.15, kosten: { voedsel: 400 }, tijd: 60, nodig: { aantal: 2, uit: ['houtloods', 'molen', 'mijnhut', 'kazerne', 'schietbaan'] }, tekst: 'Ruiters, smederij, markt, palissade en burcht.' },
    { id: 'steden', naam: 'Stedentijd', jaar: 1200, gebouw: 1.3, kosten: { voedsel: 700, goud: 250 }, tijd: 80, nodig: { aantal: 2, uit: ['stal', 'smederij', 'burcht'] }, tekst: 'Ridders, kruisbogen, belegeringswapens en stadsmuren.' },
    { id: 'hertogen', naam: 'Hertogentijd', jaar: 1400, gebouw: 1.5, kosten: { voedsel: 1000, goud: 600 }, tijd: 100, nodig: { aantal: 2, uit: ['werkplaats', 'burcht', 'smederij', 'stal'] }, tekst: 'Keurtroepen, bombarde en de kathedraal.' },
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

  // Kaarttypes. start: afstand van het Hof tot het midden (deel van de kaart) bij twee en vier plekken; bos: hoger is minder bos; pad: open strook langs wegen.
  kaarttypes: {
    beekdal: { naam: 'Beekdal', uitleg: 'Beken met voorden tussen de buren', start2: 0.31, start4: 0.33, heuvels: 1, bos: 0.1, pad: 2 },
    woud: { naam: 'Oerwoud', uitleg: 'Dicht bos met smalle open paden', start2: 0.32, start4: 0.34, heuvels: 0.9, bos: -0.2, pad: 3.2, spar: 0.1, wild: 3 },
    heide: { naam: 'Heide', uitleg: 'Wijd open land met heuvels en veel wild', start2: 0.32, start4: 0.34, heuvels: 1.5, bos: 0.24, pad: 2, wild: 5, bloei: 0.08 },
    binnenzee: { naam: 'Binnenzee', uitleg: 'Land rondom, met een zee vol vis in het midden', start2: 0.41, start4: 0.41, heuvels: 0.9, bos: 0.06, pad: 1.6, zee: true, vis: 14 },
    eilanden: { naam: 'Eilanden', uitleg: 'Ieder zijn eigen eiland: zonder schepen kom je nergens', start2: 0.33, start4: 0.36, heuvels: 0.8, bos: 0.05, pad: 0, zee: true, vis: 20, wild: 1, minimum4: 128, ver: [['goud', 5], ['steen', 4], ['goud', 4], ['bes', 5], ['goud', 5]] },
  },

  // Keuzes bij een nieuw spel; ze gelden altijd voor beide kanten.
  voorraden: [
    { id: 'gewoon', naam: 'Gewoon', extra: {} },
    { id: 'ruim', naam: 'Ruim', extra: { voedsel: 400, hout: 400, steen: 150, goud: 150 } },
    { id: 'rijk', naam: 'Rijk', extra: { voedsel: 1300, hout: 1300, steen: 500, goud: 900 } },
  ],
  tempos: [{ id: 'rustig', naam: 'Rustig', maal: 0.7 }, { id: 'gewoon', naam: 'Gewoon', maal: 1 }, { id: 'vlot', naam: 'Vlot', maal: 1.5 }],

  // Wat elke speler bij het begin krijgt.
  begin: { voedsel: 200, hout: 200, steen: 100, goud: 100, dorpelingen: 4, maxBevolking: 150 },

  bronnen: {
    boom: { naam: 'Boom', stof: 'hout', aantal: 100, tempo: 0.42, werk: 'hak' },
    bes: { naam: 'Bessenstruik', stof: 'voedsel', aantal: 125, tempo: 0.42, werk: 'pluk' },
    schaap: { naam: 'Schaap', stof: 'voedsel', aantal: 100, tempo: 0.55, werk: 'slacht', dier: true },
    // Wild vlucht. Een jager schiet van een afstandje; na zoveel treffers is het raak.
    hert: { naam: 'Hert', stof: 'voedsel', aantal: 160, tempo: 0.62, werk: 'slacht', dier: true, taai: 3, schrik: 4.2, ren: 2.6, jachtbereik: 4.6, jachttempo: 1.5 },
    steen: { naam: 'Steengroeve', stof: 'steen', aantal: 350, tempo: 0.38, werk: 'mijn' },
    goud: { naam: 'Goudader', stof: 'goud', aantal: 400, tempo: 0.38, werk: 'mijn' },
    akker: { naam: 'Akker', stof: 'voedsel', aantal: 300, tempo: 0.4, werk: 'zaai' },
    vis: { naam: 'Visgrond', stof: 'voedsel', aantal: 350, tempo: 0.52, werk: 'vis' },
  },

  eenheden: {
    dorpeling: {
      naam: 'Dorpeling', meer: 'Dorpelingen', groep: 'burger', kosten: { voedsel: 50 }, tijd: 16, leven: 25, snelheid: 1.45, draagt: 10, zicht: 8, plaats: 1,
      val: { schade: 3, bereik: 0.35, tempo: 1.6, bonus: {} }, pantser: { slag: 0, pijl: 0 },
      uitleg: 'Verzamelt grondstoffen en zet gebouwen neer.',
    },
    // val: schade per slag, bereik in tegels, tempo = seconden tussen twee slagen, bonus = extra schade tegen een groep.
    // pantser telt af van elke klap (slag) of pijl. vlek = straal waarin een inslag ook anderen raakt. min = te dichtbij om te schieten.
    knuppelaar: {
      naam: 'Knuppelaar', meer: 'Knuppelaars', groep: 'zwaard', leger: true, kosten: { voedsel: 50, goud: 20 }, tijd: 18, leven: 45, snelheid: 1.4, zicht: 8, plaats: 1,
      val: { schade: 5, bereik: 0.35, tempo: 1.5, bonus: { speer: 3, gebouw: 6, beleg: 4 } }, pantser: { slag: 1, pijl: 1 },
      uitleg: 'Sterk tegen speervolk en gebouwen. Zwak tegen schutters.',
    },
    zwaardvechter: {
      naam: 'Zwaardvechter', meer: 'Zwaardvechters', groep: 'zwaard', leger: true, kosten: { voedsel: 60, goud: 25 }, tijd: 18, leven: 65, snelheid: 1.4, zicht: 8, plaats: 1,
      val: { schade: 8, bereik: 0.4, tempo: 1.5, bonus: { speer: 4, gebouw: 9, beleg: 6 } }, pantser: { slag: 2, pijl: 1 },
      uitleg: 'Geharnast voetvolk. Sterk tegen speervolk en gebouwen, zwak tegen schutters.',
    },
    keurling: {
      naam: 'Keurling', meer: 'Keurlingen', groep: 'zwaard', leger: true, kosten: { voedsel: 65, goud: 35 }, tijd: 18, leven: 90, snelheid: 1.4, zicht: 8, plaats: 1,
      val: { schade: 12, bereik: 0.55, tempo: 1.6, bonus: { speer: 5, gebouw: 12, beleg: 8 } }, pantser: { slag: 3, pijl: 2 },
      uitleg: 'Zwaar geharnast met een groot zwaard. Het beste voetvolk van het hertogdom.',
    },
    speerdrager: {
      naam: 'Speerdrager', meer: 'Speerdragers', groep: 'speer', leger: true, kosten: { voedsel: 35, hout: 25 }, tijd: 17, leven: 50, snelheid: 1.42, zicht: 8, plaats: 1,
      val: { schade: 4, bereik: 0.75, tempo: 1.7, bonus: { ruiter: 14, schutter: 2 } }, pantser: { slag: 0, pijl: 2 },
      uitleg: 'Goedkoop, kost geen goud. Houdt ruiters tegen en vangt pijlen goed op.',
    },
    piekenier: {
      naam: 'Piekenier', meer: 'Piekeniers', groep: 'speer', leger: true, kosten: { voedsel: 35, hout: 30 }, tijd: 16, leven: 62, snelheid: 1.42, zicht: 8, plaats: 1,
      val: { schade: 5, bereik: 1.05, tempo: 1.7, bonus: { ruiter: 26, schutter: 3 } }, pantser: { slag: 0, pijl: 3 },
      uitleg: 'Met een lange piek. Geen ruiter komt erlangs.',
    },
    boogschutter: {
      naam: 'Boogschutter', meer: 'Boogschutters', groep: 'schutter', leger: true, kosten: { hout: 30, goud: 40 }, tijd: 20, leven: 30, snelheid: 1.4, zicht: 9, plaats: 1,
      val: { schade: 5, bereik: 5.5, tempo: 1.9, pijl: true, bonus: { zwaard: 5 } }, pantser: { slag: 0, pijl: 0 },
      uitleg: 'Schiet van een afstand. Sterk tegen zwaardvolk, kwetsbaar van dichtbij.',
    },
    kruisboogschutter: {
      naam: 'Kruisboogschutter', meer: 'Kruisboogschutters', groep: 'schutter', leger: true, tijdperk: 2, kosten: { hout: 40, goud: 55 }, tijd: 22, leven: 42, snelheid: 1.3, zicht: 9, plaats: 1,
      val: { schade: 11, bereik: 5.5, tempo: 2.7, pijl: true, bonus: { zwaard: 11 } }, pantser: { slag: 1, pijl: 1 },
      uitleg: 'Schiet traag, maar zijn bouten gaan door zwaar pantser. Sterk tegen zwaardvolk.',
    },
    ruiter: {
      naam: 'Ruiter', meer: 'Ruiters', groep: 'ruiter', leger: true, tijdperk: 1, kosten: { voedsel: 90 }, tijd: 22, leven: 70, snelheid: 2.45, zicht: 11, plaats: 1, dik: 0.8,
      val: { schade: 6, bereik: 0.6, tempo: 1.6, bonus: { schutter: 4, beleg: 14 } }, pantser: { slag: 0, pijl: 2 },
      uitleg: 'Snel, ziet ver en kost geen goud. Haalt schutters en belegeringswapens onderuit. Pas op voor speervolk.',
    },
    ridder: {
      naam: 'Ridder', meer: 'Ridders', groep: 'ruiter', leger: true, tijdperk: 2, kosten: { voedsel: 70, goud: 75 }, tijd: 26, leven: 125, snelheid: 2.15, zicht: 9, plaats: 1, dik: 0.8,
      val: { schade: 10, bereik: 0.65, tempo: 1.6, bonus: { schutter: 4, zwaard: 5, beleg: 14 } }, pantser: { slag: 2, pijl: 2 },
      uitleg: 'Zwaar geharnast te paard. Sterk tegen bijna alles, behalve speervolk.',
    },
    stormram: {
      naam: 'Stormram', meer: 'Stormrammen', groep: 'beleg', leger: true, tijdperk: 2, kosten: { hout: 140, goud: 30 }, tijd: 32, leven: 180, snelheid: 1.05, zicht: 6, plaats: 2, dik: 1.3,
      val: { schade: 6, bereik: 0.75, tempo: 2.8, alleenGebouw: true, beleg: true, bonus: { gebouw: 60 } }, pantser: { slag: 0, pijl: 9 },
      uitleg: 'Beukt muren, poorten en gebouwen in. Pijlen doen hem weinig, zwaarden en ruiters wel. Valt geen mensen aan.',
    },
    blijde: {
      naam: 'Blijde', meer: 'Blijden', groep: 'beleg', leger: true, tijdperk: 2, kosten: { hout: 160, goud: 100 }, tijd: 38, leven: 65, snelheid: 0.95, zicht: 11, plaats: 2, dik: 1.3,
      val: { schade: 16, bereik: 9, min: 2.5, tempo: 5, schot: 'steen', beleg: true, vlek: 1.1, bonus: { gebouw: 34 } }, pantser: { slag: 0, pijl: 4 },
      uitleg: 'Werpt stenen van ver op gebouwen en dichte groepen. Kan niet dichtbij schieten; bescherm hem tegen ruiters.',
    },
    bombarde: {
      naam: 'Bombarde', meer: 'Bombardes', groep: 'beleg', leger: true, tijdperk: 3, kosten: { hout: 180, goud: 200 }, tijd: 42, leven: 90, snelheid: 0.9, zicht: 12, plaats: 2, dik: 1.3,
      val: { schade: 34, bereik: 10.5, min: 2.5, tempo: 6.5, schot: 'kogel', beleg: true, vlek: 0.8, bonus: { gebouw: 110 } }, pantser: { slag: 1, pijl: 6 },
      uitleg: 'Een vroeg kanon. Schiet verder dan een burcht en slaat grote gaten in elke muur.',
    },
    // Schepen varen alleen over diep water. laadruim: zoveel mensen kunnen mee. weerloos: vecht niet.
    vissersboot: {
      naam: 'Vissersboot', meer: 'Vissersboten', groep: 'schip', vaart: true, weerloos: true, kosten: { hout: 70 }, tijd: 20, leven: 60, snelheid: 1.5, draagt: 20, zicht: 7, plaats: 1, dik: 1.3,
      val: { schade: 0, bereik: 0.35, tempo: 2, bonus: {} }, pantser: { slag: 0, pijl: 2 }, uitleg: 'Haalt vis uit diep water en brengt die naar een haven.',
    },
    veerschip: {
      naam: 'Veerschip', meer: 'Veerschepen', groep: 'schip', vaart: true, weerloos: true, laadruim: 12, kosten: { hout: 110 }, tijd: 26, leven: 150, snelheid: 1.7, zicht: 8, plaats: 1, dik: 1.6,
      val: { schade: 0, bereik: 0.35, tempo: 2, bonus: {} }, pantser: { slag: 0, pijl: 4 }, uitleg: 'Zet twaalf mensen over. Kies eerst je groep en tik op het schip; tik daarna met het schip op land om uit te stappen.',
    },
    kogge: {
      naam: 'Oorlogskogge', meer: 'Oorlogskoggen', groep: 'schip', leger: true, vaart: true, tijdperk: 1, kosten: { hout: 110, goud: 40 }, tijd: 30, leven: 130, snelheid: 1.75, zicht: 10, plaats: 1, dik: 1.6,
      val: { schade: 8, bereik: 6, tempo: 1.9, pijl: true, bonus: { schip: 4 } }, pantser: { slag: 0, pijl: 4 }, uitleg: 'Een schip vol boogschutters. Sterk tegen vissers, veerschepen en volk aan de kust.',
    },
    brander: {
      naam: 'Brander', meer: 'Branders', groep: 'schip', leger: true, vaart: true, tijdperk: 2, kosten: { hout: 75, goud: 50 }, tijd: 26, leven: 95, snelheid: 2, zicht: 8, plaats: 1, dik: 1.4,
      val: { schade: 13, bereik: 1.7, tempo: 1.1, vuur: true, alleenSchip: true, bonus: {} }, pantser: { slag: 0, pijl: 6 }, uitleg: 'Spuwt vuur van dichtbij. Sterk tegen koggen, maar kan niets tegen het land.',
    },
    kanonkogge: {
      naam: 'Kanonkogge', meer: 'Kanonkoggen', groep: 'schip', leger: true, vaart: true, tijdperk: 3, kosten: { hout: 190, goud: 170 }, tijd: 42, leven: 150, snelheid: 1.3, zicht: 12, plaats: 2, dik: 1.8,
      val: { schade: 26, bereik: 9.5, min: 2.5, tempo: 4.6, schot: 'kogel', vlek: 0.8, beleg: true, bonus: { gebouw: 55 } }, pantser: { slag: 0, pijl: 5 }, uitleg: 'Beschiet gebouwen vanaf het water. Te traag en te duur tegen andere schepen.',
    },
  },
  gebouwPantser: { slag: 1, pijl: 4 },
  vaarwater: 150,              // zoveel tegels diep water moet er aan een haven liggen
  instapAfstand: 2.6,          // zo dichtbij moet een schip liggen om in te stappen
  // Ruilen op de markt, telkens een partij tegen goud. marge: verschil tussen kopen en verkopen; stap: zoveel schuift de prijs per ruil; herstel in seconden per punt.
  markt: { prijs: { voedsel: 100, hout: 100, steen: 130 }, partij: 100, marge: 0.3, stap: 3, laagst: 25, hoogst: 400, herstel: 5 },
  schenkkosten: 0.2,           // dit deel gaat onderweg verloren als je iets weggeeft
  gebouwZicht: 8,
  reparatie: 0.5,              // volledig herstel kost dit deel van de bouwprijs
  // Hoe soldaten zich gedragen als je ze even niet stuurt; achtervolg: zo ver gaan ze achter een vijand aan.
  houdingen: {
    aanval: { naam: 'Aanvallend', achtervolg: 9, let: 6.5, uitleg: 'Vallen elke vijand in de buurt aan en gaan er een eind achteraan.' },
    verdedig: { naam: 'Verdedigend', achtervolg: 4, let: 5, uitleg: 'Vallen aan wat dichtbij komt en keren daarna terug naar hun post.' },
    stand: { naam: 'Standhouden', achtervolg: 0, let: 0, uitleg: 'Blijven staan en vechten alleen met wie binnen bereik komt.' },
  },
  // ruimte: onderlinge afstand maal de gewone maat; breed: hoeveel breder dan diep.
  formaties: {
    linie: { naam: 'Linie', ruimte: 1, breed: 2.2, uitleg: 'Brede rijen: voetvolk voorop, schutters erachter, belegering achteraan. Iedereen loopt even snel.' },
    blok: { naam: 'Blok', ruimte: 1, breed: 1, uitleg: 'Een vierkant met het voetvolk buitenom en de schutters veilig in het midden. Iedereen loopt even snel.' },
    verspreid: { naam: 'Verspreid', ruimte: 1.9, breed: 1.5, uitleg: 'Ver uit elkaar, zodat stenen en kanonskogels weinig soldaten tegelijk raken. Iedereen loopt even snel.' },
    los: { naam: 'Losse groep', ruimte: 0, breed: 1, uitleg: 'Geen vaste plek: iedereen loopt zo snel als hij kan.' },
  },
  tussenruimte: { ruiter: 1.15, beleg: 1.7, schip: 2.3, anders: 0.8 },
  opdrachtenrij: 12,           // zoveel opdrachten kan iemand achter elkaar onthouden
  vasteGroepen: 4,
  verkenElke: 10,              // tikken tussen twee zichtberekeningen

  // maat = tegels in het vierkant; tijd = seconden voor een enkele bouwer.
  gebouwen: {
    hof: { naam: 'Hof', kosten: { hout: 300, steen: 100 }, tijd: 110, leven: 1200, maat: 4, plaatsen: 8, inlever: ['voedsel', 'hout', 'steen', 'goud'], traint: ['dorpeling'], val: { schade: 5, bereik: 7, tempo: 1.8, pijl: true, bonus: { schip: 7 } }, uitleg: 'Het hart van je dorp. Traint dorpelingen, neemt alles in ontvangst en schiet op vijanden.' },
    huis: { naam: 'Huis', kosten: { hout: 30 }, tijd: 18, leven: 300, maat: 2, plaatsen: 5, uitleg: 'Woonruimte voor 5 inwoners.' },
    houtloods: { naam: 'Houtloods', kosten: { hout: 80 }, tijd: 22, leven: 350, maat: 2, inlever: ['hout'], werkt: 'hout', uitleg: 'Inleverpunt voor hout. Zet hem vlak bij het bos.' },
    molen: { naam: 'Molen', kosten: { hout: 90 }, tijd: 24, leven: 350, maat: 2, inlever: ['voedsel'], werkt: 'voedsel', uitleg: 'Inleverpunt voor voedsel. Zet hem bij bessen of akkers.' },
    mijnhut: { naam: 'Mijnhut', kosten: { hout: 80 }, tijd: 22, leven: 350, maat: 2, inlever: ['steen', 'goud'], werkt: 'mijn', uitleg: 'Inleverpunt voor steen en goud.' },
    akker: { naam: 'Akker', kosten: { hout: 50 }, tijd: 10, leven: 100, maat: 3, plat: true, uitleg: 'Voedsel voor een boer. Zaait zichzelf opnieuw in voor 30 hout.' },
    kazerne: { naam: 'Kazerne', kosten: { hout: 150 }, tijd: 32, leven: 700, maat: 3, traint: ['knuppelaar', 'speerdrager'], uitleg: 'Traint knuppelaars en speerdragers.' },
    schietbaan: { naam: 'Schietbaan', kosten: { hout: 150 }, tijd: 32, leven: 650, maat: 3, traint: ['boogschutter'], uitleg: 'Traint boogschutters.' },
    haven: { naam: 'Haven', kosten: { hout: 140 }, tijd: 34, leven: 750, maat: 3, water: true, inlever: ['voedsel'], traint: ['vissersboot', 'veerschip', 'kogge', 'brander', 'kanonkogge'], uitleg: 'Zet hem in het water tegen de kant. Bouwt schepen en neemt vis in ontvangst.' },
    toren: { naam: 'Wachttoren', kosten: { hout: 60, steen: 100 }, tijd: 40, leven: 550, maat: 2, zicht: 11, val: { schade: 6, bereik: 8, tempo: 1.5, pijl: true, bonus: { schip: 7 } }, uitleg: 'Schiet op vijanden en ziet ver.' },
    markt: { naam: 'Markt', tijdperk: 1, kosten: { hout: 140 }, tijd: 34, leven: 600, maat: 3, uitleg: 'Ruilt voedsel, hout en steen tegen goud, en andersom. Handig als de mijnen leeg raken.' },
    stal: { naam: 'Stal', tijdperk: 1, kosten: { hout: 160 }, tijd: 34, leven: 700, maat: 3, traint: ['ruiter', 'ridder'], uitleg: 'Traint ruiters en ridders.' },
    smederij: { naam: 'Smederij', tijdperk: 1, kosten: { hout: 130, steen: 30 }, tijd: 32, leven: 650, maat: 2, uitleg: 'Verbetert wapens, pijlen en pantser van je hele leger.' },
    burcht: { naam: 'Burcht', tijdperk: 1, kosten: { hout: 150, steen: 450 }, tijd: 130, leven: 2200, maat: 4, plaatsen: 10, zicht: 12, val: { schade: 8, bereik: 9, tempo: 0.75, pijl: true, bonus: { schip: 7 } }, uitleg: 'Een zware vesting die snel achter elkaar schiet. Geeft ook woonruimte aan 10 inwoners.' },
    palissade: { naam: 'Palissade', tijdperk: 1, kosten: { hout: 4 }, tijd: 5, leven: 170, maat: 1, muur: true, zicht: 3, uitleg: 'Een wal van palen. Sleep met je vinger een lijn.' },
    poort: { naam: 'Poort', tijdperk: 1, kosten: { hout: 40 }, tijd: 12, leven: 420, maat: 1, muur: true, poort: true, zicht: 4, uitleg: 'Zet hem in je eigen muur. Gaat vanzelf open voor jouw mensen en blijft dicht voor vijanden.' },
    stadsmuur: { naam: 'Stadsmuur', tijdperk: 2, kosten: { steen: 6 }, tijd: 8, leven: 700, maat: 1, muur: true, zicht: 3, vervangt: 'palissade', uitleg: 'Een stenen muur. Alleen belegeringswapens komen er snel doorheen. Kan ook over een palissade heen.' },
    stadspoort: { naam: 'Stadspoort', tijdperk: 2, kosten: { hout: 40, steen: 40 }, tijd: 18, leven: 1100, maat: 1, muur: true, poort: true, zicht: 4, uitleg: 'Een stenen poort met valhek. Gaat vanzelf open voor jouw mensen.' },
    werkplaats: { naam: 'Werkplaats', tijdperk: 2, kosten: { hout: 200, steen: 50 }, tijd: 42, leven: 700, maat: 3, traint: ['stormram', 'blijde', 'bombarde'], uitleg: 'Bouwt stormrammen, blijden en later bombardes.' },
    kathedraal: { naam: 'Kathedraal', tijdperk: 3, kosten: { hout: 500, steen: 700, goud: 500 }, tijd: 200, leven: 2400, maat: 4, zicht: 10, uitleg: 'Blijft hij tien minuten staan, dan win je het spel. Iedereen ziet waar hij staat.' },
  },
  kathedraalTijd: 600,
  bouwlijsten: [
    { id: 'dorp', naam: 'Dorpsgebouwen', icoon: 'huis', lijst: ['huis', 'houtloods', 'molen', 'mijnhut', 'akker', 'hof'] },
    { id: 'krijg', naam: 'Krijgsgebouwen', icoon: 'kazerne', lijst: ['kazerne', 'schietbaan', 'stal', 'smederij', 'werkplaats', 'burcht'] },
    { id: 'vesting', naam: 'Muren en torens', icoon: 'toren', lijst: ['toren', 'palissade', 'stadsmuur', 'poort'] },
    { id: 'handel', naam: 'Haven en handel', icoon: 'haven', lijst: ['haven', 'markt', 'kathedraal'] },
  ],

  // Onderzoek. na = eerst dat andere. effect: wie het treft en wat erbij komt (plus) of waarmee het vermenigvuldigt (maal).
  onderzoek: {
    netten: { naam: 'Drijfnetten', gebouw: 'haven', tijdperk: 0, kosten: { voedsel: 60, hout: 80 }, tijd: 25, icoon: 'net', uitleg: 'Vissersboten vangen 25% sneller.', effect: [{ werk: ['vis'], maal: 1.25 }] },
    overnaads: { naam: 'Overnaadse rompen', gebouw: 'haven', tijdperk: 1, kosten: { hout: 150, goud: 50 }, tijd: 38, icoon: 'romp', uitleg: 'Al je schepen krijgen 25% meer leven en 1 pantser tegen pijlen.', effect: [{ eenheid: ['schip'], maal: { leven: 1.25 }, plus: { pijl: 1 } }] },
    zeilwerk: { naam: 'Groot zeil', gebouw: 'haven', tijdperk: 2, na: 'overnaads', kosten: { hout: 180, goud: 90 }, tijd: 40, icoon: 'zeil', uitleg: 'Al je schepen varen 20% sneller.', effect: [{ eenheid: ['schip'], maal: { snelheid: 1.2 } }] },
    linnen: { naam: 'Linnen wambuizen', gebouw: 'hof', tijdperk: 0, kosten: { goud: 50 }, tijd: 22, icoon: 'wambuis', uitleg: 'Dorpelingen krijgen 15 leven en 1 pantser erbij.', effect: [{ eenheid: ['burger'], plus: { leven: 15, slag: 1, pijl: 1 } }] },
    kruiwagen: { naam: 'Kruiwagens', gebouw: 'hof', tijdperk: 1, na: 'linnen', kosten: { voedsel: 150, hout: 60 }, tijd: 45, icoon: 'kruiwagen', uitleg: 'Dorpelingen dragen 5 meer en lopen 10% sneller.', effect: [{ eenheid: ['burger'], plus: { draagt: 5 }, maal: { snelheid: 1.1 } }] },
    handkar: { naam: 'Handkarren', gebouw: 'hof', tijdperk: 2, na: 'kruiwagen', kosten: { voedsel: 250, hout: 150 }, tijd: 55, icoon: 'handkar', uitleg: 'Dorpelingen dragen nog eens 7 meer en lopen 10% sneller.', effect: [{ eenheid: ['burger'], plus: { draagt: 7 }, maal: { snelheid: 1.1 } }] },
    bijlen: { naam: 'IJzeren bijlen', gebouw: 'houtloods', tijdperk: 0, kosten: { voedsel: 80, hout: 50 }, tijd: 25, icoon: 'bijl', uitleg: 'Dorpelingen hakken 20% sneller hout.', effect: [{ werk: ['boom'], maal: 1.2 }] },
    zagen: { naam: 'Trekzagen', gebouw: 'houtloods', tijdperk: 1, na: 'bijlen', kosten: { voedsel: 140, hout: 90 }, tijd: 35, icoon: 'zaag', uitleg: 'Dorpelingen hakken nog eens 20% sneller hout.', effect: [{ werk: ['boom'], maal: 1.2 }] },
    ploeg: { naam: 'Keerploeg', gebouw: 'molen', tijdperk: 0, kosten: { voedsel: 60, hout: 70 }, tijd: 22, icoon: 'ploeg', uitleg: 'Een akker geeft 125 meer voedsel voordat hij opnieuw ingezaaid moet worden.', effect: [{ akker: 125 }] },
    drieslag: { naam: 'Drieslagstelsel', gebouw: 'molen', tijdperk: 1, na: 'ploeg', kosten: { voedsel: 120, hout: 130 }, tijd: 38, icoon: 'garf', uitleg: 'Boeren werken 20% sneller en een akker geeft nog eens 125 meer.', effect: [{ akker: 125 }, { werk: ['akker'], maal: 1.2 }] },
    houwelen: { naam: 'Stalen houwelen', gebouw: 'mijnhut', tijdperk: 1, kosten: { voedsel: 100, hout: 80 }, tijd: 30, icoon: 'houweel', uitleg: 'Dorpelingen delven steen en goud 20% sneller.', effect: [{ werk: ['steen', 'goud'], maal: 1.2 }] },
    waterrad: { naam: 'Waterrad', gebouw: 'mijnhut', tijdperk: 2, na: 'houwelen', kosten: { voedsel: 180, hout: 150 }, tijd: 40, icoon: 'rad', uitleg: 'Houdt de mijnen droog: steen en goud nog eens 20% sneller.', effect: [{ werk: ['steen', 'goud'], maal: 1.2 }] },

    klingen: { naam: 'Harde klingen', gebouw: 'smederij', tijdperk: 1, kosten: { voedsel: 120, goud: 40 }, tijd: 35, icoon: 'kling', uitleg: 'Voetvolk en ruiters doen 1 schade meer per slag.', effect: [{ eenheid: ['zwaard', 'speer', 'ruiter'], plus: { schade: 1 } }] },
    staal: { naam: 'Stalen klingen', gebouw: 'smederij', tijdperk: 2, na: 'klingen', kosten: { voedsel: 200, goud: 110 }, tijd: 45, icoon: 'kling', uitleg: 'Voetvolk en ruiters doen nog 1 schade meer.', effect: [{ eenheid: ['zwaard', 'speer', 'ruiter'], plus: { schade: 1 } }] },
    meester: { naam: 'Meesterklingen', gebouw: 'smederij', tijdperk: 3, na: 'staal', kosten: { voedsel: 260, goud: 200 }, tijd: 55, icoon: 'kling', uitleg: 'Voetvolk en ruiters doen nog 2 schade meer.', effect: [{ eenheid: ['zwaard', 'speer', 'ruiter'], plus: { schade: 2 } }] },
    veren: { naam: 'Gevederde pijlen', gebouw: 'smederij', tijdperk: 1, kosten: { voedsel: 80, goud: 50 }, tijd: 32, icoon: 'pijlen', uitleg: 'Schutters, torens, burchten en je Hof doen 1 schade meer.', effect: [{ eenheid: ['schutter'], plus: { schade: 1 } }, { gebouw: ['toren', 'burcht', 'hof'], plus: { schade: 1 } }] },
    punten: { naam: 'Stalen pijlpunten', gebouw: 'smederij', tijdperk: 2, na: 'veren', kosten: { voedsel: 160, goud: 130 }, tijd: 42, icoon: 'pijlen', uitleg: 'Schutters, torens, burchten en je Hof doen nog 2 schade meer.', effect: [{ eenheid: ['schutter'], plus: { schade: 2 } }, { gebouw: ['toren', 'burcht', 'hof'], plus: { schade: 2 } }] },
    gambeson: { naam: 'Gewatteerde jakken', gebouw: 'smederij', tijdperk: 1, kosten: { voedsel: 110, goud: 30 }, tijd: 34, icoon: 'jak', uitleg: 'Al je soldaten vangen pijlen 1 punt beter op en krijgen 5 leven erbij.', effect: [{ eenheid: ['zwaard', 'speer', 'ruiter', 'schutter'], plus: { pijl: 1, leven: 5 } }] },
    malien: { naam: 'Maliënkolders', gebouw: 'smederij', tijdperk: 2, na: 'gambeson', kosten: { voedsel: 180, goud: 120 }, tijd: 45, icoon: 'kolder', uitleg: 'Al je soldaten krijgen 1 pantser tegen slagen en pijlen.', effect: [{ eenheid: ['zwaard', 'speer', 'ruiter', 'schutter'], plus: { slag: 1, pijl: 1 } }] },
    platen: { naam: 'Borstplaten', gebouw: 'smederij', tijdperk: 3, na: 'malien', kosten: { voedsel: 260, goud: 220 }, tijd: 55, icoon: 'borstplaat', uitleg: 'Al je soldaten krijgen 1 pantser tegen slagen en 2 tegen pijlen.', effect: [{ eenheid: ['zwaard', 'speer', 'ruiter', 'schutter'], plus: { slag: 1, pijl: 2 } }] },

    zwaarden: { naam: 'Zwaardvechters', gebouw: 'kazerne', tijdperk: 1, kosten: { voedsel: 140, goud: 60 }, tijd: 40, icoon: 'zwaardvechter', uitleg: 'Al je knuppelaars worden zwaardvechters: meer leven, schade en pantser.', effect: [{ word: ['knuppelaar', 'zwaardvechter'] }] },
    keur: { naam: 'Keurtroepen', gebouw: 'kazerne', tijdperk: 3, na: 'zwaarden', kosten: { voedsel: 350, goud: 250 }, tijd: 60, icoon: 'keurling', uitleg: 'Al je zwaardvechters worden keurlingen met een groot zwaard en zwaar harnas.', effect: [{ word: ['zwaardvechter', 'keurling'] }] },
    pieken: { naam: 'Piekeniers', gebouw: 'kazerne', tijdperk: 2, kosten: { voedsel: 180, goud: 70 }, tijd: 42, icoon: 'piekenier', uitleg: 'Al je speerdragers worden piekeniers: meer leven en veel sterker tegen ruiters.', effect: [{ word: ['speerdrager', 'piekenier'] }] },
    langbogen: { naam: 'Langbogen', gebouw: 'schietbaan', tijdperk: 1, kosten: { hout: 130, goud: 60 }, tijd: 36, icoon: 'langboog', uitleg: 'Boogschutters en kruisboogschutters schieten 1 vak verder.', effect: [{ eenheid: ['schutter'], plus: { bereik: 1, zicht: 1 } }] },
    hoefijzers: { naam: 'Hoefijzers', gebouw: 'stal', tijdperk: 1, kosten: { voedsel: 130, goud: 30 }, tijd: 32, icoon: 'hoefijzer', uitleg: 'Ruiters en ridders lopen 12% sneller.', effect: [{ eenheid: ['ruiter'], maal: { snelheid: 1.12 } }] },
    fokkerij: { naam: 'Paardenfokkerij', gebouw: 'stal', tijdperk: 2, na: 'hoefijzers', kosten: { voedsel: 220, goud: 80 }, tijd: 45, icoon: 'paardenhoofd', uitleg: 'Ruiters en ridders krijgen 25 leven erbij.', effect: [{ eenheid: ['ruiter'], plus: { leven: 25 } }] },
    schietgaten: { naam: 'Schietgaten', gebouw: 'toren', tijdperk: 1, kosten: { hout: 80, steen: 60 }, tijd: 35, icoon: 'schietgat', uitleg: 'Torens, burchten en je Hof schieten 1 vak verder.', effect: [{ gebouw: ['toren', 'burcht', 'hof'], plus: { bereik: 1, zicht: 1 } }] },
    metselwerk: { naam: 'Metselaarsgilde', gebouw: 'toren', tijdperk: 2, na: 'schietgaten', kosten: { voedsel: 150, steen: 130 }, tijd: 48, icoon: 'troffel', uitleg: 'Al je gebouwen en muren krijgen 25% meer leven.', effect: [{ gebouw: null, maal: { leven: 1.25 } }] },
    dienstplicht: { naam: 'Dienstplicht', gebouw: 'burcht', tijdperk: 2, kosten: { voedsel: 250, goud: 120 }, tijd: 50, icoon: 'banier', uitleg: 'Soldaten zijn een derde sneller getraind.', effect: [{ training: 1.5 }] },
    tegenwicht: { naam: 'Zwaar tegenwicht', gebouw: 'werkplaats', tijdperk: 3, kosten: { hout: 200, goud: 200 }, tijd: 50, icoon: 'katrol', uitleg: 'Blijden en bombardes schieten 1,5 vak verder en belegeringswapens krijgen 30 leven erbij.', effect: [{ eenheid: ['beleg'], plus: { bereikVer: 1.5, leven: 30 } }] },
  },
  akkerHerzaai: { hout: 30 },
  extraBouwer: 0.6,            // elke volgende bouwer telt voor dit deel
  wachtrij: 10,
  bouwHelling: 1.0,            // grootste hoogteverschil onder een gebouw

  // Volken: ieder eigen voordelen, met dezelfde middelen als onderzoek. kost: vermenigvuldigt de prijs.
  volken: {
    friezen: { naam: 'Friezen', meer: 'Friezen', kort: 'Veehouders en vissers', punten: ['Vissersboten, schapen en herten geven 25% sneller voedsel', 'Een haven kost een kwart minder', 'Dorpelingen lopen 10% sneller'], effect: [{ werk: ['vis', 'schaap', 'hert'], maal: 1.25 }, { gebouw: ['haven'], kost: 0.75 }, { eenheid: ['burger'], maal: { snelheid: 1.1 } }] },
    vlamingen: { naam: 'Vlamingen', meer: 'Vlamingen', kort: 'Boeren met lange pieken', punten: ['Speervolk kost 20% minder', 'Akkers worden 10% sneller bewerkt', 'Muren en poorten zijn een kwart sterker'], effect: [{ eenheid: ['speer'], kost: 0.8 }, { werk: ['akker'], maal: 1.1 }, { gebouw: ['palissade', 'poort', 'stadsmuur', 'stadspoort'], maal: { leven: 1.25 } }] },
    bourgondiers: { naam: 'Bourgondiërs', meer: 'Bourgondiërs', kort: 'Rijke ridders', punten: ['Ruiters en ridders kosten 20% minder', 'Onderzoek kost 15% minder', 'Goud delven gaat 10% sneller'], effect: [{ eenheid: ['ruiter'], kost: 0.8 }, { onderzoek: 0.85 }, { werk: ['goud'], maal: 1.1 }] },
    engelsen: { naam: 'Engelsen', meer: 'Engelsen', kort: 'Vermaarde boogschutters', punten: ['Schutters schieten een half vak verder', 'Een schietbaan kost een kwart minder', 'Een wachttoren kost een kwart minder'], effect: [{ eenheid: ['schutter'], plus: { bereik: 0.5, zicht: 1 } }, { gebouw: ['schietbaan', 'toren'], kost: 0.75 }] },
    noormannen: { naam: 'Noormannen', meer: 'Noormannen', kort: 'Zeelieden en zwaardvechters', punten: ['Zwaardvolk heeft 20% meer leven', 'Schepen kosten 20% minder', 'Een kazerne kost een kwart minder'], effect: [{ eenheid: ['zwaard'], maal: { leven: 1.2 } }, { eenheid: ['schip'], kost: 0.8 }, { gebouw: ['kazerne'], kost: 0.75 }] },
    rijnlanders: { naam: 'Rijnlanders', meer: 'Rijnlanders', kort: 'Meesters in steen en belegering', punten: ['Steen en goud delven gaat 30% sneller', 'Alle gebouwen kosten 10% minder', 'Belegeringswapens kosten 20% minder'], effect: [{ werk: ['steen', 'goud'], maal: 1.3 }, { gebouw: null, kost: 0.9 }, { eenheid: ['beleg'], kost: 0.8 }] },
  },

  // De computer speelt met dezelfde regels en grondstoffen; alleen zijn tempo en plannen verschillen.
  niveaus: {
    makkelijk: { naam: 'Makkelijk', uitleg: 'Valt na tien minuten aan', denk: 3, dorpelingen: 18, eersteAanval: 600, golf: 5, groei: 2, pauze: 200, legerMax: 16, torens: 0, kazernes: 1, tijdperk: 2, groeiTijd: [0, 420, 960, 1e9], groeiVolk: [0, 14, 18, 99], onderzoekElke: 50, ruiters: 0.2, beleg: 1 },
    gewoon: { naam: 'Gewoon', uitleg: 'Na acht minuten een echt leger', denk: 1.8, dorpelingen: 36, eersteAanval: 500, golf: 11, groei: 4, pauze: 135, legerMax: 44, torens: 2, kazernes: 2, tijdperk: 3, groeiTijd: [0, 330, 690, 1080], groeiVolk: [0, 16, 26, 34], onderzoekElke: 12, ruiters: 0.3, beleg: 3 },
    lastig: { naam: 'Lastig', uitleg: 'Snelle opbouw en vaker aanvallen', denk: 1.4, dorpelingen: 42, eersteAanval: 520, golf: 13, groei: 5, pauze: 125, legerMax: 50, torens: 3, kazernes: 2, tijdperk: 3, groeiTijd: [0, 290, 620, 980], groeiVolk: [0, 23, 34, 39], onderzoekElke: 8, ruiters: 0.35, beleg: 4, eco: 1, hoven: 2, legerVanaf: 390 },
    zwaar: { naam: 'Zwaar', uitleg: 'Groot dorp, groot leger en geen rust', denk: 0.5, dorpelingen: 80, eersteAanval: 520, golf: 18, groei: 8, pauze: 95, legerMax: 105, torens: 2, kazernes: 3, tijdperk: 3, groeiTijd: [0, 260, 560, 860], groeiVolk: [0, 24, 38, 52], onderzoekElke: 4, ruiters: 0.35, beleg: 5, eco: 2, hoven: 3, legerVanaf: 420 },
  },

  // Startvoorraad rond elk hof: [soort, aantal, afstand van, tot]
  startBronnen: [
    ['bes', 6, 7.5, 9], ['goud', 5, 9.5, 12], ['steen', 4, 10, 13], ['schaap', 6, 4.2, 5.5],
    ['bosje', 16, 9, 12], ['bosje', 16, 9, 13],
  ],
  wild: { kudde: 4, perRonde: 2, afstand: 15 },   // herten: per gespiegeld paar kuddes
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

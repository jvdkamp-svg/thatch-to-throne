# Thatch to Throne: ontwerpkeuzes

**Setting.** West- en Midden-Europa tussen 800 en 1400. Je begint met een hoeve en een handvol dorpelingen en groeit uit tot een hertogdom. Alles is vernoemd naar gewone middeleeuwse woorden. Menu’s en knoppen zijn van donker eiken met gouden lijsten, bij het licht van een zonsopkomst.

## Vier tijdperken

| Tijdperk | Rond | Zo ziet je dorp eruit | Wat erbij komt |
|---|---|---|---|
| Hoevetijd | 800 | hout, leem, rieten daken | dorpelingen, knuppelaars, speerdragers, boogschutters, wachttoren |
| Burchttijd | 1000 | vakwerk, natuursteen, houten dakspanen | ruiters, zwaardvechters, smederij, palissade en poort, burcht |
| Stedentijd | 1200 | baksteen, rode dakpannen, trapgevels | piekeniers, kruisboog, ridders, stormram, blijde, stadsmuur |
| Hertogentijd | 1400 | lichte zandsteen, leien daken, gotiek | keurlingen, bombarde, kathedraal |

Een nieuw tijdperk onderzoek je in het Hof. Het kost voedsel en goud en vraagt twee verschillende gebouwen uit een korte lijst. Alle gebouwen veranderen dan van uiterlijk en krijgen meer leven.

## Onderzoek

Er zijn 27 onderzoeken, verdeeld over Hof, houtloods, molen, mijnhut, smederij, kazerne, schietbaan, stal, toren, burcht en werkplaats. Per reeks zie je alleen de eerstvolgende stap. Drie ervan zijn promoties: knuppelaar wordt zwaardvechter en daarna keurling, speerdrager wordt piekenier.

## Muren

Een muur trek je met één vinger als een lijn. Een poort zet je in je eigen muur; hij gaat vanzelf open voor eigen mensen en blijft dicht voor vijanden. Wie ergens niet bij kan, breekt eerst door de muur.

## Vier grondstoffen

- **Voedsel:** bessen, jacht, visserij, schapen en akkers.
- **Hout:** bossen, die echt verdwijnen als je kapt.
- **Steen:** groeven, voor muren, torens en burchten.
- **Goud:** mijnen, later ook handel en de kathedraal.

Inleveren kan bij het Hof (je hoofdgebouw) en bij kleine inleverpunten zoals houtloods, molen en mijnhut. Huizen bepalen hoeveel mensen je kunt hebben.

## Leger en tegensysteem

| Groep | Sterk tegen | Zwak tegen |
|---|---|---|
| Speervolk | ruiterij | schutters, zwaardvolk |
| Schutters | speervolk | ruiterij, belegering |
| Ruiterij | schutters, belegering | speervolk |
| Zwaardvolk | speervolk, gebouwen | schutters, ruiterij |
| Belegering | gebouwen, dichte groepen | ruiterij |
| Schepen | schepen, kust | havens met torens |

## Volken

Zes volken met elk een eigen voordeel, een eigen eenheid en eigen gebouwaccenten: Vlaanderen, Brabant, Hanze, Normandië, Castilië en Bohemen. Tot fase 6 speelt iedereen hetzelfde basisvolk.

## Winnen

Je wint door elke tegenstander zijn Hof en leger te ontnemen, of door een kathedraal te bouwen en die tien minuten te houden.

## Bediening

- Tik kiest, tik op de kaart stuurt. Dubbeltik kiest alles van die soort in beeld, ook gebouwen. Vasthouden en slepen trekt een kader.
- De balken krijgen het materiaal van je tijdperk (`src/ui/materiaal.js`). Rond de minikaart zitten: leger, werklozen, kader of loslaten, en opdrachten achter elkaar.
- Tik op het portret voor alle gegevens; houd een knop vast voor kosten, effect en vereisten.
- De knop met lijntjes en een plus zet opdrachten achter elkaar. Boven de balk staan tot vier vaste groepen: tik kiest, nog een tik gaat erheen, vasthouden vervangt.
- Formaties (linie, blok, verspreid, los) staan in `src/sim/formatie.js`, houdingen en afstanden in het balansbestand.
- Opslag: 'Automatisch' loopt mee, 'Vorig spel' vangt het spel daarvoor op, en er zijn vijf eigen plekken.

## Geluid en muziek

- Alles wordt op de telefoon berekend: snaren, blaasinstrumenten, trommels, staal, hout, steen en dierenstemmen. Er zijn geen opnames.
- Elk tijdperk heeft een eigen stuk: 'Rook boven de hoeve', 'De wacht op de muur', 'Marktdag onder de trapgevels' en 'Hof van de hertog'. Bij een gevecht neemt 'Schildmuur' het over. Het titelthema 'Van riet tot troon' keert terug in de Hertogentijd.
- Melodieën staan als leesbare noten in `src/geluid/muziek.js`, effecten als recept in `src/geluid/effecten.js`.
- Je hoort wat je ziet: geluid komt van links of rechts en wordt zachter als je uitzoomt.

## Beeld en techniek

- Echte 3D met schaduwen in een eigen WebGL2-motor, zonder externe bibliotheken.
- Vaste kijkrichting, zodat je gebouwen altijd van dezelfde kant ziet en herkent. Schuiven en zoomen kan vrij.
- Elke textuur wordt op de telefoon zelf geschilderd bij het starten. Er zitten geen foto's of gedownloade bestanden in, ook geen lettertype; de titel en het tafereel op het beginscherm zijn vooraf geschilderd door eigen code (`gereedschap/schilder.js`).
- Kaarten worden om het middelpunt gespiegeld. Beide spelers krijgen dus precies hetzelfde land.
- De spelregels staan los van het beeld, zodat ze automatisch te testen zijn. Alle getallen staan in `src/balans.js`.

## Stand van zaken

Versie 0.7.0 (fase 5, bijgewerkt): dunne balk bovenin, balk onderin met opdrachten links, gegevens in het midden en de minikaart rechts, bouwstof per tijdperk, compacte menu's. Visserij, schepen en volken volgen in fase 6.

Dit zijn startkeuzes. Namen, getallen en aantallen kunnen per fase nog schuiven.

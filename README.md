# Thatch to Throne

Middeleeuws realtime strategiespel voor de telefoon. Installeerbare webapp, volledig in eigen code.

- `src/` losse modules; `src/balans.js` bevat alle getallen
- `bouw.mjs` maakt de app in `docs/` (Node, geen pakketten nodig)
- `ONTWERP.md` de ontwerpkeuzes

| Opdracht | Wat het doet |
|---|---|
| `npm run bouw` | bouwt de app |
| `npm test` | spelregels (`regels.mjs` en `zee.mjs`), aanraking, offline en updates |
| `npm run beelden` | schermafbeeldingen op telefoon- en tabletformaat |
| `node test/uur.mjs` | een uur spelen op de grootste kaart, in de echte app |
| `npm run galerij` | alle modellen per tijdperk: af, in aanbouw en beschadigd |
| `npm run iconen` | tekent de app-iconen opnieuw |

De tests en iconen gebruiken Playwright; het spel zelf niet.

**Nieuwe versie uitbrengen:** verhoog `version` in `package.json`, draai `npm test`, en push. GitHub Pages toont de map `docs` van de tak `main`.

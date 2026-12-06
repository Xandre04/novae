# Software e contenuti di terze parti

NOVAE non include copie di librerie nel repository: le carica da CDN quando apri il sito. Fanno eccezione pochi valori di Open Props, copiati in `styles.css` con l'attribuzione. Questi sono i componenti usati e le loro licenze.

| Componente | Uso in NOVAE | Licenza | Autori |
|---|---|---|---|
| [Phosphor Icons](https://github.com/phosphor-icons/web) (`@phosphor-icons/web` 2.1.1) | icone dell'interfaccia | [MIT](https://github.com/phosphor-icons/web/blob/master/LICENSE) | Phosphor Icons (Tobias Fried, Helena Zhang) |
| [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) 5.24.1 | il globo di Novae, che zoomando arriva alle strade | [BSD-3-Clause](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt) | MapLibre contributors |
| [OpenFreeMap](https://openfreemap.org/) | i pezzi di mappa (vettoriali) e i caratteri delle scritte | dati [ODbL](https://www.openstreetmap.org/copyright) © OpenStreetMap contributors, schema © [OpenMapTiles](https://www.openmaptiles.org/) | Zsolt Ero; OpenStreetMap contributors |
| [topojson-client](https://github.com/topojson/topojson-client) 3.1.0 | forme dei paesi nel globo (per toccarli e per evidenziare quello scelto) | [ISC](https://github.com/topojson/topojson-client/blob/master/LICENSE) | Mike Bostock |
| [world-atlas](https://github.com/topojson/world-atlas) 2 | confini dei paesi | [ISC](https://github.com/topojson/world-atlas/blob/master/LICENSE) | Mike Bostock; dati da [Natural Earth](https://www.naturalearthdata.com/) (pubblico dominio) |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 | QR degli inviti | [MIT](https://github.com/kazuhikoarase/qrcode-generator/blob/master/LICENSE) | Kazuhiko Arase |
| [Outfit](https://fonts.google.com/specimen/Outfit) (Google Fonts) | carattere tipografico | [SIL Open Font License 1.1](https://openfontlicense.org/) | The Outfit Project Authors |
| [Open Props](https://github.com/argyleink/open-props) 1.7.16 | le ombre (`--shadow-2`, `--shadow-4`) copiate in `styles.css` | [MIT](https://github.com/argyleink/open-props/blob/main/LICENSE) | Adam Argyle |
| [Utopia](https://utopia.fyi/) | metodo per le misure fluide dei titoli (`--fs-h4` … `--fs-display`), calcolate per NOVAE | calcolatore libero, nessun codice incluso | James Gilyead, Trys Mudford |
| [Lorem Picsum](https://picsum.photos/) | foto segnaposto di opere e avatar | foto da [Unsplash](https://unsplash.com/), [Unsplash License](https://unsplash.com/license) | i rispettivi fotografi |

## Note

- Le **foto** di opere e avatar sono segnaposto casuali per la demo: non sono opere di artisti NOVAE e gli artisti che compaiono nel sito sono inventati.
- Il sito è servito da **GitHub Pages**; i file delle librerie arrivano da [jsDelivr](https://www.jsdelivr.com/) e i font da [Google Fonts](https://fonts.google.com/).
- Quello che fai nella demo (mi piace, salvataggi, opere pubblicate, profilo) resta nel `localStorage` del tuo browser e non viene inviato da nessuna parte.

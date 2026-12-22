# NOVAE · note per lo sviluppo

Tutto quello che serve per lavorare sul codice: avvio in locale, pubblicazione, struttura, icone e materiali social.

## Design

Nero profondo (`#141414`), linee sottili, una sola stella cremisi a quattro punte (`#960125`) come accento, e il carattere [Outfit](https://fonts.google.com/specimen/Outfit).

Tutto parte da disegni fatti a mano:

- **Logo**: la stella e la scritta "N O V Λ E" sono ridisegnate in vettoriale a linee pulite ([`assets/svg/stella.svg`](../assets/svg/stella.svg), [`assets/svg/wordmark.svg`](../assets/svg/wordmark.svg)).
- **Icone delle sezioni**: i disegni sono in [`assets/icone/sezioni/`](../assets/icone/sezioni/), ricalcati in SVG in [`assets/svg/`](../assets/svg/).
- **Icone delle categorie**: i disegni sono in [`assets/icone/categorie/`](../assets/icone/categorie/); tutte e 21 sono ricalcate in SVG in [`assets/categorie/`](../assets/categorie/) da [`tools/trace-icons.py`](../tools/trace-icons.py), che prende il colore dal disegno e mette un cerchio perfetto al posto di quello fatto a mano.
- **Bozzetti delle schermate**: in [`docs/bozzetti/`](bozzetti/).

### Aggiungere l'icona di una categoria

1. Metti il disegno in `assets/icone/categorie/`.
2. In [`tools/trace-icons.py`](../tools/trace-icons.py) aggiungi la riga in `CATS` (nome della categoria in minuscolo con i trattini → file del disegno), poi lancia `py -3.13 tools/trace-icons.py <nome>` (serve Python 3.13 con `vtracer` e `pillow`).
3. In [`js/feed.js`](../js/feed.js) aggiungi il colore in `CAT_COLORS`.

Se l'SVG l'hai fatto a mano e usa una `<mask>`, lancia `python tools/flatten-icons.py assets/categorie/<nome>.svg`: Safari su iPhone non mostra bene le maschere dentro un'immagine.

## Materiali per i social

In [`docs/social/`](social/): icona del profilo (PNG 4096 e 1080, SVG), la stella su sfondo trasparente, il primo post (immagine 4:5 e didascalia) e il video del primo post (Reel 9:16, 10 secondi, senza audio).

Post e video sono pagine HTML che usano le icone del sito, quindi si aggiornano da sole quando cambiano le icone:

- immagine: apri [`primo-post.html`](social/primo-post.html) e fai uno screenshot a 1080×1350;
- video: con il sito avviato in locale, `node tools/render-video.mjs <percorso di ffmpeg> docs/social/primo-post-video.mp4` (ffmpeg si installa con `pip install imageio-ffmpeg`).

## Avviarlo sul tuo computer

Non serve installare niente: sono file statici. Dalla cartella del progetto:

```bash
python -m http.server 5173
```

Poi apri http://localhost:5173.

## Pubblicare una modifica

Il sito è su **GitHub Pages** dal ramo `main`: ogni push aggiorna [xandre04.github.io/novae](https://xandre04.github.io/novae/) in circa un minuto.

Non servono numeri di versione: il service worker ([`sw.js`](../sw.js)) chiede sempre al server se un file è cambiato, quindi anche l'app installata vede la versione nuova alla prima apertura dopo il push. Senza connessione usa la copia salvata.

### L'anteprima dei link

Quando qualcuno condivide un link a NOVAE (anche un invito) su WhatsApp, Instagram o Telegram, compare [`assets/app/anteprima-link.png`](../assets/app/anteprima-link.png) con titolo e descrizione presi dai tag `og:` in [`index.html`](../index.html). L'immagine nasce da [`docs/social/anteprima-link.html`](social/anteprima-link.html): per rifarla, uno screenshot di quella pagina a 1200×630.

## Struttura del progetto

```
novae/
├── index.html              le schermate (una sola pagina)
├── styles.css              lo stile
├── js/                     il codice dell'app, un file per zona (caricati in ordine da index.html)
│   ├── base.js             funzioni comuni, lingua, icone, dati di esempio, stato salvato
│   ├── push.js             notifiche: permessi, preferenze, test e collegamento al server
│   ├── menu.js             invito, menu principale, ruota della stella
│   ├── feed.js             Scopri: Sfoglia, commenti, Scorri
│   ├── galleria.js         categorie, Cinema e video, scheda opera, realtà aumentata
│   ├── novae.js            il globo
│   ├── profilo.js          Mercato, profili, pubblicare, Impostazioni
│   ├── pannelli.js         ricerca, pannelli, anteprima, menu dei tre trattini, segnalazioni, regole
│   ├── messaggi.js         Messaggi: lista, chat, richieste, attività, aggiornamenti dell'app (UPDATES)
│   └── app.js              router, eventi e avvio (per ultimo)
├── i18n.js                 traduzioni in inglese dell'interfaccia
├── manifest.webmanifest    nome, icone e colori dell'app installata
├── sw.js                   service worker: offline (con le ultime 150 immagini) e notifiche
├── assets/
│   ├── app/                icone dell'app (schermata Home)
│   ├── svg/                logo e icone delle sezioni (SVG)
│   ├── categorie/          icone delle categorie (SVG)
│   └── icone/              i disegni originali
│       ├── sezioni/
│       └── categorie/
├── tools/
│   ├── draw-icons.py       la prima versione delle icone delle categorie, disegnata a codice
│   ├── trace-icons.py      ricalca i disegni (sezioni e categorie) in SVG (serve Python 3.13 e vtracer)
│   ├── flatten-icons.py    toglie le maschere dagli SVG delle categorie (per iPhone)
│   └── render-video.mjs    registra il video per i social
├── docs/
│   ├── GUIDA.md            guida rapida per chi prova l'app
│   ├── SVILUPPO.md         questo file
│   ├── screenshots/        le immagini del README
│   ├── bozzetti/           i disegni originali delle schermate
│   └── social/             icona, post e video per i social
├── DESIGN.md               le regole di stile: colori, testo, forme, componenti, variabili
├── LICENSE                 licenza MIT del codice
├── ASSETS-LICENSE.md       diritti su marchio, logo e grafiche
└── THIRD_PARTY_NOTICES.md  librerie, font e foto di terze parti
```

Librerie caricate da CDN: [Phosphor Icons](https://phosphoricons.com/), [MapLibre](https://maplibre.org/) con i dati di [OpenFreeMap](https://openfreemap.org/) e [world-atlas](https://github.com/topojson/world-atlas) per il globo, [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) per il QR degli inviti, font [Outfit](https://fonts.google.com/specimen/Outfit). Le foto segnaposto arrivano da [Picsum](https://picsum.photos/).


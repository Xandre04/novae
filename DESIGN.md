# NOVAE · Design System

Le regole visive di NOVAE, ricavate dall'app com'è oggi (`styles.css` e il codice in `js/`).
Chi aggiunge una schermata o un componente parte da qui. Se una regola non basta, si cambia questo file, poi il codice.

---

## 1. Atmosfera

NOVAE è **una galleria al buio**. Lo sfondo è un nero caldo che sparisce, le linee sono sottili e grigie, e il colore vero viene **solo dalle opere**. L'interfaccia non deve mai competere con le opere.

Sopra il nero c'è un cielo: piccole stelle a quattro punte che brillano piano, e nella Galleria prendono il colore della categoria aperta.

L'unico accento è **la stella cremisi a quattro punte**, il logo. Il rosso NOVAE è riservato a cose che contano: l'azione principale, la scelta attiva, il voto, il mi piace dato. Mai rosso per decorare.

Il carattere è quello di un **taccuino d'artista tenuto in ordine**: le icone delle sezioni e delle categorie nascono da disegni fatti a mano e ricalcati, la firma è disegnata col dito, mentre testi e pulsanti sono puliti, geometrici, maiuscoli quando fanno da etichetta.

**In sintesi**
- Nero caldo (`#141414`), mai nero puro come sfondo di pagina.
- Un solo accento: rosso cremisi (`#b3122f` / `#d61c40`), con la stella NOVAE.
- Linee sottili grigie (1–1,5 px) al posto di ombre e riempimenti.
- Le opere sono l'unica fonte di colore, insieme ai colori delle categorie.
- Pill per i pulsanti, cerchi per le icone, cornici leggermente arrotondate per i contenuti.
- Vetro scuro (sfocatura + trasparenza) per tutto ciò che sta sopra una foto.
- Etichette maiuscole con spaziatura larga, testo normale in minuscolo.

---

## 2. Colori

Tutti i colori base sono variabili in `:root` (`styles.css`). Nel codice si usa la variabile, mai il valore.

### Superfici
| Variabile | Valore | Uso |
|---|---|---|
| `--bg` | `#141414` | Sfondo di pagina |
| `--bg-2` | `#0F0F0F` | Superfici sotto il livello della pagina: pannelli, campi, foto in caricamento |
| `--bg-3` | `#262627` | Superfici sollevate, riflesso del caricamento |
| — | `#000` | Solo dietro le opere (schede, Scorri, scheda opera) |

### Testo
| Variabile | Valore | Uso |
|---|---|---|
| `--ink` | `#eeede9` | Testo principale (un bianco caldo, mai `#fff` per il testo normale) |
| `--ink-2` | `#b4b2ad` | Testo secondario, descrizioni, pulsanti non attivi |
| `--ink-3` | `#85837e` | Dettagli: date, unità, segnaposto, didascalie |
| — | `#fff` | Solo sopra il rosso o sopra le foto |

### Linee
| Variabile | Valore | Uso |
|---|---|---|
| `--line` | `#4e4d4b` | Bordi di riposo: cerchi, campi, separatori |
| `--line-hi` | `#8c8a86` | Bordi in evidenza: hover, pill di etichetta |

### Accento
| Variabile | Valore | Uso |
|---|---|---|
| `--accent` | `#b3122f` | Pulsante principale, scelta attiva, interruttore acceso |
| `--accent-hi` | `#d61c40` | Hover, stelle del voto, cuore pieno, focus, badge Novae |
| `--star-off` | `#2c2c2e` | Stelle vuote del voto |

### Vetro (sopra le foto)
- Pill di vetro: sfondo `rgba(0,0,0,.38–.45)`, bordo `1px rgba(255,255,255,.3)`, `backdrop-filter: blur(6px)`.
- Pulsanti non selezionati: sfondo `rgba(255,255,255,.08)`, bordo `rgba(255,255,255,.18)`, `blur(8px)`; al passaggio `.13`.
- Pannelli fluttuanti (dock): `rgba(15,15,15,.94)`, bordo `#3a3937`, `blur(14px)`.

### Tipi di profilo
Ogni profilo ha una stella del suo colore, la stessa forma del logo:

| Tipo | Stella | Testo |
|---|---|---|
| Artista | rosso `--accent-hi` | `--accent-hi` |
| Critico | oro, sfumato `#f7e3a3 → #d4a24c → #a8772a` | `#e2b965` |
| Utente | argento, sfumato `#ffffff → #c4c8ce → #858b94` | `#c9ccd1` |

### Colori delle categorie
Quando una categoria è aperta (nel profilo o in Galleria) il suo colore va anche su titoli delle sezioni, scelta attiva e anello della foto profilo (`--cc`).

Le 21 categorie hanno un colore ciascuna (`CAT_COLORS` in `js/feed.js`). Si usano per l'icona della categoria, la pill della categoria e le stelle del cielo quando la categoria è aperta. Nient'altro.

| Categoria | Colore | Categoria | Colore |
|---|---|---|---|
| Pittura e illustrazione | `#dd7a3f` | Teatro e performance | `#833d69` |
| Musica | `#7656b6` | Danza | `#d87dac` |
| Letteratura | `#427a53` | Street art | `#d74f3a` |
| Cinema e video | `#5f86cf` | Artigianato | `#856545` |
| Fotografia | `#399ab4` | Installazione e arti ambientali | `#84a258` |
| Design | `#c69f31` | Arti digitali e tecnologiche | `#4b7cd4` |
| Architettura | `#6a747f` | Videogiochi e arti interattive | `#1ca198` |
| Moda | `#d36095` | Arti culinarie | `#c27e36` |
| Scultura | `#ab8666` | Body art | `#9e4d5a` |
| Fumetto | `#e5bb47` | Arte memetica | `#8fc12f` |
| Animazione | `#b773d3` | | |

Pill della categoria: testo `color-mix(colore 60%, #fff)`, bordo al 70%, sfondo al 14%.

### Colore dell'opera
La scheda opera e la Mostra prendono come sfondo il colore principale dell'opera (`--tint`, estratto dall'immagine), come fa Spotify con le copertine. È l'unico caso in cui lo sfondo non è nero.

---

## 3. Tipografia

### Carattere
**Outfit** (Google Fonts, pesi 300–600), per tutto: `--sans` e `--hand` puntano allo stesso carattere.
La firma di un artista che non l'ha disegnata usa **Mrs Saint Delafield**, solo in quel punto.

### Scala (variabili)
Testo d'interfaccia a misure fisse, così le etichette restano stabili; titoli **fluidi** con [Utopia](https://utopia.fyi/): crescono dolcemente da una colonna di 320 px a una di 560 px (la larghezza massima di NOVAE).

| Variabile | Misura | Uso |
|---|---|---|
| `--fs-2xs` | 10 px | Tag minuscoli |
| `--fs-xs` | 11 px | Etichette delle pill, numeri sulle foto |
| `--fs-sm` | 12 px | Etichette maiuscole, date |
| `--fs-md` | 13 px | Testo secondario |
| `--fs-base` | 14 px | Testo normale |
| `--fs-lg` | 15 px | Testo da leggere |
| `--fs-xl` | 16 px | Campi di testo, testo grande |
| `--fs-h4` | 18 → 20 px | Titoli piccoli (pagina, QR, saldo) |
| `--fs-h3` | 20 → 22 px | Titoli di sezione e di pannello |
| `--fs-h2` | 22 → 26 px | Titoli grandi |
| `--fs-h1` | 26 → 30 px | Titoli di schermata (Messaggi, Impostazioni) |
| `--fs-display` | 30 → 34 px | Riservato |

Le **icone** non usano questa scala: la loro misura resta in px, perché è una misura di disegno, non di testo.

### Pesi
| Peso | Uso |
|---|---|
| 400 | Testo normale |
| 500 | Nomi, numeri, testo dei pulsanti rossi |
| 600 | Titoli, etichette, pulsanti (il più usato: `--hand-w`) |
| 700 | Numeri piccoli nelle pill (voto, prezzo), etichette dei tipi |

### Scala
| Ruolo | Misura | Stile |
|---|---|---|
| Nome utente sul profilo | 22–46 px (si adatta alla lunghezza) | 600, una riga sola |
| Titolo di sezione (Biografia, Mercato…) | 21–24 px | 600, minuscolo con maiuscola iniziale |
| Titolo di pannello | 15–22 px | 600–700, MAIUSCOLO, spaziatura `.08–.12em` |
| Testo normale | 14–15 px | 400, interlinea 1,5–1,6 |
| Testo secondario | 13 px | 400, `--ink-2` o `--ink-3` |
| Etichetta (pill, schede, campi) | 11–12 px | 600, MAIUSCOLO, spaziatura `.08–.14em` |
| Numeri dentro le pill | 10–11 px | 700 |

Nei campi di testo la misura è sempre **16 px**: sotto, iPhone ingrandisce la pagina.

### Regole
- Le **etichette** (pulsanti a pill, schede, nomi delle categorie, titoli dei pannelli) sono MAIUSCOLE con spaziatura larga. Il **testo da leggere** no.
- I numeri brevi si scrivono come su X: `842`, `4,2K`, `1,3M` (funzione `short()`). Per intero solo nella pagina del post.
- Un titolo lungo va su una riga sola: se non ci sta, **scorre piano** per mostrare il resto e torna indietro (al posto dei puntini, che restano solo con "riduci movimento"). I nomi utente non vanno mai a capo a metà parola.

---

## 4. Forme

| Elemento | Forma |
|---|---|
| Pulsanti, pill, campi a una riga, dock | Pill: `border-radius: 999px` |
| Pulsanti con sola icona, avatar, stelle Novae | Cerchio: `50%` |
| Schede delle opere | `10px` |
| Campi di testo, riquadri | `12px` |
| Cornici e card grandi (Biografia, livelli d'abbonamento) | `14–16px` (`--wobble` = 14 px) |
| Pannelli dal basso | `22px` solo in alto |
| Foto dentro una scheda | segue la scheda (`9px` in alto) |

| Variabile | Valore | Uso |
|---|---|---|
| `--r-xs` | 4 px | Maniglie, sottolineature, barrette |
| `--r-sm` | 10 px | Schede delle opere, cornici piccole |
| `--r-md` | 14 px | Campi, card, Biografia (`--wobble`) |
| `--r-lg` | 22 px | Pannelli dal basso |
| `--r-pill` | 999 px | Pulsanti e pill |
| — | 50% | Cerchi |

Una foto dentro una cornice usa la stessa variabile meno 1 px (`calc(var(--r-sm) - 1px)`), così combacia col bordo.

**Linee**: `--stroke` = 1,5 px per i bordi d'interfaccia, 1 px per le schede delle opere e le card grandi.
**Linee grigie**: `--line` (riposo), `--line-hi` (evidenza), `--line-lo` (`#3a3937`, cose che galleggiano: dock, stella), `--line-faint` (`#2c2b29`, separatori silenziosi, interruttore spento), `--line-ink` (l'inchiostro al 55%, cornici della Biografia).

**Vetro**: `--glass` (`rgba(0,0,0,.42)`) + `--glass-edge` + `--glass-blur` per le pill sopra le foto; `--glass-btn` + `--glass-btn-edge` per i pulsanti non selezionati.

**Ombre** (da [Open Props](https://open-props.style/), con il colore del tema scuro): `--shadow-2` per piccoli rilievi, `--shadow-4` per ciò che galleggia (il dock). Quasi mai. Solo sotto ciò che galleggia (dock: `0 10px 28px rgba(0,0,0,.45)`) e come alone del testo sopra le foto.

---

## 5. Componenti

### Pulsante principale (`.btn-accent`)
Pill rossa piena `--accent`, testo `#fff` 500, padding `12px 24px` (nel profilo `7px 13px`, 13 px). Hover `--accent-hi`. Pressione `scale(.97)`.
**Uno per schermata**: Segui, Pubblica, Abbonati, Entra.

### Pulsante secondario (`.btn-ghost`)
Pill in **vetro grigio**: sfondo `rgba(255,255,255,.08)`, bordo `rgba(255,255,255,.18)`, sfocatura. Hover `.13`. Pressione `scale(.97)`.
Per Segui già, Modifica, Mostra tutto, Tutte le opere, •••.
Abbonamento usa un vetro appena più chiaro (`.16`), perché pesa più di un pulsante qualsiasi ma meno di Segui.

### Scelte a parole (ordinamenti, Sfoglia / Scorri)
Popolari | Più votati | Più graditi: **parole, non pulsanti**, separate da una barra. La scelta attiva è sottolineata, nel colore della categoria aperta (rossa se non ce n'è una). Sfoglia / Scorri: parole maiuscole, quella attiva bianca e sottolineata.

**Segui**: pill con contorno e scritta rossi sul grigio della pill delle stelle; **Segui già**: stesso contorno e scritta, con lo sfondo rosso tenue (come la pill di una categoria, ma rossa). Uguale in profilo, Feed, Swipe e Biografia. Gli altri pulsanti seguiranno lo stesso stile.

**Tutti i pulsanti sono pill.** Solo le scelte tra viste o ordinamenti sono parole.

### Chip di categoria (Galleria)
Tipi e stili di una categoria (es. Tatuaggio → Tradizionale, Minimalista…; in Cinema e video: Film / Serie → generi): pill, bordo e testo nel colore della categoria, **pieni** quando scelti. A sinistra di ogni fila il cerchio con la X (deseleziona).
In una riga di scelte solo quella attiva è raggiungibile col tasto Tab; le frecce spostano e scelgono.

### Pill di etichetta (non cliccabili, o solo informative)
- **Voto** (`.rate-pill`, `.pc-rate`): stella rossa + numero, sul vetro scuro.
- **Prezzo** (`.pc-price`): numero + moneta, sul vetro scuro.
- **Tipo di profilo** (`.type-pill`): stella del tipo + ARTISTA / CRITICO / UTENTE, maiuscolo 12 px, del colore del tipo.
- **Categoria** (`.cat-tag`): icona disegnata + nome, nel colore della categoria.

### Opera in una fila (`.wcard`, `.wrow`)
- Ogni opera ha **la sua forma**: altezza fissa (38% della colonna), larghezza che segue le proporzioni, **al massimo metà schermo**.
- File orizzontali da scorrere: classifiche fino a **9** opere con il numero (`1#`), Selezionati al massimo **4** senza numero, Mercato con **opere quadrate** e titolo + prezzo sotto.
- Il titolo sta sotto l'immagine, fuori dalla cornice; in Galleria sotto c'è anche l'artista.

### Scheda opera (`.pcard`, Collaborazioni)
- Immagine 5:6 con bordo 1 px `--ink` e angoli di 10 px.
- In alto a destra il voto, in una pill di vetro con una sola stella.
- In basso, sopra una sfumatura scura: visite (▷ vuoto) a sinistra, cuori a destra.
- Il titolo sta sotto l'immagine, su una riga, separato da una linea da 1 px.
- **Cuori**: bordo bianco; pieni e rossi se ti piace l'opera.

Le schede stanno in una griglia di 3 colonne, quasi attaccate (4 px), come su Instagram.

### Pannello dal basso (`.sheet`)
- Sale dal basso su `--bg-2`, con bordo `--line` e angoli di 22 px in alto e una maniglia grigia.
- Si chiude trascinando in giù, con Esc o col tasto indietro.
- All'apertura prende il focus e si chiama come il suo titolo `h3`. Il tasto Tab resta dentro.

### Dock
Capsula fissa in basso: cerca a sinistra, la stella NOVAE al centro (in un cerchio che sporge), il menu a destra. Vetro scuro, larghezza 292 px. Sparisce solo nell'invito e nel menu principale.

### Icone
- **Azioni** (mi piace, visualizzazioni, commenti, ripubblica, inoltra, salva, segnala, non mi interessa, blocca, notifiche, chiudi): i disegni a mano in `assets/svg/pulsanti/` (`.bi .bi-<nome>`, da `tools/trace-buttons.py`). **Sempre bianche**; il mi piace dato è rosso e pieno, la ripubblicazione verde.
- **Il resto dell'interfaccia**: [Phosphor](https://phosphoricons.com/), peso **light**.
- **Sezioni e categorie**: i disegni a mano ricalcati in SVG (`assets/svg/`, `assets/categorie/`), sempre dentro il loro cerchio.
- **Stella**: `assets/svg/stella.svg`, usata come maschera (`.nstar`) così prende qualsiasi colore.

### Avatar
- Foto in un cerchio con bordo grigio sottile.
- **Novae** (stella nascente): stellina rossa in un cerchietto, in alto a destra della foto, ovunque compaia l'avatar.

### Messaggi
- **Fumetti** (`.bubble`): solo contorno da 2,5 px, mai pieni. Grigio `--line-hi` a sinistra per gli altri, `--accent` a destra per te; raggio 21 px, quindi pill su una riga. La foto sta accanto al primo messaggio di ogni gruppo.
- **Da leggere** (`.count`): stesso stile di "Segui già" (contorno, numero e sfondo tenue rossi).
- **Barra della chat**: icone con il loro cerchio (`.ci`), rosse solo quelle che inviano (vocale, invio). Nelle chat il dock sparisce.
- **Dissolvenza**: i messaggi svaniscono nei primi 72 px sotto il nome.
- **Gruppi, community, attività**: disegni a due colori (`group.svg`, `community.svg`, `activity.svg`), non maschere.

### Stati vuoti (`.empty`)
Stella grigia trasparente, titolo 20 px, una frase che dice cosa fare. Mai "Nessun risultato" da solo.

### Toast
Pill chiara (`--ink`) con testo scuro, in basso sopra il dock, per 2 secondi. Una frase breve al passato: "Salvata nel tuo profilo".

---

## 6. Spazi e impaginazione

- **Colonna**: `--col` = fino a 560 px, centrata. Sul desktop l'app resta una colonna da telefono (Scorri: 9:16; scheda opera: 640 px; pagine larghe: 1120 px).
- **Margine laterale**: 16 px per tutto il contenuto. La griglia delle opere si allarga fino a 4 px dai bordi.
- **Ritmo verticale**: la scala `--sp-1` … `--sp-7` = 4 · 8 · 12 · 16 · 24 · 32 · 48 px. Le misure fuori scala restano solo dove servono al disegno (es. il profilo che deve stare in una schermata). Tra una sezione e l'altra del profilo 18–24 px.
- **Bordo superiore**: il contenuto lascia `--safe-top` (la tacca dell'iPhone); i comandi fissi stanno a `--ui-top`.
- **Bordo inferiore**: il contenuto lascia `--dock-h` per non finire sotto il dock.
- **Profilo**: su un telefono normale (390×844) si vede dal banner a "Selezionati dall'artista" senza scorrere.
- **Separatori**: il meno possibile. Nel profilo l'unica linea è quella sotto il banner; il resto si separa con lo spazio.

---

## 7. Movimento

| Variabile | Curva | Uso |
|---|---|---|
| `--ease-out` | `cubic-bezier(.23, 1, .32, 1)` | Entrate, pressioni, comparse |
| `--ease-in-out` | `cubic-bezier(.77, 0, .175, 1)` | Cose che si spostano sullo schermo |
| `--ease-drawer` | `cubic-bezier(.32, .72, 0, 1)` | Pannelli dal basso |
| `--ease` | `cubic-bezier(.16, 1, .3, 1)` | Uso generico |

- **Durate**: pressione 150–160 ms; hover e colori 150–200 ms; comparse 200–300 ms; pannelli 420 ms all'apertura, 260 ms alla chiusura.
- **Pressione**: tutto ciò che si tocca si rimpicciolisce appena (`scale(.97)`, cerchi `.92`).
- **Swipe** (Sfoglia ↔ Scorri, ordinamenti del profilo): segue il dito 1:1, si anima solo `transform`, uno scatto veloce basta per cambiare.
- **Mai** animare da `scale(0)`, mai `ease-in` per l'interfaccia, mai animare le azioni ripetute cento volte al giorno.
- Con **"riduci movimento"** attivo le animazioni si fermano (blocchi `prefers-reduced-motion` in `styles.css`).

---

## 8. Accessibilità

- Contrasto: `--ink` e `--ink-2` su `--bg` sono leggibili; `--ink-3` solo per dettagli non essenziali.
- Focus visibile: anello `2px --accent-hi` (`:focus-visible`).
- Aree da toccare: almeno 40–44 px (pulsanti a icona 44 px, azioni del feed 40 px).
- Ogni pulsante con sola icona ha un `aria-label`; immagini decorative `alt=""`.
- Schede e scelte seguono gli schemi WAI-ARIA (tablist, radiogroup) come Ariakit: frecce, Home e Fine.
- Tutta l'interfaccia è tradotta in inglese (`i18n.js`), ma i contenuti scritti dalle persone no.

---

## 9. Voce e testi

- Italiano semplice, frasi brevi, tu. Si dice cosa succede, non come funziona il codice.
- Pulsanti con un verbo: Segui, Pubblica, Abbonati, Salva. Stati al participio: Segui già, Abbonato, Salvata.
- Gli stati vuoti dicono cosa fare: "Tocca ••• su una tua opera e scegli Metti tra i selezionati".
- Numeri con la virgola italiana (`4,2K`, `3,8`) e date `gg/mm/aa`.

---

## 10. Cosa fare e cosa no

### Sì
- Usare le variabili di `:root` per colori, linee, curve.
- Lasciare che il colore venga dalle opere e dalle categorie.
- Mettere vetro scuro sotto qualsiasi testo che stia sopra una foto.
- Un solo pulsante rosso per schermata.
- Provare ogni schermata a 390 × 844 (iPhone) e a 320 px di larghezza.

### No
- Niente nuovi colori d'accento (blu, verde…). Unica eccezione già presente: il verde della ripubblicazione attiva (`#3ecf8e`).
- Niente ombre grandi, sfumature decorative, bordi spessi.
- Niente testo bianco puro `#fff` sul nero (si usa `--ink`).
- Niente icone piene a riposo.
- Niente separatori dove basta lo spazio.
- Niente scritte sopra le foto senza vetro o alone.

---

## 11. Stato delle variabili

Sistemato con questo file (dicembre 2026):
- Grigi scritti a mano ricondotti a variabili: `#4a4845`, `#5a5957`, `#55534f` → `--line`; `#3a3937` → `--line-lo`; `#2a2927`, `#2e2d2b` → `--line-faint`; i grigi dei segnaposto → `--ink-3`.
- Misure del testo: da oltre 20 a 12 variabili (176 regole), titoli fluidi con Utopia.
- Arrotondamenti: da 15 valori a 5 variabili (72 regole). Cambiano di poco campi (12 → 14 px) e card piccole (8 → 10 px).
- Spazi: 248 margini, padding e distanze portati sulla scala `--sp-*`.
- Vetro e ombra del dock in variabili.

Ancora da fare:
- Alcuni colori restano scritti a mano perché sono di un solo componente: il globo, il cielo, la targhetta della Mostra (carta `#f2efe8`), il verde della ripubblicazione.
- Spazi fuori scala (es. 6, 10, 14, 18, 20 px) restano dove sono: vanno portati sulla scala uno per uno, guardando la schermata.

Quando si cambia una variabile, si aggiorna anche questo file.

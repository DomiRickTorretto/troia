# TROIA

Rituali quotidiani, umore, diario, sfide e piccole cose per prenderti il tuo momento.
PWA offline in italiano: nessun account, nessun abbonamento, i dati restano sul telefono.

## Come si usa

Apri il link (GitHub Pages), poi:

- **iPhone** (Safari): Condividi → "Aggiungi a Home"
- **Android** (Chrome): menu ⋮ → "Installa app"

Da lì si apre come un'app vera, anche senza internet.

## Cosa contiene

- **Oggi** — rituali mattina/pomeriggio/sera (aggiungi, modifica, elimina), acqua, umore due volte al giorno, gratitudine, affermazione con modalità specchio
- **Diario** — spunti diversi ogni giorno e pagina libera
- **Sfide** — quattro sfide pronte più le tue, con giorni che si sbloccano uno alla volta
- **Ricordi** e **Visione** — momenti con foto e bacheca dei desideri con passi spuntabili
- **Io** — XP e livelli, traguardi, riepilogo settimanale con cartolina condivisibile, reset mensile, quattro temi, suoni, notifiche, backup

## Sviluppo

File statici, nessun build step:

```
index.html   style.css   app.js   manifest.webmanifest   sw.js   icons/
```

In locale: `python -m http.server 8765` nella cartella e apri `http://127.0.0.1:8765`.

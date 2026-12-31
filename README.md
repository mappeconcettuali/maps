# Mappe concettuali

App per costruire mappe concettuali con brani di testo, note e post-it, con lettore EPUB accanto alla mappa. Si apre su https://mappeconcettuali.github.io/maps/ e si può aggiungere alla schermata Home.

- `index.html`: l'app. `cloud.js`: accesso e salvataggio su Firebase. `config.js`: identificativo del progetto Firebase.
- `sw.js`: funzionamento senza rete. `firestore.rules`: modello delle regole del database.
- Le mappe e i libri non stanno in questo progetto. Non caricare qui file JSON delle mappe né EPUB: sarebbero pubblici.

Librerie incluse in `vendor` e `font`: Firebase JS SDK (Apache 2.0), jsPDF (MIT), pdf.js (Apache 2.0), Literata, Instrument Sans e Liberation Serif (SIL OFL).

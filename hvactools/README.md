# HVAC Tools

Webapp installabile (PWA) con calcoli e conversioni per tecnici di caldaie, idraulica e condizionatori.
Funziona offline dopo la prima visita. Nessuna dipendenza esterna.

- `index.html` – home con ricerca e sezioni
- `caldaie.html` – portata gas, consumo, tenuta, analisi di combustione
- `idraulica.html` – potenza/ΔT, sanitario, vaso di espansione, velocità, durezza, addolcitore
- `condizionatori.html` – SH/SC, tabella P-T, carica, F-gas, carico frigorifero, aria, elettrico, COP
- `conversioni.html` – conversioni di unità e tubi frigoriferi
- `sw.js` – service worker: incrementare `VERSION` quando si modificano i file
- `assets/js/refrigerants.js` – pressioni di saturazione generate con CoolProp

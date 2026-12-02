# Robot e Magazzini

Gioco di orientamento dell'indirizzo **SIA (Sistemi Informativi Aziendali)** dell'IIS Ciuffelli-Einaudi di Todi.

Un fulmine ha fritto la memoria del robot del magazzino di Todi Logistics: i ragazzi entrano nel suo computer e lo riprogrammano a blocchi (Avanti, Gira, Raccogli, Consegna, Ripeti) per consegnare 3 ordini. Ogni pacco consegnato è un guadagno, ogni passo, blocco o urto è un costo: vince chi chiude con l'utile più alto.

- `index.html`: il gioco (la classifica si apre con `index.html#classifica`)
- `config.js`: l'indirizzo dell'App web che salva i risultati
- `google-apps-script/Codice.gs`: lo script da mettere nel foglio Google

## Pubblicare il gioco con GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, cartella `/ (root)` → Save.
Dopo un minuto il gioco è su `https://profostili.github.io/robot-e-magazzini/`.

## Collegare la classifica a un foglio Google

1. Crea un foglio Google vuoto (ad esempio "Classifica Robot e Magazzini").
2. Nel foglio: **Estensioni → Apps Script**. Cancella il codice che c'è e incolla il contenuto di `google-apps-script/Codice.gs`. Salva.
3. **Esegui il deployment → Nuovo deployment** → icona dell'ingranaggio → **App web**.
   - Esegui come: **Me**
   - Chi ha accesso: **Chiunque**
4. **Esegui il deployment**, autorizza l'accesso con il tuo account e copia l'**URL dell'app web** (finisce con `/exec`).
5. Incolla l'URL in `config.js`, tra le virgolette di `window.CLASSIFICA_URL`, e salva il file su GitHub.

Il foglio "Classifica" si crea da solo al primo risultato. Per azzerare la classifica tra un gruppo e l'altro basta cancellare le righe (tenendo l'intestazione); per correggere un nome lo si modifica nel foglio.

Se in futuro modifichi lo script, usa **Gestisci deployment → Modifica → Nuova versione**, così l'URL resta lo stesso.

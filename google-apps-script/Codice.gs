/**
 * Classifica di "Robot e Magazzini" su un foglio Google.
 * Incolla questo codice in Estensioni > Apps Script del foglio,
 * poi pubblicalo come App web (Esegui come: Me, Chi ha accesso: Chiunque).
 *
 * La password della console docente NON sta qui (il codice è pubblico su GitHub):
 * in Apps Script vai su Impostazioni progetto > Proprietà script
 * e aggiungi la proprietà PASSWORD con il valore che vuoi.
 */
const NOME_FOGLIO = 'Classifica';
const NOME_ARCHIVIO = 'Archivio';
const INTESTAZIONE = ['Data e ora', 'Nome', 'Guadagno (€)', 'Tempo (secondi)', 'Urti', 'Blocchi', 'Azioni', 'Suggerimenti', 'Livelli', 'Esecuzioni'];

function foglio_(nome, intestazione) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.setFrozenRows(1); }
  const r = sh.getRange(1, 1, 1, intestazione.length);
  if (r.getValues()[0].join('|') !== intestazione.join('|')) r.setValues([intestazione]).setFontWeight('bold');
  return sh;
}
const classifica_ = () => foglio_(NOME_FOGLIO, INTESTAZIONE);
const testo_ = (v, max) => { let t = String(v || '').trim().slice(0, max); if (/^[=+\-@]/.test(t)) t = "'" + t; return t; };
const numero_ = (v, min, max) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));

function passwordOk_(p) {
  const giusta = PropertiesService.getScriptProperties().getProperty('PASSWORD');
  if (!giusta || String(p || '') !== giusta) { Utilities.sleep(1500); return false; }
  return true;
}

// Il gioco manda qui i risultati; la console docente manda qui le richieste.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = JSON.parse(e.postData.contents);

    if (d.azione === 'verifica') return risposta_({ ok: passwordOk_(d.password) });

    if (d.azione === 'azzera') {
      if (!passwordOk_(d.password)) return risposta_({ ok: false, errore: 'password' });
      const sh = classifica_();
      const n = sh.getLastRow() - 1;
      if (n > 0) {
        const dati = sh.getRange(2, 1, n, INTESTAZIONE.length).getValues();
        const gruppo = testo_(d.gruppo, 40) || 'Senza nome';
        const ar = foglio_(NOME_ARCHIVIO, ['Gruppo'].concat(INTESTAZIONE));
        ar.getRange(ar.getLastRow() + 1, 1, n, INTESTAZIONE.length + 1).setValues(dati.map(r => [gruppo].concat(r)));
        sh.getRange(2, 1, n, sh.getMaxColumns()).clearContent();
      }
      return risposta_({ ok: true, archiviati: Math.max(0, n) });
    }

    const nome = testo_(d.nome, 18);
    if (!nome) return risposta_({ ok: false });
    classifica_().appendRow([new Date(), nome,
      numero_(d.punti, -2000, 2000), numero_(d.tempo, 0, 7200), numero_(d.urti, 0, 999),
      numero_(d.blocchi, 0, 999), numero_(d.azioni, 0, 9999), numero_(d.aiuti, 0, 99),
      numero_(d.livelli, 0, 6), numero_(d.esec, 0, 999)]);
    return risposta_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// La pagina della classifica legge da qui.
function doGet() {
  const sh = classifica_();
  const n = sh.getLastRow() - 1;
  const righe = n > 0 ? sh.getRange(2, 1, n, INTESTAZIONE.length).getValues() : [];
  const risultati = righe
    .filter(r => String(r[1]).trim() !== '')
    .map(r => ({ nome: String(r[1]).replace(/^'/, ''), punti: +r[2] || 0, tempo: +r[3] || 0, urti: +r[4] || 0,
                 blocchi: +r[5] || 0, azioni: +r[6] || 0, aiuti: +r[7] || 0, livelli: +r[8] || 0, esec: +r[9] || 0 }))
    .sort((a, b) => b.punti - a.punti || a.tempo - b.tempo);
  return risposta_({ risultati: risultati });
}

function risposta_(oggetto) {
  return ContentService.createTextOutput(JSON.stringify(oggetto)).setMimeType(ContentService.MimeType.JSON);
}

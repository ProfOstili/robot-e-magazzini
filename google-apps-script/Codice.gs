/**
 * Classifica di "Robot e Magazzini" su un foglio Google.
 * Incolla questo codice in Estensioni > Apps Script del foglio,
 * poi pubblicalo come App web (Esegui come: Me, Chi ha accesso: Chiunque).
 */
const NOME_FOGLIO = 'Classifica';

function foglio_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(NOME_FOGLIO);
  if (!sh) {
    sh = ss.insertSheet(NOME_FOGLIO);
    sh.appendRow(['Data e ora', 'Nome', 'Guadagno (€)', 'Tempo (secondi)', 'Urti']);
    sh.setFrozenRows(1);
    sh.getRange('A1:E1').setFontWeight('bold');
  }
  return sh;
}

// Il gioco manda qui il risultato di ogni ragazzo.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    let nome = String(d.nome || '').trim().slice(0, 18);
    if (!nome) return risposta_({ ok: false });
    if (/^[=+\-@]/.test(nome)) nome = "'" + nome; // niente formule nel foglio
    const limita = (v, min, max) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
    foglio_().appendRow([new Date(), nome, limita(d.punti, -500, 500), limita(d.tempo, 0, 7200), limita(d.urti, 0, 999)]);
    return risposta_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// La pagina della classifica legge da qui.
function doGet() {
  const righe = foglio_().getDataRange().getValues().slice(1);
  const risultati = righe
    .filter(r => String(r[1]).trim() !== '')
    .map(r => ({ nome: String(r[1]).replace(/^'/, ''), punti: Number(r[2]) || 0, tempo: Number(r[3]) || 0 }))
    .sort((a, b) => b.punti - a.punti || a.tempo - b.tempo);
  return risposta_({ risultati: risultati });
}

function risposta_(oggetto) {
  return ContentService.createTextOutput(JSON.stringify(oggetto)).setMimeType(ContentService.MimeType.JSON);
}

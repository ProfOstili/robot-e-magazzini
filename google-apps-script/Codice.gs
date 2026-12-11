/**
 * Classifica di "Robot e Magazzini" su un foglio Google.
 * Incolla questo codice in Estensioni > Apps Script del foglio,
 * poi pubblicalo come App web (Esegui come: Me, Chi ha accesso: Chiunque).
 *
 * Ogni giocatore ha un ID: a ogni livello superato la sua riga viene aggiornata,
 * così la classifica si muove mentre i ragazzi giocano.
 *
 * La console docente (index.html#console) può archiviare e azzerare la classifica:
 * i risultati non vengono cancellati ma spostati nel foglio "Archivio".
 * Può anche bloccare e riaprire il gioco per tutti i PC.
 *
 * AZZERAMENTO NOTTURNO: dall'editor di Apps Script esegui UNA VOLTA la funzione
 * installaAzzeramentoNotturno (menu in alto, poi "Esegui"). Da quel momento ogni notte,
 * tra mezzanotte e l'una, la classifica viene archiviata e azzerata da sola.
 */
const NOME_FOGLIO = 'Classifica';
const NOME_ARCHIVIO = 'Archivio';
const INTESTAZIONE = ['Data e ora', 'Nome', 'Guadagno (€)', 'Tempo (secondi)', 'Urti', 'Blocchi', 'Azioni', 'Suggerimenti', 'Livelli', 'Esecuzioni', 'ID'];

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

// Il gioco manda qui i risultati; la console docente manda qui le richieste.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();

    if (d.azione === 'blocca') { props.setProperty('BLOCCATO', '1'); return risposta_({ ok: true }); }
    if (d.azione === 'sblocca') { props.deleteProperty('BLOCCATO'); return risposta_({ ok: true }); }

    if (d.azione === 'azzera') {
      const n = archiviaEAzzera_(testo_(d.gruppo, 40) || 'Senza nome');
      return risposta_({ ok: true, archiviati: n });
    }

    const nome = testo_(d.nome, 18);
    if (!nome) return risposta_({ ok: false });
    const id = String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 20);
    const riga = [new Date(), nome,
      numero_(d.punti, -2000, 2000), numero_(d.tempo, 0, 7200), numero_(d.urti, 0, 999),
      numero_(d.blocchi, 0, 999), numero_(d.azioni, 0, 9999), numero_(d.aiuti, 0, 99),
      numero_(d.livelli, 0, 6), numero_(d.esec, 0, 999), id];
    const sh = classifica_();
    const n = sh.getLastRow() - 1;
    if (id && n > 0) {
      const ids = sh.getRange(2, INTESTAZIONE.length, n, 1).getValues();
      const k = ids.findIndex(r => String(r[0]) === id);
      if (k >= 0) {
        sh.getRange(k + 2, 1, 1, riga.length).setValues([riga]);
        return risposta_({ ok: true });
      }
    }
    sh.getRange(sh.getLastRow() + 1, 1, 1, riga.length).setValues([riga]);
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
                 blocchi: +r[5] || 0, azioni: +r[6] || 0, aiuti: +r[7] || 0, livelli: +r[8] || 0, esec: +r[9] || 0, id: String(r[10] || '') }))
    .sort((a, b) => b.punti - a.punti || a.tempo - b.tempo);
  const bloccato = PropertiesService.getScriptProperties().getProperty('BLOCCATO') === '1';
  return risposta_({ risultati: risultati, bloccato: bloccato });
}

// Sposta tutti i risultati nel foglio Archivio, svuota la classifica e riapre il gioco.
function archiviaEAzzera_(gruppo) {
  const sh = classifica_();
  const n = Math.max(0, sh.getLastRow() - 1);
  if (n > 0) {
    const dati = sh.getRange(2, 1, n, INTESTAZIONE.length).getValues();
    const ar = foglio_(NOME_ARCHIVIO, ['Gruppo'].concat(INTESTAZIONE));
    ar.getRange(ar.getLastRow() + 1, 1, n, INTESTAZIONE.length + 1).setValues(dati.map(r => [gruppo].concat(r)));
    sh.getRange(2, 1, n, sh.getMaxColumns()).clearContent();
  }
  PropertiesService.getScriptProperties().deleteProperty('BLOCCATO');
  return n;
}

// Eseguita ogni notte dal trigger: archivia la classifica del giorno appena finito.
function azzeramentoNotturno() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ieri = new Date(Date.now() - 2 * 60 * 60 * 1000); // il giorno appena concluso
    const data = Utilities.formatDate(ieri, Session.getScriptTimeZone(), 'dd/MM/yyyy');
    archiviaEAzzera_('Automatico ' + data);
  } finally {
    lock.releaseLock();
  }
}

// Da eseguire UNA VOLTA a mano: crea il trigger giornaliero di mezzanotte (senza doppioni).
function installaAzzeramentoNotturno() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'azzeramentoNotturno')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('azzeramentoNotturno').timeBased().everyDays(1).atHour(0).create();
}

function risposta_(oggetto) {
  return ContentService.createTextOutput(JSON.stringify(oggetto)).setMimeType(ContentService.MimeType.JSON);
}

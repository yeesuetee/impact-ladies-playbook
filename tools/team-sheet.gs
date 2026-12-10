/**
 * Impact Ladies tracker → Google Sheet
 *
 * Every time a point is logged, noted, undone or a game deleted, the playbook sends that
 * whole game here, and this script replaces that game's rows on the "Points" tab. So the
 * sheet is always a live copy, whoever is tracking. File → Download → CSV gives you a CSV.
 *
 * One-time setup (the sheet owner, about 5 minutes):
 *  1. Create a Google Sheet, e.g. "Impact Ladies points".
 *  2. Extensions → Apps Script. Delete what's there and paste this whole file. Save.
 *  3. Deploy → New deployment → type "Web app".
 *       Execute as: Me.   Who has access: Anyone.
 *     Deploy, allow the permissions, and copy the Web app URL (ends in /exec).
 *  4. In the playbook: Tracker → Team sheet → paste the link → Connect.
 *  5. Tap "Copy setup link for teammates" and send it to whoever tracks next.
 *
 * Coach view: Project Settings (gear icon) → Script properties → Add property
 *   COACH_PIN = the coach's PIN. The playbook checks it here, so it never sits in the page.
 *
 * Anyone with the link can read and write this sheet's points, so share it only with the team.
 * If you change this script later, use Deploy → Manage deployments → Edit → New version,
 * so the link stays the same.
 */
var SHEET_NAME = 'Points';
var HEAD = ['Game ID', 'Date', 'Opponent', 'Point', 'Side', 'Call', 'Result', 'Score',
            'Players', 'Note', 'Logged at', 'Logged by', 'Goal', 'Assist', 'Hockey assist'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var body = JSON.parse(e.postData.contents);
    var id = String(body.gameId || '');
    if (!id) return reply({ ok: false, error: 'no gameId' });
    var rows = Array.isArray(body.rows) ? body.rows : [];

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    // Write the header every time, so new columns appear when this script is updated.
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);

    // Remove this game's old rows, bottom up so row numbers stay valid.
    var last = sh.getLastRow();
    if (last > 1) {
      var ids = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = ids.length - 1; i >= 0; i--) {
        if (String(ids[i][0]) === id) sh.deleteRow(i + 2);
      }
    }

    if (rows.length) {
      var clean = rows.map(function (r) {
        var out = [];
        for (var c = 0; c < HEAD.length; c++) out.push(safe(r[c]));
        return out;
      });
      sh.getRange(sh.getLastRow() + 1, 1, clean.length, HEAD.length).setValues(clean);
    }
    return reply({ ok: true, rows: rows.length });
  } finally {
    lock.releaseLock();
  }
}

// Keep text as text: a note starting with "=" must not become a formula.
function safe(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return v;
  v = String(v).slice(0, 1000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// GET requests:
//   ?action=games       every game's rows, so every phone's Insights show the whole team.
//   ?action=coach&pin=  checks the coach PIN (Project Settings → Script properties → COACH_PIN).
//   (no action)         opening the link in a browser shows a "ready" message.
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'games') {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    var rows = [];
    if (sh && sh.getLastRow() > 1) {
      rows = sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getValues().map(function (r) {
        return r.map(function (v) { return v instanceof Date ? v.toISOString() : v; });
      });
    }
    return reply({ ok: true, rows: rows });
  }
  if (p.action === 'coach') {
    var pin = PropertiesService.getScriptProperties().getProperty('COACH_PIN');
    var ok = !!pin && String(p.pin || '') === pin;
    if (!ok) Utilities.sleep(1500); // slows down guessing
    return reply({ ok: true, coach: ok });
  }
  return reply({ ok: true, message: 'Impact Ladies team sheet is ready.' });
}

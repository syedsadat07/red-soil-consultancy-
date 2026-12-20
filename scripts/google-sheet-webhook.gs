/**
 * Receives new Red Soil leads from the website and adds them to the "Leads" tab.
 *
 * Setup: in the sheet, open Extensions > Apps Script, paste this file, then
 *   Project Settings > Script properties > add  SECRET = (a long random string)
 *   Deploy > New deployment > type Web app > Execute as: Me > Who has access: Anyone
 * Copy the Web app URL into SHEETS_WEBHOOK_URL and the same string into SHEETS_WEBHOOK_SECRET.
 * After changing this file, use Deploy > Manage deployments > edit > New version.
 */
var TAB = "Leads";
var COLUMNS = 14;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty("SECRET");
    if (!secret || body.secret !== secret) return reply({ ok: false, error: "unauthorised" });
    var row = body.row;
    if (!Array.isArray(row) || row.length !== COLUMNS) return reply({ ok: false, error: "bad row" });

    lock.waitLock(20000);
    var sheet = SpreadsheetApp.getActive().getSheetByName(TAB);
    if (!sheet) return reply({ ok: false, error: "no tab named " + TAB });

    // The same lead sent twice is added once (column A holds the reference).
    var last = sheet.getLastRow();
    if (last > 1) {
      var refs = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < refs.length; i++) if (refs[i][0] === row[0]) return reply({ ok: true, duplicate: true });
    }
    var target = Math.max(last, 1) + 1;
    var range = sheet.getRange(target, 1, 1, COLUMNS);
    range.setNumberFormat("@"); // keep mobile numbers, refs and dates exactly as sent
    range.setValues([row.map(String)]);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

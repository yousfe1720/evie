/**
 * Marks unsubscribed / deletion requests in the WAITLIST sheet:
 * every cell holding that email gets a red row and a strikethrough.
 *
 * Add this to the Apps Script of the waitlist sheet. Do NOT replace your existing script.
 * 1) Paste this whole file as a new script file.
 * 2) Make the first lines of your existing doPost(e) these (guard_ comes from apps-script-guard.gs):
 *
 *      var denied = guard_(e);
 *      if (denied) return denied;
 *      if (e && e.parameter && e.parameter.form === 'unsubscribe') return handleUnsubscribe_(e);
 *
 * 3) Deploy -> Manage deployments -> pencil -> Version: New version -> Deploy.
 *
 * Requests sent before this was deployed: run markOne() after typing the address in it.
 */
function handleUnsubscribe_(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var email = String(e.parameter.email || '').trim().toLowerCase();
    if (!email) return reply_({ result: 'error', message: 'Missing email' });
    if (e.parameter.website) return reply_({ result: 'success' });
    var found = markUnsubscribed_(email);
    // Address not in any tab: log it so the request is not lost.
    if (!found) logMissing_(email);
    return reply_({ result: 'success' });
  } catch (error) {
    console.error(error); return reply_({ result: 'error', message: 'Something went wrong' });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function markUnsubscribed_(email) {
  var found = 0;
  var when = Utilities.formatDate(new Date(), 'Europe/Warsaw', 'yyyy-MM-dd HH:mm');
  SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function (sheet) {
    var last = sheet.getLastRow(), cols = sheet.getLastColumn();
    if (!last || !cols) return;
    var values = sheet.getRange(1, 1, last, cols).getValues();
    values.forEach(function (row, r) {
      for (var c = 0; c < row.length; c++) {
        if (String(row[c]).trim().toLowerCase() !== email) continue;
        sheet.getRange(r + 1, 1, 1, cols).setBackground('#ff0000').setFontLine('line-through');
        sheet.getRange(r + 1, c + 1).setNote('Unsubscribe / deletion request: ' + when);
        found++;
        break;
      }
    });
  });
  return found;
}

function logMissing_(email) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Unsubscribed') || ss.insertSheet('Unsubscribed');
  var safe = /^[=+\-@]/.test(email) ? "'" + email : email;
  sh.appendRow([new Date(), safe]);
  sh.getRange(sh.getLastRow(), 1, 1, 2).setBackground('#ff0000').setFontLine('line-through');
}

// Manual use from the editor, for older requests.
function markOne() { Logger.log(markUnsubscribed_('someone@example.com')); }

function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

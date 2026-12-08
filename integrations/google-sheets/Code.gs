/* Paste into the spreadsheet owner's Apps Script project. See SETUP.md.
   No credentials belong in this file. This receiver never sends email or books appointments. */
var KELO_HEADERS = ['Received at (UTC)', 'Enquiry ID', 'Source', 'Event', 'Name', 'Email', 'Phone', 'Company', 'Industry', 'Message / constraint', 'Score / 100', 'Band', 'Recommended fix', 'Page', 'Status', 'Notes', 'Answers (JSON)', 'Attribution (JSON)'];

function keloJson_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function keloCell_(value) {
  if (typeof value === 'number' && isFinite(value)) return value;
  var text = value == null ? '' : String(value);
  if (text.length > 45000) throw new Error('Cell too long');
  // Keep user text literal in Sheets and subsequent CSV exports.
  return /^[\s]*[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function doGet() {
  return keloJson_({ ok: false, error: 'Use POST.' });
}

function doPost(event) {
  var lock;
  try {
    var raw = event && event.postData && event.postData.contents;
    if (typeof raw !== 'string' || Utilities.newBlob(raw).getBytes().length > 64000) return keloJson_({ ok: false, code: 'INVALID' });
    var data = JSON.parse(raw);
    var properties = PropertiesService.getScriptProperties();
    var secret = properties.getProperty('SHEETS_SHARED_SECRET');
    if (!secret || !data || typeof data.secret !== 'string' || data.secret !== secret) return keloJson_({ ok: false, code: 'UNAUTHORIZED' });
    if (typeof data.lead_uid !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(data.lead_uid) || ['partial', 'complete'].indexOf(data.event) < 0 || data.website) return keloJson_({ ok: false, code: 'INVALID' });
    var lead = data.lead;
    if (!lead || typeof lead.email !== 'string' || lead.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim())) return keloJson_({ ok: false, code: 'INVALID' });
    var fieldLimits = { first_name: 200, phone: 80, company: 300, message: 10000 };
    for (var field in fieldLimits) if (lead[field] !== undefined && (typeof lead[field] !== 'string' || lead[field].length > fieldLimits[field])) return keloJson_({ ok: false, code: 'INVALID' });
    var spreadsheetId = properties.getProperty('SPREADSHEET_ID');
    if (!spreadsheetId) return keloJson_({ ok: false, code: 'CONFIGURATION' });
    var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, data.lead_uid + ':' + data.event, Utilities.Charset.UTF_8);
    var id = 'kelo_' + digest.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('').slice(0, 32);
    // Serialize lookup and append together: retries and concurrent requests cannot add the same ID twice.
    lock = LockService.getScriptLock();
    if (!lock.tryLock(4000)) return keloJson_({ ok: false, code: 'BUSY' });
    var sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(properties.getProperty('SHEET_NAME') || 'Enquiries');
    if (!sheet) return keloJson_({ ok: false, code: 'CONFIGURATION' });
    var headers = sheet.getRange(1, 1, 1, KELO_HEADERS.length).getValues()[0];
    if (headers.some(function (value, index) { return value !== KELO_HEADERS[index]; })) return keloJson_({ ok: false, code: 'SCHEMA_MISMATCH' });
    var lastRow = sheet.getLastRow();
    if (lastRow > 1 && sheet.getRange(2, 2, lastRow - 1, 1).createTextFinder(id).matchEntireCell(true).matchCase(true).findNext()) return keloJson_({ ok: true, id: id, duplicate: true });
    var industry = data.industry && (data.industry.picked || data.industry.slug) || '';
    var values = [new Date().toISOString(), id, data.source || 'kelo-website', data.event,
      lead.first_name || '', lead.email.trim(), lead.phone || '', lead.company || '', industry,
      lead.message || data.problem || data.summary || '',
      typeof data.overall === 'number' && isFinite(data.overall) ? Math.max(0, Math.min(100, data.overall)) : '',
      data.band || '', data.fix_first || '', data.page || '', 'New', '',
      JSON.stringify({ answers: data.answers || [], profile: data.profile_answers || data.profile || {}, scores: data.scores || {} }),
      JSON.stringify(data.utm || {})].map(keloCell_);
    sheet.getRange(lastRow + 1, 1, 1, values.length).setValues([values]);
    SpreadsheetApp.flush();
    return keloJson_({ ok: true, id: id });
  } catch (_) {
    // Never return secrets, spreadsheet IDs, user input or internal exception text.
    return keloJson_({ ok: false, code: 'DELIVERY_FAILED' });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

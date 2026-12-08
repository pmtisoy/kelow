import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const source = await readFile(new URL('../../integrations/google-sheets/Code.gs', import.meta.url), 'utf8');
export function createReceiver({ rows, secret = 'test-only-secret', busy = false, failFlush = false, badHeaders = false } = {}) {
  const state = { rows: rows || [], opens: 0, writes: 0, locked: false, failFlush, busy };
  const properties = { SPREADSHEET_ID: 'test-spreadsheet', SHEET_NAME: 'Enquiries', SHEETS_SHARED_SECRET: secret };
  let context;
  const sheet = {
    getLastRow: () => state.rows.length + 1,
    getRange: (row, col, height, width) => ({
      getValues: () => row === 1 ? [badHeaders ? ['wrong headers'] : [...context.KELO_HEADERS]] : state.rows.slice(row - 2, row - 2 + height).map(values => values.slice(col - 1, col - 1 + width)),
      createTextFinder: id => ({ matchEntireCell() { return this; }, matchCase() { return this; }, findNext: () => state.rows.find(values => values[1] === id) || null }),
      setValues: values => { state.writes++; state.rows[row - 2] = Array.from(values[0]); }
    })
  };
  context = vm.createContext({
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: content => ({ setMimeType() { return this; }, getContent: () => content }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties[key] }) },
    Utilities: { newBlob: text => ({ getBytes: () => Buffer.from(text) }), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (_, text) => Array.from(createHash('sha256').update(text).digest()) },
    LockService: { getScriptLock: () => ({ tryLock: () => { if (state.busy || state.locked) return false; state.locked = true; return true; }, hasLock: () => state.locked, releaseLock: () => { state.locked = false; } }) },
    SpreadsheetApp: { openById: id => { state.opens++; if (id !== 'test-spreadsheet') throw new Error('Unexpected spreadsheet'); return { getSheetByName: name => name === 'Enquiries' ? sheet : null }; }, flush: () => { if (state.failFlush) throw new Error('Simulated lost acknowledgement'); } }
  });
  vm.runInContext(source, context);
  return { state, post: body => JSON.parse(context.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).getContent()), get: () => JSON.parse(context.doGet().getContent()) };
}

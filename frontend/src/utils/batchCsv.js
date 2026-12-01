// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Read and validate an uploaded CSV in the browser, and build the results CSV for export
// Key Interface/Contract: `parseBatchCsv(file)` -> { rows, error }; `resultsToCsv(rows)`; `sampleCsv()`; consumed by hooks/useBatchPredict.js and pages/Batch.jsx
//   CSV format: a header row with a `text` column (also accepted: claim, tweet, content, statement),
//   an optional `followers` column and an optional `verified` column (true/false, yes/no, 1/0).

import Papa from 'papaparse';

export const MAX_ROWS = 500;                // rows per file
export const MAX_FILE_BYTES = 1024 * 1024;  // 1 MB
export const MAX_TEXT_LENGTH = 5000;        // same limit as the backend
export const CHUNK_SIZE = 50;               // rows per request (the backend accepts up to 100)

const TEXT_KEYS = ['text', 'claim', 'tweet', 'content', 'statement'];
const FOLLOWER_KEYS = ['followers', 'user_followers'];
const VERIFIED_KEYS = ['verified', 'user_verified'];

// Returns { ok, value }; an empty cell means "false".
function parseVerified(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === '') return { ok: true, value: false };
  if (['true', '1', 'yes', 'y'].includes(s)) return { ok: true, value: true };
  if (['false', '0', 'no', 'n'].includes(s)) return { ok: true, value: false };
  return { ok: false, value: false };
}

// Returns { ok, value }; an empty cell means "not given" (null), so the server default is used.
function parseFollowers(raw) {
  const s = String(raw ?? '').replace(/[,_\s]/g, '');
  if (s === '') return { ok: true, value: null };
  if (!/^\d{1,10}$/.test(s)) return { ok: false, value: null };
  return { ok: true, value: Number(s) };
}

// Check one raw CSV record and turn it into a row the app can use. `error` is null when the row is fine.
function buildRow(record, index, keys) {
  const text = String(record[keys.text] ?? '').trim();
  const followers = parseFollowers(keys.followers ? record[keys.followers] : '');
  const verified = parseVerified(keys.verified ? record[keys.verified] : '');

  let error = null;
  if (text === '') error = 'Text is empty.';
  else if (text.length > MAX_TEXT_LENGTH) error = `Text is longer than ${MAX_TEXT_LENGTH} characters.`;
  else if (!followers.ok) error = 'Followers must be a whole number, 0 or more.';
  else if (!verified.ok) error = 'Verified must be true or false.';

  // `row` is the spreadsheet row number: row 1 is the header, so the first claim is row 2, as Excel shows it.
  return { row: index + 2, text, followers: followers.value, verified: verified.value, error };
}

// Reads the file and never rejects: any problem comes back as `error` text for the user.
export function parseBatchCsv(file) {
  return new Promise((resolve) => {
    const fail = (message) => resolve({ rows: [], error: message });

    if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') return fail('Please choose a .csv file.');
    if (file.size === 0) return fail('The file is empty.');
    if (file.size > MAX_FILE_BYTES) return fail('The file is larger than 1 MB.');

    return Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => h.replace(/^\uFEFF/, '').trim().toLowerCase(),
      complete: (result) => {
        const fields = result.meta.fields || [];
        const keys = {
          text: TEXT_KEYS.find((k) => fields.includes(k)),
          followers: FOLLOWER_KEYS.find((k) => fields.includes(k)),
          verified: VERIFIED_KEYS.find((k) => fields.includes(k)),
        };
        if (!keys.text) return fail('The first line must name the columns, and one of them must be called "text".');
        if (result.data.length === 0) return fail('The file has a header but no data rows.');
        if (result.data.length > MAX_ROWS) return fail(`The file has ${result.data.length} rows. The maximum is ${MAX_ROWS}.`);

        return resolve({ rows: result.data.map((rec, i) => buildRow(rec, i, keys)), error: null });
      },
      error: (err) => fail(`Could not read the file: ${err.message}`),
    });
  });
}

// A spreadsheet runs a cell as a formula when it starts with = + - @, so those cells are prefixed with an apostrophe.
// Without this, a claim like "=HYPERLINK(...)" in the exported file could execute when someone opens it in Excel.
export function safeCell(value) {
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(value)) return `'${value}`;
  return value;
}

// The results table as CSV text, ready to download.
export function resultsToCsv(rows) {
  const header = ['row', 'text', 'status', 'verdict', 'confidence', 'spread_risk', 'expected_reach', 'note'];
  const data = rows.map((r) => [
    r.row,
    safeCell(r.text),
    r.status,
    r.label ?? '',
    r.score ?? '',
    r.risk ?? '',
    r.reach ?? '',
    safeCell(r.error ?? ''),
  ]);
  return Papa.unparse({ fields: header, data });
}

// A small example file the user can download to see the expected format.
export function sampleCsv() {
  return Papa.unparse({
    fields: ['text', 'followers', 'verified'],
    data: [
      ['BREAKING: Leaked documents confirm election officials destroyed 50,000 valid ballots overnight. SHARE NOW!!!', 120, 'false'],
      ['The city council will meet on Tuesday at 6 pm to discuss the new budget.', 5400, 'true'],
      ['Officials say the new transit line opens in spring after safety inspections finish.', 20000, 'true'],
      ['Secret memo PROVES the government is hiding the truth, wake up and share before they delete it!', 300, 'false'],
      ['Unemployment fell to 4.1 percent last month, according to the labor department.', 800, 'false'],
    ],
  });
}

// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Read and validate an uploaded CSV in the browser, and build the results CSV for export
// Key Interface/Contract: `parseBatchCsv(file)` -> { rows, error, network, notice }; `resultsToCsv(rows)`; `sampleCsv()`;
//   consumed by hooks/useBatchPredict.js and pages/Batch.jsx
//   CSV format: a header row with a `text` column (also accepted: claim, tweet, content, statement),
//   an optional `followers` column and an optional `verified` column (true/false, yes/no, 1/0).
//   Optional conversation columns: `user_id` and `reply_to_user_id` (both needed to draw the reply network),
//   `thread_id` and `minutes_after_source`. Without them the file is read exactly as before and `network` is false.

import Papa from 'papaparse';

export const MAX_ROWS = 500;                // rows per file
export const MAX_FILE_BYTES = 1024 * 1024;  // 1 MB
export const MAX_TEXT_LENGTH = 5000;        // same limit as the backend
export const CHUNK_SIZE = 50;               // rows per request (the backend accepts up to 100)
export const NETWORK_CHUNK_SIZE = 20;       // smaller chunks for conversation files, so the reply graph visibly grows
export const DEMO_NETWORK_CSV = '/samples/pheme-network-demo.csv'; // real PHEME test threads, built by backend/scripts/build_demo_network_csv.py

const TEXT_KEYS = ['text', 'claim', 'tweet', 'content', 'statement'];
const FOLLOWER_KEYS = ['followers', 'user_followers'];
const VERIFIED_KEYS = ['verified', 'user_verified'];
const USER_KEYS = ['user_id', 'author_id'];
const REPLY_KEYS = ['reply_to_user_id', 'in_reply_to_user_id'];
const THREAD_KEYS = ['thread_id', 'conversation_id'];
const MINUTES_KEYS = ['minutes_after_source'];

// Same rule as the backend's /api/network/build: letters, digits and _ . : - only, up to 64 characters.
const ID_PATTERN = /^[A-Za-z0-9_.:-]{1,64}$/;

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

const cell = (record, key) => (key ? String(record[key] ?? '').trim() : '');

// The conversation columns of one row. Returns { fields, error }; only called when the file has user_id and reply_to_user_id.
// `knownUsers` holds every well-formed user_id in the file, so a reply can point at a user who posts further down.
function buildConversation(record, keys, knownUsers) {
  const userId = cell(record, keys.userId);
  const replyTo = cell(record, keys.replyTo);
  const threadId = cell(record, keys.threadId);
  const minutesRaw = cell(record, keys.minutes);
  const minutes = minutesRaw === '' ? null : Number(minutesRaw);
  const fields = { userId, replyTo: replyTo || null, threadId: threadId || null, minutes };

  let error = null;
  if (userId === '') error = 'user_id is empty.';
  else if (!ID_PATTERN.test(userId)) error = `user_id "${userId.slice(0, 40)}" may only use letters, digits and _ . : - (up to 64 characters).`;
  else if (replyTo && !ID_PATTERN.test(replyTo)) error = `reply_to_user_id "${replyTo.slice(0, 40)}" may only use letters, digits and _ . : - (up to 64 characters).`;
  else if (replyTo && !knownUsers.has(replyTo)) error = `reply_to_user_id "${replyTo}" is not the user_id of any row in this file.`;
  else if (threadId && !ID_PATTERN.test(threadId)) error = `thread_id "${threadId.slice(0, 40)}" may only use letters, digits and _ . : - (up to 64 characters).`;
  else if (minutes !== null && !(Number.isFinite(minutes) && minutes >= 0)) error = 'minutes_after_source must be a number, 0 or more.';
  return { fields, error };
}

// Check one raw CSV record and turn it into a row the app can use. `error` is null when the row is fine.
function buildRow(record, index, keys, knownUsers) {
  const text = String(record[keys.text] ?? '').trim();
  const followers = parseFollowers(keys.followers ? record[keys.followers] : '');
  const verified = parseVerified(keys.verified ? record[keys.verified] : '');
  const conversation = knownUsers ? buildConversation(record, keys, knownUsers) : null;

  let error = null;
  if (text === '') error = 'Text is empty.';
  else if (text.length > MAX_TEXT_LENGTH) error = `Text is longer than ${MAX_TEXT_LENGTH} characters.`;
  else if (!followers.ok) error = 'Followers must be a whole number, 0 or more.';
  else if (!verified.ok) error = 'Verified must be true or false.';
  else if (conversation?.error) error = conversation.error;

  // `row` is the spreadsheet row number: row 1 is the header, so the first claim is row 2, as Excel shows it.
  return { row: index + 2, text, followers: followers.value, verified: verified.value, ...conversation?.fields, error };
}

// Reads the file and never rejects: any problem comes back as `error` text for the user.
// `network` is true when the file has both user_id and reply_to_user_id; `notice` explains when only one of them is there.
export function parseBatchCsv(file) {
  return new Promise((resolve) => {
    const fail = (message) => resolve({ rows: [], error: message, network: false, notice: null });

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
          userId: USER_KEYS.find((k) => fields.includes(k)),
          replyTo: REPLY_KEYS.find((k) => fields.includes(k)),
          threadId: THREAD_KEYS.find((k) => fields.includes(k)),
          minutes: MINUTES_KEYS.find((k) => fields.includes(k)),
        };
        if (!keys.text) return fail('The first line must name the columns, and one of them must be called "text".');
        if (result.data.length === 0) return fail('The file has a header but no data rows.');
        if (result.data.length > MAX_ROWS) return fail(`The file has ${result.data.length} rows. The maximum is ${MAX_ROWS}.`);

        const network = Boolean(keys.userId && keys.replyTo);
        let notice = null;
        if (!network && (keys.userId || keys.replyTo)) {
          const found = keys.userId || keys.replyTo;
          const missing = keys.userId ? 'reply_to_user_id' : 'user_id';
          notice = `The file has a "${found}" column but no "${missing}" column, so the rows are checked without drawing a reply network.`;
        }
        const knownUsers = network
          ? new Set(result.data.map((rec) => cell(rec, keys.userId)).filter((id) => ID_PATTERN.test(id)))
          : null;

        return resolve({ rows: result.data.map((rec, i) => buildRow(rec, i, keys, knownUsers)), error: null, network, notice });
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

// The results table as CSV text, ready to download. Conversation files also keep who posted and whom they replied to.
export function resultsToCsv(rows) {
  const conversation = rows.some((r) => r.userId !== undefined);
  const header = ['row', 'text', 'status', 'verdict', 'confidence', 'spread_risk', 'expected_reach', 'note'];
  if (conversation) header.push('user_id', 'reply_to_user_id', 'thread_id');
  const data = rows.map((r) => {
    const line = [
      r.row,
      safeCell(r.text),
      r.status,
      r.label ?? '',
      r.score ?? '',
      r.risk ?? '',
      r.reach ?? '',
      safeCell(r.error ?? ''),
    ];
    if (conversation) line.push(safeCell(r.userId ?? ''), safeCell(r.replyTo ?? ''), safeCell(r.threadId ?? ''));
    return line;
  });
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

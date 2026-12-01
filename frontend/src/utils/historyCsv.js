// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Turn the prediction history into CSV text for the "Export CSV" button on the verifier page
// Key Interface/Contract: `historyToCsv(items)` takes GET /api/predict/history items and returns CSV text (no BOM)

import Papa from 'papaparse';
import { safeCell } from './batchCsv.js';

export function historyToCsv(items) {
  const header = [
    'checked_at',
    'text',
    'verdict',
    'confidence',
    'tfidf_verdict',
    'spread_risk',
    'expected_reach',
    'followers',
    'verified',
  ];
  const data = items.map((e) => [
    e.created_at,
    safeCell(e.text),
    e.veracity_label,
    e.veracity_score,
    e.baseline_label ?? '',
    e.spread_risk,
    e.expected_reach,
    e.user_followers ?? '',
    e.user_verified ?? '',
  ]);
  return Papa.unparse({ fields: header, data });
}

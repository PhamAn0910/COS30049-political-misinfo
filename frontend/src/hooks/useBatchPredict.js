// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: State and flow of a batch analysis: read the file, send it in small chunks, collect results, support cancel
// Key Interface/Contract: Consumes `predictBatchApi` (POST /api/predict/batch); returns
//   { fileName, rows, parseError, results, running, progress, error, loadFile, run, cancel, reset }

import { useState, useCallback, useRef } from 'react';
import { predictBatchApi } from '../services/api.js';
import { parseBatchCsv, CHUNK_SIZE } from '../utils/batchCsv.js';

export function useBatchPredict() {
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState([]);              // rows read from the file, with their own validation error if any
  const [parseError, setParseError] = useState(null); // the file itself could not be used
  const [results, setResults] = useState(null);       // rows merged with the server's answers
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState(null);           // a request failed (server down, model missing...)
  const cancelRef = useRef(false);

  const reset = useCallback(() => {
    setFileName('');
    setRows([]);
    setParseError(null);
    setResults(null);
    setProgress({ done: 0, total: 0 });
    setError(null);
  }, []);

  const loadFile = useCallback(async (file) => {
    setResults(null);
    setError(null);
    setProgress({ done: 0, total: 0 });
    setFileName(file.name);
    const parsed = await parseBatchCsv(file);
    setRows(parsed.rows);
    setParseError(parsed.error);
  }, []);

  const run = useCallback(async () => {
    const toSend = rows.filter((r) => !r.error);
    if (toSend.length === 0) return;

    setRunning(true);
    setError(null);
    setResults(null);
    cancelRef.current = false;
    setProgress({ done: 0, total: toSend.length });

    // Start from every row: rows with a file problem are already "error", the rest wait as "pending".
    const merged = new Map(rows.map((r) => [r.row, { ...r, status: r.error ? 'error' : 'pending' }]));

    try {
      // Send small chunks one after another: each request stays quick and the progress bar moves.
      for (let i = 0; i < toSend.length; i += CHUNK_SIZE) {
        if (cancelRef.current) break;
        const chunk = toSend.slice(i, i + CHUNK_SIZE);
        const data = await predictBatchApi(
          chunk.map((r) => ({ row: r.row, text: r.text, user_followers: r.followers, user_verified: r.verified }))
        );
        data.results.forEach((res) => {
          merged.set(res.row, {
            ...merged.get(res.row),
            status: res.status,
            label: res.veracity_label,
            score: res.veracity_score,
            risk: res.spread_risk,
            reach: res.expected_reach,
            error: res.error || null,
          });
        });
        setProgress({ done: Math.min(i + CHUNK_SIZE, toSend.length), total: toSend.length });
      }
    } catch (err) {
      setError(err.message || 'The batch analysis failed.');
    } finally {
      // Show whatever was finished, even after a cancel or an error part-way.
      setResults([...merged.values()]);
      setRunning(false);
    }
  }, [rows]);

  const cancel = useCallback(() => {
    cancelRef.current = true; // takes effect before the next chunk is sent
  }, []);

  return { fileName, rows, parseError, results, running, progress, error, loadFile, run, cancel, reset };
}

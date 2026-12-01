// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Load, refresh and clear the server's prediction history for the verifier page
// Key Interface/Contract: Consumes GET and DELETE /api/predict/history; returns
//   { items, total, loading, error, clearing, refresh, clear } where `items` is newest first

import { useState, useEffect, useCallback } from 'react';
import { getPredictionHistoryApi, clearPredictionHistoryApi } from '../services/api.js';

// Matches the backend's maximum `limit`, so the table and the export see every stored check.
const HISTORY_LIMIT = 200;

export function usePredictionHistory({ enabled = true } = {}) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [clearing, setClearing] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await getPredictionHistoryApi(HISTORY_LIMIT);
      setItems(data.items);
      setTotal(data.total);
      setError(null);
    } catch (err) {
      setError(err.message || 'Could not load the recent checks.');
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(async () => {
    setClearing(true);
    try {
      await clearPredictionHistoryApi();
      setItems([]);
      setTotal(0);
      setError(null);
    } catch (err) {
      setError(err.message || 'Could not clear the recent checks.');
    } finally {
      setClearing(false);
    }
  }, []);

  // Load once the server is reachable (and again whenever it comes back online).
  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, refresh]);

  return { items, total, loading, error, clearing, refresh, clear };
}

// Role/Owner: Member 1 (Full-Stack & Integration Lead); friendly errors added by Member 2
// Core Responsibility: State management and asynchronous dispatch hook for claim veracity prediction
// Key Interface/Contract: Consumes `predictClaimApi` from `services/api.js`; returns `{ predict, result, loading, error, clearResult }`
//   where `error` is a plain sentence ready to show to the user

import { useState, useCallback } from 'react';
import { predictClaimApi } from '../services/api.js';
import { checkHealth } from './useHealthStatus.js';

export function friendlyPredictError(err) {
  if (err?.unreachable) {
    return 'We could not reach the analysis server. It may be stopped or still starting up. Please wait a few seconds and try again.';
  }
  if (err?.status === 503) {
    return `The model is not ready yet (${err.message}). Please try again in a moment.`;
  }
  if (err?.status === 400 || err?.status === 422) {
    return `The server did not accept this input: ${err.message}`;
  }
  return `Something went wrong while analysing the claim: ${err?.message || 'unknown error'}. Please try again.`;
}

export function usePredict() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const predict = useCallback(async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await predictClaimApi(payload);
      setResult(data);
      return data;
    } catch (err) {
      setError(friendlyPredictError(err));
      // Re-check health right away so the offline banner appears without waiting for the next poll.
      if (err?.unreachable || err?.status === 503) checkHealth();
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearResult = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { predict, result, loading, error, clearResult };
}

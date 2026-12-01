// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Everything the Check a claim page needs from the server in one place: checking a claim, the
//   server's online status, and the recent-checks history that reloads after each check
// Key Interface/Contract: `useCheckClaim()` returns `{ check, result, loading, error, isOnline, isChecking, retryHealth, history }`,
//   where `check(payload)` sends the claim and resolves with the prediction, and `history` is `usePredictionHistory`'s return value.
//   Shared by pages/Dashboard.jsx and any alternative layout of the same page, so they all behave the same.

import { usePredict } from './usePredict.js';
import { usePredictionHistory } from './usePredictionHistory.js';
import { useHealthStatus } from './useHealthStatus.js';

export function useCheckClaim() {
  const { predict, result, loading, error } = usePredict();
  const { isOnline, isChecking, refetch } = useHealthStatus();
  const history = usePredictionHistory({ enabled: isOnline });

  // The new check is stored by the server, so reloading the history adds its row and bar straight away.
  const check = async (payload) => {
    const data = await predict(payload);
    history.refresh();
    return data;
  };

  return { check, result, loading, error, isOnline, isChecking, retryHealth: refetch, history };
}

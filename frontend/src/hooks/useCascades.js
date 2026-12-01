// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead); per-part loading and errors by Member 2
// Core Responsibility: Data fetching hook for cascade statistics, the social network graph and the Louvain communities
// Key Interface/Contract: `useCascades(parts)` fetches only the listed parts ('stats', 'network', 'communities', 'summary') and returns
//   `{ stats, network, communities, communitySummary, errors, error, loading, refetch }`.
//   `errors` holds one message per failed part; `error` is the first of them (null when every part loaded).
//   One failed request no longer hides the parts that did load, so a page can decide which parts it cannot do without.
//   Pass a constant array (defined outside the component), or the data is fetched again on every render.

import { useState, useEffect, useCallback } from 'react';
import {
  getCascadeStatsApi,
  getCascadeNetworkApi,
  getTopCommunitiesApi,
  getCommunitySummaryApi,
} from '../services/api.js';

const FETCHERS = {
  stats: getCascadeStatsApi,
  network: getCascadeNetworkApi,
  communities: getTopCommunitiesApi,
  summary: getCommunitySummaryApi,
};

export const ALL_CASCADE_PARTS = Object.keys(FETCHERS);

export function useCascades(parts = ALL_CASCADE_PARTS) {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchCascadeData = useCallback(async () => {
    setLoading(true);
    // The requests are independent, so they run in parallel; allSettled keeps the ones that succeeded.
    const settled = await Promise.allSettled(parts.map((part) => FETCHERS[part]()));
    const nextData = {};
    const nextErrors = {};
    settled.forEach((outcome, i) => {
      if (outcome.status === 'fulfilled') nextData[parts[i]] = outcome.value;
      else nextErrors[parts[i]] = outcome.reason?.message || `Failed to load ${parts[i]}.`;
    });
    setData(nextData);
    setErrors(nextErrors);
    setLoading(false);
  }, [parts]);

  useEffect(() => {
    fetchCascadeData();
  }, [fetchCascadeData]);

  return {
    stats: data.stats ?? null,
    network: data.network ?? null,
    communities: data.communities ?? [],
    communitySummary: data.summary ?? null,
    errors,
    error: Object.values(errors)[0] ?? null,
    loading,
    refetch: fetchCascadeData,
  };
}

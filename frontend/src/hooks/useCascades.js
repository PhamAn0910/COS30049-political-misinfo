// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Data fetching hook for cascade statistics, the social network graph and the Louvain communities
// Key Interface/Contract: Consumes services/api.js; returns `{ stats, network, communities, communitySummary, loading, error, refetch }`

import { useState, useEffect, useCallback } from 'react';
import {
  getCascadeStatsApi,
  getCascadeNetworkApi,
  getTopCommunitiesApi,
  getCommunitySummaryApi,
} from '../services/api.js';

export function useCascades() {
  const [stats, setStats] = useState(null);
  const [network, setNetwork] = useState(null);
  const [communities, setCommunities] = useState([]);
  const [communitySummary, setCommunitySummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCascadeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // The four requests are independent, so they run in parallel.
      const [statsData, networkData, communitiesData, summaryData] = await Promise.all([
        getCascadeStatsApi(),
        getCascadeNetworkApi(),
        getTopCommunitiesApi(),
        getCommunitySummaryApi(),
      ]);
      setStats(statsData);
      setNetwork(networkData);
      setCommunities(communitiesData);
      setCommunitySummary(summaryData);
    } catch (err) {
      setError(err.message || 'Failed to load cascade and network data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCascadeData();
  }, [fetchCascadeData]);

  return { stats, network, communities, communitySummary, loading, error, refetch: fetchCascadeData };
}

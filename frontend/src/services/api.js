// Role/Owner: Member 1 (Full-Stack & Integration Lead)
// Core Responsibility: Central Axios API client with timeout handling, base URL resolution, and error interceptors
// Key Interface/Contract: Consumed by React custom hooks (`usePredict`, `usePredictionHistory`, `useMetrics`, `useCascades`, `useBatchPredict`)

import axios from "axios";

const apiClient = axios.create({
  baseURL: "/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // FastAPI sends 422 validation errors as a list of { msg, loc } objects, not a string.
    const detail = error.response?.data?.detail;
    const detailText = Array.isArray(detail)
      ? detail.map((d) => d?.msg).filter(Boolean).join(" ")
      : detail;
    const customError = {
      message: detailText || error.message || "An unexpected API error occurred",
      status: error.response?.status || 500,
      // No answer from FastAPI at all: network error, timeout, or the dev proxy's empty 500 when the server is down.
      unreachable: !error.response || (!detail && !error.response.data),
    };
    return Promise.reject(customError);
  },
);
export const getHealthApi = () => apiClient.get("/health", { timeout: 4000 });
export const predictClaimApi = (payload) => apiClient.post("/predict", payload);
export const getPredictionHistoryApi = (limit = 50) =>
  apiClient.get("/predict/history", { params: { limit } });
export const clearPredictionHistoryApi = () =>
  apiClient.delete("/predict/history");
export const getMetricsApi = () => apiClient.get("/metrics");
export const getCascadeStatsApi = () => apiClient.get("/cascades/stats");
export const getCascadeNetworkApi = () => apiClient.get("/cascades/network");

export const getTopCommunitiesApi = () =>
  apiClient.get("/cascades/communities");
export const getCommunitySummaryApi = () =>
  apiClient.get("/cascades/communities/summary");
export const predictBatchApi = (items) =>
  apiClient.post("/predict/batch", { items }, { timeout: 60000 });
export const buildNetworkApi = (users, edges) =>
  apiClient.post("/network/build", { users, edges }, { timeout: 30000 });

export default apiClient;

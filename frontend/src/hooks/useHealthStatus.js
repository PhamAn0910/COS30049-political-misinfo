// Role/Owner: Member 1 (Full-Stack & Integration Lead); polling added by Member 2
// Core Responsibility: Shared backend health state, polled so the UI recovers on its own when the server comes up
// Key Interface/Contract: `useHealthStatus()` returns `{ status, isOnline, isChecking, err, refetch }`;
//   `status` is null (first check pending), 'ok' or 'offline'

import { useSyncExternalStore } from "react";
import { getHealthApi } from "../services/api.js";

// The backend loads its models before it accepts connections, so the first checks often fail.
// Poll fast while offline so the page turns green a few seconds after the server is ready.
const OFFLINE_POLL_MS = 3000;
const ONLINE_POLL_MS = 15000;

// One store for the whole app: the header badge and the verifier page share a single poll.
let state = { status: null, err: null };
const listeners = new Set();
let timer = null;
let inFlight = null;

function setState(next) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function scheduleNext() {
  clearTimeout(timer);
  timer = null;
  if (listeners.size === 0) return;
  timer = setTimeout(checkHealth, state.status === "ok" ? ONLINE_POLL_MS : OFFLINE_POLL_MS);
}

export function checkHealth() {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const data = await getHealthApi();
      setState({ status: data?.status === "ok" ? "ok" : "offline", err: null });
    } catch (error) {
      setState({ status: "offline", err: error?.message || "Health check failed." });
    } finally {
      inFlight = null;
      scheduleNext();
    }
  })();
  return inFlight;
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) checkHealth();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearTimeout(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => state;

export function useHealthStatus() {
  const { status, err } = useSyncExternalStore(subscribe, getSnapshot);
  return {
    status,
    isOnline: status === "ok",
    isChecking: status === null,
    err,
    refetch: checkHealth,
  };
}

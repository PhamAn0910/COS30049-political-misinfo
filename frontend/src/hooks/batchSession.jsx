// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Keep one batch analysis alive for the whole app, so leaving the Batch page does not lose the
//   uploaded file, the results or the reply network, and a run that is still going carries on in the background
// Key Interface/Contract: `<BatchProvider>` wraps the routes in App.jsx; `useBatchSession()` returns what
//   `useBatchPredict()` returns and is used by pages/Batch.jsx

import React, { createContext, useContext } from 'react';
import { useBatchPredict } from './useBatchPredict.js';

const BatchContext = createContext(null);

export function BatchProvider({ children }) {
  const batch = useBatchPredict();
  return <BatchContext.Provider value={batch}>{children}</BatchContext.Provider>;
}

export function useBatchSession() {
  const batch = useContext(BatchContext);
  if (!batch) throw new Error('useBatchSession must be used inside <BatchProvider>.');
  return batch;
}

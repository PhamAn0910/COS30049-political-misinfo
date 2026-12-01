// Role/Owner: Member 1 (Full-Stack & Integration Lead)
// Core Responsibility: React root mounting and DOM render bootstrap
// Key Interface/Contract: Binds `App.jsx` to `#root` element in `index.html`, inside the URL router and the top-level error boundary

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import '@fontsource-variable/plus-jakarta-sans';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);

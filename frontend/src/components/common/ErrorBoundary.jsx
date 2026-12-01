// Role/Owner: Member 1 (Full-Stack & Integration Lead)
// Core Responsibility: Top-level error boundary capturing rendering exceptions with graceful fallback UI
// Key Interface/Contract: React class component lifecycle (`componentDidCatch`); wraps `App.jsx` content

import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
          <div className="rounded-card border border-misinfo-line bg-misinfo-wash p-6">
            <h2 className="text-lg font-bold text-misinfo-title">Something went wrong</h2>
            <p className="mt-2 text-sm text-fg-muted">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-control bg-misinfo-strong px-4 py-2 text-xs font-semibold text-on-accent hover:bg-misinfo"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

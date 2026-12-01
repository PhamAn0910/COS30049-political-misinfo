// Role/Owner: Member 1 (Full-Stack & Integration Lead)
// Core Responsibility: Header status badge indicating backend server and model runtime connectivity
// Key Interface/Contract: Accepts `{ status }` prop (null = checking, 'ok' = online, anything else = offline); rendered in Header.jsx

import React from 'react';

export default function StatusBadge({ status }) {
  // `short` is shown on narrow screens so the badge fits next to the menu button.
  const view =
    status === 'ok'
      ? { dot: 'bg-factual animate-pulse', text: 'Backend Online (INT8 Active)', short: 'Online' }
      : status == null
        ? { dot: 'bg-caution animate-pulse', text: 'Connecting to backend...', short: 'Connecting' }
        : { dot: 'bg-misinfo animate-pulse', text: 'Backend Offline (retrying)', short: 'Offline' };

  return (
    <span
      role="status"
      title={view.text}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium"
    >
      <span className={`h-2 w-2 rounded-full ${view.dot}`} aria-hidden="true" />
      <span className="text-fg-secondary">
        <span className="hidden xl:inline">{view.text}</span>
        <span className="xl:hidden">{view.short}<span className="sr-only">: {view.text}</span></span>
      </span>
    </span>
  );
}

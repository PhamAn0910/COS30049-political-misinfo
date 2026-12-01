// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The two-tone title used across the app: a dark first line over a grey second line
// Key Interface/Contract: `<TwoToneTitle as="h1|h2|h3" first="Check a claim" second="before you share it" size="display|card" />`

import React from 'react';

const SIZES = {
  // Display size is large text (>= 24 px), so the lighter title grey still passes 3:1.
  display: { wrap: 'text-4xl leading-[1.05] tracking-tight sm:text-5xl', second: 'text-title-grey' },
  // Card titles are smaller, so their grey half uses the body-safe subtle grey (4.5:1).
  card: { wrap: 'text-lg leading-tight', second: 'text-fg-subtle' },
};

export default function TwoToneTitle({ as: Tag = 'h2', first, second, size = 'card', id, className = '' }) {
  const s = SIZES[size];
  return (
    <Tag id={id} className={`font-semibold ${s.wrap} ${className}`}>
      <span className="block text-fg">{first}</span>
      <span className={`block font-medium ${s.second}`}>{second}</span>
    </Tag>
  );
}

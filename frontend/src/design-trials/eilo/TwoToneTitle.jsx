// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Eilo's two-tone title: a dark first line over a grey second line ("Work / Performed")
// Key Interface/Contract: `<TwoToneTitle as="h2" first="Recent" second="checks" size="card|display" id? />`

import React from 'react';

const SIZES = {
  // Display size is large text (>= 24 px), so the lighter title grey still passes 3:1.
  display: { wrap: 'text-4xl leading-[1.05] tracking-tight sm:text-5xl', second: 'text-[color:var(--eilo-title-grey)]' },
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

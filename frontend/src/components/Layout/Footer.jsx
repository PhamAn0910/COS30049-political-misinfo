// Role/Owner: Member 1 (Full-Stack & Integration Lead)
// Core Responsibility: Application footer displaying academic unit attribution, dataset references, and project status
// Key Interface/Contract: Stateless layout component rendered at the bottom of `App.jsx`

import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface py-4 px-6 text-center text-xs text-fg-subtle">
      <p>
        COS30048/COS30049 | Automated Political & Breaking News Misinformation Detection System
      </p>
      <p className="mt-1">
        Powered by DistilBERT (INT8 Quantized), TF-IDF Logistic Regressor & Ridge Cascade Regressor | Datasets: PHEME + FakeNewsNet PolitiFact
      </p>
    </footer>
  );
}

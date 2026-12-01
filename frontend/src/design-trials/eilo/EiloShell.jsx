// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: App frame (top bar, main area, footer) for design trial A, styled after docs/design-refs/eilo-dashboard/
// Key Interface/Contract: `<EiloShell>{page}</EiloShell>`. Starts as the real Header and Footer, which already follow
//   the trial's tokens; the trial replaces them with its own top bar where the design needs a different structure.

import React from 'react';
import Header from '../../components/Layout/Header.jsx';
import Footer from '../../components/Layout/Footer.jsx';

export default function EiloShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}

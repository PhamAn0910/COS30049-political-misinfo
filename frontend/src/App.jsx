// Role/Owner: Member 1 (Full-Stack & Integration Lead); URL routing by Member 2
// Core Responsibility: Main application component: URL routes, page titles and top-level layout composition
// Key Interface/Contract: One route per entry in components/Layout/navItems.js, plus a not-found page for any other URL

import React, { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Header from "./components/Layout/Header.jsx";
import Footer from "./components/Layout/Footer.jsx";
import { APP_NAME, NAV_ITEMS } from "./components/Layout/navItems.js";
import ErrorBoundary from "./components/common/ErrorBoundary.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Analytics from "./pages/Analytics.jsx";
import Network from "./pages/Network.jsx";
import About from "./pages/About.jsx";
import Batch from "./pages/Batch.jsx";
import NotFound from "./pages/NotFound.jsx";

const PAGES = {
  "/": Dashboard,
  "/batch": Batch,
  "/model": Analytics,
  "/network": Network,
  "/about": About,
};

// Gives each page its own browser-tab title and starts it at the top, like a normal website.
function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    const item = NAV_ITEMS.find((i) => i.path === pathname);
    document.title = `${item ? item.title : "Page not found"} | ${APP_NAME}`;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow dark:focus:bg-slate-950"
      >
        Skip to content
      </a>
      <RouteEffects />
      <Header />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6">
        {/* Keyed by URL, so a crash on one page is cleared by moving to another page. */}
        <ErrorBoundary key={pathname}>
          <Routes>
            {NAV_ITEMS.map(({ path }) => {
              const Page = PAGES[path];
              return <Route key={path} path={path} element={<Page />} />;
            })}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

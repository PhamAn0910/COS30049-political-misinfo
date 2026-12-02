// Role/Owner: Member 1 (Full-Stack & Integration Lead); URL routing by Member 2
// Core Responsibility: Main application component: URL routes, page titles and top-level layout composition
// Key Interface/Contract: One route per entry in components/Layout/navItems.js, plus a not-found page for any other URL

import React, { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Header from "./components/Layout/Header.jsx";
import Footer from "./components/Layout/Footer.jsx";
import { APP_NAME, NAV_ITEMS } from "./components/Layout/navItems.js";
import ErrorBoundary from "./components/common/ErrorBoundary.jsx";
import { BatchProvider } from "./hooks/batchSession.jsx";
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
    <div className="flex min-h-screen flex-col bg-canvas bg-canvas-wash text-fg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow"
      >
        Skip to content
      </a>
      <RouteEffects />
      <Header />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 pt-4 md:px-6">
        {/* The batch analysis lives above the routes, so it survives moving to another page and back. */}
        <BatchProvider>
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
        </BatchProvider>
      </main>
      <Footer />
    </div>
  );
}

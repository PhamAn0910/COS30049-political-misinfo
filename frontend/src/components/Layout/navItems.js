// Role/Owner: Member 1 (Full-Stack & Integration Lead); routes added by Member 2
// Core Responsibility: The single list of pages: URL, nav label, icon and browser-tab title
// Key Interface/Contract: Consumed by App.jsx (routes and document titles) and Header.jsx (desktop and mobile nav)

import { SearchCheck, FileSpreadsheet, BarChart3, Share2, Info } from 'lucide-react';

export const APP_NAME = 'MisinfoDetector';

export const NAV_ITEMS = [
  { path: '/', label: 'Check a claim', icon: SearchCheck, title: 'Check a claim' },
  { path: '/batch', label: 'Batch check', icon: FileSpreadsheet, title: 'Batch check (CSV)' },
  { path: '/model', label: 'Model insights', icon: BarChart3, title: 'Model insights' },
  { path: '/network', label: 'Echo chambers', icon: Share2, title: 'Echo chamber graph' },
  { path: '/about', label: 'About', icon: Info, title: 'About' },
];

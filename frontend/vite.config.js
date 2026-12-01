// Role/Owner: Member 1 (Full-Stack & Integration Lead)
// Core Responsibility: Vite bundler build setup, React plugin configuration, and dev server proxy
// Key Interface/Contract: Runs dev server on port 5173 and proxies `/api` calls to FastAPI backend on port 8000
//   (set API_PROXY_TARGET to use a backend on another address, e.g. API_PROXY_TARGET=http://127.0.0.1:8010 npm run dev)

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});

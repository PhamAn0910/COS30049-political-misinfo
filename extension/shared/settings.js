// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The extension's stored settings and the text limits the backend enforces
// Key Interface/Contract: `MisinfoSettings.load()` resolves `{ backendUrl, floatingButton }`; `MisinfoSettings.LIMITS`
//   mirrors `PredictRequest` in backend/app/models/schemas.py (5 to 5000 characters)

// Loaded as a classic script by the service worker (importScripts), the content script and the extension pages,
// so it attaches to the global object instead of using ES modules.
(function (root) {
  const DEFAULTS = { backendUrl: 'http://localhost:8000', floatingButton: true };
  const LIMITS = { minChars: 5, maxChars: 5000 };

  function normaliseUrl(url) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  async function load() {
    const stored = await chrome.storage.sync.get(DEFAULTS);
    return { ...DEFAULTS, ...stored, backendUrl: normaliseUrl(stored.backendUrl) || DEFAULTS.backendUrl };
  }

  function save(values) {
    const next = { ...values };
    if ('backendUrl' in next) next.backendUrl = normaliseUrl(next.backendUrl) || DEFAULTS.backendUrl;
    return chrome.storage.sync.set(next);
  }

  // Returns an error message, or null when the backend will accept the text.
  function checkLength(text) {
    const trimmed = String(text || '').trim();
    if (trimmed.length < LIMITS.minChars) return `Select at least ${LIMITS.minChars} characters.`;
    if (trimmed.length > LIMITS.maxChars) {
      return `The selection has ${trimmed.length} characters; the model takes at most ${LIMITS.maxChars}.`;
    }
    return null;
  }

  root.MisinfoSettings = { DEFAULTS, LIMITS, load, save, checkLength, normaliseUrl };
})(globalThis);

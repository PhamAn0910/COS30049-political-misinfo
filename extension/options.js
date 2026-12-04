// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Settings page: backend URL (with host access for non-local URLs) and the floating-button toggle
// Key Interface/Contract: Writes `{ backendUrl, floatingButton }` through `MisinfoSettings.save`; "Test connection" calls
//   `GET /api/health`

const form = document.getElementById('form');
const urlInput = document.getElementById('backendUrl');
const floatingInput = document.getElementById('floatingButton');
const status = document.getElementById('status');

function say(message, tone = '') {
  status.textContent = message;
  status.dataset.tone = tone;
}

// Returns `{ url, pattern }` for a usable http(s) URL, or null.
function parseUrl(value) {
  const url = MisinfoSettings.normaliseUrl(value);
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return null;
    return { url, pattern: `${parsed.origin}/*` };
  } catch {
    return null;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const target = parseUrl(urlInput.value);
  if (!target) {
    say('Enter a full http:// or https:// address, for example http://localhost:8000.', 'error');
    return;
  }
  // Must be the first await so Chrome still sees the click that allows the permission prompt.
  const granted = await chrome.permissions.request({ origins: [target.pattern] }).catch(() => false);
  if (!granted) {
    say('Chrome did not allow access to that address, so the extension cannot call it. Nothing was saved.', 'error');
    return;
  }
  await MisinfoSettings.save({ backendUrl: target.url, floatingButton: floatingInput.checked });
  urlInput.value = target.url;
  say('Saved.', 'ok');
});

document.getElementById('test').addEventListener('click', async () => {
  const target = parseUrl(urlInput.value);
  if (!target) {
    say('Enter a full http:// or https:// address first.', 'error');
    return;
  }
  if (!(await chrome.permissions.contains({ origins: [target.pattern] }))) {
    say('Save this address first so Chrome can allow the extension to reach it.', 'error');
    return;
  }
  say('Connecting…');
  try {
    const res = await fetch(`${target.url}/api/health`, { signal: AbortSignal.timeout(8000) });
    const body = await res.json();
    if (!res.ok || body.status !== 'ok') throw new Error(`HTTP ${res.status}`);
    say(`Connected to ${body.app} ${body.version}.`, 'ok');
  } catch {
    say(`No answer from ${target.url}/api/health. Is the backend running?`, 'error');
  }
});

MisinfoSettings.load().then((settings) => {
  urlInput.value = settings.backendUrl;
  floatingInput.checked = settings.floatingButton;
});

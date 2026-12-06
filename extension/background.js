// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Service worker: the right-click menu item, and the only place that calls the backend
// Key Interface/Contract: Answers `{ type: 'misinfo:predict', text }` with `{ ok: true, data: PredictResponse }` or
//   `{ ok: false, error, canOpenSettings }`; sends `{ type: 'misinfo:check', text }` to the content script

importScripts('shared/settings.js');

const MENU_ID = 'misinfo-check';
const REQUEST_TIMEOUT_MS = 20000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Check "%s" for misinformation',
    contexts: ['selection'],
  });
});

function originPattern(url) {
  return `${new URL(url).origin}/*`;
}

function describeHttpError(status, body) {
  if (status === 503) return 'The model is not ready yet. Wait a few seconds after the backend starts, then try again.';
  const detail = body && body.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) return detail.map((d) => d.msg).join(' ');
  return `The backend answered with HTTP ${status}.`;
}

async function predict(text) {
  const lengthError = MisinfoSettings.checkLength(text);
  if (lengthError) return { ok: false, error: lengthError };

  const { backendUrl } = await MisinfoSettings.load();
  let pattern;
  try {
    pattern = originPattern(backendUrl);
  } catch {
    return { ok: false, error: `"${backendUrl}" is not a valid backend URL.`, canOpenSettings: true };
  }
  // Without host access the request fails as a CORS error, which would read like the backend being down.
  if (!(await chrome.permissions.contains({ origins: [pattern] }))) {
    return {
      ok: false,
      error: `The extension is not allowed to reach ${new URL(backendUrl).origin}. Save the URL again in Settings to allow it.`,
      canOpenSettings: true,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${backendUrl}/api/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim() }),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: describeHttpError(res.status, body) };
    return { ok: true, data: body };
  } catch (err) {
    const why = err.name === 'AbortError' ? 'did not answer within 20 seconds' : 'could not be reached';
    return {
      ok: false,
      error: `The backend at ${backendUrl} ${why}. Start it with "uvicorn app.main:app --port 8000" in backend/, or change the URL in Settings.`,
      canOpenSettings: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

// Pages that cannot run content scripts (the PDF viewer, chrome:// pages, the Web Store) get the popup instead.
async function showInPopup(text) {
  await chrome.storage.session.set({ pendingText: text });
  try {
    await chrome.action.openPopup();
  } catch {
    await chrome.windows.create({ url: chrome.runtime.getURL('popup.html'), type: 'popup', width: 400, height: 580 });
  }
}

async function showInPage(tab, frameId, text) {
  const message = { type: 'misinfo:check', text };
  const target = { frameId };
  try {
    await chrome.tabs.sendMessage(tab.id, message, target);
    return;
  } catch {
    // Tabs opened before the extension was installed or reloaded have no content script yet.
  }
  await chrome.scripting.executeScript({
    target: { tabId: tab.id, frameIds: [frameId] },
    files: ['shared/settings.js', 'shared/render.js', 'content.js'],
  });
  await chrome.tabs.sendMessage(tab.id, message, target);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !info.selectionText) return;
  if (!tab || tab.id === undefined || tab.id < 0) {
    await showInPopup(info.selectionText);
    return;
  }
  try {
    await showInPage(tab, info.frameId ?? 0, info.selectionText);
  } catch {
    await showInPopup(info.selectionText);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'misinfo:predict') {
    predict(String(message.text || '')).then(sendResponse);
    return true; // keeps the channel open for the async answer
  }
  if (message?.type === 'misinfo:openSettings') {
    chrome.runtime.openOptionsPage();
  }
  return false;
});

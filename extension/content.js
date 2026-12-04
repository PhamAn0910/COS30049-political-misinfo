// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: In-page UI: a small button next to highlighted text and the result bubble under it
// Key Interface/Contract: Listens for `{ type: 'misinfo:check', text }` from background.js and asks it for
//   `{ type: 'misinfo:predict', text }`; draws inside a shadow root so page CSS cannot reach the UI

(function () {
  if (globalThis.__misinfoCheckLoaded) return; // the service worker may inject this file into a tab a second time
  globalThis.__misinfoCheckLoaded = true;

  const BUTTON_SIZE = 32;
  const BUBBLE_WIDTH = 320;
  const GAP = 8;

  let floatingEnabled = MisinfoSettings.DEFAULTS.floatingButton;
  let lastPointer = null; // page coordinates of the last right-click, for selections without a usable rectangle
  let requestId = 0;
  let anchor = null; // page-coordinate box the bubble hangs from
  let current = null; // { text, state }

  const host = document.createElement('div');
  host.style.cssText = 'all: initial; position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `${MisinfoRender.STYLES}
    .mc-fab {
      position: absolute; display: none; width: ${BUTTON_SIZE}px; height: ${BUTTON_SIZE}px; padding: 0;
      align-items: center; justify-content: center; border: 1px solid #1c1c1e; border-radius: 6px;
      background: #fdf377; color: #1c1c1e; cursor: pointer; box-shadow: 0 2px 8px rgb(0 0 0 / 0.18);
    }
    .mc-fab:hover { background: #fbe94a; }
    .mc-fab:focus-visible { outline: 2px solid #1c1c1e; outline-offset: 2px; }
    .mc-bubble { position: absolute; display: none; }
  `;
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'mc-fab';
  fab.title = 'Check for misinformation';
  fab.setAttribute('aria-label', 'Check the highlighted text for misinformation');
  fab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/>'
    + '<path d="m20 20-3.5-3.5"/><path d="M11 8v3.5"/><path d="M11 14.5h.01"/></svg>';
  const bubble = document.createElement('div');
  bubble.className = 'mc-bubble';
  shadow.append(style, fab, bubble);

  function mount() {
    if (!host.isConnected) document.documentElement.append(host);
  }

  function toPageBox(rect) {
    return {
      top: rect.top + window.scrollY,
      bottom: rect.bottom + window.scrollY,
      left: rect.left + window.scrollX,
      right: rect.right + window.scrollX,
    };
  }

  function editableFocused() {
    const active = document.activeElement;
    return !!active && (active.isContentEditable || /^(INPUT|TEXTAREA)$/.test(active.tagName));
  }

  // The highlighted text and the box around its last line, or null when nothing usable is selected.
  function readSelection() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
    const text = selection.toString().trim();
    if (!text) return null;
    const rects = selection.getRangeAt(0).getClientRects();
    const last = rects.length ? rects[rects.length - 1] : selection.getRangeAt(0).getBoundingClientRect();
    if (!last || (last.width === 0 && last.height === 0)) return { text, box: null };
    return { text, box: toPageBox(last) };
  }

  function clampLeft(left, width) {
    const min = window.scrollX + GAP;
    const max = window.scrollX + document.documentElement.clientWidth - width - GAP;
    return Math.max(min, Math.min(left, max));
  }

  function hideFab() {
    fab.style.display = 'none';
  }

  function hideBubble() {
    requestId += 1; // a late answer for a closed bubble is dropped
    bubble.style.display = 'none';
    bubble.replaceChildren();
    current = null;
  }

  function placeBubble() {
    if (!anchor) return;
    const width = Math.min(BUBBLE_WIDTH, document.documentElement.clientWidth - 2 * GAP);
    bubble.style.left = `${clampLeft(anchor.left, width)}px`;
    const height = bubble.offsetHeight;
    const spaceBelow = window.scrollY + window.innerHeight - anchor.bottom;
    const fitsAbove = anchor.top - window.scrollY > height + GAP;
    const top = spaceBelow < height + GAP && fitsAbove ? anchor.top - height - GAP : anchor.bottom + GAP;
    bubble.style.top = `${top}px`;
  }

  function draw() {
    if (!current) return;
    MisinfoRender.render(bubble, { ...current.state, text: current.text }, {
      onClose: hideBubble,
      onRetry: () => runCheck(current.text),
      onOpenSettings: () => chrome.runtime.sendMessage({ type: 'misinfo:openSettings' }).catch(() => {}),
    });
    placeBubble();
  }

  async function runCheck(text) {
    const id = ++requestId;
    current = { text, state: { status: 'loading' } };
    draw();
    let answer;
    try {
      answer = await chrome.runtime.sendMessage({ type: 'misinfo:predict', text });
    } catch {
      answer = { ok: false, error: 'The extension was reloaded or updated. Refresh this page and try again.' };
    }
    if (id !== requestId) return;
    current.state = answer && answer.ok
      ? { status: 'done', data: answer.data }
      : { status: 'error', error: answer?.error, canOpenSettings: answer?.canOpenSettings };
    draw();
  }

  function openBubble(text, box) {
    mount();
    hideFab();
    anchor = box || (lastPointer && { top: lastPointer.y, bottom: lastPointer.y, left: lastPointer.x, right: lastPointer.x })
      || { top: window.scrollY + GAP, bottom: window.scrollY + GAP, left: window.scrollX + GAP, right: window.scrollX + GAP };
    bubble.style.display = 'block';
    const lengthError = MisinfoSettings.checkLength(text);
    if (lengthError) {
      requestId += 1;
      current = { text, state: { status: 'error', error: lengthError, retryable: false } };
      draw();
      return;
    }
    runCheck(text);
  }

  function showFab(box) {
    mount();
    fab.style.left = `${clampLeft(box.right + 4, BUTTON_SIZE)}px`;
    fab.style.top = `${box.bottom + 4}px`;
    fab.style.display = 'flex';
  }

  function isInsideUi(event) {
    return event.composedPath().includes(host);
  }

  document.addEventListener('mouseup', (event) => {
    if (!floatingEnabled || event.button !== 0 || isInsideUi(event)) return;
    // Let the browser finish updating the selection before reading it.
    setTimeout(() => {
      const picked = readSelection();
      if (!picked || !picked.box || editableFocused() || picked.text.length < MisinfoSettings.LIMITS.minChars) {
        hideFab();
        return;
      }
      showFab(picked.box);
    }, 0);
  }, true);

  document.addEventListener('mousedown', (event) => {
    if (isInsideUi(event)) return;
    hideFab();
    if (current) hideBubble();
  }, true);

  document.addEventListener('contextmenu', (event) => {
    lastPointer = { x: event.pageX, y: event.pageY };
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    hideFab();
    if (current) hideBubble();
  }, true);

  document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) hideFab();
  });

  window.addEventListener('resize', placeBubble);

  // Keep the selection alive while the button is pressed, then check what is highlighted.
  fab.addEventListener('mousedown', (event) => event.preventDefault());
  fab.addEventListener('click', () => {
    const picked = readSelection();
    if (picked) openBubble(picked.text, picked.box);
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type !== 'misinfo:check') return;
    // Check the menu's text; the live selection is only used to place the bubble next to it.
    const picked = readSelection();
    openBubble(String(message.text || ''), picked ? picked.box : null);
  });

  MisinfoSettings.load().then((settings) => {
    floatingEnabled = settings.floatingButton;
  }).catch(() => {});
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.floatingButton) {
      floatingEnabled = changes.floatingButton.newValue !== false;
      if (!floatingEnabled) hideFab();
    }
  });
})();

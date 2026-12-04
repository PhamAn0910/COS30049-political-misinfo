// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Toolbar popup: check typed or pasted text, and show checks sent from pages that cannot host the bubble
// Key Interface/Contract: Reads and clears `pendingText` in chrome.storage.session (written by background.js), then
//   asks background.js for `{ type: 'misinfo:predict', text }`

const form = document.getElementById('form');
const input = document.getElementById('text');
const count = document.getElementById('count');
const result = document.getElementById('result');
let requestId = 0;

const styles = document.createElement('style');
styles.textContent = MisinfoRender.STYLES;
document.head.append(styles);

function openSettings() {
  chrome.runtime.openOptionsPage();
}

function show(text, state) {
  MisinfoRender.render(result, { ...state, text }, {
    onRetry: () => check(text),
    onOpenSettings: openSettings,
  });
}

async function check(text) {
  const lengthError = MisinfoSettings.checkLength(text);
  if (lengthError) {
    show(text, { status: 'error', error: lengthError, retryable: false });
    return;
  }
  const id = ++requestId;
  show(text, { status: 'loading' });
  const answer = await chrome.runtime.sendMessage({ type: 'misinfo:predict', text });
  if (id !== requestId) return;
  show(text, answer && answer.ok
    ? { status: 'done', data: answer.data }
    : { status: 'error', error: answer?.error, canOpenSettings: answer?.canOpenSettings });
}

function updateCount() {
  count.textContent = `${input.value.length} / ${MisinfoSettings.LIMITS.maxChars}`;
}

input.addEventListener('input', updateCount);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  check(input.value);
});
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) form.requestSubmit();
});
document.getElementById('settings').addEventListener('click', (event) => {
  event.preventDefault();
  openSettings();
});

(async () => {
  const { pendingText } = await chrome.storage.session.get('pendingText');
  if (pendingText) {
    await chrome.storage.session.remove('pendingText');
    input.value = pendingText.slice(0, MisinfoSettings.LIMITS.maxChars);
    updateCount();
    check(pendingText);
  } else {
    input.focus();
  }
})();

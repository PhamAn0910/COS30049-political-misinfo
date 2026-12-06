// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The result card shared by the in-page bubble and the toolbar popup
// Key Interface/Contract: `MisinfoRender.render(container, state, handlers)` where `state` is
//   `{ status: 'loading' | 'error' | 'done', text, data?: PredictResponse, error?, canOpenSettings?, retryable? }`
//   (`retryable: false` hides "Try again" for errors a retry cannot fix) and `handlers`
//   may hold `onRetry`, `onOpenSettings`, `onClose`. `MisinfoRender.STYLES` must be added once to the same root.

(function (root) {
  // Same bands and wording as frontend/src/components/Predict/confidence.js, so the web app and the extension agree.
  // `score` is the probability of the predicted label, so it is always between 0.5 and 1.
  function confidenceBand(score) {
    if (score >= 0.85) return 'Confident';
    if (score >= 0.65) return 'Fairly confident';
    return 'Borderline';
  }

  const QUOTE_MAX = 180;

  // Colours are the light and dark values of the web app's tokens in frontend/src/index.css.
  const STYLES = `
    .mc-card {
      --mc-surface: #ffffff; --mc-subtle: #f1f0f4; --mc-line: #e1e0e6; --mc-line-strong: #cfced5;
      --mc-fg: #1c1c1e; --mc-muted: #56555b; --mc-accent: #1c1c1e; --mc-on-accent: #ffffff;
      --mc-yellow: #fdf377; --mc-misinfo: #a61b1b; --mc-factual: #0d6b3c;
      --mc-caution-wash: #fff8e1; --mc-caution-line: #f3dc9a; --mc-caution-text: #7a4300;
      box-sizing: border-box; width: 320px; max-width: calc(100vw - 16px); padding: 14px;
      border: 1px solid var(--mc-line); border-radius: 8px; background: var(--mc-surface); color: var(--mc-fg);
      font: 14px/1.45 "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
      box-shadow: 0 8px 28px rgb(0 0 0 / 0.16); text-align: left;
    }
    @media (prefers-color-scheme: dark) {
      .mc-card {
        --mc-surface: #1c1c1f; --mc-subtle: #222226; --mc-line: #2c2c31; --mc-line-strong: #3a3a40;
        --mc-fg: #f2f1f4; --mc-muted: #a9a8ae; --mc-accent: #fdf377; --mc-on-accent: #1c1c1e;
        --mc-caution-wash: #2b2412; --mc-caution-line: #5c4a1a; --mc-caution-text: #f3d48a;
      }
    }
    .mc-card *, .mc-card *::before, .mc-card *::after { box-sizing: inherit; }
    .mc-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .mc-brand { font-size: 12px; font-weight: 600; letter-spacing: 0.02em; color: var(--mc-muted); }
    .mc-close {
      min-width: 32px; min-height: 32px; border: 0; border-radius: 6px; background: transparent; color: var(--mc-muted);
      font: inherit; font-size: 18px; line-height: 1; cursor: pointer;
    }
    .mc-close:hover { background: var(--mc-subtle); color: var(--mc-fg); }
    .mc-quote {
      margin: 8px 0 12px; padding-left: 10px; border-left: 2px solid var(--mc-line-strong);
      color: var(--mc-muted); font-size: 13px; overflow-wrap: anywhere;
    }
    .mc-loading { display: flex; align-items: center; gap: 8px; color: var(--mc-muted); }
    .mc-spinner {
      width: 14px; height: 14px; border: 2px solid var(--mc-line-strong); border-top-color: var(--mc-fg);
      border-radius: 50%; animation: mc-spin 0.8s linear infinite;
    }
    @keyframes mc-spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .mc-spinner { animation: none; } }
    .mc-verdict { padding: 12px; border-radius: 8px; background: var(--mc-yellow); color: #1c1c1e; }
    .mc-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.2; }
    .mc-title span { display: block; }
    .mc-title .mc-misinfo { color: #a61b1b; font-weight: 500; }
    .mc-title .mc-factual { color: #0d6b3c; font-weight: 500; }
    .mc-figure { margin: 10px 0 0; font-size: 34px; line-height: 1; font-variant-numeric: tabular-nums; }
    .mc-figure small { font-size: 20px; }
    .mc-band { margin: 4px 0 0; font-size: 12px; color: #56555b; }
    .mc-band strong { color: #1c1c1e; }
    .mc-row { margin: 10px 0 0; font-size: 13px; }
    .mc-chip {
      display: inline-block; padding: 1px 6px; border-radius: 6px; background: var(--mc-subtle);
      font-size: 12px; font-weight: 600;
    }
    .mc-chip.mc-misinfo { color: var(--mc-misinfo); }
    .mc-chip.mc-factual { color: var(--mc-factual); }
    @media (prefers-color-scheme: dark) {
      .mc-chip.mc-misinfo { color: #ff9592; }
      .mc-chip.mc-factual { color: #6fd39b; }
    }
    .mc-note { margin: 8px 0 0; font-size: 12px; color: var(--mc-muted); }
    .mc-alert {
      padding: 10px; border: 1px solid var(--mc-caution-line); border-radius: 6px;
      background: var(--mc-caution-wash); color: var(--mc-caution-text); font-size: 13px; overflow-wrap: anywhere;
    }
    .mc-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .mc-btn {
      min-height: 36px; padding: 0 12px; border: 1px solid var(--mc-line-strong); border-radius: 6px;
      background: transparent; color: var(--mc-fg); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
    }
    .mc-btn.mc-primary { border-color: var(--mc-accent); background: var(--mc-accent); color: var(--mc-on-accent); }
    .mc-btn:focus-visible, .mc-close:focus-visible { outline: 2px solid var(--mc-accent); outline-offset: 2px; }
  `;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text; // page text is always set as text, never as HTML
    return node;
  }

  function button(label, className, onClick) {
    const node = el('button', className, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  function pct(score) {
    return (Math.max(0, Math.min(1, Number(score) || 0)) * 100).toFixed(1);
  }

  function renderVerdict(card, data) {
    const isMisinfo = data.veracity_label === 'misinformation';
    const verdict = el('div', 'mc-verdict');
    const title = el('h2', 'mc-title');
    title.append(el('span', '', 'Likely'), el('span', isMisinfo ? 'mc-misinfo' : 'mc-factual', isMisinfo ? 'misinformation' : 'factual'));
    const figure = el('p', 'mc-figure', pct(data.veracity_score));
    figure.append(el('small', '', '%'));
    const band = el('p', 'mc-band', 'Model confidence · ');
    band.append(el('strong', '', confidenceBand(data.veracity_score)));
    verdict.append(title, figure, band);
    card.append(verdict);

    const baseline = data.baseline_prediction;
    if (baseline) {
      const row = el('p', 'mc-row', 'TF-IDF baseline: ');
      const baseMisinfo = baseline.label === 'misinformation';
      row.append(el('span', `mc-chip ${baseMisinfo ? 'mc-misinfo' : 'mc-factual'}`, `${baseline.label} ${pct(baseline.confidence)}%`));
      card.append(row);
      card.append(el('p', 'mc-note', baseline.label === data.veracity_label
        ? 'Both models agree on this text.'
        : 'The models disagree. The baseline only sees which words appear, so read this result with care.'));
    }
    card.append(el('p', 'mc-note',
      'A model estimate trained on short political claims and tweets, not a fact-check. Longer or off-topic text is less reliable.'));
  }

  function render(container, state, handlers = {}) {
    container.replaceChildren();
    const card = el('section', 'mc-card');
    card.setAttribute('aria-label', 'Misinformation check');

    const head = el('div', 'mc-head');
    head.append(el('span', 'mc-brand', 'MISINFO CHECK'));
    if (handlers.onClose) {
      const close = button('×', 'mc-close', handlers.onClose);
      close.setAttribute('aria-label', 'Close');
      head.append(close);
    }
    card.append(head);

    const text = String(state.text || '').trim();
    if (text) {
      card.append(el('blockquote', 'mc-quote', text.length > QUOTE_MAX ? `“${text.slice(0, QUOTE_MAX)}…”` : `“${text}”`));
    }

    const live = el('div');
    live.setAttribute('aria-live', 'polite');
    card.append(live);

    if (state.status === 'loading') {
      const loading = el('div', 'mc-loading');
      loading.append(el('span', 'mc-spinner'), el('span', '', 'Checking…'));
      live.append(loading);
    } else if (state.status === 'error') {
      live.append(el('div', 'mc-alert', state.error || 'Something went wrong.'));
      const actions = el('div', 'mc-actions');
      if (handlers.onRetry && state.retryable !== false) actions.append(button('Try again', 'mc-btn mc-primary', handlers.onRetry));
      if (state.canOpenSettings && handlers.onOpenSettings) actions.append(button('Settings', 'mc-btn', handlers.onOpenSettings));
      if (actions.childElementCount) live.append(actions);
    } else if (state.status === 'done' && state.data) {
      renderVerdict(live, state.data);
    }

    container.append(card);
    return card;
  }

  root.MisinfoRender = { STYLES, render, confidenceBand };
})(globalThis);

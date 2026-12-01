// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Claim text input form with inline validation, sample claims, and author metadata controls
// Key Interface/Contract: Accepts `{ onSubmit, loading, offline }` props; dispatches `{ text, user_followers, user_verified }` payload

import React, { useState } from 'react';
import SampleClaims from './SampleClaims.jsx';

// Same limits as PredictRequest in backend/app/models/schemas.py; the backend re-checks them.
export const MIN_TEXT_LENGTH = 5;
export const MAX_TEXT_LENGTH = 5000;

export function validateText(text) {
  const length = text.trim().length;
  if (length === 0) return 'Enter a claim, headline or tweet to verify.';
  if (length < MIN_TEXT_LENGTH) {
    return `Too short: enter at least ${MIN_TEXT_LENGTH} characters (you have ${length}).`;
  }
  if (length > MAX_TEXT_LENGTH) {
    return `Too long: keep it under ${MAX_TEXT_LENGTH} characters (you have ${length}).`;
  }
  return null;
}

export function validateFollowers(value) {
  const raw = String(value).trim();
  if (raw === '') return 'Enter a follower count (use 0 if you do not know).';
  if (raw.startsWith('-')) return 'Followers cannot be negative.';
  if (/^\d*[.,]\d*$/.test(raw)) return 'Use a whole number, without decimals.';
  if (!/^\d+$/.test(raw)) return 'Use digits only, for example 1500.';
  if (!Number.isSafeInteger(Number(raw))) return 'That number is too large.';
  return null;
}

const fieldClass =
  'mt-1 w-full rounded-lg border p-3 text-sm focus:outline-none focus:ring-2 dark:bg-slate-900';
const okBorder = 'border-slate-300 focus:border-brand-500 focus:ring-brand-500/30 dark:border-slate-700';
const errorBorder = 'border-red-400 focus:border-red-500 focus:ring-red-500/30 dark:border-red-700';

export default function InputForm({ onSubmit, loading = false, offline = false }) {
  const [text, setText] = useState('');
  const [textTouched, setTextTouched] = useState(false);
  const [followers, setFollowers] = useState('1000');
  const [verified, setVerified] = useState(false);

  const textError = validateText(text);
  const followersError = validateFollowers(followers);
  const isValid = !textError && !followersError;
  const canSubmit = isValid && !loading && !offline;
  const showTextError = textTouched && textError;
  const trimmedLength = text.trim().length;

  let blockedReason = null;
  if (offline) blockedReason = 'Verify is switched off until the analysis server is back online.';
  else if (textError && !showTextError) blockedReason = `Enter at least ${MIN_TEXT_LENGTH} characters to verify.`;
  else if (!isValid) blockedReason = 'Fix the highlighted field to continue.';

  const handleSubmit = (e) => {
    e.preventDefault();
    setTextTouched(true);
    if (!canSubmit) return;

    // The page shows the error itself; the catch only stops an unhandled rejection.
    Promise.resolve(
      onSubmit?.({
        text: text.trim(),
        user_followers: Number(followers.trim()),
        user_verified: Boolean(verified),
      }),
    ).catch(() => {});
  };

  const pickSample = (sample) => {
    setText(sample);
    setTextTouched(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-950"
    >
      <div>
        <label htmlFor="claim-text" className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
          Political claim or breaking news text
        </label>
        <textarea
          id="claim-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (e.target.value.trim()) setTextTouched(true);
          }}
          onBlur={() => setTextTouched(true)}
          placeholder="Paste a political claim, headline or tweet..."
          rows={4}
          // w-full sets the real width; a small cols keeps the textarea from widening the page on phones.
          cols={10}
          aria-invalid={Boolean(showTextError)}
          aria-describedby="claim-text-help"
          className={`${fieldClass} ${showTextError ? errorBorder : okBorder}`}
        />
        <div id="claim-text-help" className="mt-1 flex justify-between gap-3 text-xs">
          {showTextError ? (
            <span role="alert" className="text-red-600 dark:text-red-400">{textError}</span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              {MIN_TEXT_LENGTH} to {MAX_TEXT_LENGTH} characters. English works best.
            </span>
          )}
          <span
            className={`shrink-0 tabular-nums ${
              trimmedLength > MAX_TEXT_LENGTH ? 'text-red-600 dark:text-red-400' : 'text-slate-400'
            }`}
          >
            {trimmedLength}/{MAX_TEXT_LENGTH}
          </span>
        </div>
      </div>

      <SampleClaims onPick={pickSample} disabled={loading} />

      <fieldset className="rounded-lg border border-slate-200 p-3 sm:p-4 dark:border-slate-800">
        <legend className="px-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          About the author (optional, used only to estimate spread)
        </legend>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="author-followers" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Follower count
            </label>
            <input
              id="author-followers"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={followers}
              onChange={(e) => setFollowers(e.target.value)}
              aria-invalid={Boolean(followersError)}
              aria-describedby="author-followers-help"
              className={`${fieldClass} p-2 ${followersError ? errorBorder : okBorder}`}
            />
            <p id="author-followers-help" className="mt-1 text-xs">
              {followersError ? (
                <span role="alert" className="text-red-600 dark:text-red-400">{followersError}</span>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">A whole number, 0 or more.</span>
              )}
            </p>
          </div>
          <div className="flex items-center space-x-2 md:pt-5">
            <input
              type="checkbox"
              id="verified-checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="verified-checkbox" className="text-sm text-slate-700 dark:text-slate-300">
              Author has a verified badge
            </label>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <button
          type="submit"
          disabled={!canSubmit}
          aria-describedby={blockedReason ? 'verify-blocked-reason' : undefined}
          className="rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-400"
        >
          {loading ? 'Analysing claim...' : 'Verify claim'}
        </button>
        {blockedReason && !loading && (
          <p id="verify-blocked-reason" className="text-xs text-slate-500 dark:text-slate-400">
            {blockedReason}
          </p>
        )}
      </div>
    </form>
  );
}

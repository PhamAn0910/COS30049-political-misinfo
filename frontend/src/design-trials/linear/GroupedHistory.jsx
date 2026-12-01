// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Design trial B's recent checks: the live chart plus a Linear-style list grouped by verdict, with counts,
//   status dots, collapsible groups, CSV export and clear-with-confirm
// Key Interface/Contract: Same props as components/Predict/PredictionHistory.jsx
//   (`{ items, total, loading, error, clearing, onClear, onRetry }` from `usePredictionHistory`) and the same actions.

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Download, Trash2 } from 'lucide-react';
import HistoryTrendChart from '../../components/Predict/HistoryTrendChart.jsx';
import { historyToCsv } from '../../utils/historyCsv.js';
import { downloadTextFile } from '../../utils/download.js';
import { Eyebrow, StatusDot } from './LinearResult.jsx';
import { useMotion } from './motion.js';

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });

const GROUPS = [
  { label: 'misinformation', title: 'Misinformation', dot: 'bg-misinfo' },
  { label: 'factual', title: 'Factual', dot: 'bg-factual' },
];

const button =
  'inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-[13px] font-[510] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ring disabled:cursor-not-allowed disabled:opacity-50';

function Group({ group, rows }) {
  const [open, setOpen] = useState(true);
  const m = useMotion();
  const id = `linear-group-${group.label}`;

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className={`${button} w-full rounded-none bg-surface-subtle px-4 text-fg hover:bg-hover`}
      >
        <ChevronRight size={14} aria-hidden="true" className={`text-fg-faint transition-transform ${open ? 'rotate-90' : ''}`} />
        <StatusDot className={group.dot} />
        {group.title}
        <span className="tabular-nums text-fg-faint">{rows.length}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul {...m.collapse} id={id} className="overflow-hidden">
            <AnimatePresence initial={false}>
              {rows.map((e) => (
                <li key={e.id} className="flex min-h-11 items-center gap-3 border-t border-line-soft px-4 text-[13px]">
                  <motion.span {...m.dotIn} className="inline-flex">
                    <StatusDot className={group.dot} />
                  </motion.span>
                  <span className="w-10 shrink-0 font-mono text-xs tabular-nums text-fg-faint">#{e.id}</span>
                  <span className="min-w-0 flex-1 truncate text-fg-secondary" title={e.text}>{e.text}</span>
                  <span className="hidden shrink-0 text-fg-faint sm:inline">{e.spread_risk} spread</span>
                  <span className="w-14 shrink-0 text-right tabular-nums text-fg-secondary">{(e.veracity_score * 100).toFixed(1)}%</span>
                  <span className="hidden shrink-0 whitespace-nowrap text-right tabular-nums text-fg-faint md:inline">
                    {timeFormat.format(new Date(e.created_at))}
                  </span>
                </li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

export default function GroupedHistory({ items, total, loading, error, clearing, onClear, onRetry }) {
  const [confirming, setConfirming] = useState(false);
  const misinfo = items.filter((e) => e.veracity_label === 'misinformation').length;

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    // The BOM at the start makes Excel read the file as UTF-8
    downloadTextFile(`misinfo-recent-checks-${stamp}.csv`, `﻿${historyToCsv(items)}`, 'text/csv;charset=utf-8');
  };

  const confirmClear = async () => {
    await onClear();
    setConfirming(false);
  };

  return (
    <section aria-labelledby="linear-history-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>03 · Recent checks</Eyebrow>
          <h2 id="linear-history-title" className="mt-2 text-xl font-[590] tracking-[-0.015em] text-fg">
            Recent checks <span className="font-[400] text-fg-muted">on this server</span>
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            {total} {total === 1 ? 'check' : 'checks'}, {misinfo} flagged as misinformation. Updates after every check.
          </p>
        </div>
        {items.length > 0 && !confirming && (
          <div className="flex gap-1">
            <button type="button" onClick={exportCsv} className={`${button} border border-line bg-surface text-fg hover:bg-hover`}>
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
            <button type="button" onClick={() => setConfirming(true)} className={`${button} text-fg-muted hover:bg-hover hover:text-fg`}>
              <Trash2 size={14} aria-hidden="true" /> Clear
            </button>
          </div>
        )}
      </div>

      {confirming && (
        <div role="alertdialog" aria-labelledby="linear-clear-text" className="mt-4 flex flex-wrap items-center gap-3 rounded-control border border-misinfo-line bg-misinfo-wash p-3 text-sm">
          <p id="linear-clear-text" className="text-misinfo-text">Delete all {total} recent checks from the server? This cannot be undone.</p>
          <div className="flex gap-1">
            <button type="button" onClick={confirmClear} disabled={clearing} className={`${button} bg-misinfo-strong text-on-accent hover:bg-misinfo`}>
              {clearing ? 'Deleting...' : 'Delete'}
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={clearing} autoFocus className={`${button} border border-line bg-surface text-fg`}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control border border-caution-line bg-caution-wash p-3 text-sm text-caution-text">
          <span>{error}</span>
          <button type="button" onClick={onRetry} className={`${button} underline`}>Try again</button>
        </div>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-fg-faint">Loading recent checks...</p>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-card border border-dashed border-line-strong p-6 text-center text-sm text-fg-muted">
          No checks yet. Try one of the sample claims above.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 lg:grid-cols-12 lg:items-start">
          <div className="rounded-card border border-line bg-surface p-5 lg:col-span-5">
            <h3 className="text-[13px] font-[510] text-fg">Chance of misinformation, last {Math.min(items.length, 20)} checks</h3>
            <p className="mt-0.5 text-xs text-fg-muted">Newest on the right. Above the dashed 50% line means flagged.</p>
            <HistoryTrendChart items={items} />
          </div>
          <ul className="overflow-hidden rounded-card border border-line bg-surface lg:col-span-7" aria-label="Recent checks by verdict, newest first">
            {GROUPS.map((g) => {
              const rows = items.filter((e) => e.veracity_label === g.label);
              return rows.length ? <Group key={g.label} group={g} rows={rows} /> : null;
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

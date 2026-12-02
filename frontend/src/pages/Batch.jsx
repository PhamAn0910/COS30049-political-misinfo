// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Batch analysis page: upload a CSV, check it, run the model on every row, visualise and export the results
// Key Interface/Contract: Integrates `useBatchSession` (the app-wide `useBatchPredict` state: POST /api/predict/batch,
//   POST /api/network/build, kept when the user visits another page) with Recharts charts,
//   CSV export and, for files with user_id and reply_to_user_id columns, a live `NetworkGraph` of who replied to whom

import React, { useMemo, useRef, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Upload, Download, Play, Square, RotateCcw } from 'lucide-react';
import ChartCard from '../components/Charts/ChartCard.jsx';
import NetworkGraph from '../components/Charts/NetworkGraph.jsx';
import { COLORS, tooltipProps } from '../components/Charts/chartTheme.js';
import { useBatchSession } from '../hooks/batchSession.jsx';
import { MAX_ROWS, MAX_TEXT_LENGTH, DEMO_NETWORK_CSV, resultsToCsv, sampleCsv } from '../utils/batchCsv.js';
import { downloadTextFile } from '../utils/download.js';
import TwoToneTitle from '../components/common/TwoToneTitle.jsx';
import Kpi from '../components/common/Kpi.jsx';

const PAGE_SIZE = 15;
const FILTERS = [
  ['all', 'All'],
  ['misinformation', 'Misinformation'],
  ['factual', 'Factual'],
  ['error', 'Problems'],
];
const RISK_COLORS = { High: COLORS.bad, Moderate: COLORS.warn, Low: COLORS.good };

const buttonClass =
  'inline-flex items-center gap-2 rounded-control px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50';

// In the batch graph a node's colour is the model's verdict on that user's own posts.
const VERDICT_TEXT = {
  misinformation: 'At least one post flagged as misinformation',
  factual: 'No post flagged as misinformation',
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const postNote = (n) => `${n.flagged} of ${plural(n.posts, 'scored post')} flagged`;

function LegendDot({ color, children }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-3 w-3 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

// The reply network of a conversation file: grows while the batch runs, then gets Louvain communities.
function ReplyNetwork({ graph, communities, running, onRetry }) {
  const [colorBy, setColorBy] = useState('veracity');
  const [selected, setSelected] = useState(null);
  const ready = communities.status === 'done';
  const mode = ready ? colorBy : 'veracity'; // community colours only exist once Louvain has run
  const selectedNode = selected && graph.nodes.find((n) => n.id === selected.id);
  const flaggedUsers = graph.nodes.filter((n) => n.veracity === 'misinformation').length;

  return (
    <section aria-labelledby="reply-network-title" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="reply-network-title" className="text-lg font-semibold text-fg">Reply network</h2>
          <p className="mt-1 max-w-[70ch] text-xs text-fg-subtle" aria-live="polite">
            {plural(graph.nodes.length, 'user')}, {plural(graph.edges.length, 'reply link')}, {plural(flaggedUsers, 'user')} with a flagged post.
            {running && ' A user appears as soon as one of their posts is scored.'}
            {communities.status === 'building' && ' Finding communities...'}
            {ready && ` Louvain found ${communities.count} communities (modularity Q = ${communities.modularity.toFixed(3)}).`}
          </p>
        </div>
        <div className="flex items-center gap-1 text-xs font-semibold text-fg-subtle">
          Colour by
          {[['veracity', 'Verdict'], ['community', 'Community']].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setColorBy(id)}
              disabled={id === 'community' && !ready}
              title={id === 'community' && !ready ? 'Available when the run has finished' : undefined}
              className={`${buttonClass} min-h-11 ${mode === id ? 'bg-accent text-on-accent' : 'border border-line-strong text-fg-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {communities.status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-misinfo-line bg-misinfo-wash p-3 text-sm text-misinfo-title">
          <span>Could not find the communities: {communities.error}</span>
          <button type="button" onClick={onRetry} className={`${buttonClass} border border-line-strong`}>
            <RotateCcw size={12} /> Retry
          </button>
        </div>
      )}

      <NetworkGraph
        nodes={graph.nodes}
        edges={graph.edges}
        colorBy={mode}
        selectedId={selectedNode ? selectedNode.id : null}
        onSelect={setSelected}
        keepLayout
        title="Who replied to whom in your file"
        communityLabels={ready}
        veracityText={VERDICT_TEXT}
        nodeNote={postNote}
        emptyText={running ? 'Waiting for the first scored rows...' : 'No user has a scored post yet.'}
      />

      <div className="flex flex-wrap items-center gap-4 text-xs text-fg-subtle">
        {mode === 'veracity' ? (
          <>
            <LegendDot color={COLORS.bad}>At least one post flagged as misinformation</LegendDot>
            <LegendDot color={COLORS.good}>No post flagged</LegendDot>
          </>
        ) : (
          <span>Fill colour = community; the ring shows the verdict (red ring = a post was flagged).</span>
        )}
        <span>Bigger circle = more people replied with. Hover, drag, scroll to zoom, click to focus a user.</span>
      </div>

      {selectedNode && (
        <p className="text-xs text-fg-secondary">
          <strong>{selectedNode.id}</strong>: {postNote(selectedNode)}, {plural(selected.degree, 'reply link')}
          {ready && `, community ${selectedNode.community}`}.
        </p>
      )}
    </section>
  );
}


function Verdict({ row }) {
  if (row.status === 'pending') return <span className="text-fg-hint">Not analysed</span>;
  if (row.status === 'error') return <span className="text-caution-text">Problem</span>;
  const bad = row.label === 'misinformation';
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${bad ? 'bg-misinfo/20 text-misinfo-title' : 'bg-factual/20 text-factual-title'}`}>
      {bad ? 'Misinformation' : 'Factual'}
    </span>
  );
}

export default function Batch() {
  const {
    fileName, rows, parseError, notice, network, results, running, progress, error, graph, communities,
    loadFile, run, cancel, reset, buildCommunities,
  } = useBatchSession();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('row');
  const [page, setPage] = useState(0);

  const ready = rows.filter((r) => !r.error).length;
  const problems = rows.length - ready;
  const percentDone = progress.total ? Math.round((100 * progress.done) / progress.total) : 0;

  // Headline numbers and chart data
  const summary = useMemo(() => {
    if (!results) return null;
    const ok = results.filter((r) => r.status === 'ok');
    const mis = ok.filter((r) => r.label === 'misinformation').length;
    const risk = { High: 0, Moderate: 0, Low: 0 };
    ok.forEach((r) => {
      if (risk[r.risk] !== undefined) risk[r.risk] += 1;
    });
    return { ok: ok.length, mis, fact: ok.length - mis, notDone: results.length - ok.length, risk };
  }, [results]);

  // Table rows after filter and sort
  const shown = useMemo(() => {
    if (!results) return [];
    let list = results.filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'error') return r.status !== 'ok';
      return r.label === filter;
    });
    if (sortBy === 'confidence') list = [...list].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    return list;
  }, [results, filter, sortBy]);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const pageRows = shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && !running) loadFile(file);
  };

  const exportResults = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    // The BOM at the start makes Excel read the file as UTF-8
    downloadTextFile(`misinfo-batch-results-${stamp}.csv`, `\uFEFF${resultsToCsv(results)}`, 'text/csv;charset=utf-8');
  };

  const pieData = summary
    ? [
        { name: 'Misinformation', value: summary.mis, color: COLORS.bad },
        { name: 'Factual', value: summary.fact, color: COLORS.good },
      ].filter((d) => d.value > 0)
    : [];
  const riskData = summary ? Object.entries(summary.risk).map(([name, value]) => ({ name, value })) : [];

  return (
    <div className="space-y-6">
      <div>
        <TwoToneTitle as="h1" size="display" first="Batch check" second={`up to ${MAX_ROWS} claims at once`} />
        <p className="mt-4 max-w-[70ch] text-sm text-fg-subtle">
          Upload a CSV with up to {MAX_ROWS} claims and get a verdict and spread risk for each one. The first line must name the columns:
          <code className="mx-1 rounded bg-muted px-1">text</code> (required),
          <code className="mx-1 rounded bg-muted px-1">followers</code> and
          <code className="mx-1 rounded bg-muted px-1">verified</code> (optional).
        </p>
        <p className="mt-2 max-w-[70ch] text-sm text-fg-subtle">
          Research teams with a full conversation dataset can add
          <code className="mx-1 rounded bg-muted px-1">user_id</code> and
          <code className="mx-1 rounded bg-muted px-1">reply_to_user_id</code>
          (and optionally <code className="mx-1 rounded bg-muted px-1">thread_id</code>,
          <code className="mx-1 rounded bg-muted px-1">minutes_after_source</code>): a reply network then grows on screen as the rows
          are scored, and its communities are found at the end.
        </p>
        <div className="mt-2 flex flex-wrap gap-x-6">
          <button
            type="button"
            onClick={() => downloadTextFile('sample-claims.csv', sampleCsv(), 'text/csv;charset=utf-8')}
            className="min-h-11 text-xs font-semibold text-accent-text underline-offset-2 hover:underline"
          >
            Download a sample CSV
          </button>
          <a
            href={DEMO_NETWORK_CSV}
            download="pheme-network-demo.csv"
            title="305 real tweets from six PHEME test threads, users anonymised"
            className="inline-flex min-h-11 items-center text-xs font-semibold text-accent-text underline-offset-2 hover:underline"
          >
            Download demo dataset (conversations)
          </a>
        </div>
      </div>

      {/* Upload zone: click, press Enter, or drop a file */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Choose a CSV file"
        onClick={() => !running && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === '') && !running) inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed p-8 text-center text-sm transition-colors ${
          dragging ? 'border-accent-ring bg-accent/10' : 'border-line-strong'
        }`}
      >
        <Upload size={28} className="text-fg-hint" />
        <span className="font-medium text-fg-secondary">
          {fileName ? fileName : 'Drop a CSV file here, or click to choose one'}
        </span>
        <span className="text-xs text-fg-subtle">CSV only, up to 1 MB, {MAX_ROWS} rows, {MAX_TEXT_LENGTH} characters per text</span>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setFilter('all');
              setPage(0);
              loadFile(file);
            }
            e.target.value = ''; // lets the user pick the same file again
          }}
        />
      </div>

      {parseError && (
        <div role="alert" className="rounded-control border border-misinfo-line bg-misinfo-wash p-3 text-sm text-misinfo-title">
          {parseError}
        </div>
      )}

      {notice && (
        <div role="status" className="rounded-control border border-line p-3 text-sm text-fg-secondary">
          {notice}
        </div>
      )}

      {/* Check result before running */}
      {rows.length > 0 && !results && (
        <div className="rounded-card border border-line p-4 text-sm">
          <p className="text-fg-secondary">
            <strong>{rows.length}</strong> rows read: <strong>{ready}</strong> ready
            {problems > 0 && <>, <strong className="text-caution-text">{problems}</strong> with a problem (they will be skipped)</>}.
          </p>
          {network && (
            <p className="mt-1 text-xs text-fg-subtle">
              Conversation columns found: a reply network of {new Set(rows.filter((r) => !r.error).map((r) => r.userId)).size} users
              will grow while the rows are scored.
            </p>
          )}
          {problems > 0 && (
            <p className="mt-1 text-xs text-fg-subtle">Row numbers match your spreadsheet, where row 1 is the header.</p>
          )}
          {problems > 0 && (
            <ul className="mt-2 list-disc pl-5 text-xs text-caution-text">
              {rows.filter((r) => r.error).slice(0, 5).map((r) => (
                <li key={r.row}>Row {r.row}: {r.error}</li>
              ))}
              {problems > 5 && <li>and {problems - 5} more</li>}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={run} disabled={running || ready === 0} className={`${buttonClass} bg-accent text-on-accent hover:bg-accent`}>
              <Play size={14} /> Analyse {ready} rows
            </button>
            <button type="button" onClick={reset} disabled={running} className={`${buttonClass} border border-line-strong text-fg-muted  `}>
              <RotateCcw size={14} /> Choose another file
            </button>
          </div>
        </div>
      )}

      {/* Progress */}
      {running && (
        <div className="space-y-2">
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            className="h-2 w-full rounded bg-track"
          >
            <div className="h-2 rounded bg-accent transition-all" style={{ width: `${percentDone}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs text-fg-subtle">
            <span>Analysed {progress.done} of {progress.total} rows ({percentDone}%)</span>
            <button type="button" onClick={cancel} className={`${buttonClass} border border-line-strong text-fg-muted  `}>
              <Square size={12} /> Stop
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-control border border-misinfo-line bg-misinfo-wash p-3 text-sm text-misinfo-title">
          {error} The rows finished before the problem are shown below. Check that the backend is running, then try again.
        </div>
      )}

      {network && graph && (
        <ReplyNetwork graph={graph} communities={communities} running={running} onRetry={() => buildCommunities(graph)} />
      )}

      {/* Results */}
      {results && summary && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-fg">Results</h2>
            <div className="flex gap-2">
              <button type="button" onClick={exportResults} className={`${buttonClass} bg-accent text-on-accent hover:bg-accent`}>
                <Download size={14} /> Export results (CSV)
              </button>
              <button type="button" onClick={reset} className={`${buttonClass} border border-line-strong text-fg-muted  `}>
                <RotateCcw size={14} /> New file
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi highlight label="Rows analysed" value={summary.ok} hint={`of ${results.length} in the file`} />
            <Kpi label="Misinformation" value={summary.mis} hint={summary.ok ? `${((100 * summary.mis) / summary.ok).toFixed(1)}% of analysed` : ''} />
            <Kpi label="Factual" value={summary.fact} hint={summary.ok ? `${((100 * summary.fact) / summary.ok).toFixed(1)}% of analysed` : ''} />
            <Kpi label="Not analysed" value={summary.notDone} hint="problems or stopped early" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="Verdict split" subtitle="Share of analysed rows by predicted class." empty={pieData.length === 0}>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="75%" paddingAngle={2} isAnimationActive={false}>
                      {pieData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip {...tooltipProps} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Spread risk" subtitle="How many analysed rows fall in each spread-risk level." empty={summary.ok === 0}>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip {...tooltipProps} cursor={{ fill: 'rgba(148,163,184,0.15)' }} formatter={(v) => [v, 'Rows']} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                      {riskData.map((d) => (
                        <Cell key={d.name} fill={RISK_COLORS[d.name]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Table */}
          <div className="rounded-card bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
              <div className="flex flex-wrap gap-1">
                {FILTERS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setFilter(id);
                      setPage(0);
                    }}
                    className={`rounded-control px-3 py-1.5 text-xs font-semibold ${
                      filter === id ? 'bg-accent text-on-accent' : 'border border-line-strong text-fg-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-fg-subtle">
                Sort by
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(0);
                  }}
                  className="rounded-control border border-line-strong bg-surface px-2 py-1 text-xs text-fg-secondary"
                >
                  <option value="row">Spreadsheet row</option>
                  <option value="confidence">Confidence (high first)</option>
                </select>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-fg-subtle">
                  <tr>
                    <th className="px-3 py-2" title="Row in your spreadsheet (row 1 is the header)">Row</th>
                    <th className="px-3 py-2">Text</th>
                    <th className="px-3 py-2">Verdict</th>
                    <th className="px-3 py-2">Confidence</th>
                    <th className="px-3 py-2">Spread risk</th>
                    <th className="px-3 py-2">Expected reach</th>
                    <th className="px-3 py-2">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pageRows.map((r) => (
                    <tr key={r.row}>
                      <td className="px-3 py-2">{r.row}</td>
                      <td className="max-w-xs truncate px-3 py-2" title={r.text}>{r.text}</td>
                      <td className="px-3 py-2"><Verdict row={r} /></td>
                      <td className="px-3 py-2">{r.score != null ? `${(r.score * 100).toFixed(1)}%` : ''}</td>
                      <td className="px-3 py-2">{r.risk ?? ''}</td>
                      <td className="px-3 py-2">{r.reach ?? ''}</td>
                      <td className="px-3 py-2 text-caution-text">{r.error || (r.status === 'pending' ? 'Stopped before this row.' : '')}</td>
                    </tr>
                  ))}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-fg-hint">No rows match this filter.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-line p-3 text-xs text-fg-subtle">
              <span>{shown.length} rows</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className={`${buttonClass} border border-line-strong `}>
                  Previous
                </button>
                <span>Page {page + 1} of {pageCount}</span>
                <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)} className={`${buttonClass} border border-line-strong `}>
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

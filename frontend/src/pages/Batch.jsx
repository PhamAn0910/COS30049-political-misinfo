// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Batch analysis page: upload a CSV, check it, run the model on every row, visualise and export the results
// Key Interface/Contract: Integrates `useBatchPredict` (POST /api/predict/batch) with Recharts charts and CSV export

import React, { useMemo, useRef, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Upload, Download, Play, Square, RotateCcw } from 'lucide-react';
import ChartCard from '../components/Charts/ChartCard.jsx';
import { COLORS, tooltipProps } from '../components/Charts/chartTheme.js';
import { useBatchPredict } from '../hooks/useBatchPredict.js';
import { MAX_ROWS, MAX_TEXT_LENGTH, resultsToCsv, sampleCsv } from '../utils/batchCsv.js';
import { downloadTextFile } from '../utils/download.js';

const PAGE_SIZE = 15;
const FILTERS = [
  ['all', 'All'],
  ['misinformation', 'Misinformation'],
  ['factual', 'Factual'],
  ['error', 'Problems'],
];
const RISK_COLORS = { High: COLORS.bad, Moderate: COLORS.warn, Low: COLORS.good };

const buttonClass =
  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50';

function Kpi({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  );
}

function Verdict({ row }) {
  if (row.status === 'pending') return <span className="text-slate-400">Not analysed</span>;
  if (row.status === 'error') return <span className="text-amber-500">Problem</span>;
  const bad = row.label === 'misinformation';
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${bad ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
      {bad ? 'Misinformation' : 'Factual'}
    </span>
  );
}

export default function Batch() {
  const { fileName, rows, parseError, results, running, progress, error, loadFile, run, cancel, reset } = useBatchPredict();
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Batch Analysis</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Upload a CSV with up to {MAX_ROWS} claims and get a verdict and spread risk for each one. The first line must name the columns:
          <code className="mx-1 rounded bg-slate-100 px-1 dark:bg-slate-800">text</code> (required),
          <code className="mx-1 rounded bg-slate-100 px-1 dark:bg-slate-800">followers</code> and
          <code className="mx-1 rounded bg-slate-100 px-1 dark:bg-slate-800">verified</code> (optional).
        </p>
        <button
          type="button"
          onClick={() => downloadTextFile('sample-claims.csv', sampleCsv(), 'text/csv;charset=utf-8')}
          className="mt-2 text-xs font-semibold text-sky-600 hover:underline"
        >
          Download a sample CSV
        </button>
      </div>

      {/* Upload zone: click, press Enter, or drop a file */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Choose a CSV file"
        onClick={() => !running && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !running) inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center text-sm transition-colors ${
          dragging ? 'border-sky-500 bg-sky-500/10' : 'border-slate-300 dark:border-slate-700'
        }`}
      >
        <Upload size={28} className="text-slate-400" />
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {fileName ? fileName : 'Drop a CSV file here, or click to choose one'}
        </span>
        <span className="text-xs text-slate-500">CSV only, up to 1 MB, {MAX_ROWS} rows, {MAX_TEXT_LENGTH} characters per text</span>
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
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {parseError}
        </div>
      )}

      {/* Check result before running */}
      {rows.length > 0 && !results && (
        <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
          <p className="text-slate-700 dark:text-slate-300">
            <strong>{rows.length}</strong> rows read: <strong>{ready}</strong> ready
            {problems > 0 && <>, <strong className="text-amber-500">{problems}</strong> with a problem (they will be skipped)</>}.
          </p>
          {problems > 0 && (
            <p className="mt-1 text-xs text-slate-500">Row numbers match your spreadsheet, where row 1 is the header.</p>
          )}
          {problems > 0 && (
            <ul className="mt-2 list-disc pl-5 text-xs text-amber-500">
              {rows.filter((r) => r.error).slice(0, 5).map((r) => (
                <li key={r.row}>Row {r.row}: {r.error}</li>
              ))}
              {problems > 5 && <li>and {problems - 5} more</li>}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={run} disabled={running || ready === 0} className={`${buttonClass} bg-sky-600 text-white hover:bg-sky-500`}>
              <Play size={14} /> Analyse {ready} rows
            </button>
            <button type="button" onClick={reset} disabled={running} className={`${buttonClass} border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300`}>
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
            className="h-2 w-full rounded bg-slate-200 dark:bg-slate-800"
          >
            <div className="h-2 rounded bg-sky-600 transition-all" style={{ width: `${percentDone}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Analysed {progress.done} of {progress.total} rows ({percentDone}%)</span>
            <button type="button" onClick={cancel} className={`${buttonClass} border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300`}>
              <Square size={12} /> Stop
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error} The rows finished before the problem are shown below. Check that the backend is running, then try again.
        </div>
      )}

      {/* Results */}
      {results && summary && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Results</h2>
            <div className="flex gap-2">
              <button type="button" onClick={exportResults} className={`${buttonClass} bg-sky-600 text-white hover:bg-sky-500`}>
                <Download size={14} /> Export results (CSV)
              </button>
              <button type="button" onClick={reset} className={`${buttonClass} border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300`}>
                <RotateCcw size={14} /> New file
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi label="Rows analysed" value={summary.ok} hint={`of ${results.length} in the file`} />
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
          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-3 dark:border-slate-800">
              <div className="flex flex-wrap gap-1">
                {FILTERS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setFilter(id);
                      setPage(0);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      filter === id ? 'bg-sky-600 text-white' : 'border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                Sort by
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(0);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <option value="row">Spreadsheet row</option>
                  <option value="confidence">Confidence (high first)</option>
                </select>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500">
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
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {pageRows.map((r) => (
                    <tr key={r.row}>
                      <td className="px-3 py-2">{r.row}</td>
                      <td className="max-w-xs truncate px-3 py-2" title={r.text}>{r.text}</td>
                      <td className="px-3 py-2"><Verdict row={r} /></td>
                      <td className="px-3 py-2">{r.score != null ? `${(r.score * 100).toFixed(1)}%` : ''}</td>
                      <td className="px-3 py-2">{r.risk ?? ''}</td>
                      <td className="px-3 py-2">{r.reach ?? ''}</td>
                      <td className="px-3 py-2 text-amber-500">{r.error || (r.status === 'pending' ? 'Stopped before this row.' : '')}</td>
                    </tr>
                  ))}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-slate-400">No rows match this filter.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800">
              <span>{shown.length} rows</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className={`${buttonClass} border border-slate-300 dark:border-slate-700`}>
                  Previous
                </button>
                <span>Page {page + 1} of {pageCount}</span>
                <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)} className={`${buttonClass} border border-slate-300 dark:border-slate-700`}>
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

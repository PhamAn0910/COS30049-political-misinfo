// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Social graph exploration page: filters, search, colour mode, legend, summary numbers and a details panel
// Key Interface/Contract: Integrates the `useCascades` hook (GET /api/cascades/network, required, and /communities/summary, optional) with `NetworkGraph.jsx`

import React, { useMemo, useState } from 'react';
import NetworkGraph from '../components/Charts/NetworkGraph.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { useCascades } from '../hooks/useCascades.js';
import { COLORS, communityColor } from '../components/Charts/chartTheme.js';

const fieldClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';

// Small labelled stat box for the side panel
function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}

// The graph is required; the community summary only feeds the note under the side panel, so the page still works without it.
const NETWORK_PARTS = ['network', 'summary'];

export default function Network() {
  const { network, communitySummary, loading, errors, refetch } = useCascades(NETWORK_PARTS);
  const error = errors.network;
  const [veracity, setVeracity] = useState('all');     // 'all' | 'factual' | 'misinformation'
  const [community, setCommunity] = useState('all');   // 'all' | community id
  const [colorBy, setColorBy] = useState('community'); // 'community' | 'veracity'
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);      // the node the user clicked

  // Community ids present in the sample (for the filter dropdown)
  const communityIds = useMemo(
    () => [...new Set((network?.nodes || []).map((n) => n.community))].sort((a, b) => a - b),
    [network]
  );

  // Apply the filters. An edge is kept only if BOTH of its users are still visible.
  const visible = useMemo(() => {
    const nodes = (network?.nodes || []).filter(
      (n) => (veracity === 'all' || n.veracity === veracity) && (community === 'all' || n.community === community)
    );
    const ids = new Set(nodes.map((n) => n.id));
    const edges = (network?.edges || []).filter((e) => ids.has(e.source) && ids.has(e.target));
    return { nodes, edges };
  }, [network, veracity, community]);

  // The strongest links of the selected user (most replies exchanged first)
  const selectedLinks = useMemo(() => {
    if (!selected) return [];
    return visible.edges
      .filter((e) => e.source === selected.id || e.target === selected.id)
      .map((e) => ({ other: e.source === selected.id ? e.target : e.source, weight: e.weight }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 5);
  }, [selected, visible]);

  if (loading) {
    return <LoadingSpinner label="Loading the user interaction graph..." />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
        <p className="font-semibold">Could not load the network data.</p>
        <p className="mt-1">{error}</p>
        <p className="mt-1">Check that the backend is running on port 8000, then try again.</p>
        <button
          type="button"
          onClick={refetch}
          className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
        >
          Retry
        </button>
      </div>
    );
  }

  const misinfoCount = visible.nodes.filter((n) => n.veracity === 'misinformation').length;
  const misinfoPct = visible.nodes.length ? ((100 * misinfoCount) / visible.nodes.length).toFixed(0) : '0';

  // Filters and selection must reset together, otherwise the details panel could show a hidden user.
  const onVeracity = (e) => { setVeracity(e.target.value); setSelected(null); };
  const onCommunity = (e) => { setCommunity(e.target.value === 'all' ? 'all' : Number(e.target.value)); setSelected(null); };
  const resetFilters = () => { setVeracity('all'); setCommunity('all'); setSearch(''); setSelected(null); };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Echo Chamber & User Interaction Graph
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Each circle is a Twitter user and each line means two users replied to each other. Louvain clustering groups users who talk mostly among themselves into communities (echo chambers).
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          Veracity
          <select value={veracity} onChange={onVeracity} className={fieldClass}>
            <option value="all">All users</option>
            <option value="factual">Factual only</option>
            <option value="misinformation">Joined false threads</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          Community
          <select value={community} onChange={onCommunity} className={fieldClass}>
            <option value="all">All communities</option>
            {communityIds.map((id) => (
              <option key={id} value={id}>Community {id}</option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          Find user
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. u875"
            maxLength={30}
            className={`${fieldClass} w-32`}
          />
        </label>

        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
          Colour by
          {['community', 'veracity'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setColorBy(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs capitalize ${
                colorBy === mode
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <button type="button" onClick={resetFilters} className="text-xs font-semibold text-sky-600 hover:underline">
          Reset filters
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <NetworkGraph
            nodes={visible.nodes}
            edges={visible.edges}
            colorBy={colorBy}
            searchTerm={search}
            selectedId={selected?.id ?? null}
            onSelect={setSelected}
          />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Scroll to zoom, drag the background to pan, drag a circle to move it, hover to highlight its neighbours, click to select.
          </p>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Users shown" value={visible.nodes.length} />
            <Stat label="Reply links" value={visible.edges.length} />
            <Stat label="Joined false threads" value={`${misinfoPct}%`} />
          </div>

          {/* Legend */}
          <div className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
            <h5 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">How to read it</h5>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border-2" style={{ borderColor: COLORS.bad }} /> Red ring: user joined at least one false-rumour thread
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border-2" style={{ borderColor: COLORS.good }} /> Green ring: no false-rumour thread
              </li>
              <li>Bigger circle = more reply links. Thicker line = more replies exchanged.</li>
            </ul>
            {colorBy === 'community' && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                {communityIds.map((id) => (
                  <span key={id} className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: communityColor(id) }} /> {id}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Selected user */}
          <div className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
            <h5 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Selected user</h5>
            {selected ? (
              <div className="space-y-1 text-slate-600 dark:text-slate-400">
                <div className="font-semibold text-slate-900 dark:text-slate-100">{selected.label}</div>
                <div>Community {selected.community}</div>
                <div>{selected.veracity === 'misinformation' ? 'Joined at least one false-rumour thread' : 'No false-rumour threads'}</div>
                <div>{selected.degree} reply links, {selected.strength} replies exchanged</div>
                {selectedLinks.length > 0 && (
                  <div className="pt-1">
                    <div className="font-semibold">Strongest links</div>
                    <ul>
                      {selectedLinks.map((l) => (
                        <li key={l.other}>{l.other}: {l.weight} {l.weight === 1 ? 'reply' : 'replies'}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <button type="button" onClick={() => setSelected(null)} className="pt-1 font-semibold text-sky-600 hover:underline">
                  Clear selection
                </button>
              </div>
            ) : (
              <p className="text-slate-500">Click a circle to see its details.</p>
            )}
          </div>

          {/* Honest note about the data */}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            This is a sample: the 30 best-connected users of each of the 10 largest communities, so it does not represent all users.
            {communitySummary && (
              <> Louvain found {communitySummary.communities} communities on the full user graph (modularity {communitySummary.modularity}).</>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

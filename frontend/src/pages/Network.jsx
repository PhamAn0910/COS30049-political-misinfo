// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Social graph exploration page: filters, search, colour mode, legend, summary numbers and a details panel
// Key Interface/Contract: Integrates the `useCascades` hook (GET /api/cascades/network, required, and /communities/summary, optional) with `NetworkGraph.jsx`

import React, { useMemo, useState } from 'react';
import NetworkGraph from '../components/Charts/NetworkGraph.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { useCascades } from '../hooks/useCascades.js';
import { COLORS, communityColor } from '../components/Charts/chartTheme.js';
import TwoToneTitle from '../components/common/TwoToneTitle.jsx';

const fieldClass =
  'min-h-11 rounded-control border border-line-strong bg-surface px-3 text-xs text-fg-secondary';

// Small labelled stat box for the side panel
function Stat({ label, value }) {
  return (
    <div className="rounded-control border border-line p-3">
      <div className="text-[11px] font-medium text-fg-subtle">{label}</div>
      <div className="text-lg font-bold text-fg">{value}</div>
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
      <div className="rounded-control border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-title">
        <p className="font-semibold">Could not load the network data.</p>
        <p className="mt-1">{error}</p>
        <p className="mt-1">Check that the backend is running on port 8000, then try again.</p>
        <button
          type="button"
          onClick={refetch}
          className="mt-3 min-h-11 rounded-control bg-misinfo-strong px-3 text-xs font-semibold text-on-accent hover:bg-misinfo"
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
        <TwoToneTitle as="h1" size="display" first="Echo chambers" second="who replies to whom" />
        <p className="mt-4 max-w-[70ch] text-sm text-fg-subtle">
          Each circle is a Twitter user and each line means two users replied to each other. Louvain clustering groups users who talk mostly among themselves into communities (echo chambers).
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-fg-subtle">
          Veracity
          <select value={veracity} onChange={onVeracity} className={fieldClass}>
 <option value="all">All users</option>
            <option value="factual">Factual only</option>
            <option value="misinformation">Joined false threads</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-fg-subtle">
          Community
          <select value={community} onChange={onCommunity} className={fieldClass}>
 <option value="all">All communities</option>
            {communityIds.map((id) => (
              <option key={id} value={id}>Community {id}</option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-fg-subtle">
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

        <div className="flex items-center gap-1 text-xs font-semibold text-fg-subtle">
          Colour by
          {['community', 'veracity'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setColorBy(mode)}
              className={`min-h-11 rounded-control px-3 text-xs capitalize ${
                colorBy === mode
                  ? 'bg-accent text-on-accent'
                  : 'border border-line-strong text-fg-muted'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <button type="button" onClick={resetFilters} className="min-h-11 text-xs font-semibold text-accent-text underline-offset-2 hover:underline">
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
          <p className="mt-2 text-xs text-fg-subtle">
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
          <div className="rounded-card border border-line p-4 text-xs">
            <h5 className="mb-2 text-sm font-semibold text-fg-secondary">How to read it</h5>
            <ul className="space-y-1.5 text-fg-muted">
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
                  <span key={id} className="flex items-center gap-1 text-fg-muted">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: communityColor(id) }} /> {id}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Selected user */}
          <div className="rounded-card border border-line p-4 text-xs">
            <h5 className="mb-2 text-sm font-semibold text-fg-secondary">Selected user</h5>
            {selected ? (
              <div className="space-y-1 text-fg-muted">
                <div className="font-semibold text-fg">{selected.label}</div>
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
                <button type="button" onClick={() => setSelected(null)} className="pt-1 font-semibold text-accent-text hover:underline">
                  Clear selection
                </button>
              </div>
            ) : (
              <p className="text-fg-subtle">Click a circle to see its details.</p>
            )}
          </div>

          {/* Honest note about the data */}
          <p className="text-xs text-fg-subtle">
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

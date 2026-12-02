// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: D3 force-directed graph of user interactions and echo chambers (zoom, pan, drag, hover highlight, tooltip, click-to-select)
// Key Interface/Contract: Accepts `{ nodes, edges, colorBy, searchTerm, selectedId, onSelect }`.
//   nodes: { id, label, community, veracity }   edges: { source, target, weight }   (the shape returned by GET /api/cascades/network)
//   Optional, used by the Batch page's live graph: `title`, `keepLayout` (new data keeps node positions and zoom, and the
//   layout settles on screen instead of jumping), `communityLabels`, `veracityText` and `nodeNote(node)` for the tooltip.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { ZoomIn, ZoomOut, RotateCcw, Download } from 'lucide-react';
import { COLORS, TOOLTIP, communityColor } from './chartTheme.js';
import { downloadTextFile } from '../../utils/download.js';

const VERACITY_COLOR = { factual: COLORS.good, misinformation: COLORS.bad };
const DEFAULT_VERACITY_TEXT = {
  misinformation: 'Joined at least one false-rumour thread',
  factual: 'No false-rumour threads',
};

export default function NetworkGraph({
  nodes = [],
  edges = [],
  colorBy = 'community', // 'community' or 'veracity'
  searchTerm = '',
  selectedId = null,
  onSelect,
  title = 'User Interaction & Echo Chamber Graph (PHEME)',
  keepLayout = false,
  communityLabels = true,
  veracityText = DEFAULT_VERACITY_TEXT,
  nodeNote,
  emptyText = 'No users match the current filters.',
}) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const zoomRef = useRef(null);          // the d3.zoom behaviour, so the +/- buttons can drive it
  const applyStylesRef = useRef(() => {}); // repaints colours/opacity without restarting the layout
  const hoverRef = useRef(null);         // id of the node under the mouse
  const propsRef = useRef({});           // latest props, readable from inside D3 callbacks
  const onSelectRef = useRef(onSelect);
  const positionsRef = useRef(new Map()); // last known x/y per node id, used when `keepLayout` is on
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [tip, setTip] = useState(null);  // tooltip state: { x, y, node }

  propsRef.current = { colorBy, searchTerm, selectedId };
  onSelectRef.current = onSelect;

  // 1) Measure the container, so the graph always fills it (also after the window is resized).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: Math.round(entry.contentRect.width), h: Math.round(entry.contentRect.height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 2) Build the graph. Runs when the data or the size changes.
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return undefined;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.on('.zoom', null).on('click', null);

    const { w, h } = size;
    if (w === 0 || h === 0 || nodes.length === 0) return undefined;
    svg.attr('width', w).attr('height', h);

    // D3 changes the objects it receives (adds x/y and swaps link ids for node objects),
    // so it works on copies and the data held by React stays untouched.
    const simNodes = nodes.map((n) => ({ ...n, degree: 0, strength: 0 }));
    const placed = keepLayout ? positionsRef.current : new Map();
    simNodes.forEach((n) => {
      const p = placed.get(n.id);
      if (p) {
        n.x = p.x;
        n.y = p.y;
      }
    });
    const resumed = simNodes.some((n) => n.x !== undefined); // part of this graph was already on screen
    const ids = new Set(simNodes.map((n) => n.id));
    const simLinks = edges.filter((e) => ids.has(e.source) && ids.has(e.target)).map((e) => ({ ...e }));

    // Per-node facts: number of neighbours (degree), replies exchanged (strength) and who the neighbours are.
    const byId = new Map(simNodes.map((n) => [n.id, n]));
    const neighbors = new Map(simNodes.map((n) => [n.id, new Set()]));
    simLinks.forEach((l) => {
      const a = byId.get(l.source);
      const b = byId.get(l.target);
      a.degree += 1;
      b.degree += 1;
      a.strength += l.weight;
      b.strength += l.weight;
      neighbors.get(l.source).add(l.target);
      neighbors.get(l.target).add(l.source);
    });

    // A newcomer starts next to a neighbour that is already on screen (or near the middle), so it grows out of the graph.
    if (resumed) {
      simNodes.forEach((n, i) => {
        if (n.x !== undefined) return;
        const anchor = [...neighbors.get(n.id)].map((id) => byId.get(id)).find((m) => m.x !== undefined);
        const angle = i * 2.39996; // golden angle: neighbouring newcomers spread out instead of stacking
        n.x = (anchor ? anchor.x : w / 2) + 12 * Math.cos(angle);
        n.y = (anchor ? anchor.y : h / 2) + 12 * Math.sin(angle);
      });
    }

    // Bigger circle = more connected user.
    const maxDegree = d3.max(simNodes, (d) => d.degree) || 1;
    const radius = d3.scaleSqrt().domain([0, maxDegree]).range([5, 16]);

    // Each community is pulled towards its own spot on a ring, so echo chambers show up as separate clusters.
    const communities = [...new Set(simNodes.map((n) => n.community))].sort((a, b) => a - b);
    const ring = Math.min(w, h) * 0.32;
    const centre = new Map(
      communities.map((c, i) => {
        if (communities.length === 1) return [c, { x: w / 2, y: h / 2 }];
        const angle = (2 * Math.PI * i) / communities.length - Math.PI / 2;
        return [c, { x: w / 2 + ring * Math.cos(angle), y: h / 2 + ring * Math.sin(angle) }];
      })
    );

    const simulation = d3
      .forceSimulation(simNodes)
      .force('link', d3.forceLink(simLinks).id((d) => d.id).distance(40).strength(0.5))
      .force('charge', d3.forceManyBody().strength(-60))
      .force('collide', d3.forceCollide().radius((d) => radius(d.degree) + 3))
      .force('x', d3.forceX((d) => centre.get(d.community).x).strength(0.15))
      .force('y', d3.forceY((d) => centre.get(d.community).y).strength(0.15))
      .stop(); // we run the first ticks ourselves, below, so the graph appears already settled

    // Everything is drawn inside one group, so zoom and pan only have to transform that group.
    const root = svg.append('g');
    const zoom = d3
      .zoom()
      .scaleExtent([0.3, 6])
      .on('zoom', (event) => root.attr('transform', event.transform));
    svg.call(zoom).on('dblclick.zoom', null);
    zoomRef.current = zoom;
    if (keepLayout) root.attr('transform', d3.zoomTransform(svgEl)); // keep the user's zoom and pan across updates
    svg.on('click', () => onSelectRef.current?.(null)); // click on empty space clears the selection

    const communityNodes = d3.group(simNodes, (d) => d.community);
    const communityLabel = root
      .append('g')
      .selectAll('text')
      .data(communities)
      .join('text')
      .attr('text-anchor', 'middle')
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .attr('fill', COLORS.tfidf)
      .attr('pointer-events', 'none')
      .attr('display', communityLabels ? null : 'none')
      .text((c) => `Community ${c}`);

    const link = root
      .append('g')
      .attr('stroke', COLORS.tfidf)
      .selectAll('line')
      .data(simLinks)
      .join('line')
      .attr('stroke-width', (d) => Math.min(4, 0.8 + Math.sqrt(d.weight)));

    const drag = d3
      .drag()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    const node = root
      .append('g')
      .selectAll('circle')
      .data(simNodes)
      .join('circle')
      .attr('r', (d) => radius(d.degree))
      .style('cursor', 'pointer')
      .call(drag)
      .on('mouseenter', (event, d) => {
        hoverRef.current = d.id;
        applyStyles();
      })
      .on('mousemove', (event, d) => {
        const [x, y] = d3.pointer(event, containerRef.current);
        setTip({ x, y, node: d });
      })
      .on('mouseleave', () => {
        hoverRef.current = null;
        applyStyles();
        setTip(null);
      })
      .on('click', (event, d) => {
        event.stopPropagation();
        const same = propsRef.current.selectedId === d.id;
        onSelectRef.current?.(
          same ? null : { id: d.id, label: d.label, community: d.community, veracity: d.veracity, degree: d.degree, strength: d.strength }
        );
      });

    // Colours and fading depend on props and hover, so they live in one function that can run on its own.
    function applyStyles() {
      const { colorBy: mode, searchTerm: search, selectedId: selected } = propsRef.current;
      const focusId = hoverRef.current ?? selected;
      const term = (search || '').trim().toLowerCase();
      const matches = term
        ? new Set(simNodes.filter((n) => n.label.toLowerCase().includes(term)).map((n) => n.id))
        : null;
      const inFocus = (id) => !focusId || id === focusId || neighbors.get(focusId)?.has(id);

      node
        .attr('fill', (d) => (mode === 'community' ? communityColor(d.community) : VERACITY_COLOR[d.veracity]))
        // In community mode the ring still shows veracity: red ring = joined at least one false thread.
        .attr('stroke', (d) => {
          if (d.id === selected) return '#facc15';
          return mode === 'community' ? VERACITY_COLOR[d.veracity] : '#e2e8f0';
        })
        .attr('stroke-width', (d) => (d.id === selected ? 4 : 2))
        .attr('opacity', (d) => (inFocus(d.id) && (!matches || matches.has(d.id)) ? 1 : 0.12));

      link.attr('stroke-opacity', (l) => {
        if (!focusId) return 0.4;
        return l.source.id === focusId || l.target.id === focusId ? 0.9 : 0.04;
      });
    }
    applyStylesRef.current = applyStyles;

    function ticked() {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);
      node.attr('cx', (d) => d.x).attr('cy', (d) => d.y);
      communityLabel
        .attr('x', (c) => d3.mean(communityNodes.get(c), (n) => n.x))
        .attr('y', (c) => d3.min(communityNodes.get(c), (n) => n.y) - 14);
      if (keepLayout) simNodes.forEach((n) => positionsRef.current.set(n.id, { x: n.x, y: n.y }));
    }

    if (resumed) {
      // Part of the graph is already on screen: let it settle visibly from where it was instead of jumping.
      ticked();
      applyStyles();
      simulation.on('tick', ticked).alpha(0.5).restart();
    } else {
      for (let i = 0; i < 150; i += 1) simulation.tick(); // settle the layout before the first paint
      ticked();
      applyStyles();
      simulation.on('tick', ticked); // from now on only dragging wakes the simulation up
    }

    return () => {
      simulation.stop();
    };
  }, [nodes, edges, size, keepLayout, communityLabels]);

  // 3) Colour mode, search text or selection changed: repaint only, do not rebuild the layout.
  useEffect(() => {
    applyStylesRef.current();
  }, [colorBy, searchTerm, selectedId]);

  // Zoom buttons
  const zoomBy = useCallback((factor) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(250).call(zoomRef.current.scaleBy, factor);
  }, []);
  const resetView = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(300).call(zoomRef.current.transform, d3.zoomIdentity);
  }, []);

  // Save what is on screen now (including the current zoom and pan) as a standalone SVG picture.
  const exportSvg = useCallback(() => {
    const svgEl = svgRef.current;
    if (!svgEl || nodes.length === 0) return;
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // The page is dark, so the picture gets the same dark background instead of a transparent one.
    const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    background.setAttribute('width', '100%');
    background.setAttribute('height', '100%');
    background.setAttribute('fill', TOOLTIP.background);
    clone.insertBefore(background, clone.firstChild);
    downloadTextFile('echo-chamber-graph.svg', new XMLSerializer().serializeToString(clone), 'image/svg+xml;charset=utf-8');
  }, [nodes.length]);

  const buttonClass =
    'inline-flex h-11 w-11 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-hover hover:text-fg';

  return (
    <div className="rounded-card bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <h4 className="text-sm font-semibold text-fg-secondary">
          {title}
        </h4>
        <div className="flex gap-1">
          <button type="button" className={buttonClass} onClick={() => zoomBy(1.4)} title="Zoom in" aria-label="Zoom in">
            <ZoomIn size={16} />
          </button>
          <button type="button" className={buttonClass} onClick={() => zoomBy(1 / 1.4)} title="Zoom out" aria-label="Zoom out">
            <ZoomOut size={16} />
          </button>
          <button type="button" className={buttonClass} onClick={resetView} title="Reset view" aria-label="Reset view">
            <RotateCcw size={16} />
          </button>
          <button type="button" className={buttonClass} onClick={exportSvg} title="Download as SVG" aria-label="Download the graph as an SVG image">
            <Download size={16} />
          </button>
        </div>
      </div>

      <div ref={containerRef} className="relative h-[60vh] min-h-[380px] w-full overflow-hidden">
        <svg ref={svgRef} className="block h-full w-full" role="img" aria-label="Force-directed graph of user reply interactions" />

        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-fg-hint">
            {emptyText}
          </div>
        )}

        {tip && (
          <div
            className="pointer-events-none absolute z-10 w-56 rounded-control border p-2 text-xs shadow-lg"
            style={{
              background: TOOLTIP.background,
              borderColor: TOOLTIP.border,
              color: TOOLTIP.text,
              left: Math.min(tip.x + 14, Math.max(0, size.w - 230)),
              top: Math.min(tip.y + 14, Math.max(0, size.h - 110)),
            }}
          >
            <div className="font-semibold">{tip.node.label}</div>
            {communityLabels && <div>Community {tip.node.community}</div>}
            <div style={{ color: tip.node.veracity === 'misinformation' ? TOOLTIP.bad : TOOLTIP.good }}>
              {veracityText[tip.node.veracity]}
            </div>
            {nodeNote && <div>{nodeNote(tip.node)}</div>}
            <div>
              {tip.node.degree} reply links, {tip.node.strength} replies exchanged
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: State and flow of a batch analysis: read the file, send it in small chunks, collect results, support cancel;
//   for conversation files, grow a reply network chunk by chunk and find its communities when the run ends
// Key Interface/Contract: Consumes `predictBatchApi` (POST /api/predict/batch) and `buildNetworkApi` (POST /api/network/build); returns
//   { fileName, rows, parseError, notice, network, results, running, progress, error, graph, communities,
//     loadFile, run, cancel, reset, buildCommunities }

import { useState, useCallback, useRef } from 'react';
import { predictBatchApi, buildNetworkApi } from '../services/api.js';
import { parseBatchCsv, CHUNK_SIZE, NETWORK_CHUNK_SIZE } from '../utils/batchCsv.js';

const NO_COMMUNITIES = { status: 'idle', count: null, modularity: null, error: null };

// Running tally of the reply network: who has been scored, and how many replies link each pair of users.
function createNetworkTally() {
  const users = new Map(); // user id -> { posts, flagged }
  const links = new Map(); // "a|b" (sorted) -> { source, target, weight }
  return {
    addScored(userId, label) {
      const u = users.get(userId) || { posts: 0, flagged: 0 };
      u.posts += 1;
      if (label === 'misinformation') u.flagged += 1;
      users.set(userId, u);
    },
    addReply(from, to) {
      if (!to || from === to) return; // a reply to oneself is a thread continuation, not a link between two users
      const [a, b] = from < to ? [from, to] : [to, from];
      const key = `${a}|${b}`;
      const link = links.get(key) || { source: a, target: b, weight: 0 };
      link.weight += 1;
      links.set(key, link);
    },
    // A user appears once at least one of their posts is scored; a link once both of its users have appeared.
    // Until communities are found every user sits in community 0, which the graph does not label.
    snapshot() {
      const nodes = [...users].map(([id, u]) => ({
        id,
        label: id,
        community: 0,
        veracity: u.flagged > 0 ? 'misinformation' : 'factual',
        posts: u.posts,
        flagged: u.flagged,
      }));
      const edges = [...links.values()].filter((l) => users.has(l.source) && users.has(l.target)).map((l) => ({ ...l }));
      return { nodes, edges };
    },
  };
}

export function useBatchPredict() {
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState([]);              // rows read from the file, with their own validation error if any
  const [parseError, setParseError] = useState(null); // the file itself could not be used
  const [notice, setNotice] = useState(null);         // something worth knowing about the file that does not block it
  const [network, setNetwork] = useState(false);      // the file has user_id and reply_to_user_id, so a graph is drawn
  const [results, setResults] = useState(null);       // rows merged with the server's answers
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState(null);           // a request failed (server down, model missing...)
  const [graph, setGraph] = useState(null);           // { nodes, edges } of the reply network, grown during the run
  const [communities, setCommunities] = useState(NO_COMMUNITIES);
  const cancelRef = useRef(false);
  const graphRunRef = useRef(0); // ignores a community answer that arrives after the user moved on to another file

  const clearGraph = useCallback(() => {
    graphRunRef.current += 1;
    setGraph(null);
    setCommunities(NO_COMMUNITIES);
  }, []);

  const reset = useCallback(() => {
    setFileName('');
    setRows([]);
    setParseError(null);
    setNotice(null);
    setNetwork(false);
    setResults(null);
    setProgress({ done: 0, total: 0 });
    setError(null);
    clearGraph();
  }, [clearGraph]);

  const loadFile = useCallback(async (file) => {
    setResults(null);
    setError(null);
    setProgress({ done: 0, total: 0 });
    clearGraph();
    setFileName(file.name);
    const parsed = await parseBatchCsv(file);
    setRows(parsed.rows);
    setParseError(parsed.error);
    setNotice(parsed.notice);
    setNetwork(parsed.network);
  }, [clearGraph]);

  // Ask the backend for Louvain communities of the graph as it stands, then recolour it. Also used by the Retry button.
  const buildCommunities = useCallback(async (current) => {
    if (!current || current.nodes.length === 0) return;
    const runId = graphRunRef.current;
    setCommunities({ ...NO_COMMUNITIES, status: 'building' });
    try {
      const data = await buildNetworkApi(
        current.nodes.map((n) => ({ id: n.id, veracity: n.veracity })),
        current.edges.map((e) => ({ source: e.source, target: e.target, weight: e.weight }))
      );
      if (runId !== graphRunRef.current) return;
      const counts = new Map(current.nodes.map((n) => [n.id, n]));
      setGraph({
        nodes: data.nodes.map((n) => ({ ...n, posts: counts.get(n.id)?.posts, flagged: counts.get(n.id)?.flagged })),
        edges: data.edges,
      });
      setCommunities({ status: 'done', count: data.communities, modularity: data.modularity, error: null });
    } catch (err) {
      if (runId !== graphRunRef.current) return;
      setCommunities({ ...NO_COMMUNITIES, status: 'error', error: err.message || 'Could not find the communities.' });
    }
  }, []);

  const run = useCallback(async () => {
    const toSend = rows.filter((r) => !r.error);
    if (toSend.length === 0) return;

    setRunning(true);
    setError(null);
    setResults(null);
    clearGraph();
    cancelRef.current = false;
    setProgress({ done: 0, total: toSend.length });

    // Start from every row: rows with a file problem are already "error", the rest wait as "pending".
    const merged = new Map(rows.map((r) => [r.row, { ...r, status: r.error ? 'error' : 'pending' }]));
    const tally = network ? createNetworkTally() : null;
    const chunkSize = network ? NETWORK_CHUNK_SIZE : CHUNK_SIZE;
    if (tally) setGraph(tally.snapshot());

    try {
      // Send small chunks one after another: each request stays quick and the progress bar moves.
      for (let i = 0; i < toSend.length; i += chunkSize) {
        if (cancelRef.current) break;
        const chunk = toSend.slice(i, i + chunkSize);
        const data = await predictBatchApi(
          chunk.map((r) => ({ row: r.row, text: r.text, user_followers: r.followers, user_verified: r.verified }))
        );
        data.results.forEach((res) => {
          const before = merged.get(res.row);
          merged.set(res.row, {
            ...before,
            status: res.status,
            label: res.veracity_label,
            score: res.veracity_score,
            risk: res.spread_risk,
            reach: res.expected_reach,
            error: res.error || null,
          });
          if (tally) {
            if (res.status === 'ok') tally.addScored(before.userId, res.veracity_label);
            tally.addReply(before.userId, before.replyTo);
          }
        });
        if (tally) setGraph(tally.snapshot());
        setProgress({ done: Math.min(i + chunkSize, toSend.length), total: toSend.length });
      }
    } catch (err) {
      setError(err.message || 'The batch analysis failed.');
    } finally {
      // Show whatever was finished, even after a cancel or an error part-way.
      setResults([...merged.values()]);
      setRunning(false);
    }
    // Communities are found once, on everything that was scored (also after a stop part-way).
    if (tally) buildCommunities(tally.snapshot());
  }, [rows, network, clearGraph, buildCommunities]);

  const cancel = useCallback(() => {
    cancelRef.current = true; // takes effect before the next chunk is sent
  }, []);

  return {
    fileName, rows, parseError, notice, network, results, running, progress, error, graph, communities,
    loadFile, run, cancel, reset, buildCommunities,
  };
}

# Batch upload builds a live reply-network graph

Status: planned (2026-12-02). Deadline for A3: 7 Dec.

## Outcome

On the Batch page, a researcher uploads a CSV that already holds conversation data (who replied to whom).
While the batch runs, a reply-network graph grows on screen chunk by chunk: each user appears when their
posts are scored, coloured by the model's verdict. When the run ends, communities (Louvain) are computed
and the graph can be recoloured by community. A demo CSV built from real PHEME threads ships with the app.

Pitch for the tutor: "for research teams that already have a full conversation dataset like ours".

## Constraints

- Real data only: build the demo CSV from the raw PHEME threads, no invented users or tweets.
- Use threads whose source tweet is in `backend/data/processed/test.csv` (not seen in training).
- Old CSV format (text, followers, verified only) must keep working exactly as today; the graph only
  shows when the relationship columns are present.
- Reuse `frontend/src/components/Charts/NetworkGraph.jsx` as is (it takes `{nodes, edges}`).
- No heavy local runs: 500 rows of DistilBERT inference is fine; nothing longer.
- Batch and Network files belong to Nam (Member 3); tell him before merging.

## Non-goals

- Live scraping from X/Reddit/Bluesky (mention as future work in the report only).
- Changing the Network page or the precomputed `network_sample.json`.

## Steps

1. **Demo CSV** — script `backend/scripts/build_demo_network_csv.py` reads
   `backend/data/pheme_veracity/all-rnr-annotated-threads/*/rumours|non-rumours/<id>/` (gitignored, so a
   worktree must read it from the main checkout), picks test-split threads with rich reply trees, and writes
   at most 500 rows to `frontend/public/samples/pheme-network-demo.csv`, sorted by time so the graph grows
   like the real cascade. Columns: `text, followers, verified, user_id, reply_to_user_id, thread_id,
   minutes_after_source`. Anonymise user ids (`u001`...), mask handles/URLs in text. Aim for 3-6 threads,
   roughly 300-500 rows, several users replying in more than one thread so communities form.
2. **CSV parsing** — `frontend/src/utils/batchCsv.js`: accept the optional relationship columns; validate
   them per row (id format, reply target exists or is empty). Add a "Download demo dataset" link next to
   the existing sample.
3. **Backend graph endpoint** — `POST /api/network/build` (new route + schema, networkx Louvain with a fixed
   seed): input edges plus per-user verdicts, output nodes `{id, label, community, veracity, degree}`,
   edges `{source, target, weight}`, community count and modularity. Validate input (max sizes, self-loops,
   unknown ids) with clear 422 messages.
4. **Live graph on Batch** — `useBatchPredict.js` / `Batch.jsx`: after each chunk returns, add that chunk's
   users and reply links to the graph state and colour by verdict (a user is "misinformation" if any of
   their posts was flagged). Use a smaller chunk size when relationship columns exist (e.g. 20) so the
   graph visibly grows. After the run, call the endpoint once and enable "Colour by community".
   `NetworkGraph` must not restart the whole layout on every chunk if avoidable; if it does, keep it
   acceptable and note it.
5. **Docs** — `docs/api-reference.md` for the new endpoint; README note on the CSV format.

## Acceptance criteria

- Uploading the demo CSV shows the graph growing during the run, with no console errors.
- After the run: community colouring works, hover/zoom/drag/click work as on the Network page.
- The old sample CSV runs exactly as before, with no graph section.
- A CSV with a bad `reply_to_user_id` or malformed id shows a clear per-row problem.
- Backend endpoint rejects bad input with readable 422 errors; `pytest` for it passes.
- `npm run build` and `npm run lint` pass.

## Risks

- Graph layout restarting each chunk looks jumpy: mitigate with smaller graph or keeping node positions.
- Few cross-thread users means Louvain mostly returns one community per thread: acceptable, say so honestly.
- Scope vs deadline: steps 1, 2 and 4 are the demo; step 3 can fall back to computing communities only
  at the end if time runs short.

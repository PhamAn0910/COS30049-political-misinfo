# Role/Owner: Member 2 (ML & Data Engineering Lead)
# Core Responsibility: In-memory store of recent single-claim predictions, read by the verifier page's history table and chart
# Key Interface/Contract: `prediction_history` singleton with add(entry) -> dict, items(limit) -> list (newest first), clear() -> int
#   The store lives in the server process: it is shared by every client and empties when the server restarts.

import threading
from collections import deque
from datetime import datetime, timezone
from typing import Any, Dict, List

# Enough for a demo session; the oldest entry drops out when a new one arrives past this size.
HISTORY_CAPACITY = 200


class PredictionHistory:
    """A bounded, thread-safe list of past predictions. FastAPI may serve requests from several threads."""

    def __init__(self, capacity: int = HISTORY_CAPACITY):
        self.capacity = capacity
        self._entries: deque = deque(maxlen=capacity)
        self._lock = threading.Lock()
        self._next_id = 1

    def add(self, entry: Dict[str, Any]) -> Dict[str, Any]:
        """Store one prediction and return it with its `id` and `created_at` filled in."""
        with self._lock:
            stored = {
                "id": self._next_id,
                "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                **entry,
            }
            self._next_id += 1
            self._entries.append(stored)
            return dict(stored)

    def items(self, limit: int | None = None) -> List[Dict[str, Any]]:
        """Newest first. `limit=None` returns everything."""
        with self._lock:
            # Copies, so a caller cannot change what is stored.
            newest_first = [dict(e) for e in reversed(self._entries)]
        return newest_first if limit is None else newest_first[:limit]

    def clear(self) -> int:
        """Remove every entry and return how many were removed. Ids keep counting up, so they are never reused."""
        with self._lock:
            removed = len(self._entries)
            self._entries.clear()
            return removed

    def __len__(self) -> int:
        with self._lock:
            return len(self._entries)


prediction_history = PredictionHistory()

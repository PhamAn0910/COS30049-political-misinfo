# Role/Owner: Member 2 (ML & Data Engineering Lead)
# Core Responsibility: Build the Batch page's demo conversation CSV from real PHEME reply threads
# Key Interface/Contract: writes frontend/public/samples/pheme-network-demo.csv with the columns
#   text, followers, verified, user_id, reply_to_user_id, thread_id, minutes_after_source (read by utils/batchCsv.js)

"""
The Batch page can draw a reply network when an uploaded CSV says who replied to whom. This script makes a
demo file for that from the raw PHEME veracity release (figshare 6392078, CC BY 4.0, gitignored at
backend/data/pheme_veracity/). Nothing is invented: every row is one real tweet from one of the threads below.

- Only threads whose source tweet is in backend/data/processed/test.csv are used, so the model never saw them
  in training.
- Real user ids become u001, u002, ... (in order of first appearance); handles and links inside the text are
  masked as @USER and [URL], the same masks the model's preprocessor uses.
- A tweet left with no words once links and handles are masked is dropped (the model would reject it anyway).
- A reply whose target user has no tweet in the file keeps an empty reply_to_user_id, so the file never points
  at a user it does not contain.
- Rows are sorted by minutes after their thread's source tweet, so the threads grow side by side on screen
  the way each conversation unfolded.

Run from the repo root (a git worktree has no raw data, so point --raw at the main checkout there):
    python backend/scripts/build_demo_network_csv.py
    python backend/scripts/build_demo_network_csv.py --raw /path/to/main/backend/data/pheme_veracity/all-rnr-annotated-threads
"""

import argparse
import csv
import json
import re
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "backend" / "data" / "pheme_veracity" / "all-rnr-annotated-threads"
TEST = ROOT / "backend" / "data" / "processed" / "test.csv"
OUT = ROOT / "frontend" / "public" / "samples" / "pheme-network-demo.csv"

MAX_ROWS = 500  # the Batch page's per-file limit

# Test-split threads with deep reply trees. The Ferguson threads share repliers with each other and with the
# Charlie Hebdo and Sydney siege threads, so a few users bridge conversations; the last thread is a false rumour.
THREADS = [
    "499682060793937921",  # ferguson, non-rumour
    "499432557906104320",  # ferguson, non-rumour
    "500407038800056321",  # ferguson, non-rumour
    "553204399439642624",  # charliehebdo, non-rumour
    "544404673357021184",  # sydneysiege, non-rumour
    "553493707472011264",  # charliehebdo, false rumour
]

COLUMNS = ["text", "followers", "verified", "user_id", "reply_to_user_id", "thread_id", "minutes_after_source"]

URL = re.compile(r"(?:https?://|www\.)\S+", flags=re.IGNORECASE)
# No look-behind: handles glued to a word ("RT@name", "#tag@name") are masked too, at the cost of masking "f@ck".
MENTION = re.compile(r"@\w+")


def mask(text):
    text = URL.sub("[URL]", text)
    text = MENTION.sub("@USER", text)
    return " ".join(text.split())  # one line per tweet


def has_words(text):
    return re.search(r"[^\W_]", text.replace("[URL]", "").replace("@USER", "")) is not None


def find_thread(raw_dir, thread_id):
    matches = list(raw_dir.glob(f"*/*/{thread_id}"))
    if len(matches) != 1:
        raise SystemExit(f"Thread {thread_id} not found once under {raw_dir} (found {len(matches)}).")
    return matches[0]


def read_thread(thread_dir):
    tweets = []
    for kind in ("source-tweets", "reactions"):
        for f in sorted((thread_dir / kind).glob("*.json")):
            t = json.loads(f.read_text(encoding="utf-8"))
            if kind == "reactions" and str(t["id"]) == thread_dir.name:
                continue  # some threads store their source tweet again under reactions/
            tweets.append({
                "is_source": kind == "source-tweets",
                "user": int(t["user"]["id"]),
                "reply_to": t.get("in_reply_to_user_id"),
                "created_at": parsedate_to_datetime(t["created_at"]),
                "followers": int(t["user"]["followers_count"]),
                "verified": bool(t["user"]["verified"]),
                "text": mask(t.get("full_text") or t["text"]),
            })
    sources = [t for t in tweets if t["is_source"]]
    assert len(sources) == 1, f"{thread_dir.name}: expected one source tweet"
    start = sources[0]["created_at"]
    for t in tweets:
        t["thread"] = thread_dir.name
        t["minutes"] = (t["created_at"] - start).total_seconds() / 60
    return tweets


def build(raw_dir, test_csv):
    with open(test_csv, newline="", encoding="utf-8") as f:
        test_ids = {row["id"] for row in csv.DictReader(f)}
    leaked = [t for t in THREADS if t not in test_ids]
    assert not leaked, f"not in the test split: {leaked}"

    tweets = [t for th in THREADS for t in read_thread(find_thread(raw_dir, th))]
    dropped = sum(1 for t in tweets if not has_words(t["text"]))
    tweets = [t for t in tweets if has_words(t["text"])]
    tweets.sort(key=lambda t: (t["minutes"], t["thread"], t["created_at"]))
    assert len(tweets) <= MAX_ROWS, f"{len(tweets)} rows; the Batch page accepts {MAX_ROWS}"

    key = {}
    for t in tweets:
        key.setdefault(t["user"], f"u{len(key) + 1:03d}")

    rows, unknown_targets = [], 0
    for t in tweets:
        target = key.get(int(t["reply_to"])) if t["reply_to"] is not None else None
        if t["reply_to"] is not None and target is None:
            unknown_targets += 1
        rows.append({
            "text": t["text"],
            "followers": t["followers"],
            "verified": "true" if t["verified"] else "false",
            "user_id": key[t["user"]],
            "reply_to_user_id": target or "",
            "thread_id": t["thread"],
            "minutes_after_source": f"{t['minutes']:.1f}",
        })
    return rows, {"dropped_no_words": dropped, "reply_target_not_in_file": unknown_targets}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--raw", type=Path, default=RAW)
    parser.add_argument("--test", type=Path, default=TEST)
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()

    rows, notes = build(args.raw, args.test)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)

    users = {r["user_id"] for r in rows}
    links = sum(1 for r in rows if r["reply_to_user_id"] and r["reply_to_user_id"] != r["user_id"])
    print(f"{len(rows)} rows | {len(THREADS)} threads | {len(users)} users | {links} reply links -> {args.out}")
    print(f"dropped {notes['dropped_no_words']} tweets with no words; "
          f"{notes['reply_target_not_in_file']} replies point at a user outside the file (left empty)")


if __name__ == "__main__":
    main()

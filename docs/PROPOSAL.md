# SyncCanvas — Two-Week Project Proposal

## Project Title
**SyncCanvas Pro: Structured Collaboration with AI-Assisted Drawing**

## Overview
Extend SyncCanvas into a structured team collaboration tool by adding:
1. **AI shape recognition** — rough freehand sketches are recognized and
   snapped to clean geometric shapes via a lightweight on-device ML model
   (TensorFlow.js), then rendered through roughjs for the signature hand-drawn aesthetic.
2. **Board templates** — a library of pre-built board layouts (Kanban,
   mind-map, retro, flowchart) stored as JSON element arrays, instantly
   cloneable into a new board.
3. **Comment threads** — click any element to attach a comment thread;
   stored as a separate `comments` table with RLS so board viewers can read
   and post without modifying `boards.elements`.
4. **Version history** — store periodic snapshots of `boards.elements` in a
   `board_snapshots` table (triggered every 5 min of activity), with a
   timeline slider in the UI to replay history.
5. **Invite links with roles** — extend the current link-based share model
   to support `viewer` vs `editor` roles stored in a `board_members` table,
   enforced by updated RLS policies.

## Timeline (14 days)
| Days | Milestone |
|---|---|
| 1–2 | AI shape recognition (TF.js model training + integration) |
| 3–4 | Board templates library + template picker UI |
| 5–6 | Comment threads (DB schema + overlay UI) |
| 7–8 | Version history (snapshots + timeline slider) |
| 9–10 | Invite links with role enforcement |
| 11–12 | Mobile and desktop feature parity |
| 13–14 | Polish, testing, and demo recording |

## Technical Notes
- AI shape recognition runs entirely client-side — no server round-trips.
- Board snapshots use a Postgres function triggered by `boards.updated_at`
  changes, keeping the logic server-side and schema-pure.
- The invite/role system requires a new `board_members` table and updated
  RLS policies on `boards` — no breaking changes to existing open-link boards.

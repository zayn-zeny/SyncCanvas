# Real-Time Architecture in SyncCanvas

## Overview

SyncCanvas uses **Supabase Realtime** for collaborative drawing — not a custom
WebSocket server. This document explains why, and how the system works.

---

## Why No Custom Server?

SyncCanvas is deployed to **Vercel**, which runs serverless functions. Serverless
functions are stateless and short-lived — they process one HTTP request and exit.
They **cannot hold a persistent WebSocket connection** open across multiple
clients. Attempting to do so would cause connections to drop on every cold-start
or function timeout (typically 10–60 s).

The correct approach for serverless deployments is to use a **managed real-time
messaging service** that maintains the persistent connection infrastructure on
your behalf. Supabase Realtime is exactly this: a Phoenix/Elixir cluster that
holds connections open and routes messages between clients.

---

## Two-Layer Design: Broadcast + Postgres

SyncCanvas implements a deliberate two-layer approach:

```
Client A                    Supabase Realtime             Client B
   │  draw event (broadcast) ──────────────────────────>  │
   │  <─────────────────────── draw event (broadcast)     │
   │                                                       │
   │  debounced save (1.6s) ──> boards.elements (PG) <──  │
   │  <── on reconnect: SELECT boards.elements (PG)        │
```

### Layer 1 — Broadcast (low latency, ephemeral)

When a user draws any shape or moves their cursor:

1. The element is **immediately broadcast** on channel `board:<boardId>` using
   Supabase's `broadcast` mode (peer-to-peer via the Realtime server, bypassing
   Postgres entirely).
2. The payload is a single element object: `{ type: 'draw', element: { id, ...props } }`.
3. Peers **merge by element ID** — they upsert into their local `Map<id, Element>`
   using a `version` counter to reject stale updates (CRDT-style last-write-wins).

**Why broadcast instead of Postgres Changes?** Postgres CDC (Change Data Capture)
has meaningful latency: Supabase must write to the WAL, the listener detects the
change, and it propagates. This adds ~200–800 ms per event — unacceptable for
drawing. Broadcast skips Postgres entirely and delivers in ~50–100 ms.

### Layer 2 — Postgres (durable, fallback)

Broadcast messages are **not persisted**. A client that disconnects and
reconnects will not receive any events it missed. To handle this:

1. After the last draw event, a debounced save fires after **1.6 seconds**.
   It writes the full merged `elements[]` array to `boards.elements` in Postgres.
2. **On mount / reconnect**, every client fetches `boards.elements` from Postgres
   as its initial state, then subscribes to the broadcast channel.
3. This ensures correctness even if a client was offline for minutes or hours.

---

## Presence

Each client tracks its cursor and identity via Supabase Presence:

```ts
channel.track({
  userId,
  displayName,
  color,
  cursorX,
  cursorY,
});
```

Presence uses a gossip protocol inside the Realtime cluster to propagate state
to all connected clients. The frontend renders remote cursors as colored dots
with name labels, directly on the canvas in the draw loop.

---

## Channel Naming

| Channel         | Purpose                          |
|-----------------|----------------------------------|
| `board:<boardId>` | Drawing broadcast + cursor presence for one board |

All four platforms (web, extension, mobile, desktop) open the same named channel
on the same Supabase project — so a draw on mobile appears instantly on the web.

---

## Security

- All Supabase Realtime channels enforce **Row Level Security (RLS)** on the
  `boards` table. A client cannot subscribe to a board it cannot read.
- The anon key is safe to expose client-side: RLS prevents any unauthorized read
  or write regardless of who has the key.
- `RESEND_API_KEY` and `RECAPTCHA_SECRET_KEY` are **server-only** and never
  included in any client bundle or public environment variable.

---

## Summary

| Mechanism | Used for | Why |
|---|---|---|
| Supabase Broadcast | Live draw events, cursor moves | Sub-100ms latency, no DB write |
| Supabase Presence | Who's viewing + cursor positions | Built-in gossip, no extra infra |
| Postgres (boards.elements) | Durable storage, reconnect fallback | Persists across disconnects |
| No custom server | — | Incompatible with Vercel serverless |

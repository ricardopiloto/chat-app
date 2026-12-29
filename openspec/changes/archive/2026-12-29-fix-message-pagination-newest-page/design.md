# Design

## Context

`list_since` (`backend/src/db/message.rs:174-203`) is the only query backing `GET /api/channels/{id}/messages`. It takes an optional `since` (used for membership history-visibility windows, not client pagination) and an optional `before` (the client's pagination cursor), and always executes a single parameterized query with `ORDER BY created_at ASC LIMIT ?`. See `proposal.md - Why` for how that produces the wrong page once a channel exceeds the limit.

## Goals / Non-Goals

**Goals:**
- No-cursor request returns the newest page, for any channel size.
- `before`-cursor request keeps paging strictly backward in time, exactly as it does today, with no gap or duplicate even across a timestamp tie, once the caller sends `before_id`.
- Additive-only API change: a caller that sends only `before` sees no behavior change at all, including keeping its pre-existing tie-boundary limitation.

**Non-Goals:**
- No new cursor direction (no `after`/forward-from-a-point semantic) — scrolling forward from history back to "now" is not something any current client needs; live messages arrive over the WebSocket instead.
- No change to the page size (200) or to `since`'s existing role in history-visibility filtering.
- No offset-based pagination.
- Not retrofitting `before_id` into `chat-app-mobile`'s client from this repo — that project adopts it as its own follow-up; the no-cursor fix alone already unblocks its task 2.2.

## Decisions

**Branch the `ORDER BY` direction on whether `before` is `None`, reverse in application code.**
When `before` is absent, run `ORDER BY created_at DESC, id DESC LIMIT ?` and reverse the resulting `Vec` to ascending order before the existing `enrich` step runs. When `before` is present, keep `ORDER BY created_at ASC, id ASC LIMIT ?`. This is a single `if` around the query string, not a second code path: `map_row` and `enrich` stay untouched, and the response shape (ascending `Vec<Message>`) is identical in both branches.
Alternative considered: always query `DESC LIMIT ?` (cursor-relative or not) and reverse unconditionally. Rejected — it changes the proven `before`-path query, which the investigation already confirmed behaves correctly, for no behavioral gain.

**Add `id` as a secondary sort key in both branches.**
`created_at` alone does not guarantee a strict total order: two messages can share the same timestamp. `id` (a `Uuid`, stored as TEXT) is always present and unique, so ordering by `created_at, id` in both directions keeps the two query shapes genuine mirrors of each other and makes a single response's ordering deterministic.
**This alone does not make cross-page pagination gap-free under a tie** — see the next decision for why, and `proposal.md - What Changes` for how that was discovered mid-implementation.

**Add an optional `before_id` parameter; use a composite `(created_at, id)` filter when it is present.**
A tie-breaker inside one query's `ORDER BY` cannot protect a *boundary between two separate requests*, because the only thing carried from one request to the next is `before` (a timestamp). If a `LIMIT` cuts a page exactly between two rows that share a `created_at`, the next request's `created_at < before` filter excludes both — including the one that was never returned. Fixing this requires the cursor itself to carry enough information to resume exactly where the previous page stopped: `before_id`, the `id` of the oldest row in the page just returned. With both present, the filter becomes `created_at < before OR (created_at = before AND id < before_id)`, which is `(created_at, id) < (before, before_id)` as a lexicographic pair — the only representation that cannot split a tied pair across a boundary.
`before_id` is optional and additive rather than replacing `before`: a request with `before` alone keeps exactly today's query (`created_at < before`), so no existing caller's behavior changes unless it opts in by sending both.
Alternative considered (raised when deciding how to close this gap): redefine the cursor as an opaque composite token instead of two parallel fields. Rejected as unnecessary indirection for a REST query string — two plain, independently meaningful parameters are simpler for every current and future caller to construct and log.
Alternative considered: make `before_id` required once `before` is present, forcing every caller to upgrade at once. Rejected — the only caller in this repo (the web client) is updated in this same change, but `chat-app-mobile` is not, and a required field would force a cross-repo coordinated rollout for no immediate benefit, since that client doesn't yet reach this cursor path at all (it is still blocked earlier in its own task sequence).

**Update the web client to send `before_id`.**
`frontend/src/chat/thread.ts`'s `loadOlder` already tracks the oldest loaded `ChatMessage` (which carries `.id`); it passes that `id` alongside `.createdAt` to `messagesApi.list`, which adds `before_id` to the query string in `frontend/src/api/endpoints/conversation.ts`. No other call site passes `before`.

**Use the existing message index.**
`idx_message_channel_created(channel_id, created_at)` already serves the new `DESC` scan and isolates the timestamp group for the composite tie filter; no new index is needed.

## Risks / Trade-offs

- **Channels ≤ 200 messages**: no observable change — ascending-of-everything already included the newest message, and the new DESC-then-reverse branch returns the identical set.
- **Channels > 200 messages**: the no-cursor response changes from the oldest page to the newest page. This is the fix, but any current code (web client) that happened to rely on the old (buggy) oldest-page response for an over-threshold channel will now see different messages on initial load. No such reliance is intended or specified anywhere (`frontend-v2/text-messaging` already assumes "most recent" — see the delta spec) — none is currently known in the test backend's channels either.
- **Tie-breaking regressions**: adding `id` to `ORDER BY` changes row order only when `created_at` collides exactly; tested by the existing suite's multi-message-per-request paths, which should keep passing unchanged since the only observable change is which row wins a timestamp tie.
- **`chat-app-mobile` still carries the legacy gap**: until that project adopts `before_id` itself, its backward pagination keeps the pre-existing, practically-unreachable tie-boundary limitation. Tracked there as a follow-up, not a regression introduced here.

## Migration Plan

Backend and web-client code change — no database schema migration, no data backfill. Deploy backend and web client together as a normal release; rollback is redeploying the previous backend binary and previous web client bundle (independently safe to roll back either one, since `before_id` is optional on the wire). No coordinated deploy with `chat-app-mobile` is required or expected.

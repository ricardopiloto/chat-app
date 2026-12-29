# Proposal

## Why

`GET /api/channels/{id}/messages` without a `before` cursor is meant to return the most recent page of a channel (the frontend's own client code documents this contract), but the backend query always runs `ORDER BY created_at ASC LIMIT 200` regardless of whether `before` is supplied. For a channel with 200 messages or fewer this is harmless (ascending order of everything still includes the latest message), but once a channel passes 200 messages the no-cursor call silently returns the **oldest** 200 instead of the newest 200, and `before` can only page further into the past — never forward to "now". No client can reach the current state of a channel's conversation past that point. This was found while implementing the Android client (`chat-app-mobile`, change `expo-android-real-backend`, task 2.2) against a 206-message test channel, but it affects the existing web client identically; it simply never hit a channel over the threshold yet.

## What Changes

- Fix `list_since` in `backend/src/db/message.rs`: when `before` is `None`, fetch with `ORDER BY created_at DESC LIMIT <limit>` and reverse the rows to ascending order before returning, instead of relying on raw `ORDER BY created_at ASC LIMIT <limit>`.
- Add an optional `before_id` query parameter to `GET /api/channels/{id}/messages`, alongside the existing `before`. When both are supplied, the backward-pagination filter becomes the composite `(created_at, id) < (before, before_id)` instead of `created_at < before` alone, so a page boundary that falls exactly between two messages sharing the same `created_at` can no longer drop one of them. `before_id` is additive and optional — a request sending only `before` (no `before_id`) keeps today's behavior, so nothing already deployed breaks.
  - **Why this grew from the original plan**: implementation found that `id` alone as a secondary `ORDER BY` key (the originally planned fix) only makes ordering deterministic *within* one response — it cannot stop a tied pair from being split across two separate requests, because the cursor those requests exchange is a timestamp with no `id` component. Closing that gap requires the cursor itself to carry both fields.
- Update the web client (`frontend/src/api/endpoints/conversation.ts`, `frontend/src/chat/thread.ts`) to send `before_id` (the oldest loaded message's `id`) alongside `before` on every backward-pagination request, so it gets the complete guarantee.
- Leave the no-cursor and `before`-only-supplied paths' existing query otherwise untouched — the fix is additive.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `frontend-v2/text-messaging`: make explicit, as a backend-enforced requirement, that (a) opening a channel's message list without a cursor loads the most recent messages, (b) `before` only pages further into the past, and (c) paging backward with both `before` and `before_id` never drops or duplicates a message, including when messages share an exact timestamp.

## Impact

- `backend/src/db/message.rs` (`list_since`): new `before_id: Option<Uuid>` parameter; query logic branches on it.
- `backend/src/api/messages.rs` (`list_messages`, `MessageQuery`): new optional `before_id` field, passed through to `list_since`.
- `frontend/src/api/endpoints/conversation.ts` (`list`) and `frontend/src/chat/thread.ts` (`loadOlder`): send `before_id` on backward-pagination requests.
- **Not breaking**: `before_id` is optional; any client that only sends `before` keeps exactly today's behavior (including its pre-existing tie-boundary limitation), so no coordinated multi-client rollout is required.
- `chat-app-mobile` (separate repository, change `expo-android-real-backend`, task 2.2) is unblocked by the no-cursor fix alone and does not need `before_id` to proceed; adopting `before_id` for full tie-safety is a follow-up for that project, tracked there, not part of this change.
- No database schema change, no migration, no API versioning concern.

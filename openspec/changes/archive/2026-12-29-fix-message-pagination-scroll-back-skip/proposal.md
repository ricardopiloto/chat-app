# Proposal

## Why

The previous fix (`fix-message-pagination-newest-page`, archived) corrected the no-cursor page of `GET /api/channels/{id}/messages` — it now correctly returns the newest 200 messages via `ORDER BY created_at DESC LIMIT 200` plus a reverse — and added an optional `before_id` for gap-free tie-breaking. It left the `before`-present branch of `list_since` (`backend/src/db/message.rs`) on `ORDER BY created_at ASC, id ASC LIMIT 200`. That branch has the exact same defect the previous fix corrected, one level deeper: when the set of messages matching "older than `before`" exceeds the page limit, `ASC LIMIT 200` returns the 200 **oldest** messages in that matching set — the start of history before the cursor — not the 200 messages immediately preceding the cursor (the page actually adjacent to what the client already has). The previous fix's own tests (205 and 201 total messages) never exercised this, because the "older than cursor" set never exceeded 200 rows in either of them.

This was found by the `chat-app-mobile` project (separate repository, change `expo-android-real-backend`, task 2.2) against a 401-message test channel: the first page (no cursor) correctly returns the newest 200, but scroll-back with `before`+`before_id` returns a second page that leaves one message in the middle of the channel's history permanently unreachable. Once a channel's "older than cursor" set passes 200 messages, the two `ASC`-ordered windows do not form a contiguous chain back through history, and no further request can recover the gap — the endpoint simply never returns that message to any client, at any page.

## What Changes

- Remove the `newest_page` branch distinction for sort direction in `list_since`. Every page — whether `before` is absent (unbounded upper edge) or present (bounded by the composite `before`/`before_id` cursor) — is fetched as `ORDER BY created_at DESC, id DESC LIMIT 200` and reversed to ascending order before being returned, exactly as the no-cursor path already does today. This is the same "closest N rows below the upper bound, then reverse" logic already proven for the no-cursor case, applied uniformly instead of only once.
- The `WHERE` clause is untouched: the `since` floor and the `before`/`before_id` composite upper bound keep exactly the filtering logic the previous fix already established. Only the `ORDER BY` direction and the now-unconditional reverse change.
- No API shape change: same route, same parameters, same response shape. This corrects which messages a bounded page returns, not the contract.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `frontend-v2/text-messaging`: tighten two requirements added by the previous fix — (a) "Message history loads the most recent page by default", to make explicit that a bounded page also returns the messages nearest the cursor, not an arbitrary subset of everything older than it; and (b) "Backward pagination never drops or duplicates a message, including on timestamp ties", to make its already-general "no gap in the full walk" guarantee cover the non-tied, many-pages case explicitly (via a new scenario), rather than reading as a tie-specific requirement in practice.

## Impact

- `backend/src/db/message.rs` (`list_since`): query logic simplification (one fewer branch), no signature change — same parameters as after the previous fix (`since`, `before`, `before_id`, `limit`).
- `backend/src/api/messages.rs`: no change.
- `frontend/src/api/endpoints/conversation.ts`, `frontend/src/chat/thread.ts`: no change — both already send `before`+`before_id` correctly from the previous fix.
- `chat-app-mobile`: no change needed from this repo's side — its client already sends `before`+`before_id` correctly per its own report; it is unblocked once this backend fix ships.
- `docs/contratos-e-fluxos.md` and `CHANGELOG.md`'s entries from the previous fix already describe the intended contract correctly (newest page by default, gap-free backward paging); they do not need further edits, only the implementation needs to actually match them.
- No database schema change, no migration, no API versioning concern.

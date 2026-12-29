# Tasks

## 1. Backend query fix

- [x] 1.1 In `backend/src/db/message.rs` (`list_since`), remove the `newest_page` branch for sort direction: always query `ORDER BY created_at DESC, id DESC LIMIT ?` and always reverse the returned rows to ascending order before `enrich` runs, regardless of whether `before` is present. Leave the `WHERE` clause (the `since` floor and the `before`/`before_id` composite upper bound) unchanged. Verify with `cd backend && cargo build`.
- [x] 1.2 Add a contract test in `backend/tests/contract/messages.rs` that seeds a channel with at least 405 messages (spread so at least 3 backward-pagination requests are needed to reach the start of history), then walks backward from the no-cursor page using `before`+`before_id` until a page comes back empty, and asserts the full walk reconstructs the complete history in chronological order with no message skipped and none duplicated. Verify with `cd backend && cargo test --test contract messages::`.
- [x] 1.3 Confirm the existing smaller-scale tests (`no_cursor_returns_200_newest_messages`, `composite_cursor_walk_crosses_timestamp_tie_without_gaps`) still pass unchanged. Verify with `cd backend && cargo test --test contract messages::`.

## 2. Full regression pass

- [x] 2.1 Run the full backend suite and confirm no existing test regresses. Verify with `cd backend && cargo test`.
- [x] 2.2 Run `openspec validate fix-message-pagination-scroll-back-skip --strict` and verify it passes.

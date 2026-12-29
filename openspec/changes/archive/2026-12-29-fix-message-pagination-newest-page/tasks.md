# Tasks

## 1. Backend query fix

- [x] 1.1 In `backend/src/db/message.rs` (`list_since`), branch the query on whether `before` is `None`: use `ORDER BY created_at DESC, id DESC LIMIT ?` and reverse the returned rows to ascending order when `before` is absent; keep `ORDER BY created_at ASC, id ASC LIMIT ?` (adding `id` as the secondary key) when `before` is present. Verify with `cd backend && cargo build`.
- [x] 1.2 Add a contract test in `backend/tests/contract/messages.rs` that seeds a channel with more messages than the page limit (205) via `db::message::create` with explicit, increasing `created_at` values, then asserts that `GET /api/channels/{id}/messages` with no `before` returns exactly the 200 newest messages (by id/content), not the oldest 200. Verify with `cd backend && cargo test --test contract messages::`.
- [x] 1.3 Extend the same test (or add a sibling one) to confirm `before`-pagination still walks backward correctly from that newest page: repeatedly request `before` the oldest message of the current page until the response is empty, and assert the full walk reconstructs the complete, gap-free, duplicate-free history in chronological order. Verify with `cd backend && cargo test --test contract messages::`.
- [x] 1.4 Add an optional `before_id: Option<Uuid>` parameter to `MessageQuery` in `backend/src/api/messages.rs` and thread it into `list_since` in `backend/src/db/message.rs`. When both `before` and `before_id` are present, filter with the composite `created_at < before OR (created_at = before AND id < before_id)` instead of `created_at < before` alone; when `before_id` is absent, keep today's `created_at < before` filter unchanged. Verify with `cd backend && cargo build`.
- [x] 1.5 Add a tie-breaking contract test: seed at least two messages sharing the exact same `created_at` split across a page boundary (limit set low enough, or enough messages, to force the split), then walk backward using `before` + `before_id` (the `id` of the oldest message of each page) until empty, and assert the full walk reconstructs the complete history with no duplicate and no missing message. Also assert that a request sending `before` alone (no `before_id`) against the same data still behaves exactly as the pre-existing `created_at < before` filter (i.e., this change did not alter that path). Verify with `cd backend && cargo test --test contract messages::`.

## 2. Web client: adopt `before_id`

- [x] 2.1 Update `frontend/src/api/endpoints/conversation.ts`'s `list` to accept and send an optional `beforeId` alongside `before` as a `before_id` query param. Verify with `cd frontend && npm run build` (runs `tsc --noEmit` then `vite build`).
- [x] 2.2 Update `frontend/src/chat/thread.ts`'s `loadOlder` to pass the oldest loaded message's `id` as `beforeId` on every backward-pagination call. Verify with `cd frontend && npm run build` and `npm run lint` — the frontend has no automated test runner configured (no `test` script, no vitest/jest in `frontend/package.json`), so introducing one is out of scope for this fix; rely on typecheck/lint plus the backend contract tests, which already cover the composite-cursor contract this client code relies on.

## 3. Full regression pass

- [x] 3.1 Run the full backend suite and confirm no existing test regresses. Verify with `cd backend && cargo test`. (263 passed, 0 failed — run outside Codex's sandbox, which blocks the 9 WebSocket tests' local socket binds; no regression.)
- [x] 3.2 Verify the frontend still builds and lints cleanly. Verify with `cd frontend && npm run build && npm run lint`. (Build and lint both clean: 0 lint errors, 7 pre-existing warnings unrelated to this change.)

## 4. Documentation parity (from architect + fullstack review)

- [x] 4.1 Update `docs/contratos-e-fluxos.md`'s entry for `GET /api/channels/{id}/messages` to document the optional `before_id` parameter and the composite-cursor guarantee it unlocks, alongside the existing `before` description. Verify by re-reading the updated row in context.
- [x] 4.2 Add a `CHANGELOG.md` entry under `[Unreleased]` (Fixed) for this change, citing `(fix-message-pagination-newest-page)`, following the existing entry format. Verify by comparing against a recent entry's format.
- [x] 4.3 Add a short note to `design.md`'s Decisions or Risks section confirming the existing `idx_message_channel_created(channel_id, created_at)` index already serves both the new `DESC` scan and the composite tie filter, so no new index is needed. Verify by re-reading the updated section.

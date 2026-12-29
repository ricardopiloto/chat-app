# Design

## Context

`list_since` (`backend/src/db/message.rs`), after the previous fix, branches on `before.is_none()` (`newest_page`): when true, it queries `ORDER BY created_at DESC, id DESC LIMIT ?` and reverses the rows; when false (a `before` cursor is present), it queries `ORDER BY created_at ASC, id ASC LIMIT ?` with no reverse. See `proposal.md - Why` for how the `ASC`-ordered branch returns the wrong 200-row window once the "older than `before`" set exceeds the page limit — the same `ASC+LIMIT`-picks-the-far-end defect the previous fix already diagnosed and corrected, left unfixed in the one branch that kept the old ordering.

The `WHERE` clause (the `since` floor, and the `before`/`before_id` composite upper bound: `created_at < before OR (created_at = before AND id < before_id)`) is correct as-is and is not part of this fix — it already selects the right *set* of candidate rows; the bug is entirely in how `ORDER BY`/`LIMIT` picks which 200 of that set come back.

## Goals / Non-Goals

**Goals:**
- A bounded (`before`-present) page returns the page limit's worth of messages immediately adjacent to the cursor, for any channel size and any position in its history.
- The full backward walk (no-cursor page, then repeated `before`+`before_id` requests to empty) visits every message exactly once, for channels of any size — not just ones small enough that no single request's candidate set exceeds the page limit.
- No change to the `WHERE` clause, the API contract, or any already-correct behavior (the no-cursor path, the tie-breaking composite cursor, the `before`-without-`before_id` legacy path).

**Non-Goals:**
- Re-litigating the composite `before_id` cursor design — it is correct and unchanged; this fix is purely about `ORDER BY`/`LIMIT` direction.
- Any client change — both the web client and `chat-app-mobile`'s client already send `before`+`before_id` correctly.

## Decisions

**Drop the `newest_page` branch; always query `ORDER BY created_at DESC, id DESC LIMIT ?` and reverse.**
The insight the previous fix applied to the no-cursor case — "fetch the `limit` rows immediately below the upper bound, in descending order, then reverse to ascending" — is not specific to having no cursor. It is the correct way to pick *any* bounded-size window adjacent to *any* upper bound, cursor present or not: with no cursor, the upper bound is "now" (unbounded); with a cursor, the upper bound is the composite `(before, before_id)` pair the `WHERE` clause already encodes. The `WHERE` clause doesn't care which case it's in — it only defines the candidate set. Only `ORDER BY`/`LIMIT` decides which end of that set comes back, and the "closest to the upper bound" end is what every caller (no-cursor or bounded) actually wants. Removing the branch means there is only one query shape to reason about, test, and get right — not two that need to independently agree.
Concretely: `let order = "created_at DESC, id DESC";` unconditionally; `messages.reverse();` unconditionally, before `enrich`.
*Alternative considered:* keep the branch, but also flip the `before`-present case's direction (i.e. two branches, both `DESC`+reverse, differing only in `WHERE`). Rejected — once both branches use identical `ORDER BY`/`LIMIT`/reverse logic, the branch carries no information; collapsing it is strictly simpler and removes the exact seam where this bug lived (a branch whose two arms were allowed to silently diverge).

## Risks / Trade-offs

- **Channels where "older than cursor" ≤ 200**: no observable change — `ASC`-of-everything-matching and `DESC`-of-everything-matching-then-reversed return the identical set, just assembled in opposite initial order before the reverse; this is exactly why the previous fix's smaller-scale tests (205, 201 total messages) passed despite the bug.
- **Channels where "older than cursor" > 200**: the bounded page's content changes from "the oldest 200 of everything older than cursor" (wrong) to "the 200 nearest the cursor" (correct) — this is the fix. Any code relying on the old (buggy) far window would see different messages; no such reliance is known or intended anywhere in this codebase or `chat-app-mobile`.
- **Regression risk on the already-passing tests**: low — the change collapses two branches into one that already matches the no-cursor branch's proven logic; the existing tie-breaking and newest-page tests exercise exactly that logic already and are expected to pass unchanged.

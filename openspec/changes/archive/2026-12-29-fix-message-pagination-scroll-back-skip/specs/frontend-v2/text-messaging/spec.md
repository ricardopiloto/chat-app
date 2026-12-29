# Spec Delta

## MODIFIED Requirements

### Requirement: Message history loads the most recent page by default
A request for a channel's message history without a `before` cursor SHALL return the most recent messages in that channel, up to the page limit, regardless of how many older messages exist. A request that supplies `before` SHALL return the page of messages immediately preceding that timestamp — the page limit's worth of messages nearest to the cursor, not an arbitrary subset of everything older than it — continuing to page further into the past. There SHALL be no way for a channel's total message count, or the count of messages older than a given cursor, to exceed the page limit and cause a request to return anything other than the page immediately adjacent to its boundary (the most recent page, for a no-cursor request; the page nearest `before`, for a bounded one).

#### Scenario: Channel history within the page limit
- **WHEN** a member opens a channel whose total message count is less than or equal to the page limit
- **THEN** the no-cursor request returns every message in the channel, including the most recently sent one

#### Scenario: Channel history beyond the page limit
- **WHEN** a member opens a channel whose total message count is greater than the page limit
- **THEN** the no-cursor request returns the most recent page of messages (the newest ones), not the oldest page

#### Scenario: Paging further into the past
- **WHEN** a member requests the history before the timestamp of the oldest message currently loaded
- **THEN** the system returns the next older page of messages, or an empty page once no earlier messages remain

#### Scenario: Bounded page stays adjacent to the cursor even far back in history
- **WHEN** a channel has more messages older than a given `before` cursor than the page limit
- **THEN** the request returns the page limit's worth of messages immediately preceding that cursor, not the oldest messages in the channel

### Requirement: Backward pagination never drops or duplicates a message, including on timestamp ties
A backward-pagination request that supplies both `before` (a timestamp) and `before_id` (the `id` of the message at that timestamp) SHALL return the page of messages that is strictly earlier than that `(timestamp, id)` pair, ordered consistently, so that walking all pages back to the start of history reconstructs the channel's complete message set with no gap and no repeat — even when two or more messages share the exact same `created_at`, and regardless of how many messages the channel has or how many pages the walk takes. A request that supplies `before` without `before_id` SHALL keep today's timestamp-only behavior, for compatibility with a client that has not adopted `before_id` yet.

#### Scenario: Backward walk is complete and gap-free across a timestamp tie
- **WHEN** a channel has more messages than the page limit and two of them, on either side of a page boundary, share the exact same `created_at`
- **THEN** repeatedly paging backward with `before` and `before_id` set to the oldest message of each returned page, until a page comes back empty, yields every message in the channel exactly once, in chronological order

#### Scenario: Legacy timestamp-only cursor is unchanged
- **WHEN** a backward-pagination request supplies `before` but omits `before_id`
- **THEN** the system returns the page using the existing timestamp-only filter, unaffected by this requirement

#### Scenario: A multi-page walk recovers the whole channel with no ties involved
- **WHEN** a channel has enough messages, with no two sharing a `created_at`, that three or more backward-pagination requests are needed to reach its start
- **THEN** the full walk (no-cursor page, then repeated `before`+`before_id` requests to an empty page) reconstructs the channel's complete message history, with no message skipped and none repeated

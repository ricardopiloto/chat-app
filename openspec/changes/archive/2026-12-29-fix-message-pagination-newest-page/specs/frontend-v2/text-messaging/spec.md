# Spec Delta

## ADDED Requirements

### Requirement: Message history loads the most recent page by default
A request for a channel's message history without a `before` cursor SHALL return the most recent messages in that channel, up to the page limit, regardless of how many older messages exist. A request that supplies `before` SHALL return the page of messages immediately preceding that timestamp, continuing to page further into the past. There SHALL be no way for a channel's total message count to exceed the page limit and cause the no-cursor request to return anything other than the most recent page.

#### Scenario: Channel history within the page limit
- **WHEN** a member opens a channel whose total message count is less than or equal to the page limit
- **THEN** the no-cursor request returns every message in the channel, including the most recently sent one

#### Scenario: Channel history beyond the page limit
- **WHEN** a member opens a channel whose total message count is greater than the page limit
- **THEN** the no-cursor request returns the most recent page of messages (the newest ones), not the oldest page

#### Scenario: Paging further into the past
- **WHEN** a member requests the history before the timestamp of the oldest message currently loaded
- **THEN** the system returns the next older page of messages, or an empty page once no earlier messages remain

### Requirement: Backward pagination never drops or duplicates a message, including on timestamp ties
A backward-pagination request that supplies both `before` (a timestamp) and `before_id` (the `id` of the message at that timestamp) SHALL return the page of messages that is strictly earlier than that `(timestamp, id)` pair, ordered consistently, so that walking all pages back to the start of history reconstructs the channel's complete message set with no gap and no repeat — even when two or more messages share the exact same `created_at`. A request that supplies `before` without `before_id` SHALL keep today's timestamp-only behavior, for compatibility with a client that has not adopted `before_id` yet.

#### Scenario: Backward walk is complete and gap-free across a timestamp tie
- **WHEN** a channel has more messages than the page limit and two of them, on either side of a page boundary, share the exact same `created_at`
- **THEN** repeatedly paging backward with `before` and `before_id` set to the oldest message of each returned page, until a page comes back empty, yields every message in the channel exactly once, in chronological order

#### Scenario: Legacy timestamp-only cursor is unchanged
- **WHEN** a backward-pagination request supplies `before` but omits `before_id`
- **THEN** the system returns the page using the existing timestamp-only filter, unaffected by this requirement

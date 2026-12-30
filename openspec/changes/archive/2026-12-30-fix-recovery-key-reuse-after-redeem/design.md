# Design

## Context

`finish_credential_change` (`backend/src/api/auth/recovery.rs`) is the single
transactional helper behind three call sites with different intents:

- `recovery.rs::redeem_authorized` (operator code, `POST
  .../recovery/code/redeem`) sets `new_pubkey: Some(..)`, which already runs
  `apply_identity_replacement` and clears `recovery_vault` /
  `recovery_verifier_pubkey` / bumps `recovery_generation` as a side effect of
  replacing the identity.
- `recovery_key.rs::redeem_authorized` (recovery key, `POST
  .../recovery/key/redeem`) sets `new_pubkey: None` because the identity is
  preserved by design. It falls into the plain `UPDATE account SET
  password_hash = ?, identity_vault = ? WHERE id = ?` branch, which never
  touches the recovery columns - this is the bug.
- `recovery.rs::change_password` (`PUT /api/auth/password`) also sets
  `new_pubkey: None` and hits the same branch. Here leaving the recovery key
  untouched is correct: nothing in the spec ties an ordinary password change
  to recovery-key invalidation, and the account's `has_recovery_key` must
  survive it.

Both of the `new_pubkey: None` call sites share the same SQL branch today, so
the fix cannot just change that branch unconditionally - it would also wipe
the recovery key on a normal password change. See proposal.md - Why for the
user-facing problem this causes.

## Goals / Non-Goals

**Goals:**
- Make a successful `key/redeem` invalidate the recovery key it used, in the
  same transaction as the password/vault write and ticket consumption.
- Leave `change_password` and the operator-code redeem path byte-for-byte
  unaffected.

**Non-Goals:**
- Changing `PUT /api/auth/recovery-key` (manual rotation) - already correct.
- Changing rate limiting, challenge/ticket TTLs, or the client-side rotation
  workaround mentioned in the originating discussion - out of scope here.
- Revoking recovery keys on a plain password change - not required by the
  spec and would be a behavior change beyond this bug.

## Decisions

**Add a `revoke_recovery: bool` field to `CredentialWrite`, set only by
`recovery_key.rs::redeem_authorized`.** When true and `new_pubkey` is `None`,
`finish_credential_change` runs an UPDATE that also clears
`recovery_vault`/`recovery_verifier_pubkey` and increments
`recovery_generation`, mirroring exactly what `apply_identity_replacement`
already does for the identity-replacement branch. When `new_pubkey` is
`Some(..)` the flag is redundant (identity replacement already invalidates
the key) and is ignored.

Alternative considered: give `CredentialWrite` an explicit three-way
`IdentityOutcome` enum (`Replaced`, `PreservedKeepRecovery`,
`PreservedRevokeRecovery`) instead of a boolean next to `new_pubkey`. Rejected
for this change - it would touch all three call sites and the two other
fields it would replace (`new_pubkey`, implicit "preserved" via `None`) for
no behavioral gain; a single additive boolean is a smaller, easier-to-review
diff that still makes each call site's intent explicit at the call site.

**Invalidate by clearing vault/verifier and bumping the generation, not only
bumping the generation.** `start()` already rejects a stale generation, so
bumping alone would block replay. But leaving a stale `recovery_vault`/
`recovery_verifier_pubkey` around means `has_recovery_key` (derived from
`recovery_vault IS NOT NULL AND recovery_verifier_pubkey IS NOT NULL` in
`db/account.rs`) would keep reporting `true` after redemption, contradicting
the proposal's requirement that it flips to `false`. Clearing both columns
(as `apply_identity_replacement` does) keeps this path consistent with the
identity-replacement path and with what `GET /api/auth/me` reports.

**Do the invalidation inside `finish_credential_change`'s existing
transaction, not as a follow-up query from `recovery_key.rs`.** The whole
point of the bug is a window where the key stays valid; doing the clear in a
second statement after commit would reopen a smaller version of the same
race. The existing transaction already holds `BEGIN IMMEDIATE` and already
writes `password_hash`/`identity_vault` there, so adding the recovery columns
to the same `UPDATE` is both simpler and race-free.

## Risks / Trade-offs

- [Risk] A future call site reuses `new_pubkey: None` without setting
  `revoke_recovery`, silently keeping the old permanent-key behavior for a
  new feature. → Mitigation: the field has no default that silently selects
  the current buggy behavior in a doc comment sense; `tasks.md` includes a
  regression test asserting the key is dead after `key/redeem` specifically.
  Reviewers of any new caller should set the field explicitly either way.
- [Risk] Clearing `recovery_vault`/`recovery_verifier_pubkey` on redeem means
  a user who just recovered has no recovery key until they create a new one
  via `PUT /api/auth/recovery-key`. → Accepted: this matches the existing,
  already-shipped behavior of the operator-code reset path, and matches the
  proposal's and the originating discussion's expectation that redeeming
  "burns" the key like a 2FA backup code.

## Migration Plan

No schema migration: `recovery_vault`, `recovery_verifier_pubkey` and
`recovery_generation` already exist and are already nullable/writable by the
identity-replacement path. This is a backend-only code change behind an
existing route; no client changes are required, and older clients already
tolerate `has_recovery_key` flipping to `false` (it already happens after an
operator-code reset).

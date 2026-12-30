# Proposal

## Why

`POST /api/auth/recovery/key/redeem` only overwrites `password_hash` and
`identity_vault` on the account; it never touches `recovery_vault`,
`recovery_verifier_pubkey` or `recovery_generation`. `start()` only checks
`recovery_generation` against the value captured at `challenge()` time, so an
unchanged generation means the very same recovery key that was just used to
redeem still authenticates a brand-new `challenge → start → redeem` cycle
afterwards. The recovery key is meant to work like a single-use backup
credential (the spec already says a successful redemption "preserves the
identity" and callers rely on `recovery_generation` bumps elsewhere to signal
"this key no longer works"), but today it behaves as a permanent master key
until someone remembers to rotate it by hand with `PUT /api/auth/recovery-key`.
This also opens a race: between a legitimate redeem and a client's own
best-effort rotation call, anyone else holding the same old key can redeem
again, and whoever rotates last silently revokes the other's session.

## What Changes

- `redeem_authorized` in `recovery_key.rs` now asks `finish_credential_change`
  to invalidate the account's recovery key atomically with the password/vault
  write: `recovery_vault` and `recovery_verifier_pubkey` are cleared and
  `recovery_generation` is incremented in the same transaction that consumes
  the ticket, so `has_recovery_key` becomes `false` once the redeem commits.
- `CredentialWrite` gains an explicit flag so this invalidation applies only
  to the recovery-key redeem path, not to `PUT /api/auth/password` (which
  reuses the same no-identity-replacement branch of `finish_credential_change`
  today and must keep any existing recovery key intact).
- The response/notification already sent after a successful redeem is
  unaffected; the account simply reports `has_recovery_key: false` afterwards,
  matching what already happens after an identity-replacing reset.
- Adds regression coverage proving that, after a successful
  `key/redeem`, a fresh `challenge → start` cycle for the same account is
  rejected (today it succeeds because the generation never changed).

## Capabilities

### Modified Capabilities
- `auth/password-recovery`: the "Recuperação com chave de recuperação
  preserva a identidade" requirement must also state that a successful
  `key/redeem` invalidates the recovery key used (clearing the vault/verifier
  and bumping `recovery_generation`), so the same key cannot redeem twice.

## Impact

- Affected code: `backend/src/api/auth/recovery_key.rs` (`redeem_authorized`),
  `backend/src/api/auth/recovery.rs` (`CredentialWrite`,
  `finish_credential_change`).
- Affected tests: `backend/tests/contract/auth_recovery_key.rs` gains a
  scenario for post-redeem key reuse; existing tests for
  `PUT /api/auth/password` must keep passing unchanged (recovery key must
  survive a plain password change).
- No API surface or request/response shape changes; `GET /api/auth/me`
  already reports `has_recovery_key`, it will just flip to `false` sooner.
- No migration needed: `recovery_generation`, `recovery_vault` and
  `recovery_verifier_pubkey` columns already exist and are already written by
  the identity-replacement path.

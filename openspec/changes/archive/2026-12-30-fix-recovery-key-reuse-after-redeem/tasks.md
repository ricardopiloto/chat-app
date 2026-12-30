# Tasks

## 1. Regression test proving the bug

- [x] 1.1 In `backend/tests/contract/auth_recovery_key.rs`, add a test that: installs a recovery key, completes one `challenge → start → redeem` cycle successfully, then runs a second `challenge → start` with the same signing key and asserts `start` is rejected with 401 (today it succeeds). Run it against the current code and confirm it fails, documenting that the bug reproduces.

## 2. Backend fix

- [x] 2.1 Add a `revoke_recovery: bool` field to `CredentialWrite` in `backend/src/api/auth/recovery.rs`, defaulting it explicitly (not via `Default`) at every existing call site so none is silently skipped; verify with `cargo build -p backend` (or the workspace's equivalent build command) that all three call sites compile with the field set.
- [x] 2.2 In `finish_credential_change`'s `new_pubkey.is_none()` branch, when `revoke_recovery` is true, extend the `UPDATE account SET password_hash = ?, identity_vault = ? WHERE id = ?` statement to also set `recovery_vault = NULL, recovery_verifier_pubkey = NULL, recovery_generation = recovery_generation + 1`; verify by reading the diff that the `revoke_recovery: false` path (used by `change_password`) keeps the exact previous SQL untouched.
- [x] 2.3 In `recovery_key.rs::redeem_authorized`, set `revoke_recovery: true` on the `CredentialWrite` passed from the recovery-key redeem path; in `recovery.rs::change_password`, set `revoke_recovery: false` explicitly; in `recovery.rs::redeem_authorized` (operator code / `new_pubkey: Some(..)`), set `revoke_recovery: false` explicitly since identity replacement already invalidates recovery via `apply_identity_replacement` and the flag is ignored on that branch - verify by running the test from Task 1 and confirming it now passes.

## 3. Regression coverage for the unaffected paths

- [x] 3.1 Add or extend a test in `backend/tests/contract/` for `PUT /api/auth/password` asserting `has_recovery_key` stays `true` and the existing recovery key still redeems successfully after an ordinary password change; verify it passes.
- [x] 3.2 Run the full existing `backend/tests/contract/auth_recovery_key.rs` and `auth_email_reset.rs` suites and confirm no existing test's expectations changed; verify with `cargo test` (or the project's existing test command) reporting all green.

## 4. Documentation

- [x] 4.1 Add a `CHANGELOG.md` entry describing the fix (recovery key is now invalidated after a successful `key/redeem`); verify the entry is present under the Unreleased/next-version section following the file's existing format.

# Security policy

SmartMess handles student identities, wallet balances and meal passes, so security reports are welcome.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private
[security advisory form](https://github.com/raimanyata2024/smartmess/security/advisories/new) instead, with:

- what is affected (page, server action or file),
- steps to reproduce, and
- the impact you expect.

You should get a reply within 3 days. Fixes are released on `main` and deployed straight away.

## Scope

In scope: authentication and sessions, role checks on server actions, QR pass signing and replay, wallet and refund logic,
input validation, uploads, and the Gemini integration (prompt injection, key exposure).

Out of scope: the demo accounts and their published passwords, rate limits on the shared demo deployment, and data loss
on the demo host (its store resets by design — see README §13).

## What is already in place

See README §11: scrypt password hashing, HMAC-signed `httpOnly` cookies with per-user session versions, rate-limited
sign-in, a strict CSP and security headers, server-side validation of every input, signed short-lived QR passes, and a
server-only Gemini key.

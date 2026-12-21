# Master Website ↔ Lumbwa Digital AI SSO

This integration keeps the existing Lumbwa Digital AI customer records and eHub OTP flow. It does not copy or migrate customer records.

## Master Website environment variables

Set these as encrypted server-only variables on the Master Website project:

- `MASTER_SESSION_SECRET`: a new random secret with at least 32 characters, used only to sign the Master Website customer session.
- `MASTER_SSO_SHARED_SECRET`: a new random secret with at least 32 characters. This exact value must also be set in Lumbwa Digital AI.
- `LUMBWA_AI_BASE_URL`: `https://lumbwadigital-ai.vercel.app`.

## Lumbwa Digital AI environment variables

Set these as encrypted server-only variables on the Lumbwa Digital AI project:

- `MASTER_SSO_SHARED_SECRET`: the same secret used by Master Website.
- `MASTER_WEBSITE_URL`: the exact canonical origin of the Master Website, without a trailing slash (for example, the assigned production domain).

Keep all variables server-side. Never use a `NEXT_PUBLIC_` prefix for secrets.

## Database migration

Apply `db/migrations/20261219_master_sso.sql` to the existing Lumbwa Digital AI Neon database before testing SSO. The migration only adds SSO ticket tables and the missing optional OTP challenge name column; it does not alter existing customer records.

## Flow

1. Customer selects sign-in or registration on Master Website.
2. Browser is redirected to the existing Lumbwa Digital AI account page, where the existing eHub OTP process is used.
3. After OTP verification, AI issues a random, short-lived, one-use authorization code.
4. Master Website exchanges that code server-to-server and creates its own HttpOnly session.
5. When the customer opens `/ai`, Master Website creates a signed 60-second launch token. AI validates and consumes it once, then establishes its existing AI session for the same customer ID.

Production deployment and database migration must be carried out only after preview validation and separate approval.

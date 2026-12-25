# Authentication (Milestone 3)

`src/proxy.ts` denies every path except those in `src/lib/auth/routes.ts`, and refreshes sessions.
The dashboard layout re-verifies the user with Supabase Auth.

## Supabase setup (test project first)
1. Apply `supabase/migrations/` in order. Never run `supabase/local/auth_shim.sql` on Supabase.
2. Set the three `NEXT_PUBLIC_*` variables from `.env.example` in `.env.local`.
3. Authentication settings: require email confirmation, minimum password length 12,
   Site URL = the app address, redirect allow list = `<site>/auth/callback**`.
4. Configure an email provider before production.

## Live checks still to run
Sign-up, confirmation email, sign-in, password reset, session refresh after expiry, sign-out.
Email links use PKCE, so they must be opened in the browser that requested them.

## Not included yet
Extra rate limiting and administrator MFA (Milestone 10). A new account has no organization until Milestone 4.

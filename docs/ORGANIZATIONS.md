# Organizations, clans and invitations (Milestone 4)

## First-time setup on Supabase
Apply all migrations in order, sign up in the app, then run once in the SQL editor:

    insert into public.platform_admins select id from auth.users where email = 'you@example.com';

Only platform administrators create or suspend organizations. The creator becomes super administrator.
Keep email confirmation (and confirmation of email changes) switched on: invitations trust the signed-in email.

## Rules
- Invitations are the only way to join. The link works once, for 7 days, and only for the invited email.
- Only the token's hash is stored. To resend, revoke the invitation and create a new one.
- Invitations are not emailed automatically: copy the link or use "Open in your email app".
- A new invitee creates an account, confirms the email, then opens the link again.
- An invitation stops working if the inviter loses authority. It never reactivates a suspended member.
- Organization administrators cannot manage super or organization administrators.
- Units are renamed or deactivated, never deleted or moved.

## Tested
Database tests, unit tests, and a local end-to-end run (PostgreSQL 16 + PostgREST, stand-in sign-in).
Not tested: real Supabase, real email, a visual or accessibility review of the new pages.

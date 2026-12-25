# CommunityConnect project status (25 December 2026)

## Important history
An earlier session built Milestones 2-4 (and part of 5), but that work was never committed and its files
were not available. This tree starts from GitHub commit 0ce33b3 (Milestone 1). Milestone 2 was REBUILT;
it is not the earlier code.

## State
| Milestone | State |
|---|---|
| 1 Foundation | Done, on GitHub |
| 2 Database and security | Done locally (commit 6fdc413, not on GitHub). Not tested on Supabase |
| 3 Authentication | Implemented and tested locally. Not tested on Supabase. Uncommitted |
| 4 Organization and unit administration | Not started |
| 5 Member registration and management | Not started |
| 6 Families and relationships | Not started |
| 7 Dashboard and analytics | Not started |
| 8 Announcements, events, notifications | Not started |
| 9 Search, reports, CSV export, printing | Not started |
| 10 Security, administration, usability | Not started |
| 11 Integration and release preparation | Not started |

## Test results (Milestone 3)
- npm run check (lint, type-check, 46 unit tests, build): passed
- npm run test:db: 23/23 passed
- Manual end-to-end run against a stand-in auth server (not Supabase): anonymous redirect, wrong
  password, sign-in, dashboard, account page, sign-out all behaved correctly

## Milestone 3 changes
src/proxy.ts, src/lib/{env.ts,auth,supabase}, src/app/{auth,(auth),(dashboard)}, src/components/auth,
src/__tests__/auth.test.ts, docs/AUTHENTICATION.md. src/app/page.tsx moved to
src/app/(dashboard)/page.tsx and src/components/dashboard/Overview.tsx.

## GitHub note
Commit 18f6f7a on main contains only M1 plus an uploaded ZIP file, not the M2 code.

## Blockers
No Supabase project or email provider. Owner decisions in docs/DATABASE.md are open.

## Next task
Milestone 4: create/edit organizations (platform admin only), clan and sub-clan administration,
hashed one-time invitations (the only way memberships are created), role management, tests for
cross-organization isolation. Add a new migration; do not edit existing ones once applied anywhere.

## Resume
Upload the latest ZIP. npm ci; set TEST_DATABASE_URL; npm run check; npm run test:db.
No commits or pushes without owner approval.

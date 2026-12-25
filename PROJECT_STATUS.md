# CommunityConnect project status (25 December 2026, after Milestone 4)

## Important history
An earlier session built Milestones 2-4 (and part of 5), but that work was never committed and its files
were not available. This tree starts from GitHub commit 0ce33b3 (Milestone 1). Milestone 2 was REBUILT;
it is not the earlier code.

## State
| Milestone | State |
|---|---|
| 1 Foundation, 2 Database, 3 Authentication | On GitHub (ca7aecc). Not tested on Supabase |
| 4 Organizations, clans, sub-clans, invitations | Implemented and tested locally. Uncommitted, awaiting owner review |
| 5 Member registration and management | Not started. Do not start before M4 is approved |
| 6 Families and relationships | Not started |
| 7 Dashboard and analytics | Not started |
| 8 Announcements, events, notifications | Not started |
| 9 Search, reports, CSV export, printing | Not started |
| 10 Security, administration, usability | Not started |
| 11 Integration and release preparation | Not started |

## Test results (Milestone 4)
See docs/ORGANIZATIONS.md for scope. npm run check passed; npm run test:db 33/33; local end-to-end 21/21.

## Known limitations
- No automatic invitation email, no paging of the members list, only the latest 50 invitations are shown.
- Family representative role cannot be assigned in the UI until Milestone 6.
- Lists and forms have not had a visual, mobile or screen-reader review.
- The overview dashboard figures are still placeholders (Milestone 7).

## Next task (after approval): Milestone 5
Member registration and onboarding, profiles and editing, clan/sub-clan assignment, search, filtering,
sorting, pagination, status management, duplicate prevention, privacy. The members tables and RLS
already exist (docs/DATABASE.md). Add a new migration; do not edit applied ones.

## Resume
Upload the latest ZIP. npm ci; set TEST_DATABASE_URL; npm run check; npm run test:db.
No commits or pushes without owner approval.

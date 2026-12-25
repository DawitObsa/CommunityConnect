# Database (rebuilt Milestone 2)

Migrations are in `supabase/migrations/`. `supabase/local/auth_shim.sql` is for local tests only.
Run: `TEST_DATABASE_URL=... npm run test:db` (PostgreSQL 15 or later).

## Permissions
| Role | Members visible | Can register/edit | Approve, verify, link account | Contact details |
|---|---|---|---|---|
| super_admin, org_admin | organization | yes | yes | yes |
| clan_admin, sub_clan_admin | own unit subtree | no | no | no |
| registration_officer | unit subtree, or organization if unscoped | yes | no | yes |
| family_representative | own family | no | no | no |
| member | self | no | no | own |

- Only super_admin manages administrators; one active super_admin must remain.
- No application role can delete. The audit log is append-only and stores field names, not values.
- Organizations, the first super_admin and memberships are created by the database owner until the invitation flow exists.

## Provisional decisions (need owner approval)
- Gender and date of birth collection is off by default.
- No photographs, identity numbers or self-registration yet.
- Account deletion and audit retention are undecided.
- Registration officers can edit names of already-approved members.

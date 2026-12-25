import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../scripts/reset-test-db.mjs";

const db = new pg.Client({ connectionString: testDatabaseUrl().href });
const id = {};
const q = async (sql, params) => (await db.query(sql, params)).rows;
const val = async (sql, params) => Object.values((await q(sql, params))[0])[0];
const hash = (t) => createHash("sha256").update(t).digest("hex");
const mail = (name) => `m4-${name}@example.test`;

async function as(name) {
  await db.query("reset role");
  await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: id[name], email: mail(name) })]);
  await db.query("set local role authenticated");
}
async function denied(sql, params, code = "42501") {
  await db.query("savepoint s");
  await expect(db.query(sql, params)).rejects.toMatchObject({ code });
  await db.query("rollback to savepoint s");
}
const invite = "select create_invitation($1,$2,$3,$4,$5)";
const respond = "select respond_to_invitation($1,$2)";
const send = (to, role = null, unit = null, token = to) => q(invite, [id.org, mail(to), role, unit, hash(token)]);
const roles = async (name) => (await q("select role from role_assignments where user_id=$1 and revoked_at is null", [id[name]])).map((r) => r.role);

beforeAll(async () => {
  await db.connect();
  for (const n of ["platform", "admin", "guest", "other"]) {
    id[n] = randomUUID();
    await q("insert into auth.users(id, email) values ($1,$2)", [id[n], mail(n)]);
  }
  await q("insert into platform_admins values ($1)", [id.platform]);
  await q("begin");
  await as("platform");
  id.org = await val("select create_organization('Invite Org')");
  await q("commit");
  await q("reset role");
  await q("select set_config('request.jwt.claims', '', false)");
  await q("insert into organization_memberships(organization_id, user_id) values ($1,$2)", [id.org, id.admin]);
  await q("insert into role_assignments(organization_id, user_id, role) values ($1,$2,'org_admin')", [id.org, id.admin]);
  id.clan = await val("insert into organizational_units(organization_id, level_id, name) select $1, id, 'Clan X' from hierarchy_levels where organization_id=$1 and depth=1 returning id", [id.org]);
});
beforeEach(() => db.query("begin"));
afterEach(() => db.query("rollback"));
afterAll(() => db.end());

describe("organizations", () => {
  it("creates levels and makes the creator super administrator", async () => {
    expect(await roles("platform")).toEqual(["super_admin"]);
    expect(await q("select name from hierarchy_levels where organization_id=$1 order by depth", [id.org]))
      .toEqual([{ name: "Clan" }, { name: "Sub-Clan" }]);
  });
  it("is created and suspended by platform administrators only", async () => {
    await as("admin");
    await denied("select create_organization('Nope')");
    await denied("select set_organization_status($1,'suspended')", [id.org]);
    await denied("insert into platform_admins values ($1)", [id.admin]);
    await as("platform");
    await q("select set_organization_status($1,'suspended')", [id.org]);
    await as("admin");
    await denied(invite, [id.org, mail("guest"), null, null, hash("x")]);
  });
  it("refuses new units under an inactive parent", async () => {
    await q("update organizational_units set is_active=false where id=$1", [id.clan]);
    await denied("insert into organizational_units(organization_id, level_id, parent_id, name) select $1, id, $2, 'S' from hierarchy_levels where organization_id=$1 and depth=2", [id.org, id.clan], "23514");
  });
});

describe("invitations", () => {
  it("accepting grants membership and the invited role", async () => {
    await as("admin");
    await send("guest", "clan_admin", id.clan);
    await as("guest");
    expect(await q("select * from view_invitation($1)", [hash("guest")])).toMatchObject([{ state: "pending", unit_name: "Clan X" }]);
    await q(respond, [hash("guest"), true]);
    expect(await roles("guest")).toEqual(["clan_admin"]);
    await denied(respond, [hash("guest"), true]);
  });
  it("lets a super administrator invite an administrator, but not an org admin", async () => {
    await as("admin");
    await denied(invite, [id.org, mail("guest"), "org_admin", null, hash("y")]);
    await as("platform");
    await send("guest", "org_admin");
    await as("guest");
    await q(respond, [hash("guest"), true]);
    expect(await roles("guest")).toEqual(["org_admin"]);
    await denied("insert into role_assignments(organization_id, user_id, role) values ($1,$2,'super_admin')", [id.org, id.guest]);
  });
  it("is useless to a different email, even with the token", async () => {
    await as("admin");
    await send("guest");
    await as("other");
    expect(await q("select * from view_invitation($1)", [hash("guest")])).toEqual([]);
    await denied(respond, [hash("guest"), true]);
  });
  it("can be rejected, revoked or expire", async () => {
    await as("admin");
    await send("guest");
    await as("guest");
    await q(respond, [hash("guest"), false]);
    await denied(respond, [hash("guest"), true]);
    await as("admin");
    await send("guest", null, null, "second");
    await q("select revoke_invitation(id) from invitations where status='pending'");
    await as("guest");
    await denied(respond, [hash("second"), true]);
    await q("reset role");
    await q("select set_config('request.jwt.claims', '', true)");
    await q("insert into invitations(organization_id,email,token_hash,invited_by,expires_at) values ($1,$2,$3,$4,now() - interval '1 minute')",
      [id.org, mail("guest"), hash("old"), id.admin]);
    await as("guest");
    await denied(respond, [hash("old"), true]);
  });
  it("stops working when the inviter loses authority", async () => {
    await as("admin");
    await send("guest");
    await as("platform");
    await q("update role_assignments set revoked_at=now() where user_id=$1", [id.admin]);
    await as("guest");
    await denied(respond, [hash("guest"), true]);
  });
  it("does not reactivate a suspended member", async () => {
    await as("admin");
    await send("guest");
    await q("reset role");
    await q("select set_config('request.jwt.claims', '', true)");
    await q("insert into organization_memberships(organization_id,user_id,status) values ($1,$2,'suspended')", [id.org, id.guest]);
    await as("guest");
    await denied(respond, [hash("guest"), true]);
  });
  it("hides token hashes, other organizations and people lists", async () => {
    await as("admin");
    await send("guest");
    await denied("select token_hash from invitations");
    expect(await q("select * from organization_people($1)", [id.org])).toHaveLength(2);
    await as("other");
    expect(await q("select id from invitations")).toEqual([]);
    expect(await q("select * from organization_people($1)", [id.org])).toEqual([]);
  });
});

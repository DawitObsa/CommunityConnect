import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../scripts/reset-test-db.mjs";

const db = new pg.Client({ connectionString: testDatabaseUrl().href });
const id = {};
const q = async (sql, params) => (await db.query(sql, params)).rows;
const one = async (sql, params) => (await q(sql, params))[0]?.id;

/** Act as a signed-in user (or the anonymous role) until owner() is called. */
async function as(user) {
  await db.query("reset role");
  await db.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify({ sub: id[user] }) : ""]);
  await db.query(`set local role ${user ? "authenticated" : "anon"}`);
}
async function owner() {
  await db.query("reset role");
  await db.query("select set_config('request.jwt.claims', '', true)");
}
/** Expect a statement to fail with an SQLSTATE, keeping the transaction usable. */
async function denied(sql, params, code = "42501") {
  await db.query("savepoint s");
  await expect(db.query(sql, params)).rejects.toMatchObject({ code });
  await db.query("rollback to savepoint s");
}
const changed = async (sql, params) => (await db.query(sql, params)).rowCount;

async function user(name, org, role, scope = {}) {
  id[name] = randomUUID();
  await q("insert into auth.users(id, email) values ($1, $2)", [id[name], `${name}@example.test`]);
  if (!org) return;
  await q("insert into organization_memberships(organization_id, user_id) values ($1,$2)", [org, id[name]]);
  if (role) await q("insert into role_assignments(organization_id, user_id, role, unit_id, family_id) values ($1,$2,$3,$4,$5)",
    [org, id[name], role, scope.unit ?? null, scope.family ?? null]);
}
const member = (org, unit, number, extra = null) =>
  one("insert into members(organization_id, unit_id, member_number, full_name, user_id) values ($1,$2,$3,$4,$5) returning id",
    [org, unit, number, `Test ${number}`, extra]);

beforeAll(async () => {
  await db.connect();
  for (const o of ["orgA", "orgB"]) {
    id[o] = await one("insert into organizations(name) values ($1) returning id", [o]);
    for (const [d, n] of [[1, "Clan"], [2, "Sub-Clan"]])
      id[`${o}L${d}`] = await one("insert into hierarchy_levels(organization_id, depth, name) values ($1,$2,$3) returning id", [id[o], d, n]);
  }
  const unit = (o, level, name, parent = null) => one(
    "insert into organizational_units(organization_id, level_id, name, parent_id) values ($1,$2,$3,$4) returning id",
    [id[o], id[`${o}L${level}`], name, parent]);
  id.clan1 = await unit("orgA", 1, "C1");
  id.clan2 = await unit("orgA", 1, "C2");
  id.sub1 = await unit("orgA", 2, "S1", id.clan1);
  id.sub2 = await unit("orgA", 2, "S2", id.clan2);
  id.clanB = await unit("orgB", 1, "CB");
  id.subB = await unit("orgB", 2, "SB", id.clanB);
  id.family1 = await one("insert into families(organization_id, unit_id, name, family_number) values ($1,$2,'F1','F-1') returning id", [id.orgA, id.sub1]);
  await user("super", id.orgA, "super_admin");
  await user("admin", id.orgA, "org_admin");
  await user("clanAdmin", id.orgA, "clan_admin", { unit: id.clan1 });
  await user("officer", id.orgA, "registration_officer", { unit: id.clan1 });
  await user("rep", id.orgA, "family_representative", { family: id.family1 });
  await user("person", id.orgA);
  await user("adminB", id.orgB, "super_admin");
  id.m1 = await member(id.orgA, id.sub1, "A-1", id.person);
  id.m2 = await member(id.orgA, id.sub1, "A-2");
  id.m3 = await member(id.orgA, id.sub2, "A-3");
  id.mB = await member(id.orgB, id.subB, "B-1");
  await q("insert into family_memberships(organization_id, family_id, member_id) values ($1,$2,$3)", [id.orgA, id.family1, id.m1]);
  await q("insert into member_private_details(member_id, organization_id, phone) values ($1,$2,'000')", [id.m1, id.orgA]);
});
beforeEach(() => db.query("begin"));
afterEach(() => db.query("rollback"));
afterAll(() => db.end());

const numbers = async () => (await q("select member_number from members order by 1")).map((r) => r.member_number);
const insertMember = "insert into members(organization_id, unit_id, member_number, full_name) values ($1,$2,$3,'New Person') returning id";

describe("visibility", () => {
  it.each([
    ["super", ["A-1", "A-2", "A-3"]], ["admin", ["A-1", "A-2", "A-3"]], ["clanAdmin", ["A-1", "A-2"]],
    ["officer", ["A-1", "A-2"]], ["rep", ["A-1"]], ["person", ["A-1"]], ["adminB", ["B-1"]],
  ])("%s sees only permitted members", async (who, expected) => {
    await as(who);
    expect(await numbers()).toEqual(expected);
  });
  it("gives anonymous visitors nothing", async () => {
    await as(null);
    for (const t of ["organizations", "members", "families", "audit_log"]) await denied(`select * from ${t}`);
  });
  it("hides contact details from clan admins and family representatives", async () => {
    for (const [who, count] of [["clanAdmin", 0], ["rep", 0], ["officer", 1], ["person", 1]]) {
      await as(who);
      expect(await q("select * from member_private_details")).toHaveLength(count);
    }
  });
  it("cuts off suspended users and suspended organizations", async () => {
    await q("update organization_memberships set status='suspended' where user_id=$1", [id.admin]);
    await as("admin");
    expect(await numbers()).toEqual([]);
    await owner();
    await q("update organizations set status='suspended' where id=$1", [id.orgA]);
    await as("super");
    expect(await numbers()).toEqual([]);
  });
});

describe("writes", () => {
  it("lets a scoped officer register inside the clan and read the new row", async () => {
    await as("officer");
    expect(await q(insertMember, [id.orgA, id.sub1, "A-9"])).toHaveLength(1);
    await denied(insertMember, [id.orgA, id.sub2, "A-10"]);
    await denied(insertMember, [id.orgB, id.subB, "B-9"]);
  });
  it("reserves approval, verification and account linking to administrators", async () => {
    await as("officer");
    await denied("update members set status='active' where id=$1", [id.m2]);
    await denied("update members set verification='verified' where id=$1", [id.m2]);
    await denied("update members set user_id=$1 where id=$2", [id.officer, id.m2]);
    await as("admin");
    expect(await changed("update members set status='active' where id=$1", [id.m2])).toBe(1);
  });
  it("ignores edits outside scope or organization", async () => {
    for (const who of ["clanAdmin", "person", "adminB"]) {
      await as(who);
      expect(await changed("update members set full_name='Changed' where id=$1", [id.m2])).toBe(0);
    }
  });
  it("never allows delete", async () => {
    await as("super");
    await denied("delete from members where id=$1", [id.m1]);
  });
  it("respects the organization's data collection settings", async () => {
    await as("admin");
    await denied("update member_private_details set gender='x' where member_id=$1", [id.m1], "23514");
    await q("update organizations set collect_gender=true where id=$1", [id.orgA]);
    expect(await changed("update member_private_details set gender='x' where member_id=$1", [id.m1])).toBe(1);
  });
});

describe("integrity", () => {
  it("enforces hierarchy levels and organization boundaries", async () => {
    await denied("insert into organizational_units(organization_id, level_id, name) values ($1,$2,'bad')", [id.orgA, id.orgAL2], "23514");
    await denied("insert into families(organization_id, unit_id, name, family_number) values ($1,$2,'x','x')", [id.orgA, id.clan1], "23514");
    await denied("insert into family_memberships(organization_id, family_id, member_id) values ($1,$2,$3)", [id.orgA, id.family1, id.mB], "23503");
  });
  it("rejects self links, duplicates and ancestor cycles", async () => {
    const link = "insert into family_relationships(organization_id, member_a, member_b, kind) values ($1,$2,$3,$4)";
    await q(link, [id.orgA, id.m1, id.m2, "parent"]);
    await q(link, [id.orgA, id.m2, id.m3, "parent"]);
    await denied(link, [id.orgA, id.m3, id.m1, "parent"], "23514");
    await denied(link, [id.orgA, id.m1, id.m1, "parent"], "23514");
    await denied(link, [id.orgA, id.m1, id.m2, "parent"], "23505");
    const [low, high] = [id.m1, id.m3].sort();
    await denied(link, [id.orgA, high, low, "spouse"], "23514");
  });
  it("allows one active family per member", async () => {
    await denied("insert into family_memberships(organization_id, family_id, member_id) values ($1,$2,$3)", [id.orgA, id.family1, id.m1], "23505");
  });
});

describe("roles", () => {
  const grant = "insert into role_assignments(organization_id, user_id, role) values ($1,$2,$3)";
  it("stops self-promotion and admin escalation", async () => {
    await as("officer");
    await denied(grant, [id.orgA, id.officer, "org_admin"]);
    await as("admin");
    await denied(grant, [id.orgA, id.admin, "super_admin"]);
    await denied("update organization_memberships set status='suspended' where user_id=$1", [id.super]);
  });
  it("keeps at least one active super administrator", async () => {
    await as("super");
    await denied("update role_assignments set revoked_at=now() where user_id=$1", [id.super], "23514");
    await denied("update organization_memberships set status='suspended' where user_id=$1", [id.super], "23514");
  });
});

describe("audit log", () => {
  it("records field names without values and cannot be altered", async () => {
    await as("admin");
    await q("update members set full_name='Renamed Person' where id=$1", [id.m2]);
    const [row] = await q("select * from audit_log where actor=$1 order by id desc limit 1", [id.admin]);
    expect(row.changed_fields).toEqual(["full_name"]);
    expect(JSON.stringify(row)).not.toContain("Renamed");
    await denied("delete from audit_log");
    await owner();
    await denied("delete from audit_log");
  });
  it("is visible to administrators of that organization only", async () => {
    await as("officer");
    expect(await q("select * from audit_log")).toHaveLength(0);
    await as("adminB");
    expect(await q("select * from audit_log where organization_id=$1", [id.orgA])).toHaveLength(0);
  });
});

describe("memberships", () => {
  it("cannot be created directly, even by a super administrator", async () => {
    await as("super");
    await denied("insert into organization_memberships(organization_id, user_id) values ($1,$2)", [id.orgA, id.adminB]);
  });
});

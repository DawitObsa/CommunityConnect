// Drops and rebuilds a LOCAL test database from the migrations.
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

export function testDatabaseUrl(value = process.env.TEST_DATABASE_URL) {
  if (!value) throw new Error("Set TEST_DATABASE_URL");
  const url = new URL(value);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || !url.pathname.endsWith("_test") || url.search)
    throw new Error("Refusing: only a local database whose name ends in _test is allowed");
  return url;
}

export async function reset() {
  const url = testDatabaseUrl();
  const name = url.pathname.slice(1);
  if (!/^\w+$/.test(name)) throw new Error("Invalid database name");
  const admin = new pg.Client({ connectionString: Object.assign(new URL(url), { pathname: "/postgres" }).href });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();
  const db = new pg.Client({ connectionString: url.href });
  await db.connect();
  const dir = "supabase/migrations";
  const files = ["supabase/local/auth_shim.sql", ...readdirSync(dir).sort().map((f) => `${dir}/${f}`)];
  for (const file of files) await db.query(readFileSync(file, "utf8"));
  await db.end();
}
if (process.argv[1]?.endsWith("reset-test-db.mjs")) await reset();

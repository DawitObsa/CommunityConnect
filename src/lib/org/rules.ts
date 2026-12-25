import { createHash, randomBytes } from "node:crypto";

/** Role names match the database check constraint. */
export const roleLabels: Record<string, string> = {
  super_admin: "Super administrator",
  org_admin: "Organization administrator",
  clan_admin: "Clan administrator",
  sub_clan_admin: "Sub-clan administrator",
  registration_officer: "Registration officer",
  family_representative: "Family representative",
};

/** Roles the current user may hand out. The database enforces the same rule. */
export function grantableRoles(mine: string[]): string[] {
  const scoped = ["clan_admin", "sub_clan_admin", "registration_officer"];
  if (mine.includes("super_admin")) return ["super_admin", "org_admin", ...scoped];
  return mine.includes("org_admin") ? scoped : [];
}

export const isAdmin = (mine: string[]) => mine.includes("super_admin") || mine.includes("org_admin");

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function readName(value: unknown, min: number, max: number): string | null {
  const name = String(value ?? "").trim();
  return name.length >= min && name.length <= max ? name : null;
}

export const isToken = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Database error codes mapped to fixed message codes; raw errors are never shown. */
export function errorCode(error: { code?: string } | null): string {
  if (!error) return "saved";
  if (error.code === "42501") return "denied";
  if (error.code === "23505") return "duplicate";
  if (error.code === "23514") return "invalid";
  return "failed";
}

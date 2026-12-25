"use server";

import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/env";
import { session } from "@/lib/org/data";
import { errorCode, hashToken, isToken, isUuid, newToken, readName, roleLabels } from "@/lib/org/rules";

const done = (path: string, code: string): never => redirect(`${path}?message=${code}`);

/** Every action re-checks the session; the database decides whether the write is allowed. */
function orgId(form: FormData): string {
  const id = form.get("orgId");
  return isUuid(id) ? id : done("/organizations", "invalid");
}

/** An update that matched no row was refused by row-level security. */
const outcome = (result: { error: { code?: string } | null; data: unknown[] | null }) =>
  result.error ? errorCode(result.error) : result.data?.length ? "saved" : "denied";

export async function createOrganization(form: FormData) {
  const { supabase } = await session();
  const name = readName(form.get("name"), 2, 120);
  if (!name) done("/organizations", "invalid");
  const { data, error } = await supabase.rpc("create_organization", { org_name: name });
  if (error) done("/organizations", errorCode(error));
  done(`/organizations/${data}`, "saved");
}

export async function updateOrganization(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const name = readName(form.get("name"), 2, 120);
  if (!name) done(`/organizations/${id}`, "invalid");
  const result = await supabase.from("organizations").update({
    name,
    collect_gender: form.get("collectGender") === "on",
    collect_date_of_birth: form.get("collectDateOfBirth") === "on",
  }).eq("id", id).select("id");
  done(`/organizations/${id}`, outcome(result));
}

export async function renameLevel(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const levelId = form.get("levelId");
  const name = readName(form.get("name"), 1, 60);
  if (!isUuid(levelId) || !name) done(`/organizations/${id}`, "invalid");
  const result = await supabase.from("hierarchy_levels").update({ name }).eq("id", levelId).eq("organization_id", id).select("id");
  done(`/organizations/${id}`, outcome(result));
}

export async function setStatus(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const status = form.get("status") === "suspended" ? "suspended" : "active";
  const { error } = await supabase.rpc("set_organization_status", { org: id, new_status: status });
  done(`/organizations/${id}`, errorCode(error));
}

export async function createUnit(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const path = `/organizations/${id}/structure`;
  const name = readName(form.get("name"), 1, 120);
  const parent = form.get("parentId");
  if (!name || (parent && !isUuid(parent))) done(path, "invalid");
  const level = await supabase.from("hierarchy_levels").select("id").eq("organization_id", id).eq("depth", parent ? 2 : 1).single();
  if (level.error) done(path, "failed");
  const { error } = await supabase.from("organizational_units")
    .insert({ organization_id: id, level_id: level.data!.id, parent_id: parent || null, name });
  done(path, errorCode(error));
}

export async function updateUnit(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const path = `/organizations/${id}/structure`;
  const unitId = form.get("unitId");
  const active = form.get("isActive");
  const change = active === null ? { name: readName(form.get("name"), 1, 120) } : { is_active: active === "true" };
  if (!isUuid(unitId) || ("name" in change && !change.name)) done(path, "invalid");
  const result = await supabase.from("organizational_units").update(change).eq("id", unitId as string).eq("organization_id", id).select("id");
  done(path, outcome(result));
}

export async function setMembershipStatus(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const userId = form.get("userId");
  const status = form.get("status") === "suspended" ? "suspended" : "active";
  if (!isUuid(userId)) done(`/organizations/${id}/people`, "invalid");
  const result = await supabase.from("organization_memberships").update({ status })
    .eq("organization_id", id).eq("user_id", userId as string).select("user_id");
  done(`/organizations/${id}/people`, outcome(result));
}

export async function grantRole(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const path = `/organizations/${id}/people`;
  const userId = form.get("userId");
  const role = String(form.get("role"));
  const unit = form.get("unitId") || null;
  if (!isUuid(userId) || !Object.hasOwn(roleLabels, role) || (unit && !isUuid(unit))) done(path, "invalid");
  const { error } = await supabase.from("role_assignments").insert({ organization_id: id, user_id: userId, role, unit_id: unit });
  done(path, errorCode(error));
}

export async function revokeRole(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const assignment = form.get("assignmentId");
  if (!isUuid(assignment)) done(`/organizations/${id}/people`, "invalid");
  const result = await supabase.from("role_assignments").update({ revoked_at: new Date().toISOString() })
    .eq("id", assignment as string).eq("organization_id", id).is("revoked_at", null).select("id");
  done(`/organizations/${id}/people`, outcome(result));
}

export type InviteState = { link?: string; email?: string; error?: string };

/** The link is returned once in the action result; only the token's hash is stored. */
export async function createInvitation(_previous: InviteState, form: FormData): Promise<InviteState> {
  const { supabase } = await session();
  const id = orgId(form);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const role = String(form.get("role") ?? "") || null;
  const unit = String(form.get("unitId") ?? "") || null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role && !Object.hasOwn(roleLabels, role)) || (unit && !isUuid(unit))) {
    return { error: "invalid" };
  }
  const token = newToken();
  const { error } = await supabase.rpc("create_invitation", {
    org: id, invite_email: email, invite_role: role, invite_unit: unit, hash: hashToken(token),
  });
  return error ? { error: errorCode(error) } : { link: `${siteUrl()}/invite?token=${token}`, email };
}

export async function revokeInvitation(form: FormData) {
  const { supabase } = await session();
  const id = orgId(form);
  const invitation = form.get("invitationId");
  if (!isUuid(invitation)) done(`/organizations/${id}/people`, "invalid");
  const { error } = await supabase.rpc("revoke_invitation", { invitation });
  done(`/organizations/${id}/people`, errorCode(error));
}

export async function respondToInvitation(form: FormData) {
  const { supabase } = await session();
  const token = form.get("token");
  if (!isToken(token)) done("/organizations", "denied");
  const accept = form.get("answer") === "accept";
  const { data, error } = await supabase.rpc("respond_to_invitation", { hash: hashToken(token as string), accept });
  if (error) done("/organizations", errorCode(error));
  done(accept ? `/organizations/${data}` : "/organizations", accept ? "joined" : "rejected");
}

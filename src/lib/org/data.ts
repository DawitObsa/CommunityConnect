import { notFound, redirect } from "next/navigation";
import { isAdmin, isUuid } from "@/lib/org/rules";
import { createClient } from "@/lib/supabase/server";

export async function session() {
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) redirect("/login");
  return { supabase, user };
}

/** Loads an organization the caller may see (enforced by row-level security), or 404. */
export async function organizationContext(orgId: string) {
  if (!isUuid(orgId)) notFound();
  const { supabase, user } = await session();
  const [org, roles, platform] = await Promise.all([
    supabase.from("organizations").select("id, name, status, collect_gender, collect_date_of_birth").eq("id", orgId).maybeSingle(),
    supabase.from("role_assignments").select("role").eq("organization_id", orgId).eq("user_id", user.id).is("revoked_at", null),
    supabase.rpc("is_platform_admin"),
  ]);
  if (org.error || roles.error) throw new Error("Could not load the organization.");
  if (!org.data) notFound();
  const mine: string[] = org.data.status === "active" ? roles.data.map((r) => r.role) : [];
  return { supabase, user, org: org.data, mine, admin: isAdmin(mine), platform: platform.data === true };
}

export interface Unit {
  id: string;
  parent_id: string | null;
  name: string;
  is_active: boolean;
}

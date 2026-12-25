import type { Metadata } from "next";
import { Notice } from "@/components/auth/Form";
import { OrgNav, Page } from "@/components/org/Ui";
import { AddUnit, UnitTree } from "@/components/org/UnitTree";
import { organizationContext } from "@/lib/org/data";

export const metadata: Metadata = { title: "Clans and sub-clans" };

export default async function StructurePage({ params, searchParams }: { params: Promise<{ orgId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { orgId } = await params;
  const { message } = await searchParams;
  const { supabase, org, admin } = await organizationContext(orgId);
  const [units, levels] = await Promise.all([
    supabase.from("organizational_units").select("id, parent_id, name, is_active").eq("organization_id", org.id).order("name"),
    supabase.from("hierarchy_levels").select("name").eq("organization_id", org.id).order("depth"),
  ]);
  if (units.error || levels.error) throw new Error("Could not load the structure.");
  const [clan = "Clan", subClan = "Sub-Clan"] = levels.data.map((l) => l.name);
  return (
    <Page title={`${org.name}: structure`}>
      <OrgNav id={org.id} admin={admin} />
      <Notice code={message} />
      {admin && <AddUnit orgId={org.id} label={`New ${clan}`} />}
      {units.data.length === 0 ? <p>Nothing has been added yet.</p> : <UnitTree units={units.data} orgId={org.id} admin={admin} subClan={subClan} />}
    </Page>
  );
}

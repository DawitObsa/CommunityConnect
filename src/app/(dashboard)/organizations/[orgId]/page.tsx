import type { Metadata } from "next";
import { renameLevel, setStatus, updateOrganization } from "../actions";
import { Button, Field, Notice } from "@/components/auth/Form";
import { Card, Hidden, inputClass, OrgNav, Page } from "@/components/org/Ui";
import { organizationContext } from "@/lib/org/data";
import { roleLabels } from "@/lib/org/rules";

export const metadata: Metadata = { title: "Organization" };

export default async function OrganizationPage({ params, searchParams }: { params: Promise<{ orgId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { orgId } = await params;
  const { message } = await searchParams;
  const { supabase, org, mine, admin, platform } = await organizationContext(orgId);
  const levels = await supabase.from("hierarchy_levels").select("id, depth, name").eq("organization_id", org.id).order("depth");
  return (
    <Page title={org.name}>
      <OrgNav id={org.id} admin={admin} />
      <Notice code={message} />
      {org.status !== "active" && <p role="status">This organization is suspended.</p>}
      <p className="text-sm">Your roles: {mine.map((r) => roleLabels[r]).join(", ") || "Member"}</p>
      {admin && (
        <>
          <Card title="Settings">
            <form action={updateOrganization} className="space-y-3">
              <Hidden values={{ orgId: org.id }} />
              <Field label="Name" name="name" minLength={2} maxLength={120} defaultValue={org.name} />
              <label className="flex gap-2 text-sm"><input type="checkbox" name="collectGender" defaultChecked={org.collect_gender} />Collect gender</label>
              <label className="flex gap-2 text-sm"><input type="checkbox" name="collectDateOfBirth" defaultChecked={org.collect_date_of_birth} />Collect date of birth</label>
              <Button>Save settings</Button>
            </form>
          </Card>
          <Card title="Level names">
            {(levels.data ?? []).map((level) => (
              <form key={level.id} action={renameLevel} className="flex flex-wrap gap-2">
                <Hidden values={{ orgId: org.id, levelId: level.id }} />
                <input name="name" required maxLength={60} defaultValue={level.name} aria-label={`Name of level ${level.depth}`} className={inputClass} />
                <button className="text-sm underline">Rename</button>
              </form>
            ))}
          </Card>
        </>
      )}
      {platform && (
        <Card title="Platform administration">
          <form action={setStatus}>
            <Hidden values={{ orgId: org.id, status: org.status === "active" ? "suspended" : "active" }} />
            <button className="text-sm underline">{org.status === "active" ? "Suspend organization" : "Reactivate organization"}</button>
          </form>
        </Card>
      )}
    </Page>
  );
}

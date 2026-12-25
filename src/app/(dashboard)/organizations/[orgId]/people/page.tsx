import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { grantRole, revokeInvitation, revokeRole, setMembershipStatus } from "../../actions";
import { Button, Notice } from "@/components/auth/Form";
import { InviteForm } from "@/components/org/InviteForm";
import { Card, Hidden, inputClass, OrgNav, Page } from "@/components/org/Ui";
import { organizationContext } from "@/lib/org/data";
import { grantableRoles, roleLabels } from "@/lib/org/rules";

export const metadata: Metadata = { title: "People and invitations" };

interface Person { user_id: string; email: string; display_name: string | null; status: string }

export default async function PeoplePage({ params, searchParams }: { params: Promise<{ orgId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { orgId } = await params;
  const { message } = await searchParams;
  const { supabase, org, mine, admin } = await organizationContext(orgId);
  if (!admin) notFound();
  const [people, assignments, invitations, units] = await Promise.all([
    supabase.rpc("organization_people", { org: org.id }),
    supabase.from("role_assignments").select("id, user_id, role, unit_id").eq("organization_id", org.id).is("revoked_at", null),
    supabase.from("invitations").select("id, email, role, status, expires_at").eq("organization_id", org.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("organizational_units").select("id, name").eq("organization_id", org.id).eq("is_active", true).order("name"),
  ]);
  if (people.error || assignments.error || invitations.error || units.error) throw new Error("Could not load people.");
  const grantable = grantableRoles(mine).map((r): [string, string] => [r, roleLabels[r]]);
  const superAdmin = mine.includes("super_admin");
  const unitName = (id: string | null) => units.data.find((u) => u.id === id)?.name;
  return (
    <Page title={`${org.name}: people`}>
      <OrgNav id={org.id} admin={admin} />
      <Notice code={message} />
      <Card title="Invite someone">
        <InviteForm orgId={org.id} roles={grantable} units={units.data} />
      </Card>
      <Card title="Members">
        <ul className="divide-y divide-slate-200">
          {(people.data as Person[]).map((person) => {
            const held = assignments.data.filter((a) => a.user_id === person.user_id);
            const manageable = superAdmin || !held.some((a) => a.role === "super_admin" || a.role === "org_admin");
            return (
              <li key={person.user_id} className="space-y-2 py-3 text-sm">
                <p className="break-all font-medium">{person.display_name ?? person.email} <span className="font-normal text-slate-600">{person.email} · {person.status}</span></p>
                {held.map((a) => (
                  <form key={a.id} action={revokeRole} className="flex flex-wrap gap-2">
                    <Hidden values={{ orgId: org.id, assignmentId: a.id }} />
                    <span>{roleLabels[a.role]}{a.unit_id && `: ${unitName(a.unit_id) ?? "inactive unit"}`}</span>
                    {manageable && <button className="underline">Remove role</button>}
                  </form>
                ))}
                {manageable && (
                  <div className="flex flex-wrap gap-3">
                    <form action={grantRole} className="flex flex-wrap gap-2">
                      <Hidden values={{ orgId: org.id, userId: person.user_id }} />
                      <select name="role" aria-label={`Role for ${person.email}`} className={inputClass}>
                        {grantable.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      <select name="unitId" aria-label={`Unit for ${person.email}`} className={inputClass}>
                        <option value="">No unit</option>
                        {units.data.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                      </select>
                      <Button>Add role</Button>
                    </form>
                    <form action={setMembershipStatus}>
                      <Hidden values={{ orgId: org.id, userId: person.user_id, status: person.status === "active" ? "suspended" : "active" }} />
                      <button className="py-2 underline">{person.status === "active" ? "Suspend" : "Reactivate"}</button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title="Invitations">
        {invitations.data.length === 0 ? <p className="text-sm">No invitations yet.</p> : (
          <ul className="divide-y divide-slate-200">
            {invitations.data.map((i) => (
              <li key={i.id} className="flex flex-wrap gap-3 py-2 text-sm">
                <span className="break-all">{i.email} · {i.role ? roleLabels[i.role] : "Member"} · {i.status}</span>
                {i.status === "pending" && (
                  <form action={revokeInvitation}>
                    <Hidden values={{ orgId: org.id, invitationId: i.id }} />
                    <span className="mr-3 text-slate-600">expires {i.expires_at.slice(0, 10)}</span>
                    <button className="underline">Revoke</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  );
}

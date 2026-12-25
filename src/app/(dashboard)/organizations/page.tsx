import type { Metadata } from "next";
import Link from "next/link";
import { createOrganization } from "./actions";
import { Button, Field, Notice } from "@/components/auth/Form";
import { Card, Page } from "@/components/org/Ui";
import { session } from "@/lib/org/data";

export const metadata: Metadata = { title: "Organizations" };

export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { message } = await searchParams;
  const { supabase } = await session();
  const [orgs, platform] = await Promise.all([
    supabase.from("organizations").select("id, name, status").order("name"),
    supabase.rpc("is_platform_admin"),
  ]);
  if (orgs.error) throw new Error("Could not load organizations.");
  return (
    <Page title="Organizations">
      <Notice code={message} />
      {orgs.data.length === 0 ? (
        <p>You do not belong to an organization yet. Ask an administrator for an invitation.</p>
      ) : (
        <ul className="space-y-2">
          {orgs.data.map((org) => (
            <li key={org.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <Link className="font-medium underline" href={`/organizations/${org.id}`}>{org.name}</Link>
              {org.status !== "active" && <span className="ml-2 text-sm text-slate-600">(suspended)</span>}
            </li>
          ))}
        </ul>
      )}
      {platform.data === true && (
        <Card title="Create an organization">
          <form action={createOrganization} className="space-y-3">
            <Field label="Name" name="name" minLength={2} maxLength={120} />
            <Button>Create</Button>
          </form>
        </Card>
      )}
    </Page>
  );
}

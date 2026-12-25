import type { Metadata } from "next";
import Link from "next/link";
import { saveProfile } from "@/app/auth/actions";
import { Button, Field, Notice } from "@/components/auth/Form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { message } = await searchParams;
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) return null; // The layout redirects.
  const { data } = await supabase.from("user_profiles").select("display_name").eq("id", user.id).maybeSingle();
  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-8">
      <h1 className="text-2xl font-semibold">Account</h1>
      <Notice code={message} />
      <form action={saveProfile} className="space-y-4">
        <Field label="Display name" name="displayName" maxLength={120} defaultValue={data?.display_name ?? ""} />
        <Button>Save</Button>
      </form>
      <p className="text-sm"><Link className="underline" href="/reset-password">Change password</Link></p>
    </div>
  );
}

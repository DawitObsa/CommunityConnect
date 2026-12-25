import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/auth/actions";
import { AppShell } from "@/components/layout/AppShell";
import { createClient } from "@/lib/supabase/server";

/** Second check after src/proxy.ts: nothing private renders without a verified user. */
async function Gate({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user) redirect("/login");
  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-end gap-4 border-b border-slate-200 bg-white px-4 py-2 text-sm">
        <span className="break-all text-slate-600">{user.email}</span>
        <Link className="underline" href="/account">Account</Link>
        <form action={signOut}><button type="submit" className="underline">Sign out</button></form>
      </div>
      {children}
    </AppShell>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status" className="p-6">Loading…</p>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

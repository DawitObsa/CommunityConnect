import Link from "next/link";
import type { ReactNode } from "react";

export const inputClass = "rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-brand-600";

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <h1 className="break-words text-2xl font-semibold">{title}</h1>
      {children}
    </div>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function OrgNav({ id, admin }: { id: string; admin: boolean }) {
  return (
    <nav aria-label="Organization" className="flex flex-wrap gap-4 text-sm underline">
      <Link href="/organizations">All organizations</Link>
      <Link href={`/organizations/${id}`}>Overview</Link>
      <Link href={`/organizations/${id}/structure`}>Clans and sub-clans</Link>
      {admin && <Link href={`/organizations/${id}/people`}>People and invitations</Link>}
    </nav>
  );
}

export function Hidden({ values }: { values: Record<string, string> }) {
  return Object.entries(values).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />);
}

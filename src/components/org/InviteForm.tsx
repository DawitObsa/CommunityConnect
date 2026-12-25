"use client";

import { useActionState } from "react";
import { createInvitation, type InviteState } from "@/app/(dashboard)/organizations/actions";
import { messageFor } from "@/lib/auth/messages";

export function InviteForm({ orgId, roles, units }: {
  orgId: string;
  roles: [string, string][];
  units: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<InviteState, FormData>(createInvitation, {});
  const input = "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2";
  return (
    <form action={action} className="grid gap-3 text-sm sm:grid-cols-3">
      <input type="hidden" name="orgId" value={orgId} />
      <label>Email<input name="email" type="email" required className={input} /></label>
      <label>Role
        <select name="role" className={input}>
          <option value="">Member (no role)</option>
          {roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>Clan or sub-clan (for scoped roles)
        <select name="unitId" className={input}>
          <option value="">None</option>
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      <button type="submit" disabled={pending} className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white disabled:opacity-60 sm:col-span-3 sm:justify-self-start">
        {pending ? "Creating…" : "Create invitation"}
      </button>
      <div aria-live="polite" className="sm:col-span-3">
        {state.error && <p>{messageFor(state.error)}</p>}
        {state.link && (
          <div className="space-y-2">
            <p>Send this link to {state.email}. It is shown only now and expires in 7 days.</p>
            <input readOnly value={state.link} aria-label="Invitation link" className={input} />
            <a className="underline" href={`mailto:${encodeURIComponent(state.email ?? "")}?subject=${encodeURIComponent("Your CommunityConnect invitation")}&body=${encodeURIComponent(state.link)}`}>
              Open in your email app
            </a>
          </div>
        )}
      </div>
    </form>
  );
}

import type { Metadata } from "next";
import { respondToInvitation } from "../organizations/actions";
import { Hidden, Page } from "@/components/org/Ui";
import { session } from "@/lib/org/data";
import { hashToken, isToken, roleLabels } from "@/lib/org/rules";

export const metadata: Metadata = { title: "Invitation", referrer: "no-referrer" };

export default async function InvitePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await searchParams;
  const { supabase, user } = await session();
  const found = isToken(token) ? await supabase.rpc("view_invitation", { hash: hashToken(token) }) : null;
  const invitation = found?.data?.[0];
  return (
    <Page title="Invitation">
      {!invitation || invitation.state !== "pending" ? (
        <p>This invitation is not available to {user.email}. It may be used, expired, revoked or meant for another address.</p>
      ) : (
        <>
          <p>
            You are invited to join <strong>{invitation.organization_name}</strong>
            {invitation.role && ` as ${roleLabels[invitation.role]}`}{invitation.unit_name && ` for ${invitation.unit_name}`}.
          </p>
          <form action={respondToInvitation} className="flex gap-4">
            <Hidden values={{ token: token as string }} />
            <button name="answer" value="accept" className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white">Accept</button>
            <button name="answer" value="reject" className="underline">Decline</button>
          </form>
        </>
      )}
    </Page>
  );
}

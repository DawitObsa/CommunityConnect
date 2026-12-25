import type { Metadata } from "next";
import { updatePassword } from "@/app/auth/actions";
import { Button, Field, Notice } from "@/components/auth/Form";

export const metadata: Metadata = { title: "New password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { message } = await searchParams;
  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-8">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <Notice code={message} />
      <form action={updatePassword} className="space-y-4">
        <Field label="New password (at least 12 characters)" name="password" type="password" autoComplete="new-password" minLength={12} />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={12} />
        <Button>Update password</Button>
      </form>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { Button, Field, Notice } from "@/components/auth/Form";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { message } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold">Create an account</h1>
      <Notice code={message} />
      <form action={signUp} className="space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password (at least 12 characters)" name="password" type="password" autoComplete="new-password" minLength={12} />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={12} />
        <Button>Create account</Button>
      </form>
      <p className="text-sm"><Link className="underline" href="/login">Back to sign in</Link></p>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/auth/actions";
import { Button, Field, Notice } from "@/components/auth/Form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { message, next } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <Notice code={message} />
      <form action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={typeof next === "string" ? next : "/"} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <Button>Sign in</Button>
      </form>
      <p className="text-sm">
        <Link className="underline" href="/forgot-password">Forgot password?</Link>
        {" · "}
        <Link className="underline" href="/signup">Create an account</Link>
      </p>
    </>
  );
}

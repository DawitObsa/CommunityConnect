"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/routes";
import { readDisplayName, readEmail, readNewPassword } from "@/lib/auth/validation";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

async function client(backTo: string) {
  return (await createClient()) ?? redirect(`${backTo}?message=unavailable`);
}

export async function signIn(form: FormData) {
  const supabase = await client("/login");
  const email = readEmail(form);
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  const failed = `/login?message=bad-credentials&next=${encodeURIComponent(next)}`;
  if (!email || !password) redirect(failed);
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  redirect(error ? failed : next);
}

export async function signUp(form: FormData) {
  const supabase = await client("/signup");
  const email = readEmail(form);
  const password = readNewPassword(form);
  if (!email) redirect("/signup?message=bad-email");
  if (!password) redirect("/signup?message=bad-password");
  await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${siteUrl()}/auth/callback` } });
  // Same answer whether or not the account exists.
  redirect("/signup?message=check-email");
}

export async function requestPasswordReset(form: FormData) {
  const supabase = await client("/forgot-password");
  const email = readEmail(form);
  if (!email) redirect("/forgot-password?message=bad-email");
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/callback?next=/reset-password` });
  redirect("/forgot-password?message=check-email");
}

export async function updatePassword(form: FormData) {
  const supabase = await client("/login");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const password = readNewPassword(form);
  if (!password) redirect("/reset-password?message=bad-password");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/reset-password?message=failed");
  await supabase.auth.signOut({ scope: "others" });
  redirect("/account?message=password-updated");
}

export async function saveProfile(form: FormData) {
  const supabase = await client("/login");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const name = readDisplayName(form);
  if (!name) redirect("/account?message=bad-name");
  // Not an upsert: the database does not allow the id column to be updated.
  const updated = await supabase.from("user_profiles").update({ display_name: name }).eq("id", data.user.id).select("id");
  let error = updated.error;
  if (!error && !updated.data?.length) {
    error = (await supabase.from("user_profiles").insert({ id: data.user.id, display_name: name })).error;
  }
  redirect(`/account?message=${error ? "failed" : "saved"}`);
}

export async function signOut() {
  const supabase = await client("/login");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?message=signed-out");
}

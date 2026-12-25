export function readEmail(form: FormData): string | null {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** 12-72 characters: Supabase's password hashing ignores anything past 72 bytes. */
export function readNewPassword(form: FormData): string | null {
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("confirm") ?? "")) return null;
  return password.length >= 12 && new TextEncoder().encode(password).length <= 72 ? password : null;
}

export function readDisplayName(form: FormData): string | null {
  const name = String(form.get("displayName") ?? "").trim();
  return name.length >= 1 && name.length <= 120 ? name : null;
}

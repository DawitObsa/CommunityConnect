/** Public Supabase settings, or null when not configured. Never accepts a secret key. */
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("your-project-ref") || key.startsWith("your-")) return null;
  if (key.startsWith("sb_secret_") || jwtRole(key) === "service_role") {
    throw new Error("A secret Supabase key must never be used as the public key.");
  }
  return { url, key };
}

function jwtRole(token: string): unknown {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString()).role;
  } catch {
    return undefined;
  }
}

/** Origin used in emailed links. Taken from configuration, never from the request's Host header. */
export function siteUrl() {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin;
}

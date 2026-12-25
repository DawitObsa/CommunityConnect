/** Default deny: a path is private unless listed here. */
const publicPaths = new Set(["/login", "/signup", "/forgot-password", "/auth/callback"]);

export const isPublicPath = (path: string) => publicPaths.has(path);

/** Accepts only same-site relative paths, preventing open redirects. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || /[\\\u0000-\u001f]/.test(value)) return "/";
  const base = "http://internal.invalid";
  const url = new URL(value, base);
  return url.origin === base && !url.pathname.startsWith("//") ? url.pathname + url.search : "/";
}

import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

type Header = { key: string; value: string };
type Rule = { source: string; headers: Header[] };

async function rules(): Promise<Rule[]> {
  if (!nextConfig.headers) throw new Error("next.config has no headers()");
  return (await nextConfig.headers()) as Rule[];
}

function allHeaders(list: Rule[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const rule of list) for (const h of rule.headers) map.set(h.key, h.value);
  return map;
}

describe("HTTP response headers (next.config.ts)", () => {
  it("does not disclose the framework", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("keeps the application out of search indexes", async () => {
    expect(allHeaders(await rules()).get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("disables unused browser features", async () => {
    expect(allHeaders(await rules()).get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
  });

  it("sends the remaining security headers", async () => {
    const headers = allHeaders(await rules());
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("prevents shared caches from storing pages", async () => {
    const pageRule = (await rules()).find((rule) => rule.source.startsWith("/(("));
    expect(pageRule).toBeDefined();
    expect(pageRule?.headers).toEqual([{ key: "Cache-Control", value: "private, no-store" }]);
  });

  it("excludes content-hashed static assets from the no-store rule", async () => {
    const pageRule = (await rules()).find((rule) => rule.source.startsWith("/(("));
    const pattern = new RegExp(`^${pageRule?.source.replace(/^\//, "")}$`);
    expect(pattern.test("_next/static/chunks/app.css")).toBe(false);
    expect(pattern.test("")).toBe(true);
    expect(pattern.test("members/123")).toBe(true);
  });
});

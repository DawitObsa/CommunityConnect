import type { NextConfig } from "next";

const securityHeaders = [
  // Membership data is private: keep the app out of search indexes even if a URL is shared.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  // Prevent MIME-type sniffing of responses.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Do not allow the app to be embedded in other sites (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Do not leak full URLs (which may contain identifiers) to other origins.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Disable browser features the app does not use.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Isolate the browsing context from cross-origin windows.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// Pages are never stored by shared caches (CDNs, proxies). Dashboard pages will show
// personal data once data access exists, so a shared cache must not hold them.
// Content-hashed static assets under /_next/static contain no personal data and keep
// Next.js's own immutable caching, so they are excluded from this rule.
const privateCacheHeaders = [{ key: "Cache-Control", value: "private, no-store" }];

const nextConfig: NextConfig = {
  // Remove the "X-Powered-By: Next.js" header to avoid disclosing the framework.
  poweredByHeader: false,
  // Cache Components: data is dynamic by default and caching is opt-in per component or function.
  // This keeps private data from being cached by accident once data access is added.
  cacheComponents: true,
  // Explicitly set, as required by Cache Components (prefetches only static route parts).
  partialPrefetching: true,
  turbopack: {
    rules: {
      // Tailwind CSS v4 via Turbopack, as documented in the Next.js CSS guide.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/((?!_next/static/|_next/image|icon\\.svg).*)", headers: privateCacheHeaders },
    ];
  },
};

export default nextConfig;

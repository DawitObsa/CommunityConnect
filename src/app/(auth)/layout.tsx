import { Suspense, type ReactNode } from "react";
import { siteConfig } from "@/lib/config/site";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-5 px-4 py-10">
      <p className="text-sm font-semibold text-brand-700">{siteConfig.name}</p>
      <Suspense fallback={<p role="status">Loading…</p>}>{children}</Suspense>
    </main>
  );
}

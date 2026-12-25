"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/config/site";
import { navItems } from "@/lib/navigation";

export function Sidebar() {
  const path = usePathname() ?? "/";
  return (
    <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white"
        >
          CC
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{siteConfig.name}</p>
          <p className="text-xs text-slate-600">Membership management</p>
        </div>
      </div>

      <nav aria-label="Primary">
        <ul className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {navItems.map((item) => (
            <li key={item.href} className="shrink-0">
              {item.status === "active" ? (
                <Link
                  href={item.href}
                  aria-current={(item.href === "/" ? path === "/" : path.startsWith(item.href)) ? "page" : undefined}
                  className="block whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-700 aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="relative flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm text-slate-500"
                >
                  {item.label}
                  <span className="sr-only">, coming soon</span>
                  <span aria-hidden="true" className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600">
                    Soon
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

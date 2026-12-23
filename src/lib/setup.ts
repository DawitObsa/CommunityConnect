import type { SetupItem } from "@/types";

/** Honest status of foundation work. Update as milestones complete. */
export const setupItems: SetupItem[] = [
  {
    name: "Project foundation",
    detail: "Next.js App Router, TypeScript, Tailwind CSS and ESLint are configured.",
    complete: true,
  },
  {
    name: "Database (Supabase PostgreSQL)",
    detail: "Not connected. Planned for a later phase.",
    complete: false,
  },
  {
    name: "Authentication and roles",
    detail: "Not implemented. There are no accounts or permissions yet.",
    complete: false,
  },
  {
    name: "Deployment (Vercel)",
    detail: "Deferred to a later phase. Nothing is deployed.",
    complete: false,
  },
];

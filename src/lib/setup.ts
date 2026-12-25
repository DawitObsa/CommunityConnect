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
    detail: "Schema and access rules written and tested locally. Not connected to Supabase.",
    complete: false,
  },
  {
    name: "Authentication and roles",
    detail: "Sign-in is built. Not yet tested against a live Supabase project.",
    complete: false,
  },
  {
    name: "Deployment (Vercel)",
    detail: "Deferred to a later phase. Nothing is deployed.",
    complete: false,
  },
];

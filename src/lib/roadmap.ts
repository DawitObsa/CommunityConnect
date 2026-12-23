import type { RoadmapModule } from "@/types";

/** Planned capabilities. None of these are implemented in the foundation milestone. */
export const roadmapModules: RoadmapModule[] = [
  {
    title: "Database and data model",
    summary: "Supabase PostgreSQL schema for organizations, clans, sub-clans, families and members.",
    status: "planned",
  },
  {
    title: "Authentication and roles",
    summary: "Secure sign-in with role-based permissions enforced on the server.",
    status: "planned",
  },
  {
    title: "Member and family records",
    summary: "Registration, profiles, family linking and duplicate detection.",
    status: "planned",
  },
  {
    title: "Clan and sub-clan management",
    summary: "Hierarchy management and group-level administration.",
    status: "planned",
  },
  {
    title: "Approvals and audit logs",
    summary: "Registration approval workflow and a record of administrative actions.",
    status: "planned",
  },
  {
    title: "Family tree, search and reports",
    summary: "Interactive family tree, search, and PDF and Excel exports.",
    status: "planned",
  },
];

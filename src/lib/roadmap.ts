import type { RoadmapModule } from "@/types";

/** Planned capabilities. None of these are implemented in the foundation milestone. */
export const roadmapModules: RoadmapModule[] = [
  {
    title: "Member and family records",
    summary: "Registration, profiles, family linking and duplicate detection.",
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

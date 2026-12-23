/** Shared types for the application shell. Domain records are added in later milestones. */

export type HierarchyKey = "organization" | "clan" | "subClan" | "family" | "member";

export type NavStatus = "active" | "planned";

export interface NavItem {
  label: string;
  href: string;
  status: NavStatus;
}

export interface RoadmapModule {
  title: string;
  summary: string;
  status: "planned";
}

export interface HierarchyLevel {
  key: HierarchyKey;
  label: string;
  plural: string;
  description: string;
}

export interface SetupItem {
  name: string;
  detail: string;
  complete: boolean;
}

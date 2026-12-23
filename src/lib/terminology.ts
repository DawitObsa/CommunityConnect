import type { HierarchyKey, HierarchyLevel } from "@/types";

/**
 * Default terminology for the organizational hierarchy.
 *
 * These labels are placeholders. The organization's official terminology and
 * structure take priority and will replace them during requirements analysis.
 * Components and navigation read labels from this module, never from literals,
 * so a terminology change happens in one place.
 */
export const hierarchyLevels: HierarchyLevel[] = [
  {
    key: "organization",
    label: "Organization",
    plural: "Organizations",
    description: "The top-level body that owns the platform and its data.",
  },
  {
    key: "clan",
    label: "Clan",
    plural: "Clans",
    description: "A major group within the organization.",
  },
  {
    key: "subClan",
    label: "Sub-Clan",
    plural: "Sub-Clans",
    description: "A branch within a clan.",
  },
  {
    key: "family",
    label: "Family",
    plural: "Families",
    description: "A household or lineage unit that groups related members.",
  },
  {
    key: "member",
    label: "Individual Member",
    plural: "Members",
    description: "A registered person, linked to a family.",
  },
];

/** Returns the configured level for a key. Throws if the key is unknown, which is a programming error. */
export function getLevel(key: HierarchyKey): HierarchyLevel {
  const level = hierarchyLevels.find((item) => item.key === key);
  if (!level) {
    throw new Error(`Unknown hierarchy level: ${key}`);
  }
  return level;
}

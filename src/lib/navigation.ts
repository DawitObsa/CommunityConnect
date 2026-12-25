import { getLevel } from "@/lib/terminology";
import type { NavItem } from "@/types";

/**
 * Primary navigation. Labels come from the terminology module so they follow
 * the organization's configured terms. Route paths are fixed URL segments and
 * do not change with terminology. Only routes that exist are "active"; planned
 * routes render as non-interactive items until they are built.
 */
export const navItems: NavItem[] = [
  { label: "Overview", href: "/", status: "active" },
  { label: getLevel("member").plural, href: "/members", status: "planned" },
  {
    label: `${getLevel("clan").plural} & ${getLevel("subClan").plural}`,
    href: "/organizations",
    status: "active",
  },
  { label: getLevel("family").plural, href: "/families", status: "planned" },
  { label: `${getLevel("family").label} tree`, href: "/family-tree", status: "planned" },
  { label: "Approvals", href: "/approvals", status: "planned" },
  { label: "Reports", href: "/reports", status: "planned" },
  { label: "Settings", href: "/settings", status: "planned" },
];

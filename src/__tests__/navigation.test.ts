import { describe, expect, it } from "vitest";
import { navItems } from "@/lib/navigation";
import { getLevel } from "@/lib/terminology";

describe("navigation", () => {
  it("marks exactly one item active, and it is the overview at the root", () => {
    const active = navItems.filter((item) => item.status === "active");
    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({ label: "Overview", href: "/" });
  });

  it("uses unique, absolute route paths", () => {
    const hrefs = navItems.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(href.startsWith("/")).toBe(true);
    }
  });

  it("derives record-type labels from the configured terminology", () => {
    const labels = navItems.map((item) => item.label);
    expect(labels).toContain(getLevel("member").plural);
    expect(labels).toContain(getLevel("family").plural);
    expect(labels).toContain(`${getLevel("clan").plural} & ${getLevel("subClan").plural}`);
  });
});

import { describe, expect, it } from "vitest";
import { navItems } from "@/lib/navigation";
import { getLevel } from "@/lib/terminology";

describe("navigation", () => {
  it("activates only the routes that exist", () => {
    const active = navItems.filter((item) => item.status === "active");
    expect(active.map((item) => item.href)).toEqual(["/", "/organizations"]);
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

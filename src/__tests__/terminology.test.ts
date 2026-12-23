import { describe, expect, it } from "vitest";
import { getLevel, hierarchyLevels } from "@/lib/terminology";
import type { HierarchyKey } from "@/types";

describe("terminology", () => {
  it("defines the hierarchy in the agreed order", () => {
    expect(hierarchyLevels.map((level) => level.key)).toEqual([
      "organization",
      "clan",
      "subClan",
      "family",
      "member",
    ]);
  });

  it("gives every level a non-empty label, plural and description", () => {
    for (const level of hierarchyLevels) {
      expect(level.label.trim()).not.toBe("");
      expect(level.plural.trim()).not.toBe("");
      expect(level.description.trim()).not.toBe("");
    }
  });

  it("uses unique labels so each level is unambiguous", () => {
    const labels = hierarchyLevels.map((level) => level.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("returns the configured level for a key", () => {
    expect(getLevel("member").label).toBe("Individual Member");
    expect(getLevel("member").plural).toBe("Members");
    expect(getLevel("subClan").label).toBe("Sub-Clan");
  });

  it("throws for an unknown key instead of silently returning undefined", () => {
    expect(() => getLevel("unknown" as HierarchyKey)).toThrow("Unknown hierarchy level");
  });
});

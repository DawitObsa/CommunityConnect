import { describe, expect, it } from "vitest";
import { roadmapModules } from "@/lib/roadmap";
import { setupItems } from "@/lib/setup";

describe("roadmap and setup status", () => {
  it("lists only planned capabilities, none marked as implemented", () => {
    expect(roadmapModules.length).toBeGreaterThan(0);
    for (const item of roadmapModules) {
      expect(item.status).toBe("planned");
    }
  });

  it("has unique roadmap titles", () => {
    const titles = roadmapModules.map((item) => item.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("does not claim the database, authentication or deployment are complete", () => {
    const unfinished = setupItems.filter((item) => !item.complete).map((item) => item.name);
    expect(unfinished).toEqual(
      expect.arrayContaining(["Database (Supabase PostgreSQL)", "Authentication and roles", "Deployment (Vercel)"]),
    );
  });
});

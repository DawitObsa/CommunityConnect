import { describe, expect, it } from "vitest";
import { metadata } from "@/app/layout";

describe("privacy metadata", () => {
  it("asks search engines not to index or follow the application", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("uses the product name as the default title", () => {
    expect(metadata.title).toMatchObject({ default: "CommunityConnect" });
  });
});

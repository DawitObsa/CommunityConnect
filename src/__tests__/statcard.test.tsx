import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StatCard } from "@/components/dashboard/StatCard";

describe("StatCard", () => {
  it("shows a dash and a screen-reader note when no data source is connected", () => {
    const html = renderToStaticMarkup(<StatCard label="Total Members" value={null} helper="h" />);
    expect(html).toContain("—");
    expect(html).toContain("(not yet connected)");
  });

  it("shows a real value without the placeholder note", () => {
    const html = renderToStaticMarkup(<StatCard label="Total Members" value={42} helper="h" />);
    expect(html).toContain(">42<");
    expect(html).not.toContain("not yet connected");
  });
});

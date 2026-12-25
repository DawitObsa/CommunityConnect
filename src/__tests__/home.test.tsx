import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Overview } from "@/components/dashboard/Overview";
import { hierarchyLevels } from "@/lib/terminology";

const html = renderToStaticMarkup(<Overview />);

describe("overview page", () => {
  it("has a single top-level heading", () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain(">Overview</h1>");
  });

  it("shows the hierarchy labels in order", () => {
    const positions = hierarchyLevels.map((level) => html.indexOf(`>${level.label}<`));
    positions.forEach((position) => expect(position).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("shows placeholders, not fabricated member statistics", () => {
    // Four stat cards, each with an unconnected placeholder.
    expect(html.match(/\(not yet connected\)/g)).toHaveLength(4);
    expect(html.match(/>—</g)).toHaveLength(4);
  });
});

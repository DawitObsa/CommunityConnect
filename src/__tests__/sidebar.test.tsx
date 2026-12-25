import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Sidebar } from "@/components/layout/Sidebar";
import { navItems } from "@/lib/navigation";

const html = renderToStaticMarkup(<Sidebar />);

describe("Sidebar", () => {
  it("marks the current page with aria-current", () => {
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it("renders planned items as disabled text, not links", () => {
    const planned = navItems.filter((item) => item.status === "planned");
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(planned.length);
    // Only existing routes may be links, so no planned route can produce a broken link.
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual(["/", "/organizations"]);
  });

  it("announces that planned items are coming soon to screen readers", () => {
    expect(html.match(/, coming soon/g)).toHaveLength(navItems.length - 2);
  });

  it("exposes navigation as a labelled list", () => {
    expect(html).toContain('aria-label="Primary"');
    expect(html).toContain("<ul");
  });
});

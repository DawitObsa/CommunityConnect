import { describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const update = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (to: string) => { throw new Error(`redirect:${to}`); },
  notFound: () => { throw new Error("notFound"); },
}));
vi.mock("@/lib/org/data", () => ({
  session: async () => ({
    supabase: { rpc, from: () => ({ update: (v: unknown) => { update(v); return { eq: () => ({ select: async () => ({ data: [], error: null }) }) }; } }) },
  }),
}));

import { createInvitation, respondToInvitation, updateOrganization } from "@/app/(dashboard)/organizations/actions";
import { errorCode, grantableRoles, hashToken, isToken, isUuid, newToken } from "@/lib/org/rules";

const orgId = "11111111-1111-1111-1111-111111111111";
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([k, v]) => data.set(k, v));
  return data;
};

describe("organization rules", () => {
  it("limits which roles can be granted", () => {
    expect(grantableRoles(["org_admin"])).not.toContain("org_admin");
    expect(grantableRoles(["super_admin"])).toContain("super_admin");
    expect(grantableRoles(["clan_admin"])).toEqual([]);
  });
  it("creates unguessable tokens and stores only a hash", () => {
    const token = newToken();
    expect(isToken(token)).toBe(true);
    expect(newToken()).not.toBe(token);
    expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
  });
  it("validates ids and hides raw database errors", () => {
    expect(isUuid("1 or 1=1")).toBe(false);
    expect(errorCode({ code: "XX000" })).toBe("failed");
  });
});

describe("organization actions", () => {
  it("sends only the token hash to the database", async () => {
    rpc.mockResolvedValueOnce({ error: null });
    const state = await createInvitation({}, form({ orgId, email: " New@Example.test " }));
    const token = new URL(state.link!).searchParams.get("token")!;
    expect(rpc.mock.calls.at(-1)![1]).toMatchObject({ invite_email: "new@example.test", hash: hashToken(token) });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain(token);
  });
  it("rejects bad input without calling the database", async () => {
    rpc.mockClear();
    expect(await createInvitation({}, form({ orgId, email: "nope" }))).toEqual({ error: "invalid" });
    await expect(respondToInvitation(form({ token: "short" }))).rejects.toThrow("message=denied");
    expect(rpc).not.toHaveBeenCalled();
  });
  it("reports a write refused by row security instead of claiming success", async () => {
    await expect(updateOrganization(form({ orgId, name: "Changed" }))).rejects.toThrow("message=denied");
  });
});

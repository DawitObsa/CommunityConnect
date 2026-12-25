import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ user: null as null | { id: string } }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }),
}));

import { messageFor } from "@/lib/auth/messages";
import { isPublicPath, safeNext } from "@/lib/auth/routes";
import { readNewPassword } from "@/lib/auth/validation";
import { supabaseConfig } from "@/lib/env";
import { proxy } from "@/proxy";

function configure(key = "public-test-key") {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", key);
}
const visit = (path: string) => proxy(new NextRequest(`http://app.test${path}`));
const form = (password: string, confirm = password) => {
  const data = new FormData();
  data.set("password", password);
  data.set("confirm", confirm);
  return data;
};

afterEach(() => {
  vi.unstubAllEnvs();
  state.user = null;
});

describe("route protection", () => {
  it.each(["/", "/account", "/reset-password", "/members", "/login/extra"])("redirects anonymous visitors from %s", async (path) => {
    configure();
    const response = await visit(path);
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
  });
  it("allows public pages, and private pages only when signed in", async () => {
    configure();
    expect((await visit("/login")).headers.get("location")).toBeNull();
    state.user = { id: "u1" };
    expect((await visit("/account")).headers.get("location")).toBeNull();
  });
  it("fails closed when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    state.user = { id: "u1" };
    expect((await visit("/")).status).toBe(307);
    expect(isPublicPath("/signup")).toBe(true);
  });
});

describe("input safety", () => {
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/..//evil.test", "javascript:alert(1)", null])(
    "rejects redirect target %s", (value) => expect(safeNext(value)).toBe("/"));
  it("keeps local paths", () => expect(safeNext("/account?message=saved")).toBe("/account?message=saved"));
  it("checks password length and confirmation", () => {
    expect(readNewPassword(form("short"))).toBeNull();
    expect(readNewPassword(form("a".repeat(73)))).toBeNull();
    expect(readNewPassword(form("a-long-password", "different-password"))).toBeNull();
    expect(readNewPassword(form("a-long-password"))).toBe("a-long-password");
  });
  it("shows only known messages", () => {
    expect(messageFor("toString")).toBeNull();
    expect(messageFor("<script>")).toBeNull();
  });
  it("refuses secret keys as the public key", () => {
    configure("sb_secret_abc");
    expect(() => supabaseConfig()).toThrow();
    configure(`x.${Buffer.from('{"role":"service_role"}').toString("base64url")}.y`);
    expect(() => supabaseConfig()).toThrow();
  });
});

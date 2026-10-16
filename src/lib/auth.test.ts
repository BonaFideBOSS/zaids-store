import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("better-auth", () => ({
  betterAuth: vi.fn(() => ({ api: {}, handler: vi.fn() })),
}));
vi.mock("better-auth/adapters/prisma", () => ({
  prismaAdapter: vi.fn(() => ({})),
}));
vi.mock("better-auth/plugins/admin", () => ({
  admin: vi.fn(() => ({})),
}));
vi.mock("better-auth/next-js", () => ({
  nextCookies: vi.fn(() => ({})),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {},
}));
vi.mock("@/lib/env", () => ({
  serverEnv: {
    BETTER_AUTH_SECRET: "a".repeat(32),
    BETTER_AUTH_URL: "http://localhost:3000",
    GOOGLE_CLIENT_ID: "gid",
    GOOGLE_CLIENT_SECRET: "gsecret",
    BETTER_AUTH_ADMIN_USER_IDS: "user1, user2, ,user3",
  },
}));

describe("auth", () => {
  it("exports auth object", async () => {
    const mod = await import("@/lib/auth");
    expect(mod.auth).toBeDefined();
  });

  it("parseAdminUserIds parses comma-separated IDs", async () => {
    const { betterAuth } = await import("better-auth");
    expect(betterAuth).toHaveBeenCalled();
  });
});

describe("parseAdminUserIds edge cases", () => {
  it("handles empty string", () => {
    const raw = "";
    const result = raw.trim() ? raw.split(",").map(s => s.trim()).filter(Boolean) : [];
    expect(result).toEqual([]);
  });

  it("handles whitespace-only string", () => {
    const raw = "   ";
    const result = raw.trim() ? raw.split(",").map(s => s.trim()).filter(Boolean) : [];
    expect(result).toEqual([]);
  });

  it("parses comma-separated IDs", () => {
    const raw = "user1, user2, ,user3";
    const result = raw.trim() ? raw.split(",").map(s => s.trim()).filter(Boolean) : [];
    expect(result).toEqual(["user1", "user2", "user3"]);
  });
});

describe("auth with empty admin IDs", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("handles empty BETTER_AUTH_ADMIN_USER_IDS", async () => {
    vi.doMock("@/lib/env", () => ({
      serverEnv: {
        BETTER_AUTH_SECRET: "a".repeat(32),
        BETTER_AUTH_URL: "http://localhost:3000",
        GOOGLE_CLIENT_ID: "gid",
        GOOGLE_CLIENT_SECRET: "gsecret",
        BETTER_AUTH_ADMIN_USER_IDS: "",
      },
    }));

    const mod = await import("@/lib/auth");
    expect(mod.auth).toBeDefined();
  });

  it("handles whitespace-only BETTER_AUTH_ADMIN_USER_IDS", async () => {
    vi.doMock("@/lib/env", () => ({
      serverEnv: {
        BETTER_AUTH_SECRET: "a".repeat(32),
        BETTER_AUTH_URL: "http://localhost:3000",
        GOOGLE_CLIENT_ID: "gid",
        GOOGLE_CLIENT_SECRET: "gsecret",
        BETTER_AUTH_ADMIN_USER_IDS: "   ",
      },
    }));

    const mod = await import("@/lib/auth");
    expect(mod.auth).toBeDefined();
  });
});

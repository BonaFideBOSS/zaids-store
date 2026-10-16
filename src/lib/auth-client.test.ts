import { describe, it, expect, vi } from "vitest";

vi.mock("better-auth/react", () => ({
  createAuthClient: vi.fn(() => ({
    signIn: { social: vi.fn() },
    signUp: vi.fn(),
    signOut: vi.fn(),
    useSession: vi.fn(() => ({ data: null, isPending: false })),
  })),
}));
vi.mock("better-auth/client/plugins", () => ({
  adminClient: vi.fn(() => ({})),
}));

describe("auth-client", () => {
  it("exports authClient and helpers", async () => {
    const mod = await import("@/lib/auth-client");
    expect(mod.authClient).toBeDefined();
    expect(mod.signIn).toBeDefined();
    expect(mod.signUp).toBeDefined();
    expect(mod.signOut).toBeDefined();
    expect(mod.useSession).toBeDefined();
  });
});

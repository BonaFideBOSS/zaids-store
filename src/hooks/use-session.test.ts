import { describe, it, expect, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const mockUseSession = vi.fn();
const mockSignIn = { social: vi.fn() };
const mockSignUp = vi.fn();
const mockSignOut = vi.fn();

vi.mock("@/lib/auth-client", () => ({
  useSession: () => mockUseSession(),
  signIn: mockSignIn,
  signUp: mockSignUp,
  signOut: mockSignOut,
}));

describe("useSession", () => {
  it("returns null user when no session", async () => {
    mockUseSession.mockReturnValue({ data: null, isPending: false });
    const { useSession } = await import("@/hooks/use-session");
    const { result } = renderHook(() => useSession());
    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("returns user data when session exists", async () => {
    mockUseSession.mockReturnValue({
      data: { user: { id: "u1", name: "Test" }, session: { id: "s1" } },
      isPending: false,
    });
    const { useSession } = await import("@/hooks/use-session");
    const { result } = renderHook(() => useSession());
    expect(result.current.user).toEqual({ id: "u1", name: "Test" });
    expect(result.current.session).toEqual({ id: "s1" });
  });

  it("returns isLoading true when pending", async () => {
    mockUseSession.mockReturnValue({ data: null, isPending: true });
    const { useSession } = await import("@/hooks/use-session");
    const { result } = renderHook(() => useSession());
    expect(result.current.isLoading).toBe(true);
  });
});

describe("re-exports", () => {
  it("exports signIn, signUp, signOut, signInWithGoogle", async () => {
    const mod = await import("@/hooks/use-session");
    expect(mod.signIn).toBeDefined();
    expect(mod.signUp).toBeDefined();
    expect(mod.signOut).toBeDefined();
    expect(mod.signInWithGoogle).toBeDefined();
  });

  it("signInWithGoogle calls signIn.social", async () => {
    const mod = await import("@/hooks/use-session");
    mod.signInWithGoogle();
    expect(mockSignIn.social).toHaveBeenCalledWith({ provider: "google", callbackURL: "/" });
  });
});

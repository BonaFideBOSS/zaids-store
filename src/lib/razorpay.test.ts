import { describe, it, expect, vi } from "vitest";

vi.mock("razorpay", () => {
  return {
    default: vi.fn().mockImplementation(function () {
      return { orders: { create: vi.fn() } };
    }),
  };
});
vi.mock("@/lib/env", () => ({
  serverEnv: {
    RAZORPAY_KEY_ID: "rzp_test",
    RAZORPAY_KEY_SECRET: "rzp_secret",
  },
}));

describe("razorpay", () => {
  it("exports a razorpay instance", async () => {
    const mod = await import("@/lib/razorpay");
    expect(mod.razorpay).toBeDefined();
  });
});

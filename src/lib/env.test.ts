import { describe, it, expect, vi, beforeEach } from "vitest";

const VALID_ENV = {
  DATABASE_URL: "postgresql://localhost:5432/test",
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_ADMIN_USER_IDS: "",
  GOOGLE_CLIENT_ID: "google-id",
  GOOGLE_CLIENT_SECRET: "google-secret",
  GYAZO_ACCESS_TOKEN: "gyazo-token",
  RAZORPAY_KEY_ID: "rzp_test_key",
  RAZORPAY_KEY_SECRET: "rzp_secret",
  RAZORPAY_WEBHOOK_SECRET: "webhook_secret",
  NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_key",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

describe("env", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("exports validated env when all vars are present", async () => {
    vi.stubEnv("DATABASE_URL", VALID_ENV.DATABASE_URL);
    vi.stubEnv("BETTER_AUTH_SECRET", VALID_ENV.BETTER_AUTH_SECRET);
    vi.stubEnv("BETTER_AUTH_URL", VALID_ENV.BETTER_AUTH_URL);
    vi.stubEnv("BETTER_AUTH_ADMIN_USER_IDS", VALID_ENV.BETTER_AUTH_ADMIN_USER_IDS);
    vi.stubEnv("GOOGLE_CLIENT_ID", VALID_ENV.GOOGLE_CLIENT_ID);
    vi.stubEnv("GOOGLE_CLIENT_SECRET", VALID_ENV.GOOGLE_CLIENT_SECRET);
    vi.stubEnv("GYAZO_ACCESS_TOKEN", VALID_ENV.GYAZO_ACCESS_TOKEN);
    vi.stubEnv("RAZORPAY_KEY_ID", VALID_ENV.RAZORPAY_KEY_ID);
    vi.stubEnv("RAZORPAY_KEY_SECRET", VALID_ENV.RAZORPAY_KEY_SECRET);
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", VALID_ENV.RAZORPAY_WEBHOOK_SECRET);
    vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY_ID", VALID_ENV.NEXT_PUBLIC_RAZORPAY_KEY_ID);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", VALID_ENV.NEXT_PUBLIC_APP_URL);

    const mod = await import("@/lib/env");
    expect(mod.serverEnv.DATABASE_URL).toBe(VALID_ENV.DATABASE_URL);
    expect(mod.clientEnv.NEXT_PUBLIC_APP_URL).toBe(VALID_ENV.NEXT_PUBLIC_APP_URL);
    expect(mod.env.DATABASE_URL).toBe(VALID_ENV.DATABASE_URL);
    expect(mod.env.NEXT_PUBLIC_APP_URL).toBe(VALID_ENV.NEXT_PUBLIC_APP_URL);
  });

  it("throws when server env vars are missing", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("BETTER_AUTH_SECRET", "short");
    vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY_ID", "rzp_test");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");

    await expect(import("@/lib/env")).rejects.toThrow("Invalid environment variables");
  });

  it("throws when client env vars are missing", async () => {
    vi.stubEnv("DATABASE_URL", VALID_ENV.DATABASE_URL);
    vi.stubEnv("BETTER_AUTH_SECRET", VALID_ENV.BETTER_AUTH_SECRET);
    vi.stubEnv("BETTER_AUTH_URL", VALID_ENV.BETTER_AUTH_URL);
    vi.stubEnv("GOOGLE_CLIENT_ID", VALID_ENV.GOOGLE_CLIENT_ID);
    vi.stubEnv("GOOGLE_CLIENT_SECRET", VALID_ENV.GOOGLE_CLIENT_SECRET);
    vi.stubEnv("GYAZO_ACCESS_TOKEN", VALID_ENV.GYAZO_ACCESS_TOKEN);
    vi.stubEnv("RAZORPAY_KEY_ID", VALID_ENV.RAZORPAY_KEY_ID);
    vi.stubEnv("RAZORPAY_KEY_SECRET", VALID_ENV.RAZORPAY_KEY_SECRET);
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", VALID_ENV.RAZORPAY_WEBHOOK_SECRET);
    vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY_ID", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "not-a-url");

    await expect(import("@/lib/env")).rejects.toThrow("Invalid environment variables");
  });

  it("throws with both server and client errors formatted", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY_ID", "");

    await expect(import("@/lib/env")).rejects.toThrow("Server environment variables");
  });
});

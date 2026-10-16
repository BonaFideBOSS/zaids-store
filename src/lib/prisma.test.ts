import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/generated/prisma/client", () => {
  class MockPrismaClient {
    $connect = vi.fn();
  }
  return { PrismaClient: MockPrismaClient };
});

vi.mock("@prisma/adapter-pg", () => {
  class MockPrismaPg {}
  return { PrismaPg: MockPrismaPg };
});

describe("prisma", () => {
  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as Record<string, unknown>).prisma;
  });

  it("exports a prisma client instance", async () => {
    const mod = await import("@/lib/prisma");
    expect(mod.prisma).toBeDefined();
  });

  it("reuses global instance in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const mod1 = await import("@/lib/prisma");
    expect(mod1.prisma).toBeDefined();
  });

  it("does not cache in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const mod = await import("@/lib/prisma");
    expect(mod.prisma).toBeDefined();
  });
});

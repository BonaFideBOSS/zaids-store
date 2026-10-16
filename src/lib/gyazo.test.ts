import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/env", () => ({
  serverEnv: { GYAZO_ACCESS_TOKEN: "test-token" },
}));

describe("uploadToGyazo", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("uploads successfully and returns URLs", async () => {
    const mockResponse = {
      ok: true,
      json: () => Promise.resolve({
        url: "https://i.gyazo.com/abc.png",
        image_id: "abc",
        permalink_url: "https://gyazo.com/abc",
      }),
    };
    global.fetch = vi.fn().mockResolvedValue(mockResponse);

    const { uploadToGyazo } = await import("@/lib/gyazo");
    const result = await uploadToGyazo(Buffer.from("test"), "test.png");
    expect(result.url).toBe("https://i.gyazo.com/abc.png");
    expect(result.imageId).toBe("abc");
    expect(result.permalinkUrl).toBe("https://gyazo.com/abc");
  });

  it("throws on fetch network error", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("Gyazo upload request failed");
  });

  it("throws on non-Error fetch failure", async () => {
    global.fetch = vi.fn().mockRejectedValue("string error");

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("Gyazo upload request failed: string error");
  });

  it("throws on 401 auth error", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401, text: () => Promise.resolve("") });

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("authentication failed");
  });

  it("throws on 403 auth error", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 403, text: () => Promise.resolve("") });

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("authentication failed");
  });

  it("throws on other HTTP errors", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false, status: 500, statusText: "Server Error",
      text: () => Promise.resolve("error body"),
    });

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("status 500");
  });

  it("throws on HTTP error with empty body", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false, status: 500, statusText: "Server Error",
      text: () => Promise.reject(new Error("fail")),
    });

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("status 500");
  });

  it("throws on invalid JSON response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.reject(new Error("bad json")),
    });

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("invalid JSON");
  });

  it("throws on missing fields in response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ url: "x" }),
    });

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("missing required fields");
  });

  it("throws when token is empty", async () => {
    vi.resetModules();
    vi.doMock("@/lib/env", () => ({
      serverEnv: { GYAZO_ACCESS_TOKEN: "" },
    }));

    const { uploadToGyazo } = await import("@/lib/gyazo");
    await expect(uploadToGyazo(Buffer.from("test"), "test.png")).rejects.toThrow("Gyazo access token is not configured");
  });
});

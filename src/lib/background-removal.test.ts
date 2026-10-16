import { describe, it, expect, vi } from "vitest";

vi.mock("@imgly/background-removal-node", () => ({
  removeBackground: vi.fn(),
}));

describe("removeBackground", () => {
  it("returns a buffer on success", async () => {
    const { removeBackground: mockRemoveBg } = await import("@imgly/background-removal-node");
    const blob = new Blob([new Uint8Array([1, 2, 3])]);
    (mockRemoveBg as ReturnType<typeof vi.fn>).mockResolvedValue(blob);

    const { removeBackground } = await import("@/lib/background-removal");
    const result = await removeBackground(Buffer.from("test"));
    expect(Buffer.isBuffer(result)).toBe(true);
  });

  it("throws with Error message on failure", async () => {
    const { removeBackground: mockRemoveBg } = await import("@imgly/background-removal-node");
    (mockRemoveBg as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("model failed"));

    const { removeBackground } = await import("@/lib/background-removal");
    await expect(removeBackground(Buffer.from("test"))).rejects.toThrow("Background removal failed: model failed");
  });

  it("throws with string error on non-Error failure", async () => {
    const { removeBackground: mockRemoveBg } = await import("@imgly/background-removal-node");
    (mockRemoveBg as ReturnType<typeof vi.fn>).mockRejectedValue("string error");

    const { removeBackground } = await import("@/lib/background-removal");
    await expect(removeBackground(Buffer.from("test"))).rejects.toThrow("Background removal failed: string error");
  });
});

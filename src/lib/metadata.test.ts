import { describe, it, expect } from "vitest";
import { createMetadata, createProductMetadata } from "@/lib/metadata";

describe("createMetadata", () => {
  it("returns defaults when no args", () => {
    const m = createMetadata();
    expect(m.title).toBe("Zaid's Store");
    expect(m.description).toContain("Shop the best");
  });

  it("prepends title with store name", () => {
    const m = createMetadata({ title: "Products" });
    expect(m.title).toBe("Products | Zaid's Store");
  });

  it("uses custom description", () => {
    const m = createMetadata({ description: "Custom desc" });
    expect(m.description).toBe("Custom desc");
  });

  it("includes image in openGraph", () => {
    const m = createMetadata({ image: "https://example.com/img.png" });
    expect((m.openGraph as Record<string, unknown>).images).toEqual([{ url: "https://example.com/img.png" }]);
  });

  it("sets twitter card to summary_large_image when image provided", () => {
    const m = createMetadata({ image: "https://example.com/img.png" });
    expect((m.twitter as Record<string, unknown>).card).toBe("summary_large_image");
  });

  it("sets twitter card to summary when no image", () => {
    const m = createMetadata();
    expect((m.twitter as Record<string, unknown>).card).toBe("summary");
  });

  it("sets noIndex robots", () => {
    const m = createMetadata({ noIndex: true });
    expect(m.robots).toEqual({ index: false, follow: false });
  });

  it("does not set robots when noIndex is false", () => {
    const m = createMetadata({ noIndex: false });
    expect(m.robots).toBeUndefined();
  });
});

describe("createProductMetadata", () => {
  it("uses product name as title", () => {
    const m = createProductMetadata({ name: "Widget" });
    expect(m.title).toBe("Widget | Zaid's Store");
  });

  it("uses product description truncated to 160 chars", () => {
    const long = "a".repeat(200);
    const m = createProductMetadata({ name: "W", description: long });
    expect((m.description as string).length).toBeLessThanOrEqual(160);
  });

  it("falls back to default description", () => {
    const m = createProductMetadata({ name: "Widget" });
    expect(m.description).toContain("Buy Widget");
  });

  it("passes image through", () => {
    const m = createProductMetadata({ name: "W", image: "https://img.com/a.png" });
    expect((m.openGraph as Record<string, unknown>).images).toEqual([{ url: "https://img.com/a.png" }]);
  });
});

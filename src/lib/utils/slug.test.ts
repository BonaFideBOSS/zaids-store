import { describe, it, expect } from "vitest";
import { generateSlug } from "@/lib/utils/slug";

describe("generateSlug", () => {
  it("lowercases and hyphenates", () => {
    expect(generateSlug("Hello World")).toBe("hello-world");
  });
  it("replaces special characters", () => {
    expect(generateSlug("Foo & Bar!")).toBe("foo-bar");
  });
  it("strips leading/trailing hyphens", () => {
    expect(generateSlug("--hello--")).toBe("hello");
  });
  it("collapses multiple non-alnum chars", () => {
    expect(generateSlug("a   b___c")).toBe("a-b-c");
  });
  it("handles empty string", () => {
    expect(generateSlug("")).toBe("");
  });
});

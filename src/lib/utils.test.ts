import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });
  it("handles conditional classes", () => {
    expect(cn("foo", false && "bar", "baz")).toBe("foo baz");
  });
  it("merges tailwind conflicts", () => {
    expect(cn("p-4", "p-2")).toBe("p-2");
  });
  it("handles empty input", () => {
    expect(cn()).toBe("");
  });
  it("handles undefined and null", () => {
    expect(cn(undefined, null, "foo")).toBe("foo");
  });
});

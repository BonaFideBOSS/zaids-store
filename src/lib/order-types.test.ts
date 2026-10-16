import { describe, it, expect } from "vitest";
import {
  formatPrice,
  formatDate,
  getStatusIndex,
  ORDER_STATUSES,
  CANCELLABLE_STATUSES,
  RETURNABLE_STATUSES,
} from "@/lib/order-types";

describe("formatPrice", () => {
  it("formats a price string with Indian locale", () => {
    const result = formatPrice("1234.5");
    expect(result).toContain("1");
    expect(result).toContain("234");
    expect(result).toContain("50");
  });

  it("formats zero", () => {
    expect(formatPrice("0")).toBe("0.00");
  });
});

describe("formatDate", () => {
  it("formats an ISO date string", () => {
    const result = formatDate("2024-01-15T10:30:00Z");
    expect(result).toContain("Jan");
    expect(result).toContain("2024");
  });
});

describe("getStatusIndex", () => {
  it("returns correct index for known statuses", () => {
    expect(getStatusIndex("pending")).toBe(0);
    expect(getStatusIndex("confirmed")).toBe(1);
    expect(getStatusIndex("processing")).toBe(2);
    expect(getStatusIndex("shipped")).toBe(3);
    expect(getStatusIndex("delivered")).toBe(4);
  });

  it("returns -1 for unknown status", () => {
    expect(getStatusIndex("unknown")).toBe(-1);
  });
});

describe("constants", () => {
  it("ORDER_STATUSES has 5 entries", () => {
    expect(ORDER_STATUSES).toHaveLength(5);
  });

  it("CANCELLABLE_STATUSES contains pending and confirmed", () => {
    expect(CANCELLABLE_STATUSES.has("pending")).toBe(true);
    expect(CANCELLABLE_STATUSES.has("confirmed")).toBe(true);
    expect(CANCELLABLE_STATUSES.has("shipped")).toBe(false);
  });

  it("RETURNABLE_STATUSES contains delivered", () => {
    expect(RETURNABLE_STATUSES.has("delivered")).toBe(true);
    expect(RETURNABLE_STATUSES.has("pending")).toBe(false);
  });
});

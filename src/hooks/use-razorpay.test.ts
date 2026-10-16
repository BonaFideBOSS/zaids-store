import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useRazorpay } from "@/hooks/use-razorpay";

function createRazorpayMock(openFn = vi.fn()) {
  function RazorpayMock() { return { open: openFn }; }
  return RazorpayMock;
}

describe("useRazorpay", () => {
  beforeEach(() => {
    document.querySelectorAll("script").forEach((s) => s.remove());
    delete (window as Record<string, unknown>).Razorpay;
  });

  it("loads script and sets isLoaded", async () => {
    const { result } = renderHook(() => useRazorpay());
    expect(result.current.isLoaded).toBe(false);

    const script = document.querySelector("script[src*='razorpay']") as HTMLScriptElement;
    expect(script).toBeTruthy();

    act(() => {
      (window as Record<string, unknown>).Razorpay = createRazorpayMock();
      script.dispatchEvent(new Event("load"));
    });

    expect(result.current.isLoaded).toBe(true);
  });

  it("openCheckout creates instance and calls open", async () => {
    const mockOpen = vi.fn();
    (window as Record<string, unknown>).Razorpay = createRazorpayMock(mockOpen);

    const { result } = renderHook(() => useRazorpay());

    const script = document.querySelector("script[src*='razorpay']") as HTMLScriptElement;
    act(() => { script.dispatchEvent(new Event("load")); });

    act(() => {
      result.current.openCheckout({ key: "k", amount: 100, currency: "INR", order_id: "o1" });
    });

    expect(mockOpen).toHaveBeenCalled();
  });

  it("logs error when openCheckout called before load", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() => useRazorpay());

    act(() => {
      result.current.openCheckout({ key: "k", amount: 100, currency: "INR", order_id: "o1" });
    });

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("not loaded"));
    spy.mockRestore();
  });

  it("handles existing script tag with Razorpay already loaded", () => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    document.body.appendChild(script);
    (window as Record<string, unknown>).Razorpay = createRazorpayMock();

    const { result } = renderHook(() => useRazorpay());
    expect(result.current.isLoaded).toBe(true);
  });

  it("handles existing script tag still loading", () => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    document.body.appendChild(script);

    const { result } = renderHook(() => useRazorpay());
    expect(result.current.isLoaded).toBe(false);

    act(() => {
      (window as Record<string, unknown>).Razorpay = createRazorpayMock();
      script.dispatchEvent(new Event("load"));
    });
    expect(result.current.isLoaded).toBe(true);
  });

  it("handles script load error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    renderHook(() => useRazorpay());

    const script = document.querySelector("script[src*='razorpay']") as HTMLScriptElement;
    act(() => { script.dispatchEvent(new Event("error")); });

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("Failed to load"));
    spy.mockRestore();
  });

  it("skips duplicate load on re-render", () => {
    const { rerender } = renderHook(() => useRazorpay());
    const scriptCount1 = document.querySelectorAll("script[src*='razorpay']").length;
    rerender();
    const scriptCount2 = document.querySelectorAll("script[src*='razorpay']").length;
    expect(scriptCount2).toBe(scriptCount1);
  });
});

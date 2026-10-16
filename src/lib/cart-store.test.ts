import { describe, it, expect, vi, beforeEach } from "vitest";
import { act } from "@testing-library/react";

// Mock zustand persist to capture and test partialize
let capturedPartialize: Function | null = null;
vi.mock("zustand/middleware", () => ({
  persist: (fn: Function, opts: { partialize?: Function }) => {
    capturedPartialize = opts?.partialize ?? null;
    return fn;
  },
  createJSONStorage: () => ({}),
}));

// We need to import after mocks
const { useCartStore } = await import("@/lib/cart-store");

const mockProduct = {
  id: "p1",
  name: "Widget",
  price: 100,
  slug: "widget",
  image: "img.png",
  stock: 10,
};

const mockCartResponse = {
  items: [
    { id: "i1", productId: "p1", productName: "Widget", productPrice: 100, productSlug: "widget", productImage: "img.png", quantity: 2, stock: 10 },
  ],
  totalCount: 2,
  totalPrice: 200,
};

describe("cart-store guest mode", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], isLoading: false, isAuthenticated: false, totalCount: 0, totalPrice: 0 });
    vi.restoreAllMocks();
  });

  it("addItem adds a new guest item", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });
    const state = useCartStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.items[0].productId).toBe("p1");
    expect(state.totalCount).toBe(1);
    expect(state.totalPrice).toBe(100);
  });

  it("addItem increments quantity for existing item", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
      await useCartStore.getState().addItem(mockProduct, 2);
    });
    const state = useCartStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(3);
  });

  it("addItem increments only matching item when multiple items exist", async () => {
    const product2 = { ...mockProduct, id: "p2", name: "Gadget", slug: "gadget" };
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
      await useCartStore.getState().addItem(product2, 1);
      await useCartStore.getState().addItem(mockProduct, 1);
    });
    const state = useCartStore.getState();
    expect(state.items).toHaveLength(2);
    expect(state.items.find(i => i.productId === "p1")!.quantity).toBe(2);
    expect(state.items.find(i => i.productId === "p2")!.quantity).toBe(1);
  });

  it("addItem throws on insufficient stock for new item", async () => {
    await expect(
      useCartStore.getState().addItem({ ...mockProduct, stock: 0 }, 1),
    ).rejects.toThrow("Insufficient stock");
  });

  it("addItem throws on insufficient stock for existing item", async () => {
    await act(async () => {
      await useCartStore.getState().addItem({ ...mockProduct, stock: 2 }, 1);
    });
    await expect(
      useCartStore.getState().addItem({ ...mockProduct, stock: 2 }, 2),
    ).rejects.toThrow("Insufficient stock");
  });

  it("updateQuantity updates guest item", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });
    const itemId = useCartStore.getState().items[0].id;
    await act(async () => {
      await useCartStore.getState().updateQuantity(itemId, 5);
    });
    expect(useCartStore.getState().items[0].quantity).toBe(5);
  });

  it("updateQuantity only updates matching item when multiple items exist", async () => {
    const product2 = { ...mockProduct, id: "p2", name: "Gadget", slug: "gadget" };
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
      await useCartStore.getState().addItem(product2, 3);
    });
    const item1Id = useCartStore.getState().items[0].id;
    await act(async () => {
      await useCartStore.getState().updateQuantity(item1Id, 5);
    });
    const state = useCartStore.getState();
    expect(state.items[0].quantity).toBe(5);
    expect(state.items[1].quantity).toBe(3);
  });

  it("updateQuantity throws for non-existent item", async () => {
    await expect(
      useCartStore.getState().updateQuantity("nonexistent", 1),
    ).rejects.toThrow("Cart item not found");
  });

  it("updateQuantity throws on insufficient stock", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });
    const itemId = useCartStore.getState().items[0].id;
    await expect(
      useCartStore.getState().updateQuantity(itemId, 999),
    ).rejects.toThrow("Insufficient stock");
  });

  it("removeItem removes guest item", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });
    const itemId = useCartStore.getState().items[0].id;
    await act(async () => {
      await useCartStore.getState().removeItem(itemId);
    });
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("clearCart clears all guest items", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
      await useCartStore.getState().clearCart();
    });
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useCartStore.getState().totalCount).toBe(0);
  });

  it("fetchCart does nothing when not authenticated", async () => {
    await act(async () => {
      await useCartStore.getState().fetchCart();
    });
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("setAuthenticated to false clears cart", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
      await useCartStore.getState().setAuthenticated(false);
    });
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});

describe("cart-store authenticated mode", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], isLoading: false, isAuthenticated: true, totalCount: 0, totalPrice: 0 });
    vi.restoreAllMocks();
  });

  it("fetchCart fetches from API", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCartResponse),
    });

    await act(async () => {
      await useCartStore.getState().fetchCart();
    });

    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().totalCount).toBe(2);
  });

  it("fetchCart handles API error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });

    await act(async () => {
      await useCartStore.getState().fetchCart();
    });

    expect(useCartStore.getState().isLoading).toBe(false);
    spy.mockRestore();
  });

  it("fetchCart handles network error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockRejectedValue(new Error("network"));

    await act(async () => {
      await useCartStore.getState().fetchCart();
    });

    expect(useCartStore.getState().isLoading).toBe(false);
    spy.mockRestore();
  });

  it("addItem calls API", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCartResponse),
    });

    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });

    expect(global.fetch).toHaveBeenCalledWith("/api/cart", expect.objectContaining({ method: "POST" }));
  });

  it("addItem handles API error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Out of stock" }),
    });

    await expect(
      useCartStore.getState().addItem(mockProduct, 1),
    ).rejects.toThrow("Out of stock");
    spy.mockRestore();
  });

  it("addItem handles API error with no body", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.reject(new Error("no json")),
    });

    await expect(
      useCartStore.getState().addItem(mockProduct, 1),
    ).rejects.toThrow("Failed to add item");
    spy.mockRestore();
  });

  it("updateQuantity calls API", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCartResponse),
    });

    await act(async () => {
      await useCartStore.getState().updateQuantity("i1", 3);
    });

    expect(global.fetch).toHaveBeenCalledWith("/api/cart/i1", expect.objectContaining({ method: "PUT" }));
  });

  it("updateQuantity handles API error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Bad qty" }),
    });

    await expect(
      useCartStore.getState().updateQuantity("i1", 3),
    ).rejects.toThrow("Bad qty");
    spy.mockRestore();
  });

  it("updateQuantity handles API error with no body", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.reject(new Error("no json")),
    });

    await expect(
      useCartStore.getState().updateQuantity("i1", 3),
    ).rejects.toThrow("Failed to update quantity");
    spy.mockRestore();
  });

  it("removeItem calls API", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ items: [], totalCount: 0, totalPrice: 0 }),
    });

    await act(async () => {
      await useCartStore.getState().removeItem("i1");
    });

    expect(global.fetch).toHaveBeenCalledWith("/api/cart/i1", expect.objectContaining({ method: "DELETE" }));
  });

  it("removeItem handles API error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Not found" }),
    });

    await expect(
      useCartStore.getState().removeItem("i1"),
    ).rejects.toThrow("Not found");
    spy.mockRestore();
  });

  it("removeItem handles API error with no body", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.reject(new Error("no json")),
    });

    await expect(
      useCartStore.getState().removeItem("i1"),
    ).rejects.toThrow("Failed to remove item");
    spy.mockRestore();
  });

  it("clearCart deletes all items via API", async () => {
    useCartStore.setState({
      items: [
        { id: "i1", productId: "p1", productName: "W", productPrice: 100, productSlug: "w", productImage: null, quantity: 1, stock: 10 },
      ],
    });

    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });

    await act(async () => {
      await useCartStore.getState().clearCart();
    });

    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("clearCart handles API error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    useCartStore.setState({
      items: [
        { id: "i1", productId: "p1", productName: "W", productPrice: 100, productSlug: "w", productImage: null, quantity: 1, stock: 10 },
      ],
    });

    global.fetch = vi.fn().mockRejectedValue(new Error("network"));

    await expect(
      useCartStore.getState().clearCart(),
    ).rejects.toThrow("network");
    spy.mockRestore();
  });
});

describe("cart-store partialize", () => {
  it("returns empty arrays when authenticated", () => {
    expect(capturedPartialize).toBeDefined();
    const state = {
      items: [{ id: "i1", productId: "p1", productName: "W", productPrice: 100, productSlug: "w", productImage: null, quantity: 1, stock: 10 }],
      isAuthenticated: true,
      totalCount: 1,
      totalPrice: 100,
      isLoading: false,
    };
    const result = capturedPartialize!(state);
    expect(result.items).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.totalPrice).toBe(0);
  });

  it("returns items when not authenticated", () => {
    const items = [{ id: "i1", productId: "p1", productName: "W", productPrice: 100, productSlug: "w", productImage: null, quantity: 1, stock: 10 }];
    const state = {
      items,
      isAuthenticated: false,
      totalCount: 1,
      totalPrice: 100,
      isLoading: false,
    };
    const result = capturedPartialize!(state);
    expect(result.items).toEqual(items);
    expect(result.totalCount).toBe(1);
    expect(result.totalPrice).toBe(100);
  });
});

describe("cart-store setAuthenticated", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], isLoading: false, isAuthenticated: false, totalCount: 0, totalPrice: 0 });
    vi.restoreAllMocks();
  });

  it("does nothing when already authenticated and setAuthenticated(true) called", async () => {
    useCartStore.setState({ isAuthenticated: true });
    global.fetch = vi.fn();

    await act(async () => {
      await useCartStore.getState().setAuthenticated(true);
    });

    // No fetch should be called since wasAuthenticated was already true
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("merges guest cart when transitioning to authenticated", async () => {
    // Add a guest item first
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });

    // Mock API calls for merge
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }) // POST merge
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockCartResponse) }); // GET fetch

    await act(async () => {
      await useCartStore.getState().setAuthenticated(true);
    });

    expect(useCartStore.getState().isAuthenticated).toBe(true);
  });

  it("fetches cart when no guest items to merge", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCartResponse),
    });

    await act(async () => {
      await useCartStore.getState().setAuthenticated(true);
    });

    expect(global.fetch).toHaveBeenCalledWith("/api/cart");
  });

  it("mergeGuestCart handles fetch error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });

    global.fetch = vi.fn().mockRejectedValue(new Error("network"));

    useCartStore.setState({ isAuthenticated: true });
    await act(async () => {
      await useCartStore.getState().mergeGuestCart();
    });

    expect(useCartStore.getState().isLoading).toBe(false);
    spy.mockRestore();
  });

  it("mergeGuestCart handles non-ok fetch response", async () => {
    await act(async () => {
      await useCartStore.getState().addItem(mockProduct, 1);
    });

    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true }) // POST merge
      .mockResolvedValueOnce({ ok: false, status: 500 }); // GET fetch fails

    useCartStore.setState({ isAuthenticated: true });
    await act(async () => {
      await useCartStore.getState().mergeGuestCart();
    });

    expect(useCartStore.getState().isLoading).toBe(false);
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

const mockTx = {
  cart: { findUnique: vi.fn(), delete: vi.fn() },
  order: { create: vi.fn() },
  product: { updateMany: vi.fn() },
};

vi.mock("@/generated/prisma/client", () => ({
  Prisma: {
    Decimal: class MockDecimal {
      private val: number;
      constructor(v: string | number) { this.val = Number(v); }
      add(other: unknown) { return new MockDecimal(this.val + (other as MockDecimal).val); }
      mul(other: unknown) {
        const n = typeof other === "number" ? other : (other as MockDecimal).val;
        return new MockDecimal(this.val * n);
      }
      toDecimalPlaces() { return new MockDecimal(Math.round(this.val * 100) / 100); }
      toString() { return String(this.val); }
      get val_() { return this.val; }
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
  },
}));

const { createOrder, OrderError } = await import("@/lib/order-service");

describe("createOrder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws CART_EMPTY when cart is null", async () => {
    mockTx.cart.findUnique.mockResolvedValue(null);
    await expect(createOrder("user1")).rejects.toThrow("cart is empty");
  });

  it("throws CART_EMPTY when cart has no items", async () => {
    mockTx.cart.findUnique.mockResolvedValue({ items: [] });
    await expect(createOrder("user1")).rejects.toThrow("cart is empty");
  });

  it("throws PRODUCT_INACTIVE for inactive products", async () => {
    mockTx.cart.findUnique.mockResolvedValue({
      items: [{ product: { name: "Widget", isActive: false, stock: 10, price: 100, images: [] }, quantity: 1 }],
    });
    await expect(createOrder("user1")).rejects.toThrow("no longer available");
  });

  it("throws INSUFFICIENT_STOCK when stock is low", async () => {
    mockTx.cart.findUnique.mockResolvedValue({
      items: [{ product: { name: "Widget", isActive: true, stock: 0, price: 100, images: [] }, quantity: 5 }],
    });
    await expect(createOrder("user1")).rejects.toThrow("Insufficient stock");
  });

  it("creates order successfully", async () => {
    mockTx.cart.findUnique.mockResolvedValue({
      id: "cart1",
      items: [{
        product: { id: "p1", name: "Widget", isActive: true, stock: 10, price: "100", images: [{ url: "img.png" }] },
        quantity: 2,
      }],
    });
    mockTx.order.create.mockResolvedValue({
      id: "o1", orderNumber: "ZS-123", subtotal: { toString: () => "200" },
      tax: { toString: () => "36" }, total: { toString: () => "236" }, status: "pending",
      items: [{ id: "oi1", productId: "p1", productName: "Widget", productPrice: { toString: () => "100" }, productImage: "img.png", quantity: 2 }],
    });
    mockTx.product.updateMany.mockResolvedValue({ count: 1 });
    mockTx.cart.delete.mockResolvedValue({});

    const result = await createOrder("user1", {
      shippingName: "John", shippingAddress: "123 St", shippingCity: "City",
      shippingState: "State", shippingPincode: "12345", shippingPhone: "1234567890",
      billingAddress: "123 St", razorpayOrderId: "rz1", razorpayPaymentId: "rp1", notes: "note",
    });

    expect(result.id).toBe("o1");
    expect(result.status).toBe("pending");
    expect(result.items).toHaveLength(1);
  });

  it("creates order without shipping details", async () => {
    mockTx.cart.findUnique.mockResolvedValue({
      id: "cart1",
      items: [{
        product: { id: "p1", name: "W", isActive: true, stock: 10, price: "50", images: [] },
        quantity: 1,
      }],
    });
    mockTx.order.create.mockResolvedValue({
      id: "o2", orderNumber: "ZS-456", subtotal: { toString: () => "50" },
      tax: { toString: () => "9" }, total: { toString: () => "59" }, status: "pending",
      items: [{ id: "oi2", productId: "p1", productName: "W", productPrice: { toString: () => "50" }, productImage: null, quantity: 1 }],
    });
    mockTx.product.updateMany.mockResolvedValue({ count: 1 });
    mockTx.cart.delete.mockResolvedValue({});

    const result = await createOrder("user1");
    expect(result.id).toBe("o2");
  });

  it("throws INSUFFICIENT_STOCK on race condition (updateMany count=0)", async () => {
    mockTx.cart.findUnique.mockResolvedValue({
      id: "cart1",
      items: [{
        product: { id: "p1", name: "Widget", isActive: true, stock: 10, price: "100", images: [] },
        quantity: 1,
      }],
    });
    mockTx.order.create.mockResolvedValue({
      id: "o3", orderNumber: "ZS-789", subtotal: { toString: () => "100" },
      tax: { toString: () => "18" }, total: { toString: () => "118" }, status: "pending",
      items: [],
    });
    mockTx.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(createOrder("user1")).rejects.toThrow("Insufficient stock");
  });
});

describe("OrderError", () => {
  it("has correct name and code", () => {
    const err = new OrderError("test", "CART_EMPTY");
    expect(err.name).toBe("OrderError");
    expect(err.code).toBe("CART_EMPTY");
    expect(err.message).toBe("test");
  });
});

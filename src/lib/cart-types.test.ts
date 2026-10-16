import { describe, it, expect } from "vitest";
import type { CartItem, CartResponse, AddToCartProduct } from "@/lib/cart-types";

describe("cart-types", () => {
  it("CartItem type is usable", () => {
    const item: CartItem = {
      id: "1", productId: "p1", productName: "Test", productPrice: 100,
      productSlug: "test", productImage: null, quantity: 1, stock: 10,
    };
    expect(item.id).toBe("1");
  });

  it("CartResponse type is usable", () => {
    const res: CartResponse = { items: [], totalCount: 0, totalPrice: 0 };
    expect(res.totalCount).toBe(0);
  });

  it("AddToCartProduct type is usable", () => {
    const p: AddToCartProduct = { id: "1", name: "T", price: 10, slug: "t", image: null, stock: 5 };
    expect(p.name).toBe("T");
  });
});

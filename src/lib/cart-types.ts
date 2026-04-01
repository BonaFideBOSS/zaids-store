/**
 * Shared types for the cart system.
 *
 * Used by both the API route handlers and the client-side Zustand store.
 */

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productPrice: number;
  productSlug: string;
  productImage: string | null;
  quantity: number;
  stock: number;
}

export interface CartResponse {
  items: CartItem[];
  totalCount: number;
  totalPrice: number;
}

/**
 * The product fields needed when adding an item to the cart from a
 * product listing or detail page.
 */
export interface AddToCartProduct {
  id: string;
  name: string;
  price: number;
  slug: string;
  image: string | null;
  stock: number;
}

"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartItem, CartResponse, AddToCartProduct } from "@/lib/cart-types";

// ---------------------------------------------------------------------------
// Store interface
// ---------------------------------------------------------------------------

interface CartStore {
  /** Current cart items (synced from API for auth users, localStorage for guests). */
  items: CartItem[];
  /** Whether a cart operation is in progress. */
  isLoading: boolean;
  /** Whether the user is currently authenticated (set externally). */
  isAuthenticated: boolean;

  /** Computed — total number of individual items (sum of quantities). */
  totalCount: number;
  /** Computed — total price in the store's currency. */
  totalPrice: number;

  /** Set auth status. When switching to authenticated, triggers a cart merge. */
  setAuthenticated: (authenticated: boolean) => Promise<void>;

  /** Fetch the latest cart from the API (authenticated users only). */
  fetchCart: () => Promise<void>;

  /** Add a product to the cart. */
  addItem: (product: AddToCartProduct, quantity?: number) => Promise<void>;

  /** Update the quantity of an existing cart item. */
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;

  /** Remove an item from the cart. */
  removeItem: (itemId: string) => Promise<void>;

  /** Clear all items from the cart. */
  clearCart: () => Promise<void>;

  /**
   * Merge guest cart items into the authenticated user's database cart.
   * Called automatically when `setAuthenticated(true)` is invoked.
   */
  mergeGuestCart: () => Promise<void>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function computeTotals(items: CartItem[]) {
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce(
    (sum, i) => sum + i.productPrice * i.quantity,
    0,
  );
  return { totalCount, totalPrice };
}

function applyCartResponse(
  set: (partial: Partial<CartStore>) => void,
  data: CartResponse,
) {
  set({
    items: data.items,
    totalCount: data.totalCount,
    totalPrice: data.totalPrice,
    isLoading: false,
  });
}

/** Generate a temporary ID for guest cart items. */
function guestItemId(): string {
  return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      isAuthenticated: false,
      totalCount: 0,
      totalPrice: 0,

      // -------------------------------------------------------------------
      // setAuthenticated
      // -------------------------------------------------------------------
      setAuthenticated: async (authenticated: boolean) => {
        const wasAuthenticated = get().isAuthenticated;
        set({ isAuthenticated: authenticated });

        if (authenticated && !wasAuthenticated) {
          // Transitioning from guest to authenticated — merge then fetch
          await get().mergeGuestCart();
        } else if (!authenticated) {
          // Logged out — clear in-memory cart (localStorage persists for guests)
          set({ items: [], totalCount: 0, totalPrice: 0 });
        }
      },

      // -------------------------------------------------------------------
      // fetchCart (authenticated only)
      // -------------------------------------------------------------------
      fetchCart: async () => {
        if (!get().isAuthenticated) return;

        set({ isLoading: true });

        try {
          const res = await fetch("/api/cart");

          if (!res.ok) {
            console.error("[cart-store] fetchCart failed:", res.status);
            set({ isLoading: false });
            return;
          }

          const data: CartResponse = await res.json();
          applyCartResponse(set, data);
        } catch (error) {
          console.error("[cart-store] fetchCart error:", error);
          set({ isLoading: false });
        }
      },

      // -------------------------------------------------------------------
      // addItem
      // -------------------------------------------------------------------
      addItem: async (product: AddToCartProduct, quantity = 1) => {
        const { isAuthenticated, items } = get();

        if (isAuthenticated) {
          // --- Authenticated: call the API ---
          set({ isLoading: true });

          try {
            const res = await fetch("/api/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ productId: product.id, quantity }),
            });

            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              throw new Error(
                (data as { error?: string }).error ?? "Failed to add item",
              );
            }

            const data: CartResponse = await res.json();
            applyCartResponse(set, data);
          } catch (error) {
            console.error("[cart-store] addItem error:", error);
            set({ isLoading: false });
            throw error;
          }
        } else {
          // --- Guest: update localStorage via Zustand persist ---
          const existing = items.find((i) => i.productId === product.id);

          let updatedItems: CartItem[];

          if (existing) {
            const newQty = existing.quantity + quantity;
            if (newQty > product.stock) {
              throw new Error(
                `Insufficient stock. Available: ${product.stock}, in cart: ${existing.quantity}.`,
              );
            }
            updatedItems = items.map((i) =>
              i.productId === product.id ? { ...i, quantity: newQty } : i,
            );
          } else {
            if (quantity > product.stock) {
              throw new Error(
                `Insufficient stock. Available: ${product.stock}.`,
              );
            }
            const newItem: CartItem = {
              id: guestItemId(),
              productId: product.id,
              productName: product.name,
              productPrice: product.price,
              productSlug: product.slug,
              productImage: product.image,
              quantity,
              stock: product.stock,
            };
            updatedItems = [...items, newItem];
          }

          const totals = computeTotals(updatedItems);
          set({ items: updatedItems, ...totals });
        }
      },

      // -------------------------------------------------------------------
      // updateQuantity
      // -------------------------------------------------------------------
      updateQuantity: async (itemId: string, quantity: number) => {
        const { isAuthenticated, items } = get();

        if (isAuthenticated) {
          set({ isLoading: true });

          try {
            const res = await fetch(`/api/cart/${itemId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ quantity }),
            });

            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              throw new Error(
                (data as { error?: string }).error ??
                  "Failed to update quantity",
              );
            }

            const data: CartResponse = await res.json();
            applyCartResponse(set, data);
          } catch (error) {
            console.error("[cart-store] updateQuantity error:", error);
            set({ isLoading: false });
            throw error;
          }
        } else {
          const item = items.find((i) => i.id === itemId);

          if (!item) {
            throw new Error("Cart item not found.");
          }

          if (quantity > item.stock) {
            throw new Error(
              `Insufficient stock for "${item.productName}". Available: ${item.stock}.`,
            );
          }

          const updatedItems = items.map((i) =>
            i.id === itemId ? { ...i, quantity } : i,
          );
          const totals = computeTotals(updatedItems);
          set({ items: updatedItems, ...totals });
        }
      },

      // -------------------------------------------------------------------
      // removeItem
      // -------------------------------------------------------------------
      removeItem: async (itemId: string) => {
        const { isAuthenticated, items } = get();

        if (isAuthenticated) {
          set({ isLoading: true });

          try {
            const res = await fetch(`/api/cart/${itemId}`, {
              method: "DELETE",
            });

            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              throw new Error(
                (data as { error?: string }).error ?? "Failed to remove item",
              );
            }

            const data: CartResponse = await res.json();
            applyCartResponse(set, data);
          } catch (error) {
            console.error("[cart-store] removeItem error:", error);
            set({ isLoading: false });
            throw error;
          }
        } else {
          const updatedItems = items.filter((i) => i.id !== itemId);
          const totals = computeTotals(updatedItems);
          set({ items: updatedItems, ...totals });
        }
      },

      // -------------------------------------------------------------------
      // clearCart
      // -------------------------------------------------------------------
      clearCart: async () => {
        const { isAuthenticated, items } = get();

        if (isAuthenticated) {
          // Delete each item via the API
          set({ isLoading: true });

          try {
            await Promise.all(
              items.map((item) =>
                fetch(`/api/cart/${item.id}`, { method: "DELETE" }),
              ),
            );

            set({ items: [], totalCount: 0, totalPrice: 0, isLoading: false });
          } catch (error) {
            console.error("[cart-store] clearCart error:", error);
            set({ isLoading: false });
            throw error;
          }
        } else {
          set({ items: [], totalCount: 0, totalPrice: 0 });
        }
      },

      // -------------------------------------------------------------------
      // mergeGuestCart — push localStorage items into the DB cart
      // -------------------------------------------------------------------
      mergeGuestCart: async () => {
        const guestItems = get().items;

        if (guestItems.length === 0) {
          // No guest items to merge — just fetch the server cart
          await get().fetchCart();
          return;
        }

        set({ isLoading: true });

        try {
          // Add each guest item to the server cart sequentially to respect
          // stock validation and upsert logic
          for (const item of guestItems) {
            await fetch("/api/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                productId: item.productId,
                quantity: item.quantity,
              }),
            });
          }

          // Fetch the authoritative server cart
          const res = await fetch("/api/cart");

          if (res.ok) {
            const data: CartResponse = await res.json();
            applyCartResponse(set, data);
          } else {
            set({ isLoading: false });
          }
        } catch (error) {
          console.error("[cart-store] mergeGuestCart error:", error);
          set({ isLoading: false });
        }
      },
    }),
    /* v8 ignore start */
    {
      name: "zaids-store-cart",
      storage: createJSONStorage(() => localStorage),

      // Only persist fields relevant to the guest cart.
      // Authenticated cart is always fetched from the API.
      partialize: (state) => ({
        items: state.isAuthenticated ? [] : state.items,
        totalCount: state.isAuthenticated ? 0 : state.totalCount,
        totalPrice: state.isAuthenticated ? 0 : state.totalPrice,
      }),
    },
    /* v8 ignore stop */
  ),
);

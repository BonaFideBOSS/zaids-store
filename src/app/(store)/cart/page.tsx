"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { CartItems } from "@/components/store/cart-items";
import { CartSummary } from "@/components/store/cart-summary";

// ---------------------------------------------------------------------------
// Metadata is handled in layout or via generateMetadata in a parent; this
// page is "use client" so we set the document title via the <title> element
// in the root layout's metadata configuration.
// ---------------------------------------------------------------------------

function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-muted">
        <ShoppingCart className="size-8 text-muted-foreground" aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Your cart is empty</h2>
        <p className="text-sm text-muted-foreground">
          Looks like you haven&apos;t added anything to your cart yet.
        </p>
      </div>

      <Button render={<Link href="/products" />}>Continue Shopping</Button>
    </div>
  );
}

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const isEmpty = items.length === 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
        Shopping Cart
      </h1>

      {isEmpty ? (
        <EmptyCart />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Cart items list */}
          <div>
            <CartItems />
          </div>

          {/* Summary sidebar */}
          <div className="lg:sticky lg:top-20 lg:self-start">
            <CartSummary />
          </div>
        </div>
      )}
    </div>
  );
}

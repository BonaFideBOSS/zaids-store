"use client";

import { useState } from "react";
import { ShoppingCart, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import type { AddToCartProduct } from "@/lib/cart-types";

interface AddToCartButtonProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number | string;
    stock: number;
    image?: string;
  };
  quantity?: number;
  className?: string;
}

export function AddToCartButton({
  product,
  quantity = 1,
  className,
}: AddToCartButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const addItem = useCartStore((state) => state.addItem);

  const isOutOfStock = product.stock <= 0;

  async function handleAddToCart() {
    if (isPending || isOutOfStock) return;

    setIsPending(true);

    try {
      // Convert to AddToCartProduct shape expected by the cart store
      const cartProduct: AddToCartProduct = {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price:
          typeof product.price === "string"
            ? parseFloat(product.price)
            : product.price,
        stock: product.stock,
        image: product.image ?? null,
      };

      await addItem(cartProduct, quantity);

      toast.success(`Added to cart`, {
        description: product.name,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to add item to cart";
      toast.error(message);
    } finally {
      setIsPending(false);
    }
  }

  if (isOutOfStock) {
    return (
      <Button
        variant="secondary"
        disabled
        className={cn("gap-2", className)}
      >
        Out of Stock
      </Button>
    );
  }

  return (
    <Button
      onClick={handleAddToCart}
      disabled={isPending}
      className={cn("gap-2", className)}
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <ShoppingCart className="size-4" aria-hidden="true" />
      )}
      {isPending ? "Adding..." : "Add to Cart"}
    </Button>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, Package } from "lucide-react";
import { toast } from "sonner";

import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(value: number): string {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
}

// ---------------------------------------------------------------------------
// Single cart item row
// ---------------------------------------------------------------------------

interface CartItemRowProps {
  item: {
    id: string;
    productId: string;
    productName: string;
    productPrice: number;
    productSlug: string;
    productImage: string | null;
    quantity: number;
    stock: number;
  };
}

function CartItemRow({ item }: CartItemRowProps) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const lineTotal = item.productPrice * item.quantity;

  async function handleDecrement() {
    if (item.quantity <= 1) return;
    try {
      await updateQuantity(item.id, item.quantity - 1);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update quantity";
      toast.error(message);
    }
  }

  async function handleIncrement() {
    if (item.quantity >= item.stock) {
      toast.error(`Only ${item.stock} available in stock`);
      return;
    }
    try {
      await updateQuantity(item.id, item.quantity + 1);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update quantity";
      toast.error(message);
    }
  }

  async function handleRemove() {
    try {
      await removeItem(item.id);
      toast.success(`Removed "${item.productName}" from cart`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to remove item";
      toast.error(message);
    }
  }

  return (
    <div className="flex gap-4 py-4">
      {/* Product image */}
      <Link
        href={`/products/${item.productSlug}`}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24"
      >
        {item.productImage ? (
          <Image
            src={item.productImage}
            alt={item.productName}
            fill
            sizes="96px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Package
              className="size-8 text-muted-foreground/50"
              aria-hidden="true"
            />
          </div>
        )}
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <Link
          href={`/products/${item.productSlug}`}
          className="font-medium leading-snug hover:underline line-clamp-2"
        >
          {item.productName}
        </Link>

        <span className="text-sm text-muted-foreground">
          &#8377;{formatPrice(item.productPrice)}
        </span>

        {/* Quantity adjuster + remove (mobile-friendly row) */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-xs"
              onClick={handleDecrement}
              disabled={item.quantity <= 1}
              aria-label={`Decrease quantity of ${item.productName}`}
            >
              <Minus className="size-3" />
            </Button>

            <span className="w-8 text-center text-sm font-medium tabular-nums">
              {item.quantity}
            </span>

            <Button
              variant="outline"
              size="icon-xs"
              onClick={handleIncrement}
              disabled={item.quantity >= item.stock}
              aria-label={`Increase quantity of ${item.productName}`}
            >
              <Plus className="size-3" />
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tabular-nums">
              &#8377;{formatPrice(lineTotal)}
            </span>

            <Button
              variant="ghost"
              size="icon-xs"
              onClick={handleRemove}
              aria-label={`Remove ${item.productName} from cart`}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cart items list
// ---------------------------------------------------------------------------

export function CartItems() {
  const items = useCartStore((s) => s.items);

  return (
    <div>
      {items.map((item, index) => (
        <div key={item.id}>
          <CartItemRow item={item} />
          {index < items.length - 1 && <Separator />}
        </div>
      ))}
    </div>
  );
}

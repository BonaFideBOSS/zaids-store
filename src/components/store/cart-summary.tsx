"use client";

import Link from "next/link";

import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TAX_RATE = 0.18; // 18% GST

function formatPrice(value: number): string {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

// ---------------------------------------------------------------------------
// Cart summary sidebar
// ---------------------------------------------------------------------------

export function CartSummary() {
  const totalPrice = useCartStore((s) => s.totalPrice);
  const totalCount = useCartStore((s) => s.totalCount);

  const estimatedTax = totalPrice * TAX_RATE;
  const orderTotal = totalPrice + estimatedTax;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order Summary</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Subtotal ({totalCount} {totalCount === 1 ? "item" : "items"})
          </span>
          <span className="font-medium tabular-nums">
            &#8377;{formatPrice(totalPrice)}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Estimated Tax (18% GST)</span>
          <span className="font-medium tabular-nums">
            &#8377;{formatPrice(estimatedTax)}
          </span>
        </div>

        <Separator />

        <div className="flex items-center justify-between">
          <span className="font-semibold">Total</span>
          <span className="text-lg font-bold tabular-nums">
            &#8377;{formatPrice(orderTotal)}
          </span>
        </div>
      </CardContent>

      <CardFooter className="flex-col gap-2">
        <Button className="w-full" size="lg" render={<Link href="/checkout" />}>
          Proceed to Checkout
        </Button>

        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          render={<Link href="/products" />}
        >
          Continue Shopping
        </Button>
      </CardFooter>
    </Card>
  );
}

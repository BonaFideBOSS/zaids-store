"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, AlertTriangle, Package, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productPrice: string;
  productImage: string | null;
  quantity: number;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string;
  tax: string;
  total: string;
  createdAt: string;
  items: OrderItem[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(value: string | number): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return num.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function OrderItemRow({ item }: { item: OrderItem }) {
  const lineTotal = parseFloat(item.productPrice) * item.quantity;

  return (
    <div className="flex items-center gap-3">
      <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-muted">
        {item.productImage ? (
          <Image
            src={item.productImage}
            alt={item.productName}
            fill
            className="object-cover"
            sizes="56px"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Package className="size-5 text-muted-foreground" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">
          {item.productName}
        </span>
        <span className="text-xs text-muted-foreground">
          Qty: {item.quantity} x {"\u20B9"}{formatPrice(item.productPrice)}
        </span>
      </div>

      <span className="shrink-0 text-sm font-medium">
        {"\u20B9"}{formatPrice(lineTotal)}
      </span>
    </div>
  );
}

function MissingOrderId() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <AlertTriangle className="mx-auto size-12 text-muted-foreground" />
      <h1 className="mt-4 text-xl font-semibold">Order Not Found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        No order ID was provided. If you just completed a payment, please check
        your email for confirmation or view your order history.
      </p>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Button render={<Link href="/orders" />}>View My Orders</Button>
        <Button variant="outline" render={<Link href="/" />}>
          Continue Shopping
        </Button>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <Spinner className="mx-auto size-8" />
      <p className="mt-4 text-sm text-muted-foreground">
        Loading your order details...
      </p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <AlertTriangle className="mx-auto size-12 text-destructive" />
      <h1 className="mt-4 text-xl font-semibold">Something Went Wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Button onClick={onRetry}>Try Again</Button>
        <Button variant="outline" render={<Link href="/" />}>
          Continue Shopping
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><Spinner /></div>}>
      <CheckoutSuccessContent />
    </Suspense>
  );
}

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = (id: string) => {
    setIsLoading(true);
    setError(null);

    fetch(`/api/orders/${id}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(
            (body as { error?: string }).error ?? "Failed to load order.",
          );
        }
        return res.json() as Promise<Order>;
      })
      .then((data) => {
        setOrder(data);
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : "An unexpected error occurred.";
        setError(message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  useEffect(() => {
    if (orderId) {
      fetchOrder(orderId);
    } else {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  // ---- No order ID in URL ----
  if (!orderId) {
    return <MissingOrderId />;
  }

  // ---- Loading ----
  if (isLoading) {
    return <LoadingState />;
  }

  // ---- Error fetching order ----
  if (error || !order) {
    return (
      <ErrorState
        message={error ?? "Order could not be loaded."}
        onRetry={() => fetchOrder(orderId)}
      />
    );
  }

  // ---- Success ----
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      {/* Confirmation header */}
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-14 text-green-600" />
        <h1 className="mt-4 text-2xl font-bold">Thank you!</h1>
        <p className="mt-1 text-muted-foreground">
          Your order has been placed successfully.
        </p>
      </div>

      {/* Order details card */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Order #{order.orderNumber}</span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize text-muted-foreground">
              {order.status}
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Item list */}
          <div className="space-y-3">
            {order.items.map((item) => (
              <OrderItemRow key={item.id} item={item} />
            ))}
          </div>

          <Separator />

          {/* Totals */}
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{"\u20B9"}{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>{"\u20B9"}{formatPrice(order.tax)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{"\u20B9"}{formatPrice(order.total)}</span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex-col gap-3 sm:flex-row">
          <Button className="w-full sm:w-auto" render={<Link href="/orders" />}>
            View My Orders
            <ArrowRight className="ml-1" />
          </Button>
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            render={<Link href="/" />}
          >
            Continue Shopping
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

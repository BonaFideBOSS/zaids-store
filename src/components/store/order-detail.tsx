"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  XCircle,
  ArrowLeft,
  Undo2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

import type { OrderData } from "@/lib/order-types";
import {
  CANCELLABLE_STATUSES,
  RETURNABLE_STATUSES,
  formatDate,
} from "@/lib/order-types";
import {
  StatusBadge,
  StatusTimeline,
  OrderItemsList,
  PaymentInfoCard,
  ShippingAddressCard,
} from "@/components/store/order-detail-cards";

// ---------------------------------------------------------------------------
// Cancel Order Dialog
// ---------------------------------------------------------------------------

function CancelOrderButton({
  orderId,
  onSuccess,
}: {
  orderId: string;
  onSuccess: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCancel() {
    setIsPending(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Failed to cancel order.",
        );
      }

      setOpen(false);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="destructive">
            <XCircle className="size-4" />
            Cancel Order
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. The order will be permanently
            cancelled and you will need to place a new order.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep Order</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleCancel}
            disabled={isPending}
          >
            {isPending && <Spinner />}
            Yes, Cancel Order
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ---------------------------------------------------------------------------
// Return Order Dialog
// ---------------------------------------------------------------------------

function ReturnOrderButton({
  orderId,
  onSuccess,
}: {
  orderId: string;
  onSuccess: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleReturn() {
    setIsPending(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}/return`, {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Failed to request return.",
        );
      }

      setOpen(false);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="outline">
            <Undo2 className="size-4" />
            Request Return
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Request a return?</AlertDialogTitle>
          <AlertDialogDescription>
            We will review your return request. Once approved, you will receive
            instructions for returning the items.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Never Mind</AlertDialogCancel>
          <AlertDialogAction onClick={handleReturn} disabled={isPending}>
            {isPending && <Spinner />}
            Submit Return Request
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ---------------------------------------------------------------------------
// Main Export: OrderDetail
// ---------------------------------------------------------------------------

export function OrderDetail({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [order, setOrder] = React.useState<OrderData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchOrder = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}`);

      if (res.status === 404) {
        setError("Order not found.");
        setOrder(null);
        return;
      }

      if (res.status === 401) {
        setError("Please sign in to view this order.");
        setOrder(null);
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to fetch order.");
      }

      const data: OrderData = await res.json();
      setOrder(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  React.useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // -- Loading state --------------------------------------------------------
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="size-6" />
          <p className="text-sm text-muted-foreground">Loading order...</p>
        </div>
      </div>
    );
  }

  // -- Error / 404 state ----------------------------------------------------
  if (error || !order) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <Package className="size-8 text-muted-foreground" />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold">
            {error === "Order not found." ? "Order Not Found" : "Error"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {error ?? "Order not found."}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push("/orders")}>
          <ArrowLeft className="size-4" />
          Back to Orders
        </Button>
      </div>
    );
  }

  const canCancel = CANCELLABLE_STATUSES.has(order.status);
  const canReturn = RETURNABLE_STATUSES.has(order.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/orders")}
            aria-label="Back to orders"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">
                Order {order.orderNumber}
              </h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {canCancel && (
            <CancelOrderButton orderId={order.id} onSuccess={fetchOrder} />
          )}
          {canReturn && (
            <ReturnOrderButton orderId={order.id} onSuccess={fetchOrder} />
          )}
        </div>
      </div>

      {/* Status timeline */}
      <StatusTimeline
        currentStatus={order.status}
        createdAt={order.createdAt}
        updatedAt={order.updatedAt}
      />

      {/* Content grid: items + sidebar */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items (takes 2 cols on large screens) */}
        <div className="lg:col-span-2">
          <OrderItemsList items={order.items} />
        </div>

        {/* Sidebar: payment + shipping */}
        <div className="space-y-6">
          <PaymentInfoCard order={order} />
          <ShippingAddressCard order={order} />

          {/* Notes */}
          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Order Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{order.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  User,
  Mail,
  CreditCard,
  MapPin,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import {
  StatusTimeline,
} from "@/components/store/order-detail-cards";
import { OrderStatusUpdater } from "@/components/admin/order-status-updater";
import {
  STATUS_LABEL,
  STATUS_VARIANT,
} from "@/components/admin/order-table-types";
import type { OrderStatus } from "@/components/admin/order-table-types";
import type { OrderItemData } from "@/lib/order-types";
import { formatPrice, formatDate } from "@/lib/order-types";

// ---------------------------------------------------------------------------
// Admin Order Data type (includes user info)
// ---------------------------------------------------------------------------

interface AdminOrderData {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string;
  tax: string;
  total: string;
  shippingName: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingPincode: string | null;
  shippingPhone: string | null;
  billingAddress: string | null;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  items: OrderItemData[];
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function CustomerCard({ user }: { user: AdminOrderData["user"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <User className="size-4" />
          Customer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <User className="size-3.5 text-muted-foreground" />
          <span className="font-medium">{user.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Mail className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">{user.email}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminPaymentCard({ order }: { order: AdminOrderData }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <CreditCard className="size-4" />
          Payment Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {order.razorpayPaymentId ? (
          <div className="space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Payment ID</span>
              <span className="font-mono text-xs">
                {order.razorpayPaymentId}
              </span>
            </div>
            {order.razorpayOrderId && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Order ID</span>
                <span className="font-mono text-xs">
                  {order.razorpayOrderId}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Payment pending</p>
        )}

        <Separator />

        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>&#8377;{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Tax (GST 18%)</span>
            <span>&#8377;{formatPrice(order.tax)}</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between font-semibold">
            <span>Total</span>
            <span>&#8377;{formatPrice(order.total)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminShippingCard({ order }: { order: AdminOrderData }) {
  const hasShipping = order.shippingAddress || order.shippingCity;
  if (!hasShipping) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <MapPin className="size-4" />
          Shipping Address
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        {order.shippingName && (
          <p className="font-medium">{order.shippingName}</p>
        )}
        {order.shippingAddress && <p>{order.shippingAddress}</p>}
        <p>
          {[order.shippingCity, order.shippingState, order.shippingPincode]
            .filter(Boolean)
            .join(", ")}
        </p>
        {order.shippingPhone && (
          <p className="text-muted-foreground">Phone: {order.shippingPhone}</p>
        )}
      </CardContent>
    </Card>
  );
}

function AdminBillingCard({ order }: { order: AdminOrderData }) {
  if (!order.billingAddress) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <MapPin className="size-4" />
          Billing Address
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        <p>{order.billingAddress}</p>
      </CardContent>
    </Card>
  );
}

function AdminOrderItems({ items }: { items: OrderItemData[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Package className="size-4" />
          Ordered Items ({items.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-lg border p-3"
          >
            {/* Product image */}
            <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-muted">
              {item.productImage ? (
                <Image
                  src={item.productImage}
                  alt={item.productName}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Package className="size-6 text-muted-foreground/50" />
                </div>
              )}
            </div>

            {/* Product details */}
            <div className="flex flex-1 flex-col gap-0.5">
              <Link
                href={`/admin/products?search=${encodeURIComponent(item.productName)}`}
                className="text-sm font-medium hover:underline"
              >
                {item.productName}
              </Link>
              <span className="text-xs text-muted-foreground">
                Qty: {item.quantity}
              </span>
            </div>

            {/* Price */}
            <div className="shrink-0 text-right">
              <p className="text-sm font-semibold">
                &#8377;{formatPrice(item.productPrice)}
              </p>
              {item.quantity > 1 && (
                <p className="text-xs text-muted-foreground">
                  &#8377;
                  {formatPrice(
                    (parseFloat(item.productPrice) * item.quantity).toFixed(2),
                  )}{" "}
                  total
                </p>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main page component
// ---------------------------------------------------------------------------

function AdminOrderDetailContent({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [order, setOrder] = React.useState<AdminOrderData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchOrder = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}`);

      if (res.status === 404) {
        setError("Order not found.");
        setOrder(null);
        return;
      }

      if (res.status === 401 || res.status === 403) {
        setError("You do not have permission to view this order.");
        setOrder(null);
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to fetch order.");
      }

      const data: AdminOrderData = await res.json();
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
  if (isLoading && !order) {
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
        <Button
          variant="outline"
          onClick={() => router.push("/admin/orders")}
        >
          <ArrowLeft className="size-4" />
          Back to Orders
        </Button>
      </div>
    );
  }

  const statusLabel =
    STATUS_LABEL[order.status as OrderStatus] ?? order.status;
  const statusVariant =
    STATUS_VARIANT[order.status as OrderStatus] ?? "secondary";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/orders")}
            aria-label="Back to orders"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">
                Order {order.orderNumber}
              </h1>
              <Badge variant={statusVariant}>{statusLabel}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>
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
          <AdminOrderItems items={order.items} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status updater */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Manage Order</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderStatusUpdater
                orderId={order.id}
                currentStatus={order.status}
                hasPaymentId={!!order.razorpayPaymentId}
                onStatusUpdated={fetchOrder}
              />
              {(order.status === "cancelled" ||
                order.status === "failed" ||
                order.status === "delivered") &&
                !order.razorpayPaymentId && (
                  <p className="text-sm text-muted-foreground">
                    No further actions available for this order.
                  </p>
                )}
            </CardContent>
          </Card>

          {/* Customer info */}
          <CustomerCard user={order.user} />

          {/* Payment info */}
          <AdminPaymentCard order={order} />

          {/* Shipping address */}
          <AdminShippingCard order={order} />

          {/* Billing address */}
          <AdminBillingCard order={order} />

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

// ---------------------------------------------------------------------------
// Page export
// ---------------------------------------------------------------------------

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <div className="space-y-6">
      <AdminOrderDetailContent orderId={id} />
    </div>
  );
}

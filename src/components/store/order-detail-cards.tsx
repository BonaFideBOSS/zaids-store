"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  XCircle,
  AlertTriangle,
  CreditCard,
  MapPin,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { OrderData, OrderItemData, StatusMeta } from "@/lib/order-types";
import {
  ORDER_STATUSES,
  formatPrice,
  formatDate,
  getStatusIndex,
} from "@/lib/order-types";

// ---------------------------------------------------------------------------
// Status icon lookup
// ---------------------------------------------------------------------------

const STATUS_META: Record<string, StatusMeta> = {
  pending: { label: "Pending", icon: Clock, color: "text-yellow-600" },
  confirmed: { label: "Confirmed", icon: CheckCircle2, color: "text-blue-600" },
  processing: { label: "Processing", icon: Package, color: "text-indigo-600" },
  shipped: { label: "Shipped", icon: Truck, color: "text-purple-600" },
  delivered: { label: "Delivered", icon: PackageCheck, color: "text-green-600" },
  cancelled: { label: "Cancelled", icon: XCircle, color: "text-red-600" },
  failed: { label: "Failed", icon: AlertTriangle, color: "text-red-600" },
};

// ---------------------------------------------------------------------------
// StatusBadge
// ---------------------------------------------------------------------------

const BADGE_VARIANT_MAP: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "outline",
  confirmed: "secondary",
  processing: "secondary",
  shipped: "secondary",
  delivered: "default",
  cancelled: "destructive",
  failed: "destructive",
};

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status];
  if (!meta) return <Badge variant="secondary">{status}</Badge>;

  return (
    <Badge variant={BADGE_VARIANT_MAP[status] ?? "secondary"}>
      {meta.label}
    </Badge>
  );
}

// ---------------------------------------------------------------------------
// StatusTimeline
// ---------------------------------------------------------------------------

export function StatusTimeline({
  currentStatus,
  createdAt,
  updatedAt,
}: {
  currentStatus: string;
  createdAt: string;
  updatedAt: string;
}) {
  const isCancelledOrFailed =
    currentStatus === "cancelled" || currentStatus === "failed";
  const currentIndex = getStatusIndex(currentStatus);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="size-4" />
          Order Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-start justify-between gap-2 overflow-x-auto">
          {ORDER_STATUSES.map((step, index) => {
            const meta = STATUS_META[step];
            const Icon = meta.icon;
            const isCompleted = !isCancelledOrFailed && currentIndex >= index;
            const isCurrent = !isCancelledOrFailed && currentIndex === index;

            return (
              <div
                key={step}
                className="flex flex-1 flex-col items-center gap-1.5 text-center"
              >
                {/* Connector line + icon circle */}
                <div className="flex w-full items-center">
                  {index > 0 ? (
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        isCompleted && !isCancelledOrFailed
                          ? "bg-primary"
                          : "bg-muted",
                      )}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}

                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      isCompleted
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted bg-background text-muted-foreground",
                      isCurrent && "ring-2 ring-primary/30",
                    )}
                  >
                    <Icon className="size-4" />
                  </div>

                  {index < ORDER_STATUSES.length - 1 ? (
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        !isCancelledOrFailed && currentIndex > index
                          ? "bg-primary"
                          : "bg-muted",
                      )}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}
                </div>

                {/* Label */}
                <span
                  className={cn(
                    "text-xs font-medium",
                    isCompleted ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {meta.label}
                </span>

                {/* Timestamps */}
                {isCurrent && (
                  <span className="text-[10px] text-muted-foreground">
                    {formatDate(updatedAt)}
                  </span>
                )}
                {index === 0 && !isCurrent && (
                  <span className="text-[10px] text-muted-foreground">
                    {formatDate(createdAt)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Cancelled / failed banner */}
        {isCancelledOrFailed && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            {currentStatus === "cancelled" ? (
              <XCircle className="size-5 text-destructive" />
            ) : (
              <AlertTriangle className="size-5 text-destructive" />
            )}
            <div>
              <p className="text-sm font-medium text-destructive">
                Order {currentStatus === "cancelled" ? "Cancelled" : "Failed"}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(updatedAt)}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// OrderItemsList
// ---------------------------------------------------------------------------

export function OrderItemsList({ items }: { items: OrderItemData[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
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
                href={`/products/${item.productId}`}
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
// ShippingAddressCard
// ---------------------------------------------------------------------------

export function ShippingAddressCard({ order }: { order: OrderData }) {
  const hasAddress = order.shippingAddress || order.shippingCity;
  if (!hasAddress) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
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

// ---------------------------------------------------------------------------
// PaymentInfoCard
// ---------------------------------------------------------------------------

export function PaymentInfoCard({ order }: { order: OrderData }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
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

        {/* Price breakdown */}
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

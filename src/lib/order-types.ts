import type { ComponentType } from "react";

// ---------------------------------------------------------------------------
// API response shapes (serialized from server — Decimals become strings)
// ---------------------------------------------------------------------------

export interface OrderItemData {
  id: string;
  productId: string;
  productName: string;
  productPrice: string;
  productImage: string | null;
  quantity: number;
}

export interface OrderData {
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
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemData[];
}

// ---------------------------------------------------------------------------
// Status metadata
// ---------------------------------------------------------------------------

/** The happy-path status progression (cancel/fail are terminal states). */
export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface StatusMeta {
  label: string;
  icon: ComponentType<{ className?: string }>;
  color: string;
}

export const CANCELLABLE_STATUSES = new Set(["pending", "confirmed"]);
export const RETURNABLE_STATUSES = new Set(["delivered"]);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function formatPrice(value: string): string {
  const num = parseFloat(value);
  return num.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getStatusIndex(status: string): number {
  return ORDER_STATUSES.indexOf(status as OrderStatus);
}

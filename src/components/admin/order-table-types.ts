// ---------------------------------------------------------------------------
// Types & constants for the admin order table
// ---------------------------------------------------------------------------

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "failed",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type SortColumn = "createdAt" | "orderNumber" | "total" | "status";
export type SortOrder = "asc" | "desc";

export interface AdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string;
  tax: string;
  total: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  _count: {
    items: number;
  };
}

export interface OrdersResponse {
  orders: AdminOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Status badge config
// ---------------------------------------------------------------------------

export const STATUS_VARIANT: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "outline",
  confirmed: "secondary",
  processing: "default",
  shipped: "default",
  delivered: "secondary",
  cancelled: "destructive",
  failed: "destructive",
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  failed: "Failed",
};

// ---------------------------------------------------------------------------
// Format helpers
// ---------------------------------------------------------------------------

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export function formatCurrency(amount: string): string {
  return currencyFormatter.format(Number(amount));
}

// ---------------------------------------------------------------------------
// Pagination range helper
// ---------------------------------------------------------------------------

export function getPaginationRange(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (currentPage > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);

  return pages;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const ITEMS_PER_PAGE = 10;

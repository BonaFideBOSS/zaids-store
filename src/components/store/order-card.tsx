"use client";

import Link from "next/link";
import { format } from "date-fns";
import { ChevronRight, Package } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string;
  tax: string;
  total: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    items: number;
  };
}

// ---------------------------------------------------------------------------
// Status badge configuration
// ---------------------------------------------------------------------------

interface StatusConfig {
  label: string;
  className: string;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  pending: {
    label: "Pending",
    className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  },
  confirmed: {
    label: "Confirmed",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  },
  processing: {
    label: "Processing",
    className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  },
  shipped: {
    label: "Shipped",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  },
  delivered: {
    label: "Delivered",
    className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  },
  failed: {
    label: "Failed",
    className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  },
};

function getStatusConfig(status: string): StatusConfig {
  return STATUS_CONFIG[status] ?? {
    label: status.charAt(0).toUpperCase() + status.slice(1),
    className: "bg-muted text-muted-foreground",
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(value: string): string {
  const num = parseFloat(value);
  return num.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
}

// ---------------------------------------------------------------------------
// OrderCard
// ---------------------------------------------------------------------------

interface OrderCardProps {
  order: OrderSummary;
  className?: string;
}

export function OrderCard({ order, className }: OrderCardProps) {
  const statusConfig = getStatusConfig(order.status);
  const itemCount = order._count.items;
  const orderDate = format(new Date(order.createdAt), "dd MMM yyyy");

  return (
    <Card className={cn("transition-shadow duration-200 hover:shadow-lg", className)}>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="size-4 text-muted-foreground" aria-hidden="true" />
            <CardTitle>{order.orderNumber}</CardTitle>
          </div>
          <Badge
            className={cn(
              "shrink-0 border-transparent",
              statusConfig.className,
            )}
          >
            {statusConfig.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1 text-sm text-muted-foreground">
            <span>Placed on {orderDate}</span>
            <span>
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="text-lg font-semibold">
            &#8377;{formatPrice(order.total)}
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-end">
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View Details
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  );
}

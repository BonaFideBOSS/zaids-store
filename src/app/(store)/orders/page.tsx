"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Package, ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { OrderCard, type OrderSummary } from "@/components/store/order-card";

// ---------------------------------------------------------------------------
// Status filter groups
// ---------------------------------------------------------------------------

const ACTIVE_STATUSES = new Set([
  "pending",
  "confirmed",
  "processing",
  "shipped",
]);

const COMPLETED_STATUSES = new Set(["delivered"]);

const CANCELLED_STATUSES = new Set(["cancelled", "failed"]);

type FilterTab = "all" | "active" | "completed" | "cancelled";

function filterOrders(orders: OrderSummary[], tab: FilterTab): OrderSummary[] {
  switch (tab) {
    case "active":
      return orders.filter((o) => ACTIVE_STATUSES.has(o.status));
    case "completed":
      return orders.filter((o) => COMPLETED_STATUSES.has(o.status));
    case "cancelled":
      return orders.filter((o) => CANCELLED_STATUSES.has(o.status));
    default:
      return orders;
  }
}

// ---------------------------------------------------------------------------
// API response type
// ---------------------------------------------------------------------------

interface OrdersApiResponse {
  orders: OrderSummary[];
  total: number;
  page: number;
  limit: number;
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-xl border p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="size-4" />
              <Skeleton className="h-5 w-32" />
            </div>
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-6 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty state for a specific tab
// ---------------------------------------------------------------------------

function OrdersEmpty({ tab }: { tab: FilterTab }) {
  const messages: Record<FilterTab, { title: string; description: string }> = {
    all: {
      title: "No orders yet",
      description:
        "Once you place an order, it will appear here. Start exploring our products!",
    },
    active: {
      title: "No active orders",
      description: "You have no orders currently being processed.",
    },
    completed: {
      title: "No completed orders",
      description: "Your delivered orders will appear here.",
    },
    cancelled: {
      title: "No cancelled orders",
      description: "You have no cancelled or failed orders.",
    },
  };

  const { title, description } = messages[tab];

  return (
    <Empty className="py-16">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Package className="size-5" aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {tab === "all" && (
        <Link href="/">
          <Button size="lg">
            <ShoppingBag className="size-4" aria-hidden="true" />
            Start Shopping
          </Button>
        </Link>
      )}
    </Empty>
  );
}

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

function OrdersError({ onRetry }: { onRetry: () => void }) {
  return (
    <Empty className="py-16">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Package className="size-5" aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Something went wrong</EmptyTitle>
        <EmptyDescription>
          We could not load your orders. Please try again.
        </EmptyDescription>
      </EmptyHeader>
      <Button variant="outline" onClick={onRetry}>
        Try Again
      </Button>
    </Empty>
  );
}

// ---------------------------------------------------------------------------
// OrdersPage
// ---------------------------------------------------------------------------

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch a large page to get all orders for client-side tab filtering.
      // The API sorts by createdAt desc (most recent first).
      const response = await fetch("/api/orders?limit=50");

      if (!response.ok) {
        if (response.status === 401) {
          setError("Please sign in to view your orders.");
          return;
        }
        throw new Error("Failed to fetch orders");
      }

      const data: OrdersApiResponse = await response.json();
      setOrders(data.orders);
    } catch {
      setError("Failed to load orders. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = filterOrders(orders, activeTab);

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">My Orders</h1>

      {isLoading ? (
        <OrdersSkeleton />
      ) : error ? (
        <OrdersError onRetry={fetchOrders} />
      ) : orders.length === 0 ? (
        <OrdersEmpty tab="all" />
      ) : (
        <Tabs
          defaultValue="all"
          onValueChange={(value) => setActiveTab(value as FilterTab)}
        >
          <TabsList className="mb-6 w-full justify-start">
            <TabsTrigger value="all">
              All ({orders.length})
            </TabsTrigger>
            <TabsTrigger value="active">
              Active ({filterOrders(orders, "active").length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({filterOrders(orders, "completed").length})
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              Cancelled ({filterOrders(orders, "cancelled").length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            {filteredOrders.length === 0 ? (
              <OrdersEmpty tab="all" />
            ) : (
              <div className="flex flex-col gap-4">
                {filteredOrders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="active">
            {filterOrders(orders, "active").length === 0 ? (
              <OrdersEmpty tab="active" />
            ) : (
              <div className="flex flex-col gap-4">
                {filterOrders(orders, "active").map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed">
            {filterOrders(orders, "completed").length === 0 ? (
              <OrdersEmpty tab="completed" />
            ) : (
              <div className="flex flex-col gap-4">
                {filterOrders(orders, "completed").map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="cancelled">
            {filterOrders(orders, "cancelled").length === 0 ? (
              <OrdersEmpty tab="cancelled" />
            ) : (
              <div className="flex flex-col gap-4">
                {filterOrders(orders, "cancelled").map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

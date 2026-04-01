"use client";

import { OrderTable } from "@/components/admin/order-table";

export default function AdminOrdersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">
          View and manage all customer orders.
        </p>
      </div>

      <OrderTable />
    </div>
  );
}

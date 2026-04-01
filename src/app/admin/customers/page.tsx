"use client";

import { useCallback, useEffect, useState, useTransition } from "react";

import {
  getCustomers,
  type CustomerRow,
} from "@/app/admin/customers/actions";
import { CustomerTable } from "@/components/admin/customer-table";
import { Skeleton } from "@/components/ui/skeleton";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, startTransition] = useTransition();
  const [hasLoaded, setHasLoaded] = useState(false);

  // Initial load
  useEffect(() => {
    startTransition(async () => {
      const result = await getCustomers({});
      setCustomers(result.customers);
      setTotal(result.total);
      setHasLoaded(true);
    });
  }, []);

  // Callback for table-level filtering
  const handleRefresh = useCallback(
    async (params: { search?: string; role?: string }) => {
      return getCustomers(params);
    },
    [],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
        <p className="text-muted-foreground">
          Manage users and their account status.
        </p>
      </div>

      {!hasLoaded || isLoading ? (
        <CustomersPageSkeleton />
      ) : (
        <CustomerTable
          initialCustomers={customers}
          initialTotal={total}
          onRefresh={handleRefresh}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function CustomersPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* Filter bar skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Skeleton className="h-8 flex-1" />
        <Skeleton className="h-8 w-full sm:w-[140px]" />
      </div>

      {/* Table skeleton */}
      <div className="rounded-lg border">
        <div className="p-4 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-5 w-14" />
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

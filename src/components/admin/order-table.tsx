"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Eye, Package, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  ITEMS_PER_PAGE,
  ORDER_STATUSES,
  STATUS_LABEL,
  formatCurrency,
  getPaginationRange,
  type OrdersResponse,
  type SortColumn,
  type SortOrder,
} from "@/components/admin/order-table-types";
import {
  OrderTableSkeleton,
  SortableHeader,
  StatusBadge,
} from "@/components/admin/order-table-parts";

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function OrderTable() {
  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  const [data, setData] = React.useState<OrdersResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [page, setPage] = React.useState(1);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<SortColumn>("createdAt");
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("desc");

  // -------------------------------------------------------------------------
  // Fetch orders
  // -------------------------------------------------------------------------
  const fetchOrders = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("limit", ITEMS_PER_PAGE.toString());
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      if (searchQuery.trim()) {
        params.set("search", searchQuery.trim());
      }

      const response = await fetch(`/api/admin/orders?${params.toString()}`);

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          (body as { error?: string } | null)?.error ??
            `Failed to fetch orders (${response.status})`,
        );
      }

      const json = (await response.json()) as OrdersResponse;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch orders.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchQuery, sortBy, sortOrder]);

  React.useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------
  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  }

  function handleClearSearch() {
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  }

  function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setStatusFilter(e.target.value);
    setPage(1);
  }

  function handleSort(column: SortColumn) {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
    setPage(1);
  }

  function handlePageChange(newPage: number) {
    setPage(newPage);
  }

  // -------------------------------------------------------------------------
  // Initial loading
  // -------------------------------------------------------------------------
  if (loading && !data) {
    return <OrderTableSkeleton />;
  }

  // -------------------------------------------------------------------------
  // Error state
  // -------------------------------------------------------------------------
  if (error && !data) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Package />
          </EmptyMedia>
          <EmptyTitle>Failed to load orders</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <Button variant="outline" onClick={fetchOrders}>
          Try again
        </Button>
      </Empty>
    );
  }

  const orders = data?.orders ?? [];
  const totalPages = data?.totalPages ?? 0;
  const total = data?.total ?? 0;

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-4">
      {/* Filters bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Order # or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-64 pl-8"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
        </form>

        {/* Status filter */}
        <NativeSelect
          value={statusFilter}
          onChange={handleStatusChange}
          aria-label="Filter by status"
        >
          <NativeSelectOption value="all">All statuses</NativeSelectOption>
          {ORDER_STATUSES.map((s) => (
            <NativeSelectOption key={s} value={s}>
              {STATUS_LABEL[s]}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        {/* Count + loading indicator */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground sm:ml-auto">
          {loading && <Spinner className="size-3.5" />}
          <span>
            {total} order{total !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Table */}
      {orders.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Package />
            </EmptyMedia>
            <EmptyTitle>No orders found</EmptyTitle>
            <EmptyDescription>
              {searchQuery || statusFilter !== "all"
                ? "Try adjusting your filters or search query."
                : "Orders will appear here once customers place them."}
            </EmptyDescription>
          </EmptyHeader>
          {(searchQuery || statusFilter !== "all") && (
            <Button
              variant="outline"
              onClick={() => {
                handleClearSearch();
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </Empty>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortableHeader
                      label="Order"
                      column="orderNumber"
                      currentSort={sortBy}
                      currentOrder={sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>
                    <SortableHeader
                      label="Status"
                      column="status"
                      currentSort={sortBy}
                      currentOrder={sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead>
                    <SortableHeader
                      label="Total"
                      column="total"
                      currentSort={sortBy}
                      currentOrder={sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead>
                    <SortableHeader
                      label="Date"
                      column="createdAt"
                      currentSort={sortBy}
                      currentOrder={sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">
                          {order.user.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {order.user.email}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {order._count.items}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(order.createdAt), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        render={
                          <Link href={`/admin/orders/${order.id}`} />
                        }
                        aria-label={`View order ${order.orderNumber}`}
                      >
                        <Eye className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => handlePageChange(Math.max(1, page - 1))}
                    aria-disabled={page <= 1}
                    className={
                      page <= 1
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  />
                </PaginationItem>

                {getPaginationRange(page, totalPages).map((item, idx) =>
                  item === "ellipsis" ? (
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationLink
                        isActive={item === page}
                        onClick={() => handlePageChange(item)}
                        className="cursor-pointer"
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}

                <PaginationItem>
                  <PaginationNext
                    onClick={() =>
                      handlePageChange(Math.min(totalPages, page + 1))
                    }
                    aria-disabled={page >= totalPages}
                    className={
                      page >= totalPages
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}
    </div>
  );
}

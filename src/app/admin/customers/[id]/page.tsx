"use client";

import { use, useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Globe,
  Hash,
  Mail,
  Monitor,
  Package,
  ShieldCheck,
} from "lucide-react";

import {
  getCustomerById,
  type CustomerDetail,
} from "@/app/admin/customers/actions";
import { useSession } from "@/lib/auth-client";
import { RoleManager } from "@/components/admin/role-manager";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatCurrency(value: string): string {
  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusBadgeVariant(
  status: string,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "delivered":
    case "completed":
      return "default";
    case "processing":
    case "shipped":
      return "secondary";
    case "cancelled":
    case "refunded":
      return "destructive";
    default:
      return "outline";
  }
}

/**
 * Parse a user-agent string into a short, human-readable browser label.
 * Falls back to "Unknown" for empty / unrecognised strings.
 */
function parseUserAgent(ua: string | null): string {
  if (!ua) return "Unknown";

  // Order matters: check more specific strings first
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("OPR/") || ua.includes("Opera/")) return "Opera";
  if (ua.includes("Chrome/")) return "Chrome";
  if (ua.includes("Firefox/")) return "Firefox";
  if (ua.includes("Safari/")) return "Safari";

  return "Unknown";
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Skeleton className="size-7 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>

      {/* Profile card */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-5 w-16" />
            </div>
          </div>
          <Separator />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-28" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-12" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-24" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Role & Orders (side by side on desktop) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: session } = useSession();

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [isLoading, startTransition] = useTransition();
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isNotFound, setIsNotFound] = useState(false);

  const fetchCustomer = useCallback(() => {
    startTransition(async () => {
      const result = await getCustomerById(id);
      if (!result.customer) {
        setIsNotFound(true);
        return;
      }
      setCustomer(result.customer);
      setHasLoaded(true);
    });
  }, [id]);

  useEffect(() => {
    fetchCustomer();
  }, [fetchCustomer]);

  if (isNotFound) {
    notFound();
  }

  if (!hasLoaded || isLoading || !customer) {
    return (
      <div className="space-y-6">
        <DetailSkeleton />
      </div>
    );
  }

  const currentUserId = session?.user?.id ?? "";

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" render={<Link href="/admin/customers" />}>
          <ArrowLeft className="size-4" />
          <span className="sr-only">Back to customers</span>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {customer.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Customer details and account management
          </p>
        </div>
      </div>

      {/* Profile card */}
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar size="lg" className="size-16">
              {customer.image && (
                <AvatarImage src={customer.image} alt={customer.name} />
              )}
              <AvatarFallback className="text-lg">
                {getInitials(customer.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-lg font-semibold">
                  {customer.name}
                </p>
                <Badge
                  variant={customer.role === "admin" ? "default" : "secondary"}
                >
                  {customer.role}
                </Badge>
                {customer.banned && (
                  <Badge variant="destructive">Banned</Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="size-3.5" />
                <span className="truncate">{customer.email}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Summary stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="size-3" />
                Joined
              </p>
              <p className="text-sm font-medium">
                {formatDate(customer.createdAt)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Package className="size-3" />
                Orders
              </p>
              <p className="text-sm font-medium">{customer.orderCount}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Hash className="size-3" />
                Total Spent
              </p>
              <p className="text-sm font-medium">
                {formatCurrency(customer.totalSpent)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Role Manager + Sessions (side by side) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <RoleManager
          customer={customer}
          currentUserId={currentUserId}
          onUpdate={fetchCustomer}
        />

        {/* Active Sessions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="size-4" />
              Active Sessions
            </CardTitle>
            <CardDescription>
              {customer.sessions.length === 0
                ? "No active sessions."
                : `${customer.sessions.length} active session${customer.sessions.length !== 1 ? "s" : ""}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {customer.sessions.length > 0 ? (
              <div className="space-y-3">
                {customer.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-start gap-3 rounded-lg border p-3 text-sm"
                  >
                    <Monitor className="mt-0.5 size-4 text-muted-foreground" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="truncate font-medium">
                        {parseUserAgent(s.userAgent)}
                      </p>
                      {s.ipAddress && (
                        <p className="text-xs text-muted-foreground">
                          IP: {s.ipAddress}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Expires: {formatDateTime(s.expiresAt)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        new Date(s.expiresAt) > new Date()
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {new Date(s.expiresAt) > new Date()
                        ? "Active"
                        : "Expired"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                This user has no active sessions.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Order History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4" />
            Order History
          </CardTitle>
          <CardDescription>
            {customer.orders.length === 0
              ? "No orders yet."
              : `${customer.orders.length} order${customer.orders.length !== 1 ? "s" : ""} placed`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {customer.orders.length > 0 ? (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customer.orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(order.total)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              This customer has not placed any orders yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

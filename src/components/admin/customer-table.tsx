"use client";

import { useCallback, useState, useTransition } from "react";
import { Eye, MoreHorizontal, Search, ShieldBan, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import type { CustomerRow } from "@/app/admin/customers/actions";
import { banUser, unbanUser } from "@/app/admin/customers/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Users } from "lucide-react";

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

type RoleBadgeVariant = "default" | "secondary" | "outline";

function roleBadgeVariant(role: string): RoleBadgeVariant {
  if (role === "admin") return "default";
  return "secondary";
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface CustomerTableProps {
  initialCustomers: CustomerRow[];
  initialTotal: number;
  onRefresh: (params: {
    search?: string;
    role?: string;
  }) => Promise<{ customers: CustomerRow[]; total: number }>;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CustomerTable({
  initialCustomers,
  initialTotal,
  onRefresh,
}: CustomerTableProps) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [total, setTotal] = useState(initialTotal);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [isPending, startTransition] = useTransition();

  // Ban/unban confirmation dialog state
  const [confirmTarget, setConfirmTarget] = useState<CustomerRow | null>(null);
  const [confirmAction, setConfirmAction] = useState<"ban" | "unban">("ban");
  const [isMutating, setIsMutating] = useState(false);

  // --------------------------------------------------
  // Data refresh
  // --------------------------------------------------

  const refresh = useCallback(
    (newSearch: string, newRole: string) => {
      startTransition(async () => {
        const result = await onRefresh({
          search: newSearch || undefined,
          role: newRole || undefined,
        });
        setCustomers(result.customers);
        setTotal(result.total);
      });
    },
    [onRefresh],
  );

  function handleSearchChange(value: string) {
    setSearch(value);
    refresh(value, roleFilter);
  }

  function handleRoleChange(value: string) {
    setRoleFilter(value);
    refresh(search, value);
  }

  // --------------------------------------------------
  // Ban / Unban
  // --------------------------------------------------

  function openConfirm(customer: CustomerRow, action: "ban" | "unban") {
    setConfirmTarget(customer);
    setConfirmAction(action);
  }

  function closeConfirm() {
    setConfirmTarget(null);
  }

  async function executeAction() {
    if (!confirmTarget) return;

    setIsMutating(true);
    const result =
      confirmAction === "ban"
        ? await banUser(confirmTarget.id)
        : await unbanUser(confirmTarget.id);

    setIsMutating(false);

    if (result.success) {
      toast.success(
        confirmAction === "ban"
          ? `${confirmTarget.name} has been banned.`
          : `${confirmTarget.name} has been unbanned.`,
      );
      closeConfirm();
      refresh(search, roleFilter);
    } else {
      toast.error(result.error ?? "Something went wrong.");
    }
  }

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>

        <Select value={roleFilter} onValueChange={(v) => handleRoleChange(v ?? "all")}>
          <SelectTrigger className="w-full sm:w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="user">User</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Total Spent</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="w-[60px]">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={6} className="h-48">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Spinner />
                    <span>Loading...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-48">
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Users />
                      </EmptyMedia>
                      <EmptyTitle>No customers found</EmptyTitle>
                      <EmptyDescription>
                        {search || roleFilter !== "all"
                          ? "Try adjusting your search or filter."
                          : "Customers will appear here once they sign up."}
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                </TableCell>
              </TableRow>
            ) : (
              customers.map((customer) => (
                <TableRow key={customer.id}>
                  {/* Customer info */}
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar size="sm">
                        {customer.image && (
                          <AvatarImage
                            src={customer.image}
                            alt={customer.name}
                          />
                        )}
                        <AvatarFallback>
                          {getInitials(customer.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {customer.name}
                          {customer.banned && (
                            <Badge
                              variant="destructive"
                              className="ml-2 align-middle"
                            >
                              Banned
                            </Badge>
                          )}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {customer.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  {/* Role */}
                  <TableCell>
                    <Badge variant={roleBadgeVariant(customer.role)}>
                      {customer.role}
                    </Badge>
                  </TableCell>

                  {/* Orders */}
                  <TableCell className="text-right tabular-nums">
                    {customer.orderCount}
                  </TableCell>

                  {/* Total spent */}
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(customer.totalSpent)}
                  </TableCell>

                  {/* Joined */}
                  <TableCell className="text-muted-foreground">
                    {formatDate(customer.createdAt)}
                  </TableCell>

                  {/* Actions */}
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon-sm" />
                        }
                      >
                        <MoreHorizontal className="size-4" />
                        <span className="sr-only">Open menu</span>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() =>
                            window.open(`/admin/customers/${customer.id}`, "_self")
                          }
                        >
                          <Eye className="mr-2 size-4" />
                          View details
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {customer.banned ? (
                          <DropdownMenuItem
                            onClick={() => openConfirm(customer, "unban")}
                          >
                            <ShieldCheck className="mr-2 size-4" />
                            Unban user
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => openConfirm(customer, "ban")}
                          >
                            <ShieldBan className="mr-2 size-4" />
                            Ban user
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Count */}
      {!isPending && customers.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Showing {customers.length} of {total} customer{total !== 1 ? "s" : ""}
        </p>
      )}

      {/* Ban / Unban confirmation dialog */}
      <AlertDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeConfirm();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction === "ban" ? "Ban customer" : "Unban customer"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "ban"
                ? `Are you sure you want to ban ${confirmTarget?.name}? They will be signed out immediately and will not be able to sign in again until unbanned.`
                : `Are you sure you want to unban ${confirmTarget?.name}? They will be able to sign in again.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={confirmAction === "ban" ? "destructive" : "default"}
              onClick={executeAction}
              disabled={isMutating}
            >
              {isMutating && <Spinner className="mr-2" />}
              {confirmAction === "ban" ? "Ban" : "Unban"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

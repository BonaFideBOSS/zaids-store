"use client";

import * as React from "react";
import {
  CheckCircle2,
  Package,
  Truck,
  PackageCheck,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

const STATUS_FLOW = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
] as const;

type FlowStatus = (typeof STATUS_FLOW)[number];

interface StatusOption {
  value: FlowStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STATUS_OPTIONS: StatusOption[] = [
  { value: "confirmed", label: "Confirmed", icon: CheckCircle2 },
  { value: "processing", label: "Processing", icon: Package },
  { value: "shipped", label: "Shipped", icon: Truck },
  { value: "delivered", label: "Delivered", icon: PackageCheck },
];

interface OrderStatusUpdaterProps {
  orderId: string;
  currentStatus: string;
  hasPaymentId: boolean;
  onStatusUpdated: () => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getFlowIndex(status: string): number {
  return STATUS_FLOW.indexOf(status as FlowStatus);
}

/**
 * Returns the statuses that are valid next steps from the current status.
 * Only forward movement is allowed.
 */
function getNextStatuses(currentStatus: string): StatusOption[] {
  const currentIndex = getFlowIndex(currentStatus);
  if (currentIndex === -1) return [];

  return STATUS_OPTIONS.filter((opt) => {
    const optIndex = getFlowIndex(opt.value);
    return optIndex > currentIndex;
  });
}

// ---------------------------------------------------------------------------
// Status Update Section
// ---------------------------------------------------------------------------

function StatusUpdateForm({
  orderId,
  currentStatus,
  onStatusUpdated,
}: {
  orderId: string;
  currentStatus: string;
  onStatusUpdated: () => void;
}) {
  const nextStatuses = getNextStatuses(currentStatus);
  const [selectedStatus, setSelectedStatus] = React.useState(
    nextStatuses[0]?.value ?? "",
  );
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Reset selected when currentStatus changes
  React.useEffect(() => {
    const updated = getNextStatuses(currentStatus);
    setSelectedStatus(updated[0]?.value ?? "");
    setError(null);
    setSuccess(null);
  }, [currentStatus]);

  if (nextStatuses.length === 0) {
    return null;
  }

  async function handleUpdate() {
    if (!selectedStatus) return;

    setIsPending(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateStatus",
          status: selectedStatus,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Failed to update status.",
        );
      }

      const data = await res.json();
      setSuccess(
        `Status updated to "${(data as { status?: string }).status ?? selectedStatus}".`,
      );
      onStatusUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">Update Status</h3>
      <div className="flex items-center gap-2">
        <NativeSelect
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as typeof selectedStatus)}
          aria-label="Select new status"
        >
          {nextStatuses.map((opt) => (
            <NativeSelectOption key={opt.value} value={opt.value}>
              {opt.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        <Button
          size="sm"
          onClick={handleUpdate}
          disabled={isPending || !selectedStatus}
        >
          {isPending && <Spinner className="size-3.5" />}
          Update
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Refund Section
// ---------------------------------------------------------------------------

function RefundButton({
  orderId,
  onRefunded,
}: {
  orderId: string;
  onRefunded: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleRefund() {
    setIsPending(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "refund" }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          (data as { error?: string } | null)?.error ??
            "Failed to initiate refund.",
        );
      }

      setOpen(false);
      onRefunded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="destructive" size="sm">
            <RefreshCw className="size-4" />
            Refund Order
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Refund this order?</AlertDialogTitle>
          <AlertDialogDescription>
            This will cancel the order, restore product stock, and initiate a
            full refund through Razorpay. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleRefund}
            disabled={isPending}
          >
            {isPending && <Spinner />}
            Yes, Refund Order
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ---------------------------------------------------------------------------
// Main Export: OrderStatusUpdater
// ---------------------------------------------------------------------------

export function OrderStatusUpdater({
  orderId,
  currentStatus,
  hasPaymentId,
  onStatusUpdated,
}: OrderStatusUpdaterProps) {
  const isTerminal =
    currentStatus === "cancelled" || currentStatus === "failed";
  const isDelivered = currentStatus === "delivered";
  const canUpdateStatus = !isTerminal && !isDelivered;
  const canRefund = !isTerminal && hasPaymentId;

  if (!canUpdateStatus && !canRefund) {
    return null;
  }

  return (
    <div className="space-y-4">
      {canUpdateStatus && (
        <StatusUpdateForm
          orderId={orderId}
          currentStatus={currentStatus}
          onStatusUpdated={onStatusUpdated}
        />
      )}

      {canRefund && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Refund</h3>
          <RefundButton orderId={orderId} onRefunded={onStatusUpdated} />
        </div>
      )}
    </div>
  );
}

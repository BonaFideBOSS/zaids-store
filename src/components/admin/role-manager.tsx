"use client";

import { useState, useTransition } from "react";
import {
  CalendarDays,
  Shield,
  ShieldBan,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";

import {
  banUserWithExpiry,
  changeUserRole,
  unbanUser,
} from "@/app/admin/customers/actions";
import type { CustomerDetail } from "@/app/admin/customers/actions";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface RoleManagerProps {
  customer: CustomerDetail;
  currentUserId: string;
  onUpdate: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function RoleManager({
  customer,
  currentUserId,
  onUpdate,
}: RoleManagerProps) {
  const isSelf = customer.id === currentUserId;

  // Role change state
  const [selectedRole, setSelectedRole] = useState(customer.role);
  const [isRoleChanging, startRoleTransition] = useTransition();
  const [showRoleConfirm, setShowRoleConfirm] = useState(false);

  // Ban state
  const [showBanDialog, setShowBanDialog] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [banExpiry, setBanExpiry] = useState("");
  const [isBanning, startBanTransition] = useTransition();

  // Unban state
  const [showUnbanConfirm, setShowUnbanConfirm] = useState(false);
  const [isUnbanning, startUnbanTransition] = useTransition();

  // --------------------------------------------------
  // Role change
  // --------------------------------------------------

  function handleRoleSelect(value: string | null) {
    if (!value) return;
    setSelectedRole(value);
  }

  function handleRoleChangeClick() {
    if (selectedRole === customer.role) return;
    setShowRoleConfirm(true);
  }

  function executeRoleChange() {
    startRoleTransition(async () => {
      const result = await changeUserRole(customer.id, selectedRole);
      if (result.success) {
        toast.success(
          `Role changed to "${selectedRole}" for ${customer.name}.`,
        );
        setShowRoleConfirm(false);
        onUpdate();
      } else {
        toast.error(result.error ?? "Failed to change role.");
        setSelectedRole(customer.role);
        setShowRoleConfirm(false);
      }
    });
  }

  // --------------------------------------------------
  // Ban
  // --------------------------------------------------

  function openBanDialog() {
    setBanReason("");
    setBanExpiry("");
    setShowBanDialog(true);
  }

  function executeBan() {
    startBanTransition(async () => {
      const expiresAt = banExpiry ? new Date(banExpiry) : undefined;
      const result = await banUserWithExpiry(
        customer.id,
        banReason || undefined,
        expiresAt,
      );
      if (result.success) {
        toast.success(`${customer.name} has been banned.`);
        setShowBanDialog(false);
        onUpdate();
      } else {
        toast.error(result.error ?? "Failed to ban user.");
      }
    });
  }

  // --------------------------------------------------
  // Unban
  // --------------------------------------------------

  function executeUnban() {
    startUnbanTransition(async () => {
      const result = await unbanUser(customer.id);
      if (result.success) {
        toast.success(`${customer.name} has been unbanned.`);
        setShowUnbanConfirm(false);
        onUpdate();
      } else {
        toast.error(result.error ?? "Failed to unban user.");
      }
    });
  }

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="size-4" />
            Role & Access Management
          </CardTitle>
          <CardDescription>
            Change user role and manage account access.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Role Change Section */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">User Role</Label>
            <div className="flex items-center gap-3">
              <Select
                value={selectedRole}
                onValueChange={handleRoleSelect}
                disabled={isSelf}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">
                    <Shield className="mr-1.5 inline size-3.5 text-muted-foreground" />
                    User
                  </SelectItem>
                  <SelectItem value="admin">
                    <ShieldCheck className="mr-1.5 inline size-3.5 text-muted-foreground" />
                    Admin
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button
                size="sm"
                disabled={
                  isSelf ||
                  selectedRole === customer.role ||
                  isRoleChanging
                }
                onClick={handleRoleChangeClick}
              >
                {isRoleChanging && <Spinner className="mr-1.5" />}
                Apply
              </Button>
            </div>
            {isSelf && (
              <p className="text-xs text-muted-foreground">
                You cannot change your own role.
              </p>
            )}
          </div>

          <Separator />

          {/* Ban / Unban Section */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Account Status</Label>
            {customer.banned ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="destructive">Banned</Badge>
                  {customer.banReason && (
                    <span className="text-xs text-muted-foreground">
                      Reason: {customer.banReason}
                    </span>
                  )}
                </div>
                {customer.banExpires && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    <span>
                      Ban expires:{" "}
                      {new Date(customer.banExpires).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </span>
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowUnbanConfirm(true)}
                  disabled={isUnbanning}
                >
                  {isUnbanning && <Spinner className="mr-1.5" />}
                  <ShieldCheck className="mr-1.5 size-4" />
                  Unban User
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Active</Badge>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={openBanDialog}
                  disabled={isSelf}
                >
                  <ShieldBan className="mr-1.5 size-4" />
                  Ban User
                </Button>
                {isSelf && (
                  <p className="text-xs text-muted-foreground">
                    You cannot ban yourself.
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Role Change Confirmation Dialog */}
      <AlertDialog
        open={showRoleConfirm}
        onOpenChange={(open) => {
          if (!open) {
            setShowRoleConfirm(false);
            setSelectedRole(customer.role);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change user role</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to change {customer.name}&apos;s role from{" "}
              <strong>{customer.role}</strong> to{" "}
              <strong>{selectedRole}</strong>?
              {selectedRole === "admin" &&
                " This will grant full administrative access to the store."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRoleChanging}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeRoleChange}
              disabled={isRoleChanging}
            >
              {isRoleChanging && <Spinner className="mr-2" />}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Ban Dialog */}
      <AlertDialog
        open={showBanDialog}
        onOpenChange={(open) => {
          if (!open) setShowBanDialog(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ban {customer.name}</AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately sign the user out and prevent them from
              accessing their account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="ban-reason">Reason (optional)</Label>
              <Textarea
                id="ban-reason"
                placeholder="Enter reason for banning..."
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ban-expiry">
                Ban expiry (optional)
              </Label>
              <Input
                id="ban-expiry"
                type="datetime-local"
                value={banExpiry}
                onChange={(e) => setBanExpiry(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for a permanent ban.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBanning}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={executeBan}
              disabled={isBanning}
            >
              {isBanning && <Spinner className="mr-2" />}
              Ban User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Unban Confirmation Dialog */}
      <AlertDialog
        open={showUnbanConfirm}
        onOpenChange={(open) => {
          if (!open) setShowUnbanConfirm(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unban {customer.name}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to unban {customer.name}? They will be able
              to sign in again immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUnbanning}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeUnban}
              disabled={isUnbanning}
            >
              {isUnbanning && <Spinner className="mr-2" />}
              Unban
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

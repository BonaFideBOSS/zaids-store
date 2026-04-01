"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BrandForm, type Brand } from "@/components/admin/brand-form";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function fetchBrands(): Promise<Brand[]> {
  const res = await fetch("/api/brands?all=true");
  if (!res.ok) throw new Error("Failed to fetch brands.");
  const json = (await res.json()) as { data: Brand[] };
  return json.data;
}

async function deleteBrand(id: string): Promise<void> {
  const res = await fetch(`/api/brands/${id}`, { method: "DELETE" });
  const json = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(json.error ?? "Failed to delete brand.");
  }
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function BrandsPage() {
  // Data state
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ------------------------------------------------------------------
  // Fetch brands
  // ------------------------------------------------------------------

  const loadBrands = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchBrands();
      setBrands(data);
    } catch {
      toast.error("Could not load brands.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBrands();
  }, [loadBrands]);

  // ------------------------------------------------------------------
  // Handlers
  // ------------------------------------------------------------------

  function handleNew() {
    setEditingBrand(null);
    setFormOpen(true);
  }

  function handleEdit(brand: Brand) {
    setEditingBrand(brand);
    setFormOpen(true);
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBrand(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      loadBrands();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete brand.",
      );
    } finally {
      setDeleting(false);
    }
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Brands</h1>
          <p className="text-sm text-muted-foreground">
            Manage the brands available in your store.
          </p>
        </div>
        <Button onClick={handleNew}>
          <Plus className="mr-1.5 size-4" />
          New Brand
        </Button>
      </div>

      {/* Table / skeleton / empty */}
      {loading ? (
        <BrandsTableSkeleton />
      ) : brands.length === 0 ? (
        <Empty className="min-h-[320px] border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Tag />
            </EmptyMedia>
            <EmptyTitle>No brands yet</EmptyTitle>
            <EmptyDescription>
              Create your first brand to start organising products.
            </EmptyDescription>
          </EmptyHeader>
          <Button onClick={handleNew}>
            <Plus className="mr-1.5 size-4" />
            New Brand
          </Button>
        </Empty>
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">Logo</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brands.map((brand) => (
                <TableRow key={brand.id}>
                  {/* Logo thumbnail */}
                  <TableCell>
                    {brand.logoUrl ? (
                      <div className="relative size-8 overflow-hidden rounded-md border bg-muted">
                        <Image
                          src={brand.logoUrl}
                          alt={brand.name}
                          fill
                          sizes="32px"
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div className="flex size-8 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                        <Tag className="size-4" />
                      </div>
                    )}
                  </TableCell>

                  {/* Name */}
                  <TableCell className="font-medium">{brand.name}</TableCell>

                  {/* Slug */}
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {brand.slug}
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <Badge variant={brand.isActive ? "secondary" : "outline"}>
                      {brand.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${brand.name}`}
                        onClick={() => handleEdit(brand)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${brand.name}`}
                        onClick={() => setDeleteTarget(brand)}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / Edit dialog */}
      <BrandForm
        open={formOpen}
        onOpenChange={setFormOpen}
        brand={editingBrand}
        onSaved={loadBrands}
      />

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete brand?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting && <Spinner className="mr-1.5" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function BrandsTableSkeleton() {
  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Logo</TableHead>
            <TableHead>Name</TableHead>
            <TableHead className="hidden sm:table-cell">Slug</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-24 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }).map((_, i) => (
            <TableRow key={i}>
              <TableCell>
                <Skeleton className="size-8 rounded-md" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-28" />
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-14 rounded-full" />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Skeleton className="size-7 rounded-lg" />
                  <Skeleton className="size-7 rounded-lg" />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

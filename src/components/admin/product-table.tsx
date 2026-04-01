"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Pencil,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ProductImage {
  id: string;
  url: string;
  altText: string | null;
  displayOrder: number;
}

export interface ProductCategory {
  name: string;
  slug: string;
}

export interface ProductBrand {
  name: string;
  slug: string;
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  price: string;
  compareAtPrice: string | null;
  sku: string;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  categoryId: string;
  brandId: string | null;
  createdAt: string;
  updatedAt: string;
  images: ProductImage[];
  category: ProductCategory;
  brand: ProductBrand | null;
}

type SortField = "name" | "price";
type SortDirection = "asc" | "desc";

interface SortState {
  field: SortField;
  direction: SortDirection;
}

interface ProductTableProps {
  products: ProductRow[];
  isLoading: boolean;
  onDelete: (productId: string) => Promise<void>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(value: string): string {
  const num = parseFloat(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}

function sortProducts(
  products: ProductRow[],
  sort: SortState | null,
): ProductRow[] {
  if (!sort) return products;

  return [...products].sort((a, b) => {
    let comparison = 0;

    if (sort.field === "name") {
      comparison = a.name.localeCompare(b.name);
    } else if (sort.field === "price") {
      comparison = parseFloat(a.price) - parseFloat(b.price);
    }

    return sort.direction === "desc" ? -comparison : comparison;
  });
}

// ---------------------------------------------------------------------------
// Subcomponents
// ---------------------------------------------------------------------------

function SortButton({
  field,
  currentSort,
  onSort,
  children,
}: {
  field: SortField;
  currentSort: SortState | null;
  onSort: (field: SortField) => void;
  children: React.ReactNode;
}) {
  const isActive = currentSort?.field === field;

  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 hover:text-foreground"
      onClick={() => onSort(field)}
    >
      {children}
      {isActive && currentSort.direction === "asc" ? (
        <ArrowUp className="size-3.5" />
      ) : isActive && currentSort.direction === "desc" ? (
        <ArrowDown className="size-3.5" />
      ) : (
        <ArrowUpDown className="size-3.5 opacity-50" />
      )}
    </button>
  );
}

function ProductThumbnail({ product }: { product: ProductRow }) {
  const image = product.images[0];

  if (!image) {
    return (
      <div className="flex size-10 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
        N/A
      </div>
    );
  }

  return (
    <Image
      src={image.url}
      alt={image.altText ?? product.name}
      width={40}
      height={40}
      className="size-10 rounded-md object-cover"
    />
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge variant={isActive ? "default" : "secondary"}>
      {isActive ? "Active" : "Draft"}
    </Badge>
  );
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

export function ProductTableSkeleton() {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[52px]" />
              <TableHead>Name</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton className="size-10 rounded-md" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-32" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-10" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-20" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-8 w-20" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Delete confirmation dialog
// ---------------------------------------------------------------------------

function DeleteDialog({
  product,
  open,
  onOpenChange,
  onConfirm,
  isDeleting,
}: {
  product: ProductRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
}) {
  if (!product) return null;

  // Check the product for order items by calling the delete API, which
  // returns softDeleted: true if there are orders. We warn preemptively
  // by looking at the product name — the actual order check is done
  // server-side on the DELETE call. We can hint the user about the
  // consequence in the dialog.
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <TriangleAlert className="size-5" />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete Product</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete &ldquo;{product.name}&rdquo;? If
            this product has existing orders, it will be deactivated instead of
            permanently deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ---------------------------------------------------------------------------
// Main table component
// ---------------------------------------------------------------------------

export function ProductTable({
  products,
  isLoading,
  onDelete,
}: ProductTableProps) {
  const [sort, setSort] = useState<SortState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleSort = useCallback((field: SortField) => {
    setSort((prev) => {
      if (prev?.field === field) {
        if (prev.direction === "asc") {
          return { field, direction: "desc" };
        }
        // Reset sort on third click
        return null;
      }
      return { field, direction: "asc" };
    });
  }, []);

  const handleDeleteClick = useCallback((product: ProductRow) => {
    setDeleteTarget(product);
    setDeleteDialogOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete product. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, onDelete]);

  if (isLoading) {
    return <ProductTableSkeleton />;
  }

  const sorted = sortProducts(products, sort);

  if (sorted.length === 0) {
    return (
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[52px]" />
              <TableHead>Name</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell colSpan={8} className="h-24 text-center">
                <p className="text-muted-foreground">No products found.</p>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[52px]" />
              <TableHead>
                <SortButton
                  field="name"
                  currentSort={sort}
                  onSort={handleSort}
                >
                  Name
                </SortButton>
              </TableHead>
              <TableHead>
                <SortButton
                  field="price"
                  currentSort={sort}
                  onSort={handleSort}
                >
                  Price
                </SortButton>
              </TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((product) => (
              <TableRow key={product.id}>
                <TableCell>
                  <ProductThumbnail product={product} />
                </TableCell>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell>{formatPrice(product.price)}</TableCell>
                <TableCell>
                  <span
                    className={
                      product.stock === 0
                        ? "font-medium text-destructive"
                        : product.stock <= 5
                          ? "font-medium text-yellow-600 dark:text-yellow-500"
                          : ""
                    }
                  >
                    {product.stock}
                  </span>
                </TableCell>
                <TableCell>{product.category.name}</TableCell>
                <TableCell>
                  {product.brand?.name ?? (
                    <span className="text-muted-foreground">&mdash;</span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge isActive={product.isActive} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" render={<Link href={`/admin/products/${product.id}/edit`} />}>
                      <Pencil className="size-3.5" />
                      <span className="sr-only">Edit {product.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleDeleteClick(product)}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                      <span className="sr-only">Delete {product.name}</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <DeleteDialog
        product={deleteTarget}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </>
  );
}

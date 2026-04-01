"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Package, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ProductTable,
  ProductTableSkeleton,
  type ProductRow,
} from "@/components/admin/product-table";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProductsApiResponse {
  products: ProductRow[];
  total: number;
  page: number;
  limit: number;
}

// ---------------------------------------------------------------------------
// Custom hook: debounced value
// ---------------------------------------------------------------------------

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const abortControllerRef = useRef<AbortController | null>(null);

  // -------------------------------------------------------------------------
  // Fetch products
  // -------------------------------------------------------------------------

  const fetchProducts = useCallback(async (search: string) => {
    // Abort any in-flight request
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);

    try {
      const url = new URL("/api/products", window.location.origin);
      url.searchParams.set("all", "true");
      url.searchParams.set("limit", "100");

      if (search.trim()) {
        url.searchParams.set("search", search.trim());
      }

      const response = await fetch(url.toString(), {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data: ProductsApiResponse = await response.json();
      setProducts(data.products);
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return; // Request was aborted — a newer one is in flight
      }
      toast.error("Failed to load products. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts(debouncedSearch);
  }, [debouncedSearch, fetchProducts]);

  // Cleanup abort controller on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // -------------------------------------------------------------------------
  // Delete handler
  // -------------------------------------------------------------------------

  const handleDelete = useCallback(
    async (productId: string) => {
      const response = await fetch(`/api/products/${productId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const message =
          (data as { error?: string } | null)?.error ??
          "Failed to delete product.";
        throw new Error(message);
      }

      const result: { message: string; softDeleted: boolean } =
        await response.json();

      if (result.softDeleted) {
        toast.warning(result.message);
      } else {
        toast.success(result.message);
      }

      // Re-fetch products to reflect changes
      await fetchProducts(debouncedSearch);
    },
    [fetchProducts, debouncedSearch],
  );

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Package className="size-6" />
            Products
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your product catalog
          </p>
        </div>
        <Button size="lg" render={<Link href="/admin/products/new" />}>
          <Plus className="size-4" data-icon="inline-start" />
          New Product
        </Button>
      </div>

      {/* Search bar */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search products by name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Product table */}
      {isLoading && products.length === 0 ? (
        <ProductTableSkeleton />
      ) : (
        <ProductTable
          products={products}
          isLoading={false}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

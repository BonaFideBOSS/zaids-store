import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { ProductGrid } from "@/components/store/product-grid";
import { FilterSidebar } from "@/components/store/filter-sidebar";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

// ---------------------------------------------------------------------------
// Query-string schema
// ---------------------------------------------------------------------------

const searchParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  category: z.string().optional(),
  brand: z.string().optional(),
  search: z.string().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
});

type ParsedSearchParams = z.infer<typeof searchParamsSchema>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PRODUCTS_PER_PAGE = 12;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildWhere(params: ParsedSearchParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };

  // Multi-select categories: "category=electronics,clothing"
  if (params.category) {
    const slugs = params.category.split(",").map((s) => s.trim()).filter(Boolean);
    if (slugs.length === 1) {
      where.category = { slug: slugs[0] };
    } else if (slugs.length > 1) {
      where.category = { slug: { in: slugs } };
    }
  }

  // Multi-select brands: "brand=nike,adidas"
  if (params.brand) {
    const slugs = params.brand.split(",").map((s) => s.trim()).filter(Boolean);
    if (slugs.length === 1) {
      where.brand = { slug: slugs[0] };
    } else if (slugs.length > 1) {
      where.brand = { slug: { in: slugs } };
    }
  }

  // Text search — case-insensitive match on name or description
  if (params.search) {
    const term = params.search.trim();
    if (term) {
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
      ];
    }
  }

  // Price range filter
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    const priceFilter: Prisma.DecimalFilter<"Product"> = {};
    if (params.minPrice !== undefined) {
      priceFilter.gte = params.minPrice;
    }
    if (params.maxPrice !== undefined) {
      priceFilter.lte = params.maxPrice;
    }
    where.price = priceFilter;
  }

  return where;
}

/** Build a URL string preserving the current filters while changing the page. */
function buildPageUrl(
  params: ParsedSearchParams,
  page: number,
): string {
  const url = new URLSearchParams();

  if (params.category) url.set("category", params.category);
  if (params.brand) url.set("brand", params.brand);
  if (params.search) url.set("search", params.search);
  if (params.minPrice !== undefined) url.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) url.set("maxPrice", String(params.maxPrice));
  if (page > 1) url.set("page", String(page));

  const qs = url.toString();
  return qs ? `/products?${qs}` : "/products";
}

/**
 * Generate the page numbers to display in pagination.
 * Shows first, last, and a window around the current page with ellipses.
 */
function getPageNumbers(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (currentPage > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

// ---------------------------------------------------------------------------
// Data fetching — categories and brands for sidebar
// ---------------------------------------------------------------------------

async function getFilterOptions() {
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  return { categories, brands };
}

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const raw = await searchParams;
  const parsed = searchParamsSchema.safeParse(raw);
  const params = parsed.success ? parsed.data : { page: 1 } as ParsedSearchParams;

  const parts: string[] = ["Products"];
  if (params.category) parts.push(params.category);
  if (params.brand) parts.push(params.brand);
  if (params.search) parts.push(`"${params.search}"`);

  const title = parts.join(" - ");

  return {
    title: `${title} | Zaid's Store`,
    description: "Browse our full collection of products. Filter by category, brand, and price to find exactly what you need.",
  };
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = searchParamsSchema.safeParse(raw);
  const params = parsed.success ? parsed.data : { page: 1 } as ParsedSearchParams;

  const where = buildWhere(params);

  // Fetch total count, products, and filter options in parallel
  const [total, products, filterOptions] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * PRODUCTS_PER_PAGE,
      take: PRODUCTS_PER_PAGE,
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
          take: 1,
        },
        category: {
          select: { name: true, slug: true },
        },
      },
    }),
    getFilterOptions(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE));
  const currentPage = Math.min(params.page, totalPages);

  // Serialize Decimal fields to strings for the ProductCard component
  const serializedProducts = products.map((product) => ({
    ...product,
    price: product.price.toString(),
    compareAtPrice: product.compareAtPrice?.toString() ?? null,
  }));

  // Build active filter labels
  const activeFilters: { label: string; href: string }[] = [];
  if (params.category) {
    const categorySlugs = params.category.split(",").filter(Boolean);
    categorySlugs.forEach((slug) => {
      const match = filterOptions.categories.find((c) => c.slug === slug);
      activeFilters.push({
        label: `Category: ${match?.name ?? slug}`,
        href: buildPageUrl(
          {
            ...params,
            category: categorySlugs.filter((s) => s !== slug).join(",") || undefined,
          },
          1,
        ),
      });
    });
  }
  if (params.brand) {
    const brandSlugs = params.brand.split(",").filter(Boolean);
    brandSlugs.forEach((slug) => {
      const match = filterOptions.brands.find((b) => b.slug === slug);
      activeFilters.push({
        label: `Brand: ${match?.name ?? slug}`,
        href: buildPageUrl(
          {
            ...params,
            brand: brandSlugs.filter((s) => s !== slug).join(",") || undefined,
          },
          1,
        ),
      });
    });
  }
  if (params.search) {
    activeFilters.push({
      label: `Search: "${params.search}"`,
      href: buildPageUrl({ ...params, search: undefined }, 1),
    });
  }
  if (params.minPrice !== undefined) {
    activeFilters.push({
      label: `Min: ${params.minPrice}`,
      href: buildPageUrl({ ...params, minPrice: undefined }, 1),
    });
  }
  if (params.maxPrice !== undefined) {
    activeFilters.push({
      label: `Max: ${params.maxPrice}`,
      href: buildPageUrl({ ...params, maxPrice: undefined }, 1),
    });
  }

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        <p className="mt-2 text-muted-foreground">
          {total === 0
            ? "No products found"
            : total === 1
              ? "1 product"
              : `${total} products`}
        </p>
      </div>

      {/* Active Filters */}
      {activeFilters.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {activeFilters.map((filter) => (
            <Link
              key={filter.label}
              href={filter.href}
              className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-3 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted"
            >
              {filter.label}
              <span aria-hidden="true">&times;</span>
              <span className="sr-only">Remove filter: {filter.label}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Two-column layout: sidebar + product grid */}
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar */}
        <div className="w-full shrink-0 lg:w-64">
          <FilterSidebar
            categories={filterOptions.categories}
            brands={filterOptions.brands}
          />
        </div>

        {/* Main content */}
        <div className="flex-1">
          {/* Product Grid */}
          <ProductGrid products={serializedProducts} />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10">
              <Pagination>
                <PaginationContent>
                  {/* Previous */}
                  <PaginationItem>
                    {currentPage > 1 ? (
                      <PaginationPrevious
                        href={buildPageUrl(params, currentPage - 1)}
                      />
                    ) : (
                      <PaginationPrevious
                        aria-disabled="true"
                        className="pointer-events-none opacity-50"
                      />
                    )}
                  </PaginationItem>

                  {/* Page Numbers */}
                  {pageNumbers.map((pageNum, index) =>
                    pageNum === "ellipsis" ? (
                      <PaginationItem key={`ellipsis-${index}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          href={buildPageUrl(params, pageNum)}
                          isActive={pageNum === currentPage}
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}

                  {/* Next */}
                  <PaginationItem>
                    {currentPage < totalPages ? (
                      <PaginationNext
                        href={buildPageUrl(params, currentPage + 1)}
                      />
                    ) : (
                      <PaginationNext
                        aria-disabled="true"
                        className="pointer-events-none opacity-50"
                      />
                    )}
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils/slug";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(12),
  category: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  search: z.string().optional(),
  sort: z
    .enum(["price_asc", "price_desc", "name_asc", "name_desc", "newest"])
    .optional()
    .default("newest"),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  all: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

const createProductSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().min(1, "Description is required"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  compareAtPrice: z.coerce.number().positive().optional().nullable(),
  sku: z.string().min(1, "SKU is required").max(100),
  stock: z.coerce.number().int().nonnegative().optional().default(0),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  categoryId: z.string().min(1, "Category ID is required"),
  brandId: z.string().optional().nullable(),
  images: z.array(z.string().url("Each image must be a valid URL")).optional().default([]),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert Prisma Decimal fields to number strings for JSON serialization. */
function serializeProduct(product: Record<string, unknown>): Record<string, unknown> {
  const result = { ...product };

  if (result.price instanceof Prisma.Decimal) {
    result.price = result.price.toString();
  }
  if (result.compareAtPrice instanceof Prisma.Decimal) {
    result.compareAtPrice = result.compareAtPrice.toString();
  }

  return result;
}

function buildOrderBy(
  sort: string,
): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case "price_asc":
      return { price: "asc" };
    case "price_desc":
      return { price: "desc" };
    case "name_asc":
      return { name: "asc" };
    case "name_desc":
      return { name: "desc" };
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}

async function requireAdmin(): Promise<
  | { authorized: true; userId: string }
  | { authorized: false; response: NextResponse }
> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (session.user.role !== "admin") {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 },
      ),
    };
  }

  return { authorized: true, userId: session.user.id };
}

// ---------------------------------------------------------------------------
// GET /api/products — public product listing with filters, search, pagination
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listQuerySchema.safeParse(params);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const {
      page,
      limit,
      category,
      brand,
      minPrice,
      maxPrice,
      search,
      sort,
      featured,
      all,
    } = parsed.data;

    // Build the Prisma where clause
    const where: Prisma.ProductWhereInput = {};

    // By default only show active products. Admin can pass ?all=true to see all.
    if (!all) {
      where.isActive = true;
    }

    if (category) {
      where.category = { slug: category };
    }

    if (brand) {
      where.brand = { slug: brand };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = new Prisma.Decimal(minPrice);
      }
      if (maxPrice !== undefined) {
        where.price.lte = new Prisma.Decimal(maxPrice);
      }
    }

    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }

    if (featured !== undefined) {
      where.isFeatured = featured;
    }

    // Execute count and data fetch in parallel
    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: buildOrderBy(sort),
        skip: (page - 1) * limit,
        take: limit,
        include: {
          images: {
            orderBy: { displayOrder: "asc" },
            take: 1,
          },
          category: {
            select: { name: true, slug: true },
          },
          brand: {
            select: { name: true, slug: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      products: products.map(serializeProduct),
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("[GET /api/products] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch products." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/products — admin-only: create a new product with images
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  try {
    const adminCheck = await requireAdmin();
    if (!adminCheck.authorized) {
      return adminCheck.response;
    }

    const body: unknown = await request.json();
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const {
      name,
      description,
      price,
      compareAtPrice,
      sku,
      stock,
      isFeatured,
      isActive,
      categoryId,
      brandId,
      images,
    } = parsed.data;

    const slug = generateSlug(name);

    // Check for slug or SKU conflicts
    const existing = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { sku }],
      },
      select: { slug: true, sku: true },
    });

    if (existing) {
      const conflicts: string[] = [];
      if (existing.slug === slug) conflicts.push("slug");
      if (existing.sku === sku) conflicts.push("sku");
      return NextResponse.json(
        {
          error: `A product with the same ${conflicts.join(" and ")} already exists.`,
        },
        { status: 409 },
      );
    }

    // Verify that the category exists
    const categoryExists = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!categoryExists) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 400 },
      );
    }

    // Verify that the brand exists (if provided)
    if (brandId) {
      const brandExists = await prisma.brand.findUnique({
        where: { id: brandId },
        select: { id: true },
      });
      if (!brandExists) {
        return NextResponse.json(
          { error: "Brand not found." },
          { status: 400 },
        );
      }
    }

    // Create product + images in a single transaction
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name,
          slug,
          description,
          price: new Prisma.Decimal(price),
          compareAtPrice:
            compareAtPrice != null
              ? new Prisma.Decimal(compareAtPrice)
              : null,
          sku,
          stock,
          isFeatured,
          isActive,
          categoryId,
          brandId: brandId ?? null,
        },
      });

      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((url, index) => ({
            url,
            altText: `${name} image ${index + 1}`,
            displayOrder: index,
            productId: created.id,
          })),
        });
      }

      // Re-fetch with relations for the response
      return tx.product.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          images: { orderBy: { displayOrder: "asc" } },
          category: { select: { name: true, slug: true } },
          brand: { select: { name: true, slug: true } },
        },
      });
    });

    return NextResponse.json(serializeProduct(product), { status: 201 });
  } catch (error) {
    console.error("[POST /api/products] Error:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A product with that slug or SKU already exists." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 },
    );
  }
}

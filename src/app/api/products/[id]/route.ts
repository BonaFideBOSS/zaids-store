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

const updateProductSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().min(1).optional(),
  price: z.coerce.number().positive("Price must be greater than 0").optional(),
  compareAtPrice: z.coerce.number().positive().optional().nullable(),
  sku: z.string().min(1).max(100).optional(),
  stock: z.coerce.number().int().nonnegative().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().min(1).optional(),
  brandId: z.string().optional().nullable(),
  images: z.array(z.string().url("Each image must be a valid URL")).optional(),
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
// GET /api/products/:id — public: fetch a single product with all relations
// ---------------------------------------------------------------------------

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        category: { select: { name: true, slug: true } },
        brand: { select: { name: true, slug: true } },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(serializeProduct(product));
  } catch (error) {
    console.error("[GET /api/products/:id] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch product." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// PUT /api/products/:id — admin-only: update product fields and images
// ---------------------------------------------------------------------------

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const adminCheck = await requireAdmin();
    if (!adminCheck.authorized) {
      return adminCheck.response;
    }

    const { id } = await params;

    // Verify the product exists
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, name: true, slug: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    const body: unknown = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { images, ...fields } = parsed.data;

    // Build the update data object, only including provided fields
    const updateData: Prisma.ProductUpdateInput = {};

    if (fields.name !== undefined) {
      updateData.name = fields.name;
      updateData.slug = generateSlug(fields.name);
    }
    if (fields.description !== undefined) {
      updateData.description = fields.description;
    }
    if (fields.price !== undefined) {
      updateData.price = new Prisma.Decimal(fields.price);
    }
    if (fields.compareAtPrice !== undefined) {
      updateData.compareAtPrice =
        fields.compareAtPrice != null
          ? new Prisma.Decimal(fields.compareAtPrice)
          : null;
    }
    if (fields.sku !== undefined) {
      updateData.sku = fields.sku;
    }
    if (fields.stock !== undefined) {
      updateData.stock = fields.stock;
    }
    if (fields.isFeatured !== undefined) {
      updateData.isFeatured = fields.isFeatured;
    }
    if (fields.isActive !== undefined) {
      updateData.isActive = fields.isActive;
    }
    if (fields.categoryId !== undefined) {
      // Verify category exists
      const categoryExists = await prisma.category.findUnique({
        where: { id: fields.categoryId },
        select: { id: true },
      });
      if (!categoryExists) {
        return NextResponse.json(
          { error: "Category not found." },
          { status: 400 },
        );
      }
      updateData.category = { connect: { id: fields.categoryId } };
    }
    if (fields.brandId !== undefined) {
      if (fields.brandId === null) {
        updateData.brand = { disconnect: true };
      } else {
        const brandExists = await prisma.brand.findUnique({
          where: { id: fields.brandId },
          select: { id: true },
        });
        if (!brandExists) {
          return NextResponse.json(
            { error: "Brand not found." },
            { status: 400 },
          );
        }
        updateData.brand = { connect: { id: fields.brandId } };
      }
    }

    // Check for slug/SKU uniqueness conflicts (only if those fields are changing)
    if (updateData.slug || fields.sku) {
      const conflictConditions: Prisma.ProductWhereInput[] = [];
      if (updateData.slug) {
        conflictConditions.push({ slug: updateData.slug as string });
      }
      if (fields.sku) {
        conflictConditions.push({ sku: fields.sku });
      }

      const conflict = await prisma.product.findFirst({
        where: {
          OR: conflictConditions,
          NOT: { id },
        },
        select: { slug: true, sku: true },
      });

      if (conflict) {
        const conflicts: string[] = [];
        if (updateData.slug && conflict.slug === updateData.slug) {
          conflicts.push("slug");
        }
        if (fields.sku && conflict.sku === fields.sku) {
          conflicts.push("sku");
        }
        return NextResponse.json(
          {
            error: `A product with the same ${conflicts.join(" and ")} already exists.`,
          },
          { status: 409 },
        );
      }
    }

    // Update product (and replace images if provided) in a single transaction
    const product = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: updateData,
      });

      // If images array is provided, replace all existing images
      if (images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });

        if (images.length > 0) {
          const productName = fields.name ?? existing.name;
          await tx.productImage.createMany({
            data: images.map((url, index) => ({
              url,
              altText: `${productName} image ${index + 1}`,
              displayOrder: index,
              productId: id,
            })),
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id },
        include: {
          images: { orderBy: { displayOrder: "asc" } },
          category: { select: { name: true, slug: true } },
          brand: { select: { name: true, slug: true } },
        },
      });
    });

    return NextResponse.json(serializeProduct(product));
  } catch (error) {
    console.error("[PUT /api/products/:id] Error:", error);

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
      { error: "Failed to update product." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// PATCH /api/products/:id — alias for PUT (partial update semantics)
// ---------------------------------------------------------------------------

export { PUT as PATCH };

// ---------------------------------------------------------------------------
// DELETE /api/products/:id — admin-only: soft or hard delete
// ---------------------------------------------------------------------------

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const adminCheck = await requireAdmin();
    if (!adminCheck.authorized) {
      return adminCheck.response;
    }

    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        _count: { select: { orderItems: true } },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    // If product has associated order items, soft-delete (deactivate) instead
    if (product._count.orderItems > 0) {
      await prisma.product.update({
        where: { id },
        data: { isActive: false },
      });

      return NextResponse.json({
        message: `Product "${product.name}" has been deactivated because it has associated orders. It will no longer appear in public listings.`,
        softDeleted: true,
      });
    }

    // No order items — safe to hard delete (images cascade via onDelete)
    await prisma.product.delete({ where: { id } });

    return NextResponse.json({
      message: `Product "${product.name}" has been permanently deleted.`,
      softDeleted: false,
    });
  } catch (error) {
    console.error("[DELETE /api/products/:id] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 },
    );
  }
}

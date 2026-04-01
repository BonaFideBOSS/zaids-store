import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils/slug";

// ---------------------------------------------------------------------------
// Zod schema for partial updates
// ---------------------------------------------------------------------------

const updateCategorySchema = z.object({
  name: z.string().min(1, "Name cannot be empty").trim().optional(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().url("Invalid image URL").optional().nullable(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

// ---------------------------------------------------------------------------
// Route params type
// ---------------------------------------------------------------------------

type RouteParams = { params: Promise<{ id: string }> };

// ---------------------------------------------------------------------------
// GET /api/categories/[id] — Public single category
// ---------------------------------------------------------------------------

export async function GET(
  _request: NextRequest,
  { params }: RouteParams,
) {
  try {
    const { id } = await params;

    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("[categories/[id]/GET] Failed to fetch category:", error);
    return NextResponse.json(
      { error: "Failed to fetch category" },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// PUT /api/categories/[id] — Admin-only update
// ---------------------------------------------------------------------------

export async function PUT(
  request: NextRequest,
  { params }: RouteParams,
) {
  try {
    // -----------------------------------------------------------------------
    // 1. Authenticate + authorise
    // -----------------------------------------------------------------------
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 },
      );
    }

    const { id } = await params;

    // -----------------------------------------------------------------------
    // 2. Check category exists
    // -----------------------------------------------------------------------
    const existing = await prisma.category.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 },
      );
    }

    // -----------------------------------------------------------------------
    // 3. Parse & validate body
    // -----------------------------------------------------------------------
    const body: unknown = await request.json();
    const parsed = updateCategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const data = parsed.data;

    // -----------------------------------------------------------------------
    // 4. Regenerate slug if name changes
    // -----------------------------------------------------------------------
    let slug: string | undefined;

    if (data.name && data.name !== existing.name) {
      slug = generateSlug(data.name);

      // Ensure the new slug doesn't collide with another category
      const slugConflict = await prisma.category.findUnique({
        where: { slug },
      });

      if (slugConflict && slugConflict.id !== id) {
        return NextResponse.json(
          { error: `A category with the slug "${slug}" already exists` },
          { status: 409 },
        );
      }
    }

    // -----------------------------------------------------------------------
    // 5. Update category
    // -----------------------------------------------------------------------
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...data,
        ...(slug !== undefined && { slug }),
      },
    });

    return NextResponse.json(category);
  } catch (error) {
    console.error("[categories/[id]/PUT] Failed to update category:", error);
    return NextResponse.json(
      { error: "Failed to update category" },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/categories/[id] — Admin-only delete
// ---------------------------------------------------------------------------

export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams,
) {
  try {
    // -----------------------------------------------------------------------
    // 1. Authenticate + authorise
    // -----------------------------------------------------------------------
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 },
      );
    }

    const { id } = await params;

    // -----------------------------------------------------------------------
    // 2. Check category exists and count associated products
    // -----------------------------------------------------------------------
    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 },
      );
    }

    if (category._count.products > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category "${category.name}" because it has ${category._count.products} associated product(s). Reassign or remove them first.`,
        },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 3. Delete category
    // -----------------------------------------------------------------------
    await prisma.category.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[categories/[id]/DELETE] Failed to delete category:", error);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 },
    );
  }
}

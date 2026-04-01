import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils/slug";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const createCategorySchema = z.object({
  name: z.string().min(1, "Name is required").trim(),
  description: z.string().optional(),
  imageUrl: z.string().url("Invalid image URL").optional(),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

// ---------------------------------------------------------------------------
// GET /api/categories — Public paginated list
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "10")));
    const showAll = searchParams.get("all") === "true";
    const skip = (page - 1) * limit;

    // Only return active categories for public access.
    // Admin can pass ?all=true to include inactive categories.
    const where = showAll ? {} : { isActive: true };

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        skip,
        take: limit,
        ...(showAll && {
          include: { _count: { select: { products: true } } },
        }),
      }),
      prisma.category.count({ where }),
    ]);

    return NextResponse.json({ categories, total, page, limit });
  } catch (error) {
    console.error("[categories/GET] Failed to fetch categories:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/categories — Admin-only create
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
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

    // -----------------------------------------------------------------------
    // 2. Parse & validate body
    // -----------------------------------------------------------------------
    const body: unknown = await request.json();
    const parsed = createCategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { name, description, imageUrl, displayOrder, isActive } = parsed.data;
    const slug = generateSlug(name);

    // -----------------------------------------------------------------------
    // 3. Check for duplicate slug
    // -----------------------------------------------------------------------
    const existing = await prisma.category.findUnique({ where: { slug } });

    if (existing) {
      return NextResponse.json(
        { error: `A category with the slug "${slug}" already exists` },
        { status: 409 },
      );
    }

    // -----------------------------------------------------------------------
    // 4. Create category
    // -----------------------------------------------------------------------
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        imageUrl,
        displayOrder: displayOrder ?? 0,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error("[categories/POST] Failed to create category:", error);
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 },
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils/slug";

// ---------------------------------------------------------------------------
// GET /api/brands — Public, paginated list sorted by name ASC
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    // ?all=true — return every brand without pagination (admin listing)
    if (searchParams.get("all") === "true") {
      const brands = await prisma.brand.findMany({
        orderBy: { name: "asc" },
      });
      return NextResponse.json({ data: brands });
    }

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 20));
    const skip = (page - 1) * limit;

    const [brands, total] = await Promise.all([
      prisma.brand.findMany({
        orderBy: { name: "asc" },
        skip,
        take: limit,
      }),
      prisma.brand.count(),
    ]);

    return NextResponse.json({
      data: brands,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[brands] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch brands." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/brands — Admin-only, create a new brand
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    // Authenticate and authorise admin
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 },
      );
    }

    // Parse and validate body
    const body = (await request.json()) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "Brand name is required." },
        { status: 400 },
      );
    }

    const slug = generateSlug(name);

    // Check for duplicate slug
    const existing = await prisma.brand.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: "A brand with this name already exists." },
        { status: 409 },
      );
    }

    const brand = await prisma.brand.create({
      data: {
        name,
        slug,
        description:
          typeof body.description === "string"
            ? body.description.trim() || null
            : null,
        logoUrl:
          typeof body.logoUrl === "string"
            ? body.logoUrl.trim() || null
            : null,
        isActive: typeof body.isActive === "boolean" ? body.isActive : true,
      },
    });

    return NextResponse.json({ data: brand }, { status: 201 });
  } catch (error) {
    console.error("[brands] POST error:", error);
    return NextResponse.json(
      { error: "Failed to create brand." },
      { status: 500 },
    );
  }
}

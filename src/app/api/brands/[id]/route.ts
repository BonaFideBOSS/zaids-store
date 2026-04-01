import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils/slug";

type RouteContext = { params: Promise<{ id: string }> };

// ---------------------------------------------------------------------------
// GET /api/brands/:id — Public, return single brand by ID
// ---------------------------------------------------------------------------
export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    const { id } = await context.params;

    const brand = await prisma.brand.findUnique({ where: { id } });

    if (!brand) {
      return NextResponse.json(
        { error: "Brand not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: brand });
  } catch (error) {
    console.error("[brands/:id] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch brand." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// PUT /api/brands/:id — Admin-only, update brand fields
// ---------------------------------------------------------------------------
export async function PUT(
  request: NextRequest,
  context: RouteContext,
) {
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

    const { id } = await context.params;

    // Verify brand exists
    const existing = await prisma.brand.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Brand not found." },
        { status: 404 },
      );
    }

    // Parse body
    const body = (await request.json()) as Record<string, unknown>;

    const data: Record<string, unknown> = {};

    // If name changes, regenerate slug
    if (typeof body.name === "string" && body.name.trim()) {
      const name = body.name.trim();
      const slug = generateSlug(name);

      // Ensure new slug doesn't collide with another brand
      const slugOwner = await prisma.brand.findUnique({ where: { slug } });
      if (slugOwner && slugOwner.id !== id) {
        return NextResponse.json(
          { error: "A brand with this name already exists." },
          { status: 409 },
        );
      }

      data.name = name;
      data.slug = slug;
    }

    if (typeof body.description === "string") {
      data.description = body.description.trim() || null;
    }

    if (typeof body.logoUrl === "string") {
      data.logoUrl = body.logoUrl.trim() || null;
    }

    if (typeof body.isActive === "boolean") {
      data.isActive = body.isActive;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update." },
        { status: 400 },
      );
    }

    const brand = await prisma.brand.update({
      where: { id },
      data,
    });

    return NextResponse.json({ data: brand });
  } catch (error) {
    console.error("[brands/:id] PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update brand." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/brands/:id — Admin-only, delete brand (reject if has products)
// ---------------------------------------------------------------------------
export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
) {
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

    const { id } = await context.params;

    // Verify brand exists
    const existing = await prisma.brand.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Brand not found." },
        { status: 404 },
      );
    }

    // Reject deletion if brand has associated products
    const productCount = await prisma.product.count({
      where: { brandId: id },
    });

    if (productCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete brand with ${productCount} associated product${productCount === 1 ? "" : "s"}. Reassign or remove them first.`,
        },
        { status: 400 },
      );
    }

    await prisma.brand.delete({ where: { id } });

    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error("[brands/:id] DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete brand." },
      { status: 500 },
    );
  }
}

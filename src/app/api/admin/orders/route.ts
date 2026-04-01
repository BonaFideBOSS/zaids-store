import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "failed",
] as const;

const SORTABLE_COLUMNS = [
  "createdAt",
  "orderNumber",
  "total",
  "status",
] as const;

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  status: z.enum(ORDER_STATUSES).optional(),
  search: z.string().trim().optional(),
  sortBy: z.enum(SORTABLE_COLUMNS).optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Serialize Decimal fields in an order to strings for JSON responses.
 */
function serializeOrder(
  order: Record<string, unknown>,
): Record<string, unknown> {
  const result = { ...order };

  if (result.subtotal instanceof Prisma.Decimal) {
    result.subtotal = result.subtotal.toString();
  }
  if (result.tax instanceof Prisma.Decimal) {
    result.tax = result.tax.toString();
  }
  if (result.total instanceof Prisma.Decimal) {
    result.total = result.total.toString();
  }

  return result;
}

// ---------------------------------------------------------------------------
// GET /api/admin/orders -- list ALL orders for admin (paginated, filterable)
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    // -----------------------------------------------------------------------
    // 1. Authenticate + authorize admin
    // -----------------------------------------------------------------------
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
        { error: "Forbidden." },
        { status: 403 },
      );
    }

    // -----------------------------------------------------------------------
    // 2. Parse & validate query parameters
    // -----------------------------------------------------------------------
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listQuerySchema.safeParse(params);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { page, limit, status, search, sortBy, sortOrder } = parsed.data;

    // -----------------------------------------------------------------------
    // 3. Build the Prisma where clause — NOT scoped to any user
    // -----------------------------------------------------------------------
    const where: Prisma.OrderWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    // -----------------------------------------------------------------------
    // 4. Build orderBy clause
    // -----------------------------------------------------------------------
    const orderBy: Prisma.OrderOrderByWithRelationInput =
      sortBy === "createdAt"
        ? { createdAt: sortOrder }
        : sortBy === "orderNumber"
          ? { orderNumber: sortOrder }
          : sortBy === "total"
            ? { total: sortOrder }
            : sortBy === "status"
              ? { status: sortOrder }
              : { createdAt: sortOrder };

    // -----------------------------------------------------------------------
    // 5. Fetch count + orders in parallel
    // -----------------------------------------------------------------------
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          subtotal: true,
          tax: true,
          total: true,
          createdAt: true,
          updatedAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: { items: true },
          },
        },
      }),
    ]);

    // -----------------------------------------------------------------------
    // 6. Respond
    // -----------------------------------------------------------------------
    return NextResponse.json({
      orders: orders.map((o) =>
        serializeOrder(o as unknown as Record<string, unknown>),
      ),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("[GET /api/admin/orders] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders." },
      { status: 500 },
    );
  }
}

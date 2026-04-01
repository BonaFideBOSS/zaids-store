import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Zod schemas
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

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(50).optional().default(10),
  status: z.enum(ORDER_STATUSES).optional(),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Serialize Decimal fields in an order to strings for JSON responses.
 * Prisma Decimal values do not serialize to JSON as plain numbers.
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
// GET /api/orders -- list authenticated user's orders (paginated, filterable)
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    // -----------------------------------------------------------------------
    // 1. Authenticate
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

    const { page, limit, status } = parsed.data;

    // -----------------------------------------------------------------------
    // 3. Build the Prisma where clause — always scoped to the current user
    // -----------------------------------------------------------------------
    const where: Prisma.OrderWhereInput = {
      userId: session.user.id,
    };

    if (status) {
      where.status = status;
    }

    // -----------------------------------------------------------------------
    // 4. Fetch count + orders in parallel
    // -----------------------------------------------------------------------
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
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
          _count: {
            select: { items: true },
          },
        },
      }),
    ]);

    // -----------------------------------------------------------------------
    // 5. Respond
    // -----------------------------------------------------------------------
    return NextResponse.json({
      orders: orders.map(serializeOrder),
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("[GET /api/orders] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders." },
      { status: 500 },
    );
  }
}

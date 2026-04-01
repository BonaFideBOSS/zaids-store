import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Serialize Decimal fields in an order (and nested items) to strings.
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

  // Serialize nested OrderItem productPrice fields
  if (Array.isArray(result.items)) {
    result.items = (result.items as Record<string, unknown>[]).map((item) => {
      const serialized = { ...item };
      if (serialized.productPrice instanceof Prisma.Decimal) {
        serialized.productPrice = serialized.productPrice.toString();
      }
      return serialized;
    });
  }

  return result;
}

// ---------------------------------------------------------------------------
// GET /api/orders/[id] -- fetch a single order (authenticated, ownership check)
// ---------------------------------------------------------------------------

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

    const { id } = await params;

    // -----------------------------------------------------------------------
    // 2. Fetch the order scoped to the authenticated user
    //
    // IDOR protection: we filter by BOTH order id AND userId so that a
    // user who guesses another user's order ID simply gets a 404 instead
    // of a 403 (which would confirm the order exists).
    // -----------------------------------------------------------------------
    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        items: {
          select: {
            id: true,
            productId: true,
            productName: true,
            productPrice: true,
            productImage: true,
            quantity: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 },
      );
    }

    // -----------------------------------------------------------------------
    // 3. Respond
    // -----------------------------------------------------------------------
    return NextResponse.json(serializeOrder(order as unknown as Record<string, unknown>));
  } catch (error) {
    console.error("[GET /api/orders/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch order." },
      { status: 500 },
    );
  }
}

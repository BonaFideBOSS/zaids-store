import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * The forward-only status progression for admin updates.
 * Each status can only move to statuses later in this list.
 * "cancelled" is a special terminal status triggered via refund.
 */
const STATUS_FLOW = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
] as const;

type FlowStatus = (typeof STATUS_FLOW)[number];

function getFlowIndex(status: string): number {
  return STATUS_FLOW.indexOf(status as FlowStatus);
}

/** Statuses from which an admin refund is permitted. */
const REFUNDABLE_STATUSES = new Set([
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
]);

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("updateStatus"),
    status: z.enum(["confirmed", "processing", "shipped", "delivered"]),
  }),
  z.object({
    action: z.literal("refund"),
  }),
]);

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

/**
 * Authenticate and authorize admin. Returns session or an error response.
 */
async function requireAdmin(): Promise<
  | { session: { user: { id: string; role: string } } }
  | { error: NextResponse }
> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (session.user.role !== "admin") {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }

  return { session: { user: { id: session.user.id, role: session.user.role ?? "user" } } };
}

// ---------------------------------------------------------------------------
// GET /api/admin/orders/[id] -- fetch a single order with full details (admin)
// ---------------------------------------------------------------------------

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const result = await requireAdmin();
    if ("error" in result) return result.error;

    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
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

    return NextResponse.json(
      serializeOrder(order as unknown as Record<string, unknown>),
    );
  } catch (error) {
    console.error("[GET /api/admin/orders/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch order." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// PATCH /api/admin/orders/[id] -- update order status or initiate refund
// ---------------------------------------------------------------------------

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const result = await requireAdmin();
    if ("error" in result) return result.error;

    const { id } = await params;

    // -----------------------------------------------------------------------
    // Parse body
    // -----------------------------------------------------------------------
    const body: unknown = await request.json();
    const parsed = patchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request body.",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // Fetch the order
    // -----------------------------------------------------------------------
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          select: {
            productId: true,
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
    // Handle: status update (forward-only)
    // -----------------------------------------------------------------------
    if (parsed.data.action === "updateStatus") {
      const { status: newStatus } = parsed.data;

      // Block updates from terminal statuses
      if (order.status === "cancelled" || order.status === "failed") {
        return NextResponse.json(
          {
            error: `Cannot update status. Order is "${order.status}" which is a terminal status.`,
          },
          { status: 400 },
        );
      }

      const currentIndex = getFlowIndex(order.status);
      const newIndex = getFlowIndex(newStatus);

      // Ensure forward-only movement
      if (currentIndex === -1) {
        return NextResponse.json(
          {
            error: `Cannot update status from "${order.status}". Only orders in the standard flow can be updated.`,
          },
          { status: 400 },
        );
      }

      if (newIndex <= currentIndex) {
        return NextResponse.json(
          {
            error: `Cannot move status backward. Current: "${order.status}", requested: "${newStatus}".`,
          },
          { status: 400 },
        );
      }

      const updated = await prisma.order.update({
        where: { id },
        data: { status: newStatus },
      });

      return NextResponse.json({
        message: `Order status updated to "${newStatus}".`,
        orderId: updated.id,
        orderNumber: updated.orderNumber,
        status: updated.status,
      });
    }

    // -----------------------------------------------------------------------
    // Handle: refund
    // -----------------------------------------------------------------------
    if (parsed.data.action === "refund") {
      if (!REFUNDABLE_STATUSES.has(order.status)) {
        return NextResponse.json(
          {
            error: `Cannot refund order. Current status: "${order.status}". Only active orders can be refunded.`,
          },
          { status: 400 },
        );
      }

      if (!order.razorpayPaymentId) {
        return NextResponse.json(
          {
            error:
              "Cannot initiate refund. No Razorpay payment ID found on this order.",
          },
          { status: 400 },
        );
      }

      // Restore stock + mark cancelled in a transaction
      await prisma.$transaction(async (tx) => {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
            },
          });
        }

        await tx.order.update({
          where: { id: order.id },
          data: { status: "cancelled" },
        });
      });

      // Initiate Razorpay refund (outside transaction -- if it fails,
      // the order is already cancelled and the refund can be retried).
      let refundInitiated = false;
      try {
        await razorpay.payments.refund(order.razorpayPaymentId, {});
        refundInitiated = true;

        console.log(
          `[PATCH /api/admin/orders/[id]] Refund initiated for payment ${order.razorpayPaymentId} (order: ${order.orderNumber})`,
        );
      } catch (refundError) {
        console.error(
          `[PATCH /api/admin/orders/[id]] Failed to initiate refund for payment ${order.razorpayPaymentId}:`,
          refundError,
        );
      }

      return NextResponse.json({
        message: "Order cancelled and refund initiated.",
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: "cancelled",
        refundInitiated,
      });
    }

    // Should never reach here due to discriminated union
    return NextResponse.json(
      { error: "Unknown action." },
      { status: 400 },
    );
  } catch (error) {
    console.error("[PATCH /api/admin/orders/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to update order." },
      { status: 500 },
    );
  }
}

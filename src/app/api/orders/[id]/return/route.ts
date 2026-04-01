import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Maximum number of days after delivery within which a return is allowed. */
const RETURN_WINDOW_DAYS = 7;

// ---------------------------------------------------------------------------
// POST /api/orders/[id]/return
//
// Initiates a return for a delivered order. The order must be in "delivered"
// status and the return must be requested within 7 days of delivery (checked
// via updatedAt, which is set when the order transitions to "delivered").
// ---------------------------------------------------------------------------

export async function POST(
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
    // 2. Fetch the order scoped to the authenticated user (IDOR protection)
    // -----------------------------------------------------------------------
    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 },
      );
    }

    // -----------------------------------------------------------------------
    // 3. Validate status -- only delivered orders can be returned
    // -----------------------------------------------------------------------
    if (order.status !== "delivered") {
      return NextResponse.json(
        {
          error: `Order cannot be returned. Current status: "${order.status}". Only delivered orders may be returned.`,
        },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 4. Validate return window -- must be within 7 days of delivery
    //
    // The delivery date is approximated by `updatedAt`, which Prisma sets
    // automatically when the order status is updated to "delivered".
    // -----------------------------------------------------------------------
    const deliveryDate = order.updatedAt;
    const now = new Date();
    const daysSinceDelivery = Math.floor(
      (now.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysSinceDelivery > RETURN_WINDOW_DAYS) {
      return NextResponse.json(
        {
          error: `Return window has expired. Returns must be requested within ${RETURN_WINDOW_DAYS} days of delivery. This order was delivered ${daysSinceDelivery} days ago.`,
        },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 5. Update order status to "returned"
    // -----------------------------------------------------------------------
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "returned" },
    });

    // -----------------------------------------------------------------------
    // 6. Initiate Razorpay refund if a payment was captured
    //
    // Runs after the status update so the order is already marked as returned
    // even if the refund API call fails. The refund can be retried manually.
    // -----------------------------------------------------------------------
    if (order.razorpayPaymentId) {
      try {
        await razorpay.payments.refund(order.razorpayPaymentId, {});

        console.log(
          `[POST /api/orders/[id]/return] Refund initiated for payment ${order.razorpayPaymentId} (order: ${order.orderNumber})`,
        );
      } catch (refundError) {
        console.error(
          `[POST /api/orders/[id]/return] Failed to initiate refund for payment ${order.razorpayPaymentId}:`,
          refundError,
        );
      }
    }

    // -----------------------------------------------------------------------
    // 7. Respond
    // -----------------------------------------------------------------------
    return NextResponse.json({
      message: "Return initiated successfully.",
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: "returned",
      refundInitiated: !!order.razorpayPaymentId,
    });
  } catch (error) {
    console.error("[POST /api/orders/[id]/return] Error:", error);
    return NextResponse.json(
      { error: "Failed to process return." },
      { status: 500 },
    );
  }
}

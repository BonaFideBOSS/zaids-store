import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";

// ---------------------------------------------------------------------------
// Cancellable statuses -- only these allow cancellation
// ---------------------------------------------------------------------------

const CANCELLABLE_STATUSES = new Set(["pending", "confirmed"]);

// ---------------------------------------------------------------------------
// POST /api/orders/[id]/cancel
//
// Cancels an order that is still in "pending" or "confirmed" status.
// Restores product stock for each order item and initiates a Razorpay refund
// if a payment was captured.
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
    // 3. Validate status -- only pending or confirmed orders can be cancelled
    // -----------------------------------------------------------------------
    if (!CANCELLABLE_STATUSES.has(order.status)) {
      return NextResponse.json(
        {
          error: `Order cannot be cancelled. Current status: "${order.status}". Only pending or confirmed orders may be cancelled.`,
        },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 4. Restore stock + update status in a transaction
    // -----------------------------------------------------------------------
    await prisma.$transaction(async (tx) => {
      // Restore stock for each order item
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
          },
        });
      }

      // Mark order as cancelled
      await tx.order.update({
        where: { id: order.id },
        data: { status: "cancelled" },
      });
    });

    // -----------------------------------------------------------------------
    // 5. Initiate Razorpay refund if a payment was captured
    //
    // This runs outside the transaction intentionally -- if the refund API
    // call fails, the order is still marked cancelled (stock restored) and
    // the refund can be retried manually or via a background job.
    // -----------------------------------------------------------------------
    if (order.razorpayPaymentId) {
      try {
        await razorpay.payments.refund(order.razorpayPaymentId, {});

        console.log(
          `[POST /api/orders/[id]/cancel] Refund initiated for payment ${order.razorpayPaymentId} (order: ${order.orderNumber})`,
        );
      } catch (refundError) {
        // Log the failure but do not fail the cancellation -- the order is
        // already cancelled and stock restored. The refund can be retried.
        console.error(
          `[POST /api/orders/[id]/cancel] Failed to initiate refund for payment ${order.razorpayPaymentId}:`,
          refundError,
        );
      }
    }

    // -----------------------------------------------------------------------
    // 6. Respond
    // -----------------------------------------------------------------------
    return NextResponse.json({
      message: "Order cancelled successfully.",
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: "cancelled",
      refundInitiated: !!order.razorpayPaymentId,
    });
  } catch (error) {
    console.error("[POST /api/orders/[id]/cancel] Error:", error);
    return NextResponse.json(
      { error: "Failed to cancel order." },
      { status: 500 },
    );
  }
}

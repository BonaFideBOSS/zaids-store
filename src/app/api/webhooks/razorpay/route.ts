import crypto from "crypto";

import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";
import { serverEnv } from "@/lib/env";

// -----------------------------------------------------------------------------
// POST /api/webhooks/razorpay
//
// Handles webhook events sent by Razorpay. This endpoint does NOT require
// authentication -- Razorpay sends events server-to-server with an HMAC
// signature for verification.
// -----------------------------------------------------------------------------

// -- Razorpay webhook payload types ------------------------------------------

interface RazorpayPaymentEntity {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  description: string | null;
  error_code: string | null;
  error_description: string | null;
}

interface RazorpayWebhookEvent {
  event: string;
  payload: {
    payment: {
      entity: RazorpayPaymentEntity;
    };
  };
}

// -- Helpers -----------------------------------------------------------------

/**
 * Verify the webhook signature using HMAC SHA256 with constant-time comparison.
 */
function verifyWebhookSignature(
  rawBody: string,
  receivedSignature: string,
): boolean {
  const expectedSignature = crypto
    .createHmac("sha256", serverEnv.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const expectedBuffer = Buffer.from(expectedSignature, "hex");
  const receivedBuffer = Buffer.from(receivedSignature, "hex");

  // timingSafeEqual throws if buffer lengths differ
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

/**
 * Handle the `payment.captured` event.
 *
 * Finds the order by its Razorpay order ID and marks it as confirmed. If the
 * order does not yet exist (race condition where the webhook arrives before the
 * client-side order creation completes), we log the event and return gracefully.
 * A future order-service integration can handle deferred order creation.
 */
async function handlePaymentCaptured(
  payment: RazorpayPaymentEntity,
): Promise<void> {
  const { id: paymentId, order_id: razorpayOrderId, amount } = payment;

  const order = await prisma.order.findFirst({
    where: { razorpayOrderId },
  });

  if (order) {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "confirmed",
        razorpayPaymentId: paymentId,
      },
    });

    console.log(
      `[webhook/razorpay] Order ${order.orderNumber} confirmed (payment: ${paymentId})`,
    );
    return;
  }

  // Order not found -- race condition or order was never persisted.
  // TODO: When an order service is available, call createOrder here.
  // For now, log and attempt a refund to avoid charging without a record.
  console.warn(
    `[webhook/razorpay] No order found for razorpayOrderId=${razorpayOrderId}. ` +
      `Payment ${paymentId} was captured but has no matching order. Initiating refund.`,
  );

  try {
    await razorpay.payments.refund(paymentId, {
      amount,
      notes: {
        reason: "Order not found in database after payment capture",
        razorpay_order_id: razorpayOrderId,
      },
    });

    console.log(
      `[webhook/razorpay] Refund initiated for payment ${paymentId} (amount: ${amount})`,
    );
  } catch (refundError) {
    // Log but do not throw -- the webhook must still return 200 to Razorpay
    console.error(
      `[webhook/razorpay] Failed to refund payment ${paymentId}:`,
      refundError,
    );
  }
}

/**
 * Handle the `payment.failed` event.
 *
 * Finds the order by its Razorpay order ID and marks it as failed.
 */
async function handlePaymentFailed(
  payment: RazorpayPaymentEntity,
): Promise<void> {
  const { id: paymentId, order_id: razorpayOrderId } = payment;

  const order = await prisma.order.findFirst({
    where: { razorpayOrderId },
  });

  if (!order) {
    console.warn(
      `[webhook/razorpay] payment.failed: No order found for razorpayOrderId=${razorpayOrderId}`,
    );
    return;
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: "failed" },
  });

  console.log(
    `[webhook/razorpay] Order ${order.orderNumber} marked as failed ` +
      `(payment: ${paymentId}, error: ${payment.error_description ?? "unknown"})`,
  );
}

// -- Route handler -----------------------------------------------------------

export async function POST(request: Request) {
  try {
    // -------------------------------------------------------------------------
    // 1. Read the raw body for signature verification
    // -------------------------------------------------------------------------
    const rawBody = await request.text();

    // -------------------------------------------------------------------------
    // 2. Verify the webhook signature
    // -------------------------------------------------------------------------
    const receivedSignature = request.headers.get("x-razorpay-signature");

    if (!receivedSignature) {
      console.warn("[webhook/razorpay] Missing x-razorpay-signature header");
      return NextResponse.json(
        { error: "Missing signature header" },
        { status: 400 },
      );
    }

    if (!verifyWebhookSignature(rawBody, receivedSignature)) {
      console.warn("[webhook/razorpay] Invalid webhook signature");
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 400 },
      );
    }

    // -------------------------------------------------------------------------
    // 3. Parse the event payload
    // -------------------------------------------------------------------------
    const event = JSON.parse(rawBody) as RazorpayWebhookEvent;

    console.log(`[webhook/razorpay] Received event: ${event.event}`);

    // -------------------------------------------------------------------------
    // 4. Route to the appropriate handler
    // -------------------------------------------------------------------------
    const payment = event.payload.payment.entity;

    switch (event.event) {
      case "payment.captured":
        await handlePaymentCaptured(payment);
        break;

      case "payment.failed":
        await handlePaymentFailed(payment);
        break;

      default:
        console.log(
          `[webhook/razorpay] Unhandled event type: ${event.event} (ignored)`,
        );
        break;
    }

    // -------------------------------------------------------------------------
    // 5. Always return 200 for valid webhook events
    // -------------------------------------------------------------------------
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[webhook/razorpay] Webhook processing failed:", error);

    // Return 200 even on internal errors to prevent Razorpay from retrying
    // indefinitely. The error is logged for investigation.
    return NextResponse.json({ received: true });
  }
}

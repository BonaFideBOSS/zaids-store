import crypto from "crypto";

import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { serverEnv } from "@/lib/env";

// -----------------------------------------------------------------------------
// POST /api/payments/verify
//
// Verifies a Razorpay payment signature after the client-side checkout flow
// completes. Requires an authenticated session.
// -----------------------------------------------------------------------------

interface VerifyRequestBody {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export async function POST(request: Request) {
  try {
    // -------------------------------------------------------------------------
    // 1. Authenticate the user
    // -------------------------------------------------------------------------
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "You must be signed in to verify a payment." },
        { status: 401 },
      );
    }

    // -------------------------------------------------------------------------
    // 2. Parse and validate the request body
    // -------------------------------------------------------------------------
    const body = (await request.json()) as Partial<VerifyRequestBody>;

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        {
          verified: false,
          error:
            "Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature",
        },
        { status: 400 },
      );
    }

    // -------------------------------------------------------------------------
    // 3. Verify the payment signature (HMAC SHA256, constant-time comparison)
    // -------------------------------------------------------------------------
    const expectedSignature = crypto
      .createHmac("sha256", serverEnv.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    // Lengths must match before timingSafeEqual (it throws on mismatched lengths)
    const isValid =
      expectedBuffer.length === receivedBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, receivedBuffer);

    if (!isValid) {
      return NextResponse.json(
        { verified: false, error: "Invalid payment signature" },
        { status: 400 },
      );
    }

    // -------------------------------------------------------------------------
    // 4. Signature is valid
    // -------------------------------------------------------------------------
    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error("[payments/verify] Signature verification failed:", error);

    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    return NextResponse.json(
      { verified: false, error: `Verification failed: ${message}` },
      { status: 500 },
    );
  }
}

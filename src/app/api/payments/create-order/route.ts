import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";

export async function POST() {
  try {
    // -----------------------------------------------------------------------
    // 1. Authenticate the user
    // -----------------------------------------------------------------------
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "You must be signed in to create an order." },
        { status: 401 },
      );
    }

    const userId = session.user.id;

    // -----------------------------------------------------------------------
    // 2. Fetch the user's cart with items and product prices
    // -----------------------------------------------------------------------
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                isActive: true,
                stock: true,
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 3. Validate products and calculate total server-side
    // -----------------------------------------------------------------------
    const inactiveItems = cart.items.filter((item) => !item.product.isActive);
    if (inactiveItems.length > 0) {
      const names = inactiveItems.map((i) => i.product.name).join(", ");
      return NextResponse.json(
        {
          error: `The following products are no longer available: ${names}. Please remove them from your cart.`,
        },
        { status: 400 },
      );
    }

    const outOfStockItems = cart.items.filter(
      (item) => item.product.stock < item.quantity,
    );
    if (outOfStockItems.length > 0) {
      const details = outOfStockItems
        .map(
          (i) =>
            `${i.product.name} (requested: ${i.quantity}, available: ${i.product.stock})`,
        )
        .join(", ");
      return NextResponse.json(
        {
          error: `Insufficient stock for: ${details}. Please update your cart.`,
        },
        { status: 400 },
      );
    }

    // Calculate total in rupees (Decimal -> number), then convert to paise
    const totalRupees = cart.items.reduce((sum, item) => {
      const price = Number(item.product.price);
      return sum + price * item.quantity;
    }, 0);

    // Convert to paise (multiply by 100) and round to avoid floating-point issues
    const totalInPaise = Math.round(totalRupees * 100);

    if (totalInPaise <= 0) {
      return NextResponse.json(
        { error: "Cart total must be greater than zero." },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 4. Create a Razorpay order
    // -----------------------------------------------------------------------
    const razorpayOrder = await razorpay.orders.create({
      amount: totalInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    // -----------------------------------------------------------------------
    // 5. Return the order details to the client
    // -----------------------------------------------------------------------
    return NextResponse.json({
      orderId: razorpayOrder.id,
      amount: totalInPaise,
      currency: "INR",
    });
  } catch (error) {
    console.error("[create-order] Failed to create Razorpay order:", error);

    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    return NextResponse.json(
      { error: `Failed to create payment order: ${message}` },
      { status: 500 },
    );
  }
}

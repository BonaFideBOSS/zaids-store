import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CartItemResponse {
  id: string;
  productId: string;
  productName: string;
  productPrice: number;
  productSlug: string;
  productImage: string | null;
  quantity: number;
  stock: number;
}

interface CartResponse {
  items: CartItemResponse[];
  totalCount: number;
  totalPrice: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const updateQuantitySchema = z.object({
  quantity: z.number().int().positive("Quantity must be at least 1"),
});

/**
 * Fetch the user's cart with product details and return a normalized response.
 */
async function getCartResponse(userId: string): Promise<CartResponse> {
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
              slug: true,
              stock: true,
              images: {
                select: { url: true },
                orderBy: { displayOrder: "asc" },
                take: 1,
              },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!cart) {
    return { items: [], totalCount: 0, totalPrice: 0 };
  }

  const items: CartItemResponse[] = cart.items.map((item) => ({
    id: item.id,
    productId: item.product.id,
    productName: item.product.name,
    productPrice: Number(item.product.price),
    productSlug: item.product.slug,
    productImage: item.product.images[0]?.url ?? null,
    quantity: item.quantity,
    stock: item.product.stock,
  }));

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce(
    (sum, i) => sum + i.productPrice * i.quantity,
    0,
  );

  return { items, totalCount, totalPrice };
}

/**
 * Verify that a cart item belongs to the authenticated user.
 * Returns the cart item with its cart, or null if not found / not owned.
 */
async function verifyCartItemOwnership(itemId: string, userId: string) {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: { select: { userId: true } },
      product: { select: { stock: true, name: true } },
    },
  });

  if (!cartItem || cartItem.cart.userId !== userId) {
    return null;
  }

  return cartItem;
}

// ---------------------------------------------------------------------------
// PUT /api/cart/[itemId] -- update cart item quantity
// ---------------------------------------------------------------------------

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ itemId: string }> },
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { itemId } = await params;
    const body: unknown = await request.json();
    const parsed = updateQuantitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body.", details: parsed.error.format() },
        { status: 400 },
      );
    }

    const { quantity } = parsed.data;
    const userId = session.user.id;

    // Use a transaction to prevent race conditions
    await prisma.$transaction(async (tx) => {
      const cartItem = await tx.cartItem.findUnique({
        where: { id: itemId },
        include: {
          cart: { select: { userId: true } },
          product: { select: { stock: true, name: true } },
        },
      });

      if (!cartItem || cartItem.cart.userId !== userId) {
        throw new CartItemError("Cart item not found.", 404);
      }

      if (quantity > cartItem.product.stock) {
        throw new CartItemError(
          `Insufficient stock for "${cartItem.product.name}". Available: ${cartItem.product.stock}.`,
          400,
        );
      }

      await tx.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    });

    const cart = await getCartResponse(userId);
    return NextResponse.json(cart);
  } catch (error) {
    if (error instanceof CartItemError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("[cart/PUT] Failed to update cart item:", error);
    return NextResponse.json(
      { error: "Failed to update cart item." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/cart/[itemId] -- remove item from cart
// ---------------------------------------------------------------------------

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ itemId: string }> },
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { itemId } = await params;
    const userId = session.user.id;

    // Verify ownership before deleting
    const cartItem = await verifyCartItemOwnership(itemId, userId);

    if (!cartItem) {
      return NextResponse.json(
        { error: "Cart item not found." },
        { status: 404 },
      );
    }

    await prisma.cartItem.delete({
      where: { id: itemId },
    });

    const cart = await getCartResponse(userId);
    return NextResponse.json(cart);
  } catch (error) {
    console.error("[cart/DELETE] Failed to remove cart item:", error);
    return NextResponse.json(
      { error: "Failed to remove cart item." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// Custom error class for cart item validation
// ---------------------------------------------------------------------------

class CartItemError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "CartItemError";
  }
}

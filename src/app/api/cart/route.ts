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

const addToCartSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  quantity: z.number().int().positive().optional().default(1),
});

/**
 * Fetch the user's cart with product details and return a normalized response.
 * Creates the cart if it does not exist yet.
 */
async function getCartResponse(userId: string): Promise<CartResponse> {
  const cart = await prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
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

// ---------------------------------------------------------------------------
// GET /api/cart -- fetch authenticated user's cart
// ---------------------------------------------------------------------------

export async function GET() {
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

    const cart = await getCartResponse(session.user.id);
    return NextResponse.json(cart);
  } catch (error) {
    console.error("[cart/GET] Failed to fetch cart:", error);
    return NextResponse.json(
      { error: "Failed to fetch cart." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/cart -- add item to authenticated user's cart
// ---------------------------------------------------------------------------

export async function POST(request: Request) {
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

    const body: unknown = await request.json();
    const parsed = addToCartSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body.", details: parsed.error.format() },
        { status: 400 },
      );
    }

    const { productId, quantity } = parsed.data;
    const userId = session.user.id;

    // Use a Prisma transaction to prevent race conditions
    await prisma.$transaction(async (tx) => {
      // 1. Verify product exists and has sufficient stock
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { id: true, stock: true, isActive: true, name: true },
      });

      if (!product) {
        throw new ProductError("Product not found.", 404);
      }

      if (!product.isActive) {
        throw new ProductError("Product is no longer available.", 400);
      }

      // 2. Ensure the cart exists
      const cart = await tx.cart.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });

      // 3. Check existing quantity in cart (if any)
      const existingItem = await tx.cartItem.findUnique({
        where: {
          cartId_productId: { cartId: cart.id, productId },
        },
        select: { quantity: true },
      });

      const newQuantity = (existingItem?.quantity ?? 0) + quantity;

      if (newQuantity > product.stock) {
        throw new ProductError(
          `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${newQuantity}.`,
          400,
        );
      }

      // 4. Upsert the cart item (create or increment)
      await tx.cartItem.upsert({
        where: {
          cartId_productId: { cartId: cart.id, productId },
        },
        create: {
          cartId: cart.id,
          productId,
          quantity,
        },
        update: {
          quantity: newQuantity,
        },
      });
    });

    const cart = await getCartResponse(userId);
    return NextResponse.json(cart);
  } catch (error) {
    if (error instanceof ProductError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("[cart/POST] Failed to add item to cart:", error);
    return NextResponse.json(
      { error: "Failed to add item to cart." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// Custom error class for product validation
// ---------------------------------------------------------------------------

class ProductError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ProductError";
  }
}

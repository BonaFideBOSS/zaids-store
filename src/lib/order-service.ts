import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ShippingDetails {
  shippingName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  shippingPhone: string;
  billingAddress?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  notes?: string;
}

export interface CreateOrderResult {
  id: string;
  orderNumber: string;
  subtotal: string;
  tax: string;
  total: string;
  status: string;
  items: {
    id: string;
    productId: string;
    productName: string;
    productPrice: string;
    productImage: string | null;
    quantity: number;
  }[];
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export class OrderError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "CART_EMPTY"
      | "PRODUCT_INACTIVE"
      | "INSUFFICIENT_STOCK",
  ) {
    super(message);
    this.name = "OrderError";
  }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** GST rate as a multiplier (18%). */
const GST_RATE = new Prisma.Decimal("0.18");

// ---------------------------------------------------------------------------
// Order number generation
// ---------------------------------------------------------------------------

/**
 * Generate a unique order number with the format: ZS-<timestamp>
 *
 * Uses `Date.now()` (milliseconds since epoch) for monotonically increasing,
 * collision-resistant identifiers. The `orderNumber` column has a unique
 * constraint in the database as a final safeguard.
 */
function generateOrderNumber(): string {
  return `ZS-${Date.now()}`;
}

// ---------------------------------------------------------------------------
// createOrder
// ---------------------------------------------------------------------------

/**
 * Create a new order from the user's cart.
 *
 * Runs entirely inside a Prisma interactive transaction so that every step
 * either succeeds atomically or rolls back completely:
 *
 * 1. Fetch the user's cart with items and product data.
 * 2. Verify every product is active.
 * 3. Verify stock is sufficient for every item.
 * 4. Calculate subtotal, GST (18 %), and total using Decimal arithmetic.
 * 5. Generate a unique order number.
 * 6. Create the Order row with snapshotted product data in OrderItems.
 * 7. Decrement stock for every product (with an optimistic `stock >= quantity`
 *    guard to catch last-moment races).
 * 8. Delete all CartItems and the Cart itself to clear the user's cart.
 *
 * @throws {OrderError} with code `CART_EMPTY` if the cart has no items.
 * @throws {OrderError} with code `PRODUCT_INACTIVE` if any product is inactive.
 * @throws {OrderError} with code `INSUFFICIENT_STOCK` if any product lacks stock.
 */
export async function createOrder(
  userId: string,
  shipping?: ShippingDetails,
): Promise<CreateOrderResult> {
  return prisma.$transaction(async (tx) => {
    // -----------------------------------------------------------------
    // 1. Fetch cart with items + product data
    // -----------------------------------------------------------------
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                stock: true,
                isActive: true,
                images: {
                  select: { url: true },
                  orderBy: { displayOrder: "asc" as const },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new OrderError("Your cart is empty.", "CART_EMPTY");
    }

    // -----------------------------------------------------------------
    // 2. Verify all products are active
    // -----------------------------------------------------------------
    const inactiveItems = cart.items.filter((i) => !i.product.isActive);
    if (inactiveItems.length > 0) {
      const names = inactiveItems.map((i) => i.product.name).join(", ");
      throw new OrderError(
        `The following products are no longer available: ${names}. Please remove them from your cart.`,
        "PRODUCT_INACTIVE",
      );
    }

    // -----------------------------------------------------------------
    // 3. Verify stock is sufficient
    // -----------------------------------------------------------------
    const outOfStockItems = cart.items.filter(
      (i) => i.product.stock < i.quantity,
    );
    if (outOfStockItems.length > 0) {
      const details = outOfStockItems
        .map(
          (i) =>
            `${i.product.name} (requested: ${i.quantity}, available: ${i.product.stock})`,
        )
        .join(", ");
      throw new OrderError(
        `Insufficient stock for: ${details}. Please update your cart.`,
        "INSUFFICIENT_STOCK",
      );
    }

    // -----------------------------------------------------------------
    // 4. Calculate totals with Decimal precision
    // -----------------------------------------------------------------
    const subtotal = cart.items.reduce(
      (sum, item) =>
        sum.add(new Prisma.Decimal(item.product.price.toString()).mul(item.quantity)),
      new Prisma.Decimal(0),
    );

    const tax = subtotal.mul(GST_RATE).toDecimalPlaces(2);
    const total = subtotal.add(tax);

    // -----------------------------------------------------------------
    // 5. Generate order number
    // -----------------------------------------------------------------
    const orderNumber = generateOrderNumber();

    // -----------------------------------------------------------------
    // 6. Create Order + OrderItems (snapshot product data)
    // -----------------------------------------------------------------
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        status: "pending",
        subtotal,
        tax,
        total,
        ...(shipping && {
          shippingName: shipping.shippingName,
          shippingAddress: shipping.shippingAddress,
          shippingCity: shipping.shippingCity,
          shippingState: shipping.shippingState,
          shippingPincode: shipping.shippingPincode,
          shippingPhone: shipping.shippingPhone,
          billingAddress: shipping.billingAddress,
          razorpayOrderId: shipping.razorpayOrderId,
          razorpayPaymentId: shipping.razorpayPaymentId,
          notes: shipping.notes,
        }),
        items: {
          create: cart.items.map((item) => ({
            productId: item.product.id,
            productName: item.product.name,
            productPrice: item.product.price,
            productImage: item.product.images[0]?.url ?? null,
            quantity: item.quantity,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    // -----------------------------------------------------------------
    // 7. Decrement stock with optimistic guard
    //
    // The WHERE clause includes `stock >= quantity` so that the update
    // affects 0 rows if another transaction raced ahead and consumed
    // the stock. We detect that via `updateMany` returning count === 0.
    // -----------------------------------------------------------------
    for (const item of cart.items) {
      const result = await tx.product.updateMany({
        where: {
          id: item.product.id,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (result.count === 0) {
        // This means a concurrent transaction consumed the stock between
        // our check (step 3) and this update. The entire transaction will
        // roll back automatically when we throw.
        throw new OrderError(
          `Insufficient stock for "${item.product.name}". Please try again.`,
          "INSUFFICIENT_STOCK",
        );
      }
    }

    // -----------------------------------------------------------------
    // 8. Clear the user's cart (items cascade-deleted via relation)
    // -----------------------------------------------------------------
    await tx.cart.delete({
      where: { id: cart.id },
    });

    // -----------------------------------------------------------------
    // 9. Return serialized result
    // -----------------------------------------------------------------
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      subtotal: order.subtotal.toString(),
      tax: order.tax.toString(),
      total: order.total.toString(),
      status: order.status,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        productPrice: item.productPrice.toString(),
        productImage: item.productImage,
        quantity: item.quantity,
      })),
    };
  });
}

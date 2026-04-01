"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useSession } from "@/hooks/use-session";
import { useCartStore } from "@/lib/cart-store";
import { CheckoutForm, type CheckoutFormData } from "@/components/store/checkout-form";
import { RazorpayCheckout } from "@/components/store/razorpay-checkout";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

function formatPrice(value: number): string {
  return `\u20B9${value.toLocaleString("en-IN")}`;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isLoading: sessionLoading } = useSession();
  const { items, totalPrice, clearCart } = useCartStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [razorpayOrder, setRazorpayOrder] = useState<{
    orderId: string;
    amount: number;
  } | null>(null);
  const [formData, setFormData] = useState<CheckoutFormData | null>(null);

  // Redirect to sign-in if not authenticated
  useEffect(() => {
    if (!sessionLoading && !user) {
      router.push("/sign-in?callbackUrl=/checkout");
    }
  }, [user, sessionLoading, router]);

  // Redirect if cart is empty
  useEffect(() => {
    if (!sessionLoading && user && items.length === 0 && !razorpayOrder) {
      router.push("/cart");
    }
  }, [items.length, sessionLoading, user, razorpayOrder, router]);

  const subtotal = totalPrice;
  const tax = Math.round(subtotal * 0.18 * 100) / 100;
  const total = subtotal + tax;

  async function handleSubmit(data: CheckoutFormData) {
    setIsSubmitting(true);
    setFormData(data);

    try {
      // Create Razorpay order
      const res = await fetch("/api/payments/create-order", { method: "POST" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create payment order");
      }
      const { orderId, amount } = await res.json();
      setRazorpayOrder({ orderId, amount });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Checkout failed");
      setIsSubmitting(false);
    }
  }

  async function handlePaymentSuccess(response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) {
    try {
      // Verify payment
      const verifyRes = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(response),
      });

      if (!verifyRes.ok) throw new Error("Payment verification failed");

      // Create order
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          shippingName: formData?.shipping.name,
          shippingAddress: formData?.shipping.addressLine1,
          shippingCity: formData?.shipping.city,
          shippingState: formData?.shipping.state,
          shippingPincode: formData?.shipping.pincode,
          shippingPhone: formData?.shipping.phone,
          billingAddress: formData?.sameAsShipping
            ? formData?.shipping.addressLine1
            : formData?.billing?.addressLine1,
          notes: formData?.notes,
        }),
      });

      if (!orderRes.ok) throw new Error("Order creation failed");

      const order = await orderRes.json();
      await clearCart();
      router.push(`/checkout/success?orderId=${order.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Order failed");
      setIsSubmitting(false);
      setRazorpayOrder(null);
    }
  }

  function handlePaymentFailure(error: Error) {
    toast.error(error.message || "Payment failed");
    setIsSubmitting(false);
    setRazorpayOrder(null);
  }

  if (sessionLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="size-8" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">Checkout</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Shipping form */}
        <div className="lg:col-span-2">
          <CheckoutForm isSubmitting={isSubmitting} onSubmit={handleSubmit} />
        </div>

        {/* Order summary */}
        <div>
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {items.map((item) => (
                <div key={item.productId} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {item.productName} x {item.quantity}
                  </span>
                  <span>{formatPrice(item.productPrice * item.quantity)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST (18%)</span>
                <span>{formatPrice(tax)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </CardContent>
            {razorpayOrder && user && (
              <CardFooter>
                <RazorpayCheckout
                  amount={razorpayOrder.amount}
                  orderId={razorpayOrder.orderId}
                  userEmail={user.email}
                  userName={user.name || ""}
                  onSuccess={handlePaymentSuccess}
                  onFailure={handlePaymentFailure}
                />
              </CardFooter>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

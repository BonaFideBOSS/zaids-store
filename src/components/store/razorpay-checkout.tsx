"use client";

import { useCallback } from "react";
import { Loader2Icon } from "lucide-react";

import type { RazorpayResponse } from "@/types/razorpay";
import { useRazorpay } from "@/hooks/use-razorpay";
import { Button } from "@/components/ui/button";

interface RazorpayCheckoutProps {
  /** Amount in paise (smallest currency unit). */
  amount: number;
  /** Razorpay order ID returned by `/api/payments/create-order`. */
  orderId: string;
  /** User email for prefill. */
  userEmail: string;
  /** User display name for prefill. */
  userName: string;
  /** Called with Razorpay response on successful payment. */
  onSuccess: (response: RazorpayResponse) => void;
  /** Called when the payment fails or the user dismisses the modal. */
  onFailure: (error: Error) => void;
}

export function RazorpayCheckout({
  amount,
  orderId,
  userEmail,
  userName,
  onSuccess,
  onFailure,
}: RazorpayCheckoutProps) {
  const { isLoaded, openCheckout } = useRazorpay();

  const handlePay = useCallback(() => {
    const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

    if (!key) {
      onFailure(
        new Error(
          "Razorpay key is not configured. Please contact the store administrator.",
        ),
      );
      return;
    }

    openCheckout({
      key,
      amount,
      currency: "INR",
      order_id: orderId,
      prefill: {
        email: userEmail,
        name: userName,
      },
      handler: (response) => {
        onSuccess(response);
      },
      modal: {
        ondismiss: () => {
          onFailure(new Error("Payment cancelled"));
        },
      },
    });
  }, [amount, orderId, userEmail, userName, onSuccess, onFailure, openCheckout]);

  return (
    <Button size="lg" disabled={!isLoaded} onClick={handlePay}>
      {isLoaded ? (
        "Pay Now"
      ) : (
        <>
          <Loader2Icon className="animate-spin" />
          Loading payment...
        </>
      )}
    </Button>
  );
}

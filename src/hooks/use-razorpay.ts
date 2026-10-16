"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { RazorpayOptions } from "@/types/razorpay";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

/**
 * Hook that dynamically loads the Razorpay checkout.js script and provides
 * a function to open the Razorpay payment modal.
 */
export function useRazorpay() {
  const [isLoaded, setIsLoaded] = useState(false);
  const loadAttempted = useRef(false);

  useEffect(() => {
    // Avoid duplicate loads across strict-mode double-mounts
    /* v8 ignore next */
    if (loadAttempted.current) return;
    loadAttempted.current = true;

    // If the script is already present in the DOM (e.g. from a previous
    // navigation), check whether Razorpay is available on window.
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`,
    );

    if (existingScript) {
      if (typeof window.Razorpay !== "undefined") {
        setIsLoaded(true);
      } else {
        // Script tag exists but hasn't finished loading yet.
        existingScript.addEventListener("load", () => setIsLoaded(true));
      }
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;

    script.addEventListener("load", () => {
      setIsLoaded(true);
    });

    script.addEventListener("error", () => {
      console.error("[useRazorpay] Failed to load Razorpay checkout script.");
    });

    document.body.appendChild(script);
  }, []);

  const openCheckout = useCallback(
    (options: RazorpayOptions) => {
      if (!isLoaded) {
        console.error(
          "[useRazorpay] Cannot open checkout -- script not loaded yet.",
        );
        return;
      }

      const instance = new window.Razorpay(options);
      instance.open();
    },
    [isLoaded],
  );

  return { isLoaded, openCheckout } as const;
}

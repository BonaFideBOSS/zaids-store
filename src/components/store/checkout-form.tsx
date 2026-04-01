"use client";

import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

// ---------------------------------------------------------------------------
// Indian states list
// ---------------------------------------------------------------------------

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

// ---------------------------------------------------------------------------
// Zod validation schema
// ---------------------------------------------------------------------------

export const shippingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .max(120, "Name must be 120 characters or fewer."),
  addressLine1: z
    .string()
    .trim()
    .min(1, "Address line 1 is required.")
    .max(250, "Address must be 250 characters or fewer."),
  addressLine2: z
    .string()
    .trim()
    .max(250, "Address must be 250 characters or fewer.")
    .optional()
    .default(""),
  city: z
    .string()
    .trim()
    .min(1, "City is required.")
    .max(100, "City must be 100 characters or fewer."),
  state: z
    .string()
    .trim()
    .min(1, "State is required."),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Pincode must be exactly 6 digits."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
});

export type ShippingFormValues = z.infer<typeof shippingSchema>;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CheckoutFormData {
  shipping: ShippingFormValues;
  billing: ShippingFormValues | null;
  sameAsShipping: boolean;
  notes: string;
}

interface CheckoutFormProps {
  isSubmitting: boolean;
  onSubmit: (data: CheckoutFormData) => void;
}

type FieldErrors = Partial<Record<keyof ShippingFormValues, string>>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function validateFields(
  values: Record<string, string>,
): { success: true; data: ShippingFormValues } | { success: false; errors: FieldErrors } {
  const result = shippingSchema.safeParse(values);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ShippingFormValues;
    if (!errors[field]) {
      errors[field] = issue.message;
    }
  }
  return { success: false, errors };
}

// ---------------------------------------------------------------------------
// FormField — reusable labelled input with error display
// ---------------------------------------------------------------------------

function FormField({
  id,
  label,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// AddressFieldSet — renders the set of address fields (reused for both
// shipping and billing sections)
// ---------------------------------------------------------------------------

function AddressFieldSet({
  prefix,
  values,
  errors,
  onChange,
  disabled,
}: {
  prefix: string;
  values: Record<string, string>;
  errors: FieldErrors;
  onChange: (field: string, value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-4">
      <FormField
        id={`${prefix}-name`}
        label="Full Name"
        error={errors.name}
        required
      >
        <Input
          id={`${prefix}-name`}
          value={values.name}
          onChange={(e) => onChange("name", e.target.value)}
          placeholder="Full name"
          disabled={disabled}
          aria-invalid={!!errors.name}
          autoComplete="name"
        />
      </FormField>

      <FormField
        id={`${prefix}-addressLine1`}
        label="Address Line 1"
        error={errors.addressLine1}
        required
      >
        <Input
          id={`${prefix}-addressLine1`}
          value={values.addressLine1}
          onChange={(e) => onChange("addressLine1", e.target.value)}
          placeholder="House/flat number, street"
          disabled={disabled}
          aria-invalid={!!errors.addressLine1}
          autoComplete="address-line1"
        />
      </FormField>

      <FormField
        id={`${prefix}-addressLine2`}
        label="Address Line 2"
        error={errors.addressLine2}
      >
        <Input
          id={`${prefix}-addressLine2`}
          value={values.addressLine2}
          onChange={(e) => onChange("addressLine2", e.target.value)}
          placeholder="Apartment, landmark (optional)"
          disabled={disabled}
          aria-invalid={!!errors.addressLine2}
          autoComplete="address-line2"
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`${prefix}-city`}
          label="City"
          error={errors.city}
          required
        >
          <Input
            id={`${prefix}-city`}
            value={values.city}
            onChange={(e) => onChange("city", e.target.value)}
            placeholder="City"
            disabled={disabled}
            aria-invalid={!!errors.city}
            autoComplete="address-level2"
          />
        </FormField>

        <FormField
          id={`${prefix}-state`}
          label="State"
          error={errors.state}
          required
        >
          <select
            id={`${prefix}-state`}
            value={values.state}
            onChange={(e) => onChange("state", e.target.value)}
            disabled={disabled}
            aria-invalid={!!errors.state}
            autoComplete="address-level1"
            className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30"
          >
            <option value="">Select state</option>
            {INDIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`${prefix}-pincode`}
          label="Pincode"
          error={errors.pincode}
          required
        >
          <Input
            id={`${prefix}-pincode`}
            value={values.pincode}
            onChange={(e) => onChange("pincode", e.target.value)}
            placeholder="6-digit pincode"
            maxLength={6}
            inputMode="numeric"
            disabled={disabled}
            aria-invalid={!!errors.pincode}
            autoComplete="postal-code"
          />
        </FormField>

        <FormField
          id={`${prefix}-phone`}
          label="Phone"
          error={errors.phone}
          required
        >
          <Input
            id={`${prefix}-phone`}
            value={values.phone}
            onChange={(e) => onChange("phone", e.target.value)}
            placeholder="10-digit mobile number"
            maxLength={10}
            inputMode="tel"
            disabled={disabled}
            aria-invalid={!!errors.phone}
            autoComplete="tel-national"
          />
        </FormField>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CheckoutForm
// ---------------------------------------------------------------------------

const EMPTY_FIELDS: Record<string, string> = {
  name: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  phone: "",
};

export function CheckoutForm({ isSubmitting, onSubmit }: CheckoutFormProps) {
  // -- Shipping fields --
  const [shipping, setShipping] = useState<Record<string, string>>({
    ...EMPTY_FIELDS,
  });
  const [shippingErrors, setShippingErrors] = useState<FieldErrors>({});

  // -- Billing toggle + fields --
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billing, setBilling] = useState<Record<string, string>>({
    ...EMPTY_FIELDS,
  });
  const [billingErrors, setBillingErrors] = useState<FieldErrors>({});

  // -- Notes --
  const [notes, setNotes] = useState("");

  // -- Shipping field change handler --
  const handleShippingChange = useCallback((field: string, value: string) => {
    setShipping((prev) => ({ ...prev, [field]: value }));
    setShippingErrors((prev) => {
      if (!prev[field as keyof ShippingFormValues]) return prev;
      const next = { ...prev };
      delete next[field as keyof ShippingFormValues];
      return next;
    });
  }, []);

  // -- Billing field change handler --
  const handleBillingChange = useCallback((field: string, value: string) => {
    setBilling((prev) => ({ ...prev, [field]: value }));
    setBillingErrors((prev) => {
      if (!prev[field as keyof ShippingFormValues]) return prev;
      const next = { ...prev };
      delete next[field as keyof ShippingFormValues];
      return next;
    });
  }, []);

  // -- Toggle same as shipping --
  const handleToggleSameAsShipping = useCallback((checked: boolean) => {
    setSameAsShipping(checked);
    if (checked) {
      setBillingErrors({});
    }
  }, []);

  // -- Form submit handler --
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      // Validate shipping
      const shippingResult = validateFields(shipping);
      if (!shippingResult.success) {
        setShippingErrors(shippingResult.errors);
        return;
      }

      // Validate billing (if different from shipping)
      let billingData: ShippingFormValues | null = null;
      if (!sameAsShipping) {
        const billingResult = validateFields(billing);
        if (!billingResult.success) {
          setBillingErrors(billingResult.errors);
          return;
        }
        billingData = billingResult.data;
      }

      onSubmit({
        shipping: shippingResult.data,
        billing: billingData,
        sameAsShipping,
        notes: notes.trim(),
      });
    },
    [shipping, billing, sameAsShipping, notes, onSubmit],
  );

  // -- Whether there are any validation errors displayed --
  const hasErrors = useMemo(
    () =>
      Object.keys(shippingErrors).length > 0 ||
      (!sameAsShipping && Object.keys(billingErrors).length > 0),
    [shippingErrors, billingErrors, sameAsShipping],
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Shipping address card */}
      <Card>
        <CardHeader>
          <CardTitle>Shipping Address</CardTitle>
        </CardHeader>
        <CardContent>
          <AddressFieldSet
            prefix="shipping"
            values={shipping}
            errors={shippingErrors}
            onChange={handleShippingChange}
            disabled={isSubmitting}
          />
        </CardContent>
      </Card>

      {/* Billing address card */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Billing Address</span>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-normal">
              <span className="text-muted-foreground">Same as shipping</span>
              <Switch
                checked={sameAsShipping}
                onCheckedChange={handleToggleSameAsShipping}
                disabled={isSubmitting}
              />
            </label>
          </CardTitle>
        </CardHeader>
        {!sameAsShipping && (
          <CardContent>
            <AddressFieldSet
              prefix="billing"
              values={billing}
              errors={billingErrors}
              onChange={handleBillingChange}
              disabled={isSubmitting}
            />
          </CardContent>
        )}
      </Card>

      {/* Order notes card */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Order Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            id="order-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Special instructions for your order (optional)"
            rows={3}
            disabled={isSubmitting}
            maxLength={500}
          />
        </CardContent>
      </Card>

      {/* Submit button */}
      <Button
        type="submit"
        size="lg"
        className="mt-6 w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Spinner className="size-4" />
            Processing...
          </>
        ) : (
          "Place Order"
        )}
      </Button>

      {hasErrors && (
        <p className="mt-2 text-center text-sm text-destructive" role="alert">
          Please fix the errors above before placing your order.
        </p>
      )}
    </form>
  );
}

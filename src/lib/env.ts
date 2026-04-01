import { z } from "zod";

// =============================================================================
// Server-only environment variables (never exposed to the browser)
// =============================================================================

const serverSchema = z.object({
  // Database
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Better Auth
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.url("BETTER_AUTH_URL must be a valid URL"),
  BETTER_AUTH_ADMIN_USER_IDS: z.string().optional().default(""),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
  GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),

  // Gyazo Image Hosting
  GYAZO_ACCESS_TOKEN: z.string().min(1, "GYAZO_ACCESS_TOKEN is required"),

  // Razorpay Payment Gateway
  RAZORPAY_KEY_ID: z.string().min(1, "RAZORPAY_KEY_ID is required"),
  RAZORPAY_KEY_SECRET: z.string().min(1, "RAZORPAY_KEY_SECRET is required"),
  RAZORPAY_WEBHOOK_SECRET: z
    .string()
    .min(1, "RAZORPAY_WEBHOOK_SECRET is required"),
});

// =============================================================================
// Client-side environment variables (NEXT_PUBLIC_ prefix, safe for the browser)
// =============================================================================

const clientSchema = z.object({
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z
    .string()
    .min(1, "NEXT_PUBLIC_RAZORPAY_KEY_ID is required"),
  NEXT_PUBLIC_APP_URL: z.url("NEXT_PUBLIC_APP_URL must be a valid URL"),
});

// =============================================================================
// Type exports
// =============================================================================

export type ServerEnv = z.infer<typeof serverSchema>;
export type ClientEnv = z.infer<typeof clientSchema>;

// =============================================================================
// Validation helpers
// =============================================================================

function formatZodError(label: string, error: z.ZodError): string {
  const lines: string[] = [];
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    lines.push(`  - ${path}: ${issue.message}`);
  }
  return `${label}:\n${lines.join("\n")}`;
}

// =============================================================================
// Validate and export
// =============================================================================

const serverResult = serverSchema.safeParse(process.env);
const clientResult = clientSchema.safeParse(process.env);

if (!serverResult.success || !clientResult.success) {
  const parts: string[] = [];

  if (!serverResult.success) {
    parts.push(formatZodError("Server environment variables", serverResult.error));
  }
  if (!clientResult.success) {
    parts.push(formatZodError("Client environment variables", clientResult.error));
  }

  throw new Error(
    `\n\nInvalid environment variables:\n\n${parts.join("\n\n")}\n\n` +
      "Please check your .env file against .env.example.\n"
  );
}

/**
 * Validated server-only environment variables.
 *
 * Import from `@/lib/env` in Server Components, Server Actions,
 * route handlers, and middleware only.
 */
export const serverEnv: ServerEnv = serverResult.data;

/**
 * Validated client-safe environment variables (NEXT_PUBLIC_ prefix).
 *
 * Safe to import anywhere, including Client Components.
 */
export const clientEnv: ClientEnv = clientResult.data;

/**
 * Combined environment object for convenience.
 *
 * Only import in server-side code -- the object includes server secrets.
 */
export const env: ServerEnv & ClientEnv = {
  ...serverResult.data,
  ...clientResult.data,
};

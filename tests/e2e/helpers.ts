import type { Page } from "@playwright/test";

// ---------------------------------------------------------------------------
// Test user credentials
// ---------------------------------------------------------------------------

/**
 * Generate a unique test user for each test run to avoid collisions.
 * The timestamp + random suffix ensures parallel test runs do not clash.
 */
export function createTestUser() {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: `Test User ${id}`,
    email: `test-${id}@e2e.local`,
    password: "TestPassword123!",
  };
}

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------

/**
 * Register a brand-new user via the sign-up page and wait for the redirect
 * back to the home page. Returns the credentials so they can be reused for
 * subsequent sign-in or cleanup.
 */
export async function signUpTestUser(
  page: Page,
  user: ReturnType<typeof createTestUser>,
) {
  await page.goto("/sign-up");

  await page.getByLabel("Name").fill(user.name);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm Password").fill(user.password);

  await page.getByRole("button", { name: "Create Account" }).click();

  // Wait for the redirect to the home page after successful sign-up.
  await page.waitForURL("/", { timeout: 15_000 });
}

/**
 * Sign in an existing user via the sign-in page and wait for the redirect
 * back to the home page (or the provided callbackUrl).
 */
export async function signInTestUser(
  page: Page,
  user: Pick<ReturnType<typeof createTestUser>, "email" | "password">,
  expectedRedirect = "/",
) {
  await page.goto("/sign-in");

  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);

  await page.getByRole("button", { name: "Sign In" }).click();

  // Wait for the redirect after successful sign-in.
  await page.waitForURL(expectedRedirect, { timeout: 15_000 });
}

/**
 * Sign out the current user by calling the Better Auth sign-out endpoint
 * directly. This is more reliable in tests than clicking a UI button that
 * may be inside a dropdown or conditionally rendered.
 */
export async function signOutCurrentUser(page: Page) {
  await page.evaluate(async () => {
    await fetch("/api/auth/sign-out", { method: "POST" });
  });

  // Navigate away so the client state catches up.
  await page.goto("/sign-in");
}

/**
 * Delete the test user by calling the Better Auth admin API.
 *
 * NOTE: This requires the test to be running against a server where the
 * admin API is accessible, or the user has permission to delete their own
 * account. If the deletion endpoint is not available in your configuration,
 * this function will silently succeed — the database seeding/reset strategy
 * should handle stale test users.
 */
export async function deleteTestUser(
  page: Page,
  _user: Pick<ReturnType<typeof createTestUser>, "email">,
) {
  // Better Auth does not expose a public "delete my account" endpoint by
  // default. In a real CI pipeline you would either:
  //   1. Truncate the test database between runs, or
  //   2. Expose an admin-only cleanup endpoint.
  //
  // For now we sign out, which is the minimal cleanup we can guarantee.
  // Each test run uses a unique email, so stale rows won't cause conflicts.
  await signOutCurrentUser(page);
}

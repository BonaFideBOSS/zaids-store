import { test, expect } from "@playwright/test";
import {
  createTestUser,
  signUpTestUser,
  signInTestUser,
  signOutCurrentUser,
  deleteTestUser,
} from "./helpers";

// ---------------------------------------------------------------------------
// Auth flow E2E tests
// ---------------------------------------------------------------------------

test.describe("Authentication", () => {
  // -----------------------------------------------------------------------
  // 1. Sign up with email/password -> redirect to home
  // -----------------------------------------------------------------------
  test("sign up with email and password redirects to home", async ({
    page,
  }) => {
    const user = createTestUser();

    await page.goto("/sign-up");

    // Verify the sign-up page loaded.
    await expect(
      page.getByRole("heading", { name: "Create an account" }),
    ).toBeVisible();

    // Fill in the registration form.
    await page.getByLabel("Name").fill(user.name);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password", { exact: true }).fill(user.password);
    await page.getByLabel("Confirm Password").fill(user.password);

    // Submit.
    await page.getByRole("button", { name: "Create Account" }).click();

    // After successful sign-up, the user should be redirected to "/".
    await page.waitForURL("/", { timeout: 15_000 });
    expect(page.url()).toBe("http://localhost:3000/");

    // Clean up: remove the test user.
    await deleteTestUser(page, user);
  });

  // -----------------------------------------------------------------------
  // 2. Sign in with existing credentials -> redirect to home
  // -----------------------------------------------------------------------
  test("sign in with existing credentials redirects to home", async ({
    page,
  }) => {
    const user = createTestUser();

    // Pre-condition: create the user first via the sign-up flow.
    await signUpTestUser(page, user);
    await signOutCurrentUser(page);

    // Now test the sign-in flow.
    await page.goto("/sign-in");

    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();

    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);

    await page.getByRole("button", { name: "Sign In" }).click();

    // After successful sign-in, the user should be redirected to "/".
    await page.waitForURL("/", { timeout: 15_000 });
    expect(page.url()).toBe("http://localhost:3000/");

    // Clean up.
    await deleteTestUser(page, user);
  });

  // -----------------------------------------------------------------------
  // 3. Sign in with wrong password -> error message
  // -----------------------------------------------------------------------
  test("sign in with wrong password shows error message", async ({ page }) => {
    const user = createTestUser();

    // Pre-condition: create the user so the email exists.
    await signUpTestUser(page, user);
    await signOutCurrentUser(page);

    await page.goto("/sign-in");

    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill("WrongPassword999!");

    await page.getByRole("button", { name: "Sign In" }).click();

    // The page should NOT navigate away from /sign-in.
    // An error toast or error message should appear.
    // Sonner toasts render in a [data-sonner-toaster] container with role="status".
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toBeVisible({ timeout: 10_000 });
    await expect(toast).toContainText(/fail|invalid|incorrect|wrong/i);

    // Confirm we are still on the sign-in page.
    expect(page.url()).toContain("/sign-in");

    // Clean up.
    await deleteTestUser(page, user);
  });

  // -----------------------------------------------------------------------
  // 4. Access /admin without auth -> redirect to sign-in
  // -----------------------------------------------------------------------
  test("unauthenticated access to /admin redirects to sign-in", async ({
    page,
  }) => {
    // Attempt to visit the admin page without being signed in.
    await page.goto("/admin");

    // Middleware should redirect to /sign-in with a callbackUrl query param.
    await page.waitForURL(/\/sign-in/, { timeout: 15_000 });
    expect(page.url()).toContain("/sign-in");
    expect(page.url()).toContain("callbackUrl");
  });

  // -----------------------------------------------------------------------
  // 5. Sign out -> redirect to sign-in
  // -----------------------------------------------------------------------
  test("sign out redirects to sign-in", async ({ page }) => {
    const user = createTestUser();

    // Pre-condition: create the user and sign in.
    await signUpTestUser(page, user);

    // Verify we are on the home page (signed in).
    expect(page.url()).toBe("http://localhost:3000/");

    // Sign out via the API (same approach the admin header uses).
    await page.evaluate(async () => {
      await fetch("/api/auth/sign-out", { method: "POST" });
    });

    // Navigate to a protected route to confirm session is gone.
    // Going to /admin triggers the middleware redirect.
    await page.goto("/admin");
    await page.waitForURL(/\/sign-in/, { timeout: 15_000 });
    expect(page.url()).toContain("/sign-in");
  });
});

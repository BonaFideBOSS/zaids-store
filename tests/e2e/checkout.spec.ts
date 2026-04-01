import { test, expect, type Page } from "@playwright/test";
import {
  createTestUser,
  signUpTestUser,
  signOutCurrentUser,
} from "./helpers";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * A product that is expected to exist in the seeded database. The slug must
 * match a product created by `prisma/seed.ts`. We use the Samsung Galaxy
 * Buds3 Pro because it is inexpensive (fast checkout math) and has high stock.
 */
const SEED_PRODUCT = {
  slug: "samsung-galaxy-buds3-pro",
  name: "Samsung Galaxy Buds3 Pro",
};

/**
 * Valid Indian shipping address used to fill the checkout form.
 */
const VALID_SHIPPING = {
  name: "Test Buyer",
  addressLine1: "42, MG Road",
  city: "Mumbai",
  state: "Maharashtra",
  pincode: "400001",
  phone: "9876543210",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Clear the Zustand-persisted guest cart from localStorage so every test
 * starts with an empty cart. We also clear `sessionStorage` for good measure.
 */
async function clearCartStorage(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem("zaids-store-cart");
    sessionStorage.clear();
  });
}

/**
 * Navigate to a seeded product detail page and add it to the cart.
 * Waits for the success toast before returning so the caller can
 * assert on the cart state immediately.
 */
async function addSeedProductToCart(page: Page): Promise<void> {
  await page.goto(`/products/${SEED_PRODUCT.slug}`);

  // Wait for the product page to load.
  await expect(
    page.getByRole("heading", { name: SEED_PRODUCT.name }),
  ).toBeVisible({ timeout: 15_000 });

  // Click "Add to Cart" button.
  await page.getByRole("button", { name: "Add to Cart" }).click();

  // Wait for the success toast confirming the item was added.
  const toast = page.locator("[data-sonner-toast]");
  await expect(toast).toBeVisible({ timeout: 10_000 });
  await expect(toast).toContainText(/added to cart/i);
}

/**
 * Fill the shipping address section of the checkout form with the
 * provided data. Field IDs follow the `shipping-<field>` convention
 * used by the `CheckoutForm` component.
 */
async function fillShippingForm(
  page: Page,
  data: typeof VALID_SHIPPING,
): Promise<void> {
  await page.locator("#shipping-name").fill(data.name);
  await page.locator("#shipping-addressLine1").fill(data.addressLine1);
  await page.locator("#shipping-city").fill(data.city);
  await page.locator("#shipping-state").selectOption(data.state);
  await page.locator("#shipping-pincode").fill(data.pincode);
  await page.locator("#shipping-phone").fill(data.phone);
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

test.describe("Checkout Flow", () => {
  /**
   * Before each test: visit the home page to ensure localStorage is
   * accessible, then clear the persisted cart so every test starts fresh.
   */
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await clearCartStorage(page);
    // Reload so the Zustand store re-hydrates from the (now empty) storage.
    await page.reload();
  });

  // -------------------------------------------------------------------------
  // 1. Add product to cart -> cart shows item
  // -------------------------------------------------------------------------
  test("add product to cart and verify it appears in the cart page", async ({
    page,
  }) => {
    // Add the seeded product.
    await addSeedProductToCart(page);

    // The header cart badge should now show "1".
    const cartLink = page.getByLabel(/shopping cart/i);
    await expect(cartLink).toBeVisible();
    // The badge is rendered inside the cart link as a child Badge component.
    const badge = cartLink.locator("span").filter({ hasText: /^1$/ });
    await expect(badge).toBeVisible({ timeout: 5_000 });

    // Navigate to the cart page.
    await page.goto("/cart");

    // Verify the page heading is visible.
    await expect(
      page.getByRole("heading", { name: "Shopping Cart" }),
    ).toBeVisible();

    // Verify the product name appears in the cart items list.
    await expect(page.getByText(SEED_PRODUCT.name)).toBeVisible({
      timeout: 5_000,
    });

    // The Order Summary card should display the subtotal for 1 item.
    await expect(page.getByText(/1 item/i)).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // 2. Proceed to checkout -> form displays
  // -------------------------------------------------------------------------
  test("proceed to checkout from cart displays checkout form", async ({
    page,
  }) => {
    // Pre-condition: create a test user and sign in so checkout allows access.
    const user = createTestUser();
    await signUpTestUser(page, user);

    // Clear cart after sign-up (sign-up redirects to home).
    await clearCartStorage(page);
    await page.reload();

    // Add product to cart.
    await addSeedProductToCart(page);

    // Go to the cart page and click "Proceed to Checkout".
    await page.goto("/cart");
    await expect(
      page.getByRole("heading", { name: "Shopping Cart" }),
    ).toBeVisible();

    await page.getByRole("link", { name: /proceed to checkout/i }).click();

    // Should navigate to the checkout page.
    await page.waitForURL("/checkout", { timeout: 15_000 });

    // The checkout heading should be visible.
    await expect(
      page.getByRole("heading", { name: "Checkout" }),
    ).toBeVisible();

    // The shipping address card should be visible with its fields.
    await expect(
      page.getByRole("heading", { name: "Shipping Address" }),
    ).toBeVisible();

    // Verify key shipping form fields are present.
    await expect(page.locator("#shipping-name")).toBeVisible();
    await expect(page.locator("#shipping-addressLine1")).toBeVisible();
    await expect(page.locator("#shipping-city")).toBeVisible();
    await expect(page.locator("#shipping-state")).toBeVisible();
    await expect(page.locator("#shipping-pincode")).toBeVisible();
    await expect(page.locator("#shipping-phone")).toBeVisible();

    // The "Place Order" submit button should be present.
    await expect(
      page.getByRole("button", { name: /place order/i }),
    ).toBeVisible();

    // Clean up.
    await signOutCurrentUser(page);
  });

  // -------------------------------------------------------------------------
  // 3. Fill shipping info -> form validates (valid + invalid)
  // -------------------------------------------------------------------------
  test("checkout form validates required shipping fields", async ({ page }) => {
    // Create and sign in a test user.
    const user = createTestUser();
    await signUpTestUser(page, user);

    // Clear cart and add a product.
    await clearCartStorage(page);
    await page.reload();
    await addSeedProductToCart(page);

    // Navigate directly to checkout.
    await page.goto("/checkout");
    await page.waitForURL("/checkout", { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: "Checkout" }),
    ).toBeVisible();

    // --- Attempt to submit with empty fields ---
    await page.getByRole("button", { name: /place order/i }).click();

    // Validation errors should appear (role="alert" elements).
    const alerts = page.locator('[role="alert"]');
    await expect(alerts.first()).toBeVisible({ timeout: 5_000 });

    // There should be multiple validation error messages (at least for
    // name, address, city, state, pincode, phone).
    const alertCount = await alerts.count();
    expect(alertCount).toBeGreaterThanOrEqual(5);

    // --- Now fill in valid shipping data ---
    await fillShippingForm(page, VALID_SHIPPING);

    // After filling all fields, the field-level validation errors should
    // clear as the user types. We verify by checking that the specific
    // "required" errors are gone.
    await expect(
      page.locator('[role="alert"]').filter({ hasText: /is required/i }),
    ).toHaveCount(0, { timeout: 5_000 });

    // Submit the form with valid data. The form will try to call
    // /api/payments/create-order. We intercept this to avoid hitting
    // Razorpay in the test environment.
    await page.route("**/api/payments/create-order", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          orderId: "order_test_123",
          amount: 999900,
        }),
      });
    });

    await page.getByRole("button", { name: /place order/i }).click();

    // The button should transition to a loading/processing state.
    await expect(
      page.getByRole("button", { name: /processing/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Clean up.
    await signOutCurrentUser(page);
  });

  // -------------------------------------------------------------------------
  // 4. Empty cart -> shows empty message
  // -------------------------------------------------------------------------
  test("empty cart page shows empty message with continue shopping link", async ({
    page,
  }) => {
    // Navigate directly to the cart page without adding anything.
    await page.goto("/cart");

    // The page heading should be visible.
    await expect(
      page.getByRole("heading", { name: "Shopping Cart" }),
    ).toBeVisible();

    // The "Your cart is empty" message should be displayed.
    await expect(
      page.getByRole("heading", { name: /your cart is empty/i }),
    ).toBeVisible({ timeout: 5_000 });

    // The "Continue Shopping" link should be present and point to /products.
    const continueLink = page.getByRole("link", {
      name: /continue shopping/i,
    });
    await expect(continueLink).toBeVisible();
    await expect(continueLink).toHaveAttribute("href", "/products");

    // Click the link and verify navigation to the products page.
    await continueLink.click();
    await page.waitForURL("/products", { timeout: 10_000 });
    await expect(
      page.getByRole("heading", { name: "Products" }),
    ).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // 5. Cart item count updates correctly when adding multiple items
  // -------------------------------------------------------------------------
  test("cart item count updates after adding products", async ({ page }) => {
    // Add the product once.
    await addSeedProductToCart(page);

    // Header badge should show "1".
    const cartLink = page.getByLabel(/shopping cart/i);
    const badge = cartLink.locator("span").filter({ hasText: /^\d+$/ });
    await expect(badge).toHaveText("1", { timeout: 5_000 });

    // Dismiss the toast (wait for it to auto-dismiss or navigate away).
    // Navigate to the product page again and add a second unit.
    await page.goto(`/products/${SEED_PRODUCT.slug}`);
    await expect(
      page.getByRole("heading", { name: SEED_PRODUCT.name }),
    ).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "Add to Cart" }).click();

    // Wait for the success toast.
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast.first()).toBeVisible({ timeout: 10_000 });

    // Header badge should now show "2".
    await expect(badge).toHaveText("2", { timeout: 5_000 });

    // Navigate to cart and verify the quantity is reflected.
    await page.goto("/cart");
    await expect(page.getByText(/2 items/i)).toBeVisible({ timeout: 5_000 });
  });
});

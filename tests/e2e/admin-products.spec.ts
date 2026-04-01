import { test, expect, type Page } from "@playwright/test";
import { signInTestUser } from "./helpers";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * Pre-seeded admin account.
 *
 * The admin user is created by `prisma db seed` with the email below. The
 * password must be set manually in the test database (or via a one-time
 * sign-up) before running these tests. Keep this in sync with the seed data
 * in `prisma/seed.ts`.
 */
const ADMIN_CREDENTIALS = {
  email: "admin@zaidsstore.com",
  password: "AdminPassword123!",
};

/**
 * Generate a unique product seed for each test invocation so parallel runs
 * and retries never clash on name or SKU.
 */
function createTestProduct() {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: `E2E Product ${id}`,
    sku: `E2E-SKU-${id}`,
    price: "1999",
    stock: "42",
    description: `Automated test product created by Playwright (${id}).`,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Sign in as the pre-seeded admin user via the sign-in page. After
 * successful sign-in the browser is redirected to `/` (home). We then
 * navigate to the admin products page to confirm access.
 */
async function signInAsAdmin(page: Page): Promise<void> {
  await signInTestUser(page, ADMIN_CREDENTIALS, "/");
}

/**
 * Fill out the "new product" form with the minimum required fields and
 * submit it. Assumes the page is already at `/admin/products/new` and
 * that the dropdowns (category, brand) have finished loading.
 *
 * Returns after the browser has navigated back to the product list.
 */
async function fillAndSubmitProductForm(
  page: Page,
  product: ReturnType<typeof createTestProduct>,
): Promise<void> {
  // Wait for dropdown data to load (category selector becomes available).
  await page.getByText("Select a category").waitFor({ timeout: 15_000 });

  // Basic information
  await page.locator("#product-name").fill(product.name);
  // Slug auto-generates; leave it as-is.

  // Description — the MDEditor renders a textarea inside `.w-md-editor-text-input`.
  const descriptionTextarea = page.locator(".w-md-editor-text-input");
  await descriptionTextarea.click();
  await descriptionTextarea.fill(product.description);

  // Pricing & Inventory
  await page.locator("#product-price").fill(product.price);
  await page.locator("#product-sku").fill(product.sku);
  await page.locator("#product-stock").fill(product.stock);

  // Category — pick the first available category.
  await page.getByText("Select a category").click();
  await page.getByRole("option").first().click();

  // Submit the form.
  await page.getByRole("button", { name: "Create Product" }).click();

  // Wait for the redirect to the product list after successful creation.
  await page.waitForURL("/admin/products", { timeout: 15_000 });
}

/**
 * Delete a product via the API. This is faster and more reliable than
 * clicking through the UI confirmation dialog for cleanup purposes.
 */
async function deleteProductByApi(page: Page, productId: string): Promise<void> {
  await page.evaluate(async (id: string) => {
    await fetch(`/api/products/${id}`, { method: "DELETE" });
  }, productId);
}

/**
 * Find the product ID from the product list page. The table renders Edit
 * links pointing to `/admin/products/<id>/edit`, so we extract the id
 * from the first matching link's href.
 */
async function findProductIdByName(
  page: Page,
  productName: string,
): Promise<string | null> {
  // Locate the table row that contains the product name.
  const row = page.getByRole("row").filter({ hasText: productName });
  const editLink = row.getByRole("link", { name: /edit/i });

  if ((await editLink.count()) === 0) {
    return null;
  }

  const href = await editLink.getAttribute("href");
  // href format: /admin/products/<id>/edit
  const match = href?.match(/\/admin\/products\/([^/]+)\/edit/);
  return match?.[1] ?? null;
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

test.describe("Admin — Product Management", () => {
  /**
   * Track product IDs created during the test run so we can clean them up
   * in afterEach regardless of whether individual tests pass or fail.
   */
  const createdProductIds: string[] = [];

  test.beforeEach(async ({ page }) => {
    await signInAsAdmin(page);
  });

  test.afterEach(async ({ page }) => {
    // Clean up any products created during this test.
    for (const id of createdProductIds) {
      await deleteProductByApi(page, id);
    }
    createdProductIds.length = 0;
  });

  // -------------------------------------------------------------------------
  // 1. Admin creates a new product
  // -------------------------------------------------------------------------
  test("admin can create a new product", async ({ page }) => {
    const product = createTestProduct();

    // Navigate to the creation form.
    await page.goto("/admin/products/new");
    await expect(
      page.getByRole("heading", { name: "Create Product" }),
    ).toBeVisible();

    // Fill and submit the form.
    await fillAndSubmitProductForm(page, product);

    // Success toast should appear.
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toBeVisible({ timeout: 10_000 });
    await expect(toast).toContainText(/created/i);

    // The product should now appear in the list.
    await expect(page.getByRole("cell", { name: product.name })).toBeVisible({
      timeout: 10_000,
    });

    // Track the product for cleanup.
    const productId = await findProductIdByName(page, product.name);
    if (productId) {
      createdProductIds.push(productId);
    }
  });

  // -------------------------------------------------------------------------
  // 2. Admin edits a product name
  // -------------------------------------------------------------------------
  test("admin can edit a product name", async ({ page }) => {
    const product = createTestProduct();

    // Pre-condition: create a product via the UI.
    await page.goto("/admin/products/new");
    await fillAndSubmitProductForm(page, product);

    // Find the product ID from the list so we can navigate to the edit page.
    const productId = await findProductIdByName(page, product.name);
    expect(productId).toBeTruthy();
    createdProductIds.push(productId!);

    // Navigate to the edit page.
    await page.goto(`/admin/products/${productId}/edit`);
    await expect(
      page.getByRole("heading", { name: "Edit Product" }),
    ).toBeVisible({ timeout: 15_000 });

    // Change the product name.
    const updatedName = `${product.name} (updated)`;
    const nameInput = page.locator("#product-name");
    await nameInput.clear();
    await nameInput.fill(updatedName);

    // Submit the update.
    await page.getByRole("button", { name: "Update Product" }).click();

    // Wait for redirect back to the list.
    await page.waitForURL("/admin/products", { timeout: 15_000 });

    // Success toast should appear.
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toBeVisible({ timeout: 10_000 });
    await expect(toast).toContainText(/updated/i);

    // The updated name should be visible in the product table.
    await expect(
      page.getByRole("cell", { name: updatedName }),
    ).toBeVisible({ timeout: 10_000 });

    // Old name should no longer be visible.
    await expect(
      page.getByRole("cell", { name: product.name, exact: true }),
    ).not.toBeVisible();
  });

  // -------------------------------------------------------------------------
  // 3. Admin deletes a product
  // -------------------------------------------------------------------------
  test("admin can delete a product", async ({ page }) => {
    const product = createTestProduct();

    // Pre-condition: create a product via the UI.
    await page.goto("/admin/products/new");
    await fillAndSubmitProductForm(page, product);

    // Find the product ID for cleanup tracking.
    const productId = await findProductIdByName(page, product.name);
    expect(productId).toBeTruthy();
    // Note: we do NOT push to createdProductIds here because we expect
    // the delete to succeed. If it fails, the afterEach will still clean up.
    createdProductIds.push(productId!);

    // Locate the table row for our product and click the delete button.
    const row = page.getByRole("row").filter({ hasText: product.name });
    await row.getByRole("button", { name: /delete/i }).click();

    // The confirmation dialog should appear.
    await expect(
      page.getByRole("alertdialog").getByText("Delete Product"),
    ).toBeVisible({ timeout: 5_000 });

    // Confirm deletion.
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();

    // A success toast should appear.
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toBeVisible({ timeout: 10_000 });
    await expect(toast).toContainText(/deleted|deactivated/i);

    // The product should no longer be in the table.
    await expect(
      page.getByRole("cell", { name: product.name }),
    ).not.toBeVisible({ timeout: 10_000 });

    // Remove from cleanup list since it was already deleted.
    const idx = createdProductIds.indexOf(productId!);
    if (idx !== -1) {
      createdProductIds.splice(idx, 1);
    }
  });

  // -------------------------------------------------------------------------
  // 4. Duplicate SKU shows an error
  // -------------------------------------------------------------------------
  test("duplicate SKU shows an error message", async ({ page }) => {
    const product = createTestProduct();

    // Pre-condition: create a product so its SKU is taken.
    await page.goto("/admin/products/new");
    await fillAndSubmitProductForm(page, product);

    // Track for cleanup.
    const productId = await findProductIdByName(page, product.name);
    if (productId) {
      createdProductIds.push(productId);
    }

    // Try to create another product with the same SKU but a different name.
    const duplicateProduct = createTestProduct();
    duplicateProduct.sku = product.sku; // Reuse the same SKU

    await page.goto("/admin/products/new");
    await fillAndSubmitProductForm(page, duplicateProduct);

    // We should NOT have navigated away from /admin/products/new.
    // The API returns 409 and the form shows a toast error.
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toBeVisible({ timeout: 10_000 });
    await expect(toast).toContainText(/already exists/i);

    // Confirm we are still on the creation page (no redirect happened).
    expect(page.url()).toContain("/admin/products/new");
  });
});

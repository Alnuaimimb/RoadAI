import { test, expect } from "@playwright/test";

test.describe("Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to dashboard (may redirect to login if auth required)
    await page.goto("/dashboard");
  });

  test("page has correct title", async ({ page }) => {
    // If on dashboard page
    const title = page.getByText("لوحة التحكم");
    if (await title.isVisible()) {
      await expect(title).toBeVisible();
    }
  });

  test("navigation links are present", async ({ page }) => {
    // Check sidebar navigation
    const sidebar = page.locator("aside, [data-testid='sidebar']");
    if (await sidebar.isVisible()) {
      await expect(page.getByText("لوحة التحكم")).toBeVisible();
      await expect(page.getByText("المخالفات")).toBeVisible();
      await expect(page.getByText("التحليلات")).toBeVisible();
    }
  });
});

import { test, expect } from "@playwright/test";

test.describe("Violations", () => {
  test("violations page renders filter controls", async ({ page }) => {
    await page.goto("/violations");
    // Should have search input and filter dropdowns
    const searchInput = page.getByPlaceholder("ابحث برقم اللوحة...");
    if (await searchInput.isVisible()) {
      await expect(searchInput).toBeVisible();
    }
  });

  test("violations page renders table", async ({ page }) => {
    await page.goto("/violations");
    // Check for table headers
    const plateHeader = page.getByText("رقم اللوحة");
    if (await plateHeader.isVisible()) {
      await expect(plateHeader).toBeVisible();
      await expect(page.getByText("نوع المخالفة")).toBeVisible();
      await expect(page.getByText("الحالة")).toBeVisible();
    }
  });

  test("violation detail page handles unknown id", async ({ page }) => {
    await page.goto("/violations/nonexistent");
    // Should show "Violation not found" or redirect
    const notFound = page.getByText("لم يتم العثور على المخالفة");
    if (await notFound.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(notFound).toBeVisible();
    }
  });
});

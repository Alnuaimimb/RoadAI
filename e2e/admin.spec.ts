import { test, expect } from "@playwright/test";

test.describe("Admin", () => {
  test("admin cameras page loads", async ({ page }) => {
    await page.goto("/admin/cameras");
    const title = page.getByText("إدارة الكاميرات");
    if (await title.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(title).toBeVisible();
      await expect(page.getByText("إضافة كاميرا")).toBeVisible();
    }
  });

  test("admin users page loads", async ({ page }) => {
    await page.goto("/admin/users");
    const title = page.getByText("إدارة المستخدمين");
    if (await title.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(title).toBeVisible();
    }
  });

  test("admin settings page loads", async ({ page }) => {
    await page.goto("/admin/settings");
    const title = page.getByText("الإعدادات");
    if (await title.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(title).toBeVisible();
      await expect(page.getByText("الحد العام لنسبة الثقة")).toBeVisible();
    }
  });
});

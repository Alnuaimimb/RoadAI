import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("can toggle language on login page", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.removeItem("roadwatch-locale");
    });

    await page.goto("/login");

    await expect(
      page.getByRole("button", { name: "Switch language to English" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Switch language to English" }).click();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

    await page.getByRole("button", { name: "تبديل اللغة إلى العربية" }).click();
    await expect(page.getByLabel("البريد الإلكتروني")).toBeVisible();
    await expect(page.getByLabel("كلمة المرور")).toBeVisible();
    await expect(page.getByRole("button", { name: "تسجيل الدخول" })).toBeVisible();
  });

  test("login page renders correctly", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("RoadWatch")).toBeVisible();
    await expect(page.getByLabel("البريد الإلكتروني")).toBeVisible();
    await expect(page.getByLabel("كلمة المرور")).toBeVisible();
    await expect(page.getByRole("button", { name: "تسجيل الدخول" })).toBeVisible();
  });

  test("shows error on invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("البريد الإلكتروني").fill("wrong@example.com");
    await page.getByLabel("كلمة المرور").fill("wrongpassword");
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    // Should show error message (Firebase auth error or custom error)
    await expect(page.locator(".bg-red-500\\/10")).toBeVisible({ timeout: 10000 });
  });

  test("redirects unauthenticated users to login", async ({ page }) => {
    await page.goto("/dashboard");
    // Should eventually redirect to login
    await expect(page).toHaveURL(/login/, { timeout: 10000 });
  });
});

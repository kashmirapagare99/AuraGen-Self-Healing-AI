import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) => route.abort());
});

test("identifies the current page and exposes the mobile navigation disclosure", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const toggle = page.getByRole("button", { name: "Toggle navigation menu" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  const menuId = await toggle.getAttribute("aria-controls");
  expect(menuId).toBeTruthy();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const menu = page.getByRole("navigation", { name: "Main navigation" });
  await expect(menu).toHaveAttribute("id", menuId!);
  await expect(menu.getByRole("link", { name: "Demo" })).toHaveAttribute("aria-current", "page");
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Demo" }))
    .toHaveAttribute("aria-current", "page");
  await page.goto("/dashboard");
  await expect(page.getByRole("navigation", { name: "Workspaces" }).getByRole("link", { name: /Dashboard/ }))
    .toHaveAttribute("aria-current", "page");
});

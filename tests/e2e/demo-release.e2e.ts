import { expect, test } from "@playwright/test";

test("shows contextual help in the guided demo and keeps LLM trials disabled", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("option", { name: "Isolated LLM request" })).toBeDisabled();
  await page.getByLabel("Scenario").selectOption("invalid_spec");
  await page.getByRole("button", { name: "Run scenario" }).click();
  await page.getByRole("button", { name: "Try guided layout" }).click();
  const income = page.getByRole("textbox", { name: /Monthly income/ });
  await expect(income).toHaveAccessibleDescription("Enter your income as a monthly amount before deductions.");
  await expect(page.getByText("Enter your income as a monthly amount before deductions.")).toBeVisible();
});

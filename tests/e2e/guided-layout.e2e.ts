import { expect, test } from "@playwright/test";
import { DEFAULT_ADAPTIVE_UI_SPEC } from "../../src/types/ui-spec";

test("opens one-question mode with maximum-length step IDs and without AbortSignal.any", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(AbortSignal, "any", { value: undefined }));
  await page.route("**/api/adaptive-ui", async (route) => {
    await route.fulfill({
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "content-type",
        "access-control-allow-methods": "POST,OPTIONS",
      },
      json: {
        reason: "hesitation",
        uiSpec: {
          mode: "one_question",
          steps: DEFAULT_ADAPTIVE_UI_SPEC.steps.map((step) =>
            step.id === "review" ? step : { ...step, id: step.id.padEnd(40, "x") }
          ),
        },
      },
    });
  });
  await page.goto("/application");
  await page.getByLabel("Allow privacy-safe interaction tracking").check();
  await page.getByRole("button", { name: "Switch to Simplified Wizard" }).click();
  await expect(page.getByRole("heading", { name: "Full name", exact: true })).toBeVisible();
  await page.getByLabel("Full name").fill("Example Applicant");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Email address", exact: true })).toBeFocused();
});

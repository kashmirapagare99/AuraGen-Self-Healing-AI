import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) => route.abort());
});

test("preserves the application draft through adaptive review and return", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.getByRole("link", { name: "Explore Dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole("link", { name: "Financial Application" }).first().click();
  await expect(page).toHaveURL(/\/application$/);

  await page.getByLabel("Allow privacy-safe interaction tracking").check();
  await page.getByLabel("Full name").fill("Playwright Applicant");
  await page.getByLabel("Email address").fill("applicant@example.test");

  const submitButton = page.getByRole("button", {
    name: "Validate application",
  });
  await submitButton.click();
  await submitButton.click();
  await submitButton.click();

  await expect(page.getByText(/guided layout help/i)).toBeVisible();
  await page.getByRole("button", { name: "Not now" }).click();
  await submitButton.click();
  await expect(page.getByText(/guided layout help/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Switch to Simplified Wizard" }).click();
  await expect(page).toHaveURL(/\/simplified$/);

  await expect(page.getByLabel("Full name")).toHaveValue(
    "Playwright Applicant"
  );
  await expect(page.getByLabel("Email address")).toHaveValue(
    "applicant@example.test"
  );
  await page.getByLabel("Phone number").fill("4155550100");
  await page.getByLabel("Date of birth").fill("1988-01-12");
  await page
    .getByLabel("Residential address")
    .fill("123 Example Street, Test City");

  await page.getByRole("button", { name: "Continue" }).click();
  const financialHeading = page.getByRole("heading", {
    name: "Financial information",
  });
  await expect(financialHeading).toBeFocused();
  await page.getByRole("button", { name: "Continue" }).click();

  await page
    .getByLabel("Application purpose")
    .fill("Testing draft preservation through the review step.");
  await page
    .getByLabel("I agree to the terms and conditions")
    .check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", { name: "Review your application" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Validate application" }).click();
  await page.getByRole("link", { name: "Back to Complex Form" }).click();
  await expect(page).toHaveURL(/\/application$/);
  await expect(page.getByRole("heading", { name: "Complex Financial Application" })).toBeFocused();
  await expect(page.getByLabel("Full name")).toHaveValue(
    "Playwright Applicant"
  );
  await expect(page.getByLabel("Email address")).toHaveValue(
    "applicant@example.test"
  );
});

test("shows live charts, accessibility preferences, and responsive layouts", async ({
  page,
}) => {
  await page.goto("/analytics");
  const charts = page
    .getByRole("region", { name: "Session signals over time" })
    .getByRole("img");
  await expect(charts).toHaveCount(4);

  await page.getByLabel("Font size").selectOption("large");
  await page.getByLabel("Theme").selectOption("dark");
  await page.getByLabel("High contrast").check();
  await expect(page.locator(".a11y-large")).toHaveCount(1);
  await expect(page.locator(".a11y-dark")).toHaveCount(1);
  await expect(page.locator(".a11y-high-contrast")).toHaveCount(1);

  const exportLink = page.getByRole("link", {
    name: "Export before/after CSV",
  });
  await expect(exportLink).toHaveAttribute(
    "download",
    "auragen-before-after-metrics.csv"
  );
  await expect(exportLink).toHaveAttribute(
    "href",
    /^data:text\/csv;charset=utf-8,/
  );
  const downloadPromise = page.waitForEvent("download");
  await exportLink.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    "auragen-before-after-metrics.csv"
  );

  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(horizontalOverflow).toBe(false);
  }
});

test("a scripted demo leaves the live draft and analytics untouched", async ({ page }) => {
  let adaptationsSent = 0;
  await page.route("**/api/adaptive-ui", async (route) => {
    adaptationsSent += 1;
    await route.abort();
  });
  await page.goto("/application");
  await page.getByLabel("Full name").fill("Live Draft");
  await page.getByRole("link", { name: /demo/i }).first().click();
  await expect(page).toHaveURL(/\/demo$/);
  await page.getByLabel("Scenario").selectOption("invalid_spec");
  await page.getByRole("button", { name: "Run scenario" }).click();
  await page.getByLabel("Monthly income").fill("4200");
  await page.getByRole("button", { name: "Try guided layout" }).click();
  await expect(page.getByText(/Simulated invalid specification/)).toBeVisible();
  await expect(page.getByLabel("Monthly income")).toHaveValue("4200");
  await page.getByRole("button", { name: "Return to original layout" }).click();
  await expect(page.getByLabel("Monthly income")).toHaveValue("4200");
  await page.getByRole("link", { name: "Financial Application" }).first().click();
  await expect(page.getByLabel("Full name")).toHaveValue("Live Draft");
  expect(adaptationsSent).toBe(0);
  await page.getByRole("link", { name: /dashboard/i }).first().click();
  await expect(page.getByText("No adaptation decision recorded in this session.")).toBeVisible();
});

test("exports a participant trial independently from simulation", async ({ page }) => {
  await page.goto("/demo");
  await page.getByLabel("Trial mode").selectOption("rules");
  await page.getByRole("button", { name: "Start anonymous trial" }).click();
  await page.getByRole("button", { name: "Validate task" }).click();
  await page.getByRole("button", { name: "Validate task" }).click();
  await page.getByRole("button", { name: "Try guided layout" }).click();
  await expect(page.getByText(/Source: Local fallback/)).toBeVisible();
  await page.getByLabel("Monthly income").fill("4200");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel(/Requested amount/).fill("6000");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel("Application purpose").fill("Training course");
  await page.getByLabel("Task difficulty").selectOption("easy");
  await page.getByRole("button", { name: "Validate task" }).click();
  await expect(page.getByText("1 participant trial records in this session.")).toBeVisible();
  const href = await page.getByRole("link", { name: "Export evaluation CSV" }).getAttribute("href");
  const csv = decodeURIComponent(href?.split(",")[1] ?? "");
  expect(csv).toContain('"Local rules-based adaptation"');
  expect(csv).toContain('"Local fallback"');
  expect(csv).not.toContain("Training course");
});

test("withdrawal cancels a pending adaptive request and keeps the draft", async ({ page }) => {
  let started!: () => void;
  let release!: () => void;
  const requestStarted = new Promise<void>((resolve) => { started = resolve; });
  const finishRequest = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/adaptive-ui", async (route) => {
    if (route.request().method() !== "POST") {
      await route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "content-type",
        "access-control-allow-methods": "POST,OPTIONS",
      } });
      return;
    }
    started();
    await finishRequest;
    await route.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" } }).catch(() => {});
  });

  await page.goto("/application");
  const consent = page.getByLabel("Allow privacy-safe interaction tracking");
  await consent.check();
  await page.getByLabel("Full name").fill("Consent Test Draft");
  await page.getByRole("button", { name: "Switch to Simplified Wizard" }).click();
  try {
    await requestStarted;
    await consent.uncheck();
  } finally {
    release();
  }
  await expect(page.getByRole("button", { name: "Switch to Simplified Wizard" })).toBeEnabled();
  await expect(page).toHaveURL(/\/application$/);
  await expect(page.getByLabel("Full name")).toHaveValue("Consent Test Draft");
  await page.getByRole("link", { name: "Dashboard", exact: true }).first().click();
  await expect(page.getByRole("region", { name: "Latest live adaptation" }).getByText("canceled", { exact: true })).toBeVisible();
});

test("reports one comparable outcome without transmitting the draft", async ({ page }) => {
  const outcomes: unknown[] = [];
  await page.route("**/api/metrics/outcome", async (route) => {
    if (route.request().method() === "POST") outcomes.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "POST,OPTIONS",
    } });
  });
  await page.clock.install();
  await page.goto("/application");
  await page.getByLabel("Allow privacy-safe interaction tracking").check();
  await page.getByLabel("Full name").fill("Fictional Outcome Draft");
  await page.clock.fastForward(6000);
  const validate = page.getByRole("button", { name: "Validate application" });
  for (let attempt = 0; attempt < 3; attempt++) {
    await validate.click();
    await page.clock.fastForward(100);
  }
  await page.getByRole("button", { name: "Simplify my form" }).click();
  await expect(page).toHaveURL(/\/simplified$/);
  await expect(page.getByText(/review|observing/i).filter({ hasText: "seconds of consented interactions" })).toBeVisible();
  await page.getByLabel("Full name").focus();
  await page.getByLabel("Email address").focus();
  await page.clock.fastForward(100);
  await page.getByLabel("Phone number").focus();
  await page.clock.fastForward(31_000);
  await expect(page.getByText(/Lower friction proxy score/)).toBeVisible();
  await expect.poll(() => outcomes.length).toBe(1);
  expect(outcomes[0]).toEqual({
    reason: "validation_errors",
    mode: "wizard",
    beforeScore: expect.any(Number),
    afterScore: 0,
  });
  await page.clock.fastForward(31_000);
  expect(outcomes).toHaveLength(1);

  await page.getByLabel("Email address").fill("applicant@example.test");
  await page.getByLabel("Phone number").fill("4155550100");
  await page.getByLabel("Date of birth").fill("1988-01-12");
  await page.getByLabel("Residential address").fill("123 Example Street, Test City");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Application purpose").fill("Testing completion after the observation.");
  await page.getByLabel("I agree to the terms and conditions").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Validate application" }).click();
  await expect(page.getByText(/passed local validation/)).toBeVisible();
  await page.getByRole("link", { name: "Friction Analytics" }).first().click();
  const href = await page.getByRole("link", { name: "Export before/after CSV" }).getAttribute("href");
  const csv = decodeURIComponent(href?.split(",")[1] ?? "");
  expect(csv).toContain('"Completed by window end","false","false"');
  expect(csv).toContain('"Eventual completion","","true"');
});

test("a late opt-in cannot supply an unconsented baseline and eventual completion is tracked", async ({ page }) => {
  await page.clock.install();
  await page.goto("/application");
  await page.clock.fastForward(10_000);
  await page.getByLabel("Allow privacy-safe interaction tracking").check();
  await page.getByLabel("Full name").fill("Example Applicant");
  await page.getByLabel("Email address").fill("applicant@example.test");
  await page.getByLabel("Phone number").fill("4155550100");
  await page.getByLabel("Date of birth").fill("1988-01-12");
  await page.getByLabel("Residential address").fill("123 Example Street, Test City");
  await page.getByRole("button", { name: "Switch to Simplified Wizard" }).click();
  await expect(page.getByText(/Inconclusive. A comparable pair/)).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Application purpose").fill("Testing eventual completion.");
  await page.getByLabel("I agree to the terms and conditions").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Validate application" }).click();
  await expect(page.getByText(/passed local validation/)).toBeVisible();
  await page.getByRole("link", { name: "Friction Analytics" }).first().click();
  const href = await page.getByRole("link", { name: "Export before/after CSV" }).getAttribute("href");
  const csv = decodeURIComponent(href?.split(",")[1] ?? "");
  expect(csv).toContain('"Eventual completion","","true"');
});

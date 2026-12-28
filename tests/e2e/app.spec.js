import { expect, test } from "@playwright/test";
import { DATASET_ASSERTIONS } from "../../demo/data/dataset-assertions.js";

test("initializes filter controls from the URL", async ({ page }) => {
  await page.goto("/?status=healthy&name=Kanchan&type=Small+Tree");

  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("healthy");
  await expect(
    page.locator('[data-test="filter-species"] [data-test="filter-select"]'),
  ).toHaveValue("Kanchan");
  await expect(
    page.locator('[data-test="filter-type"] [data-test="filter-select"]'),
  ).toHaveValue("Small Tree");
});

test("opens the pit identified by the URL", async ({ page }) => {
  await page.goto("/?pitId=AVENUE-1");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();
  await expect(page.locator('[data-test="pit-title"]')).toContainText(
    "Kanchan",
  );
});

test("does not open a pit hidden by the initial URL filters", async ({
  page,
}) => {
  await page.goto("/?status=weak&pitId=AVENUE-1");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeHidden();
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(
    DATASET_ASSERTIONS.statusCounts.weak,
  );
  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("weak");
});

test("ignores an unknown pit ID in the initial URL", async ({ page }) => {
  await page.goto("/?pitId=not-a-real-pit");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeHidden();
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(
    DATASET_ASSERTIONS.pitCount,
  );
});

test("clearing the opened pit URL parameter closes the dialog", async ({
  page,
}) => {
  await page.goto("/?pitId=AVENUE-1");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();
  await page.locator('[data-test="modal-close"]').click();

  await expect(page.locator('[data-test="pit-dialog"]')).toBeHidden();
  await expect(page).not.toHaveURL(/pitId=/);
});

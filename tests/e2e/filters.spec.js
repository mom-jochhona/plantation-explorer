import { expect, test } from "@playwright/test";
import { DATASET_ASSERTIONS } from "../../demo/data/dataset-assertions.js";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("composes the filter panel and map inside the explorer with the modal as a sibling", async ({
  page,
}) => {
  const explorer = page.locator('[data-test="plantation-explorer"]');

  await expect(explorer.locator("filter-panel")).toHaveCount(1);
  await expect(explorer.locator('[data-test="filters-container"]')).toHaveCount(
    1,
  );
  await expect(explorer.locator('[data-test="map-component"]')).toHaveCount(1);
  await expect(explorer.locator('[data-test="map"]')).toHaveCount(1);
  await expect(explorer.locator("pit-modal")).toHaveCount(0); // TODO: To be removed
  await expect(page.locator("body > pit-modal")).toHaveCount(1);
});

test("initializes the filter controls and displays the total pit count", async ({
  page,
}) => {
  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    `${DATASET_ASSERTIONS.pitCount} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator('[data-test="filter-results"]')).toHaveCount(1);
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(
    DATASET_ASSERTIONS.pitCount,
  );
});

test("filtering updates the result count and visible map markers", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();
  await page
    .locator('[data-test="filter-status"] [data-test="filter-select"]')
    .selectOption("weak");

  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    `${DATASET_ASSERTIONS.statusCounts.weak} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(
    DATASET_ASSERTIONS.statusCounts.weak,
  );
  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("weak");
  await expect(page).toHaveURL(/status=weak/);
  await expect(page.locator('[data-test="active-filter-count"]')).toHaveText(
    "1",
  );
  await expect(page.locator('[data-test="clear-filters"]')).toBeVisible();
});

test("filters pits by plantation date and restores the filter from the URL", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();

  const plantationDateFilter = page.locator(
    '[data-test="filter-plantation-date"] [data-test="filter-select"]',
  );

  await expect(
    plantationDateFilter.locator(
      '[data-test="filter-option"][value="20251225"]',
    ),
  ).toHaveText("Dec 25, 2025");

  await plantationDateFilter.selectOption("20251225");

  await expect(page).toHaveURL(/plantationDate=20251225/);
  await expect(plantationDateFilter).toHaveValue("20251225");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    new RegExp(`\\d+ of ${DATASET_ASSERTIONS.pitCount} pits`),
  );

  await page.goto("/?plantationDate=20251225");

  await expect(
    page.locator(
      '[data-test="filter-plantation-date"] [data-test="filter-select"]',
    ),
  ).toHaveValue("20251225");
});

test("clears active filters and restores all map markers", async ({ page }) => {
  await page.locator('[data-test="filters-toggle"]').click();
  await page
    .locator('[data-test="filter-status"] [data-test="filter-select"]')
    .selectOption("weak");
  await page.locator('[data-test="clear-filters"]').click();

  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    `${DATASET_ASSERTIONS.pitCount} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(
    DATASET_ASSERTIONS.pitCount,
  );
  await expect(page.locator('[data-test="clear-filters"]')).toBeHidden();
});

test("filter panel exposes its expanded state and closes with Escape", async ({
  page,
}) => {
  const filterToggle = page.locator('[data-test="filters-toggle"]');
  const filtersPanel = page.locator('[data-test="filters-panel"]');

  await expect(filterToggle).toHaveAttribute("aria-expanded", "false");
  await expect(filtersPanel).toHaveAttribute("aria-hidden", "true");

  await filterToggle.click();

  await expect(filterToggle).toHaveAttribute("aria-expanded", "true");
  await expect(filtersPanel).toHaveAttribute("aria-hidden", "false");
  await expect(filtersPanel).not.toHaveAttribute("inert");

  await page.keyboard.press("Escape");

  await expect(filterToggle).toHaveAttribute("aria-expanded", "false");
  await expect(filtersPanel).toHaveAttribute("aria-hidden", "true");
  await expect(filterToggle).toBeFocused();
});

test("clicking outside the filter panel closes it", async ({ page }) => {
  const filterToggle = page.locator('[data-test="filters-toggle"]');

  await filterToggle.click();
  await expect(filterToggle).toHaveAttribute("aria-expanded", "true");

  const outsidePoint = await page.evaluate(() => {
    const map = document
      .querySelector('[data-test="map"]')
      .getBoundingClientRect();
    const panel = document
      .querySelector('[data-test="filters-panel"]')
      .getBoundingClientRect();
    const candidates = [
      { x: map.right - 10, y: map.bottom - 10 },
      { x: map.left + 10, y: map.bottom - 10 },
      { x: map.right - 10, y: map.top + 10 },
      { x: map.left + 10, y: map.top + 10 },
    ];

    return candidates.find(
      ({ x, y }) =>
        x >= map.left &&
        x <= map.right &&
        y >= map.top &&
        y <= map.bottom &&
        !(
          x >= panel.left &&
          x <= panel.right &&
          y >= panel.top &&
          y <= panel.bottom
        ),
    );
  });

  expect(outsidePoint).toBeDefined();
  await page.mouse.click(outsidePoint.x, outsidePoint.y);
  await expect(filterToggle).toHaveAttribute("aria-expanded", "false");
});

test("clicking outside the plantation explorer closes the filter panel", async ({
  page,
}) => {
  const filterToggle = page.locator('[data-test="filters-toggle"]');

  await filterToggle.click();
  await expect(filterToggle).toHaveAttribute("aria-expanded", "true");
  await page.locator('[data-test="site-header"]').click();
  await expect(filterToggle).toHaveAttribute("aria-expanded", "false");
});

test("purpose links navigate through the app filter flow", async ({ page }) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]')
    .click();
  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();

  await page
    .locator('[data-test="pit-purpose-link"][data-purpose="Flower (Showy)"]')
    .click();

  await expect(page).toHaveURL(
    /purpose=Flower\+%28Showy%29|purpose=Flower%20%28Showy%29/,
  );
  await expect(
    page.locator('[data-test="filter-purpose"] [data-test="filter-select"]'),
  ).toHaveValue("Flower (Showy)");
  await expect(page.locator('[data-test="pit-dialog"]')).toBeHidden();
});

test("restores valid filters from the initial URL", async ({ page }) => {
  await page.goto("/?status=weak");

  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("weak");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    `${DATASET_ASSERTIONS.statusCounts.weak} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(
    DATASET_ASSERTIONS.statusCounts.weak,
  );
});

test("ignores invalid filter values in the initial URL", async ({ page }) => {
  await page.goto("/?status=unknown&name=not-a-plant");

  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("");
  await expect(
    page.locator('[data-test="filter-species"] [data-test="filter-select"]'),
  ).toHaveValue("");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    `${DATASET_ASSERTIONS.pitCount} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
});

test("updates dependent filter options when a status is selected", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();

  const speciesFilter = page.locator(
    '[data-test="filter-species"] [data-test="filter-select"]',
  );

  await page
    .locator('[data-test="filter-status"] [data-test="filter-select"]')
    .selectOption("weak");

  await expect(
    speciesFilter.locator('[data-test="filter-option"]'),
  ).toHaveCount(2);
  await expect(
    speciesFilter.locator('[data-test="filter-option"][value="Golden Shower"]'),
  ).toHaveText("Golden Shower");
  await expect(
    page.locator(
      '[data-test="filter-type"] [data-test="filter-select"] [data-test="filter-option"][value="Small Tree"]',
    ),
  ).toHaveText("Small Tree");
});

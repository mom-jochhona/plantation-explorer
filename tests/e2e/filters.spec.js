import { expect, test } from "@playwright/test";

const helperPath = new URL(
  "./component-lifecycle-test-helpers.js",
  import.meta.url,
).pathname;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("initializes the filter controls and displays the total pit count", async ({
  page,
}) => {
  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    "152 of 152 pits",
  );
  await expect(
    page.locator('.filters-container [data-test="filter-results"]'),
  ).toHaveCount(1);
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(152);
});

test("filtering updates the result count and visible map markers", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();
  await page
    .locator('[data-test="filter-status"] [data-test="filter-select"]')
    .selectOption("weak");

  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    "1 of 152 pits",
  );
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(1);
  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("weak");
  await expect(page).toHaveURL(/status=weak/);
  await expect(page.locator('[data-test="active-filter-count"]')).toHaveText(
    "1",
  );
  await expect(page.locator('[data-test="clear-filters"]')).toBeVisible();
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
    "152 of 152 pits",
  );
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(152);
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
  await page.locator('[data-test="pit-marker"]').first().click();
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

test("uses configured search parameter names for pit and purpose navigation", async ({
  page,
}) => {
  await page.evaluate(async (path) => {
    const module = await import("/@fs" + path);
    document.querySelector("plantation-explorer").configure({
      pits: module.pits,
      searchParams: {
        status: "health",
        name: "plant",
        type: "kind",
        purpose: "use",
        pitId: "pit",
      },
    });
  }, helperPath);

  await page.locator('[data-test="pit-marker"]').first().click();
  await expect(page).toHaveURL(/pit=/);
  await expect(page).not.toHaveURL(/pitId=/);

  await page
    .locator('[data-test="pit-purpose-link"][data-purpose="Flower (Showy)"]')
    .click();
  await expect(page).toHaveURL(/use=/);
  await expect(page).not.toHaveURL(/purpose=/);
});

test("restores filters using consumer-configured search parameter names", async ({
  page,
}) => {
  await page.evaluate(async (path) => {
    const module = await import("/@fs" + path);
    document.querySelector("plantation-explorer").configure({
      pits: module.pits,
      searchParams: {
        status: "health",
        name: "plant",
        type: "kind",
        purpose: "use",
        pitId: "pit",
      },
    });
    history.replaceState(
      history.state,
      "",
      "/?health=weak&plant=Golden%20Shower&kind=Small%20Tree&use=Flower%20%28Showy%29",
    );
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, helperPath);

  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("weak");
  await expect(
    page.locator('[data-test="filter-species"] [data-test="filter-select"]'),
  ).toHaveValue("Golden Shower");
  await expect(
    page.locator('[data-test="filter-type"] [data-test="filter-select"]'),
  ).toHaveValue("Small Tree");
  await expect(
    page.locator('[data-test="filter-purpose"] [data-test="filter-select"]'),
  ).toHaveValue("Flower (Showy)");

  await page.locator('[data-test="clear-filters"]').click();
  await page.locator('[data-test="filters-toggle"]').click();
  await page
    .locator('[data-test="filter-status"] [data-test="filter-select"]')
    .selectOption("weak");

  await expect(page).toHaveURL(/health=weak/);
  await expect(page).not.toHaveURL(/status=weak/);
});

test("restores valid filters from the initial URL", async ({ page }) => {
  await page.goto("/?status=weak");

  await expect(
    page.locator('[data-test="filter-status"] [data-test="filter-select"]'),
  ).toHaveValue("weak");
  await expect(page.locator('[data-test="filter-results"]')).toHaveText(
    "1 of 152 pits",
  );
  await expect(page.locator('[data-test="pit-marker"]')).toHaveCount(1);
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
    "152 of 152 pits",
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
    speciesFilter.locator('[data-test="filter-option"]').nth(1),
  ).toHaveText("Golden Shower");
  await expect(
    page
      .locator(
        '[data-test="filter-type"] [data-test="filter-select"] [data-test="filter-option"]',
      )
      .nth(1),
  ).toHaveText("Small Tree");
});

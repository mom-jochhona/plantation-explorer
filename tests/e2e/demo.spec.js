import { expect, test } from "@playwright/test";
import { DATASET_ASSERTIONS } from "../../demo/data/dataset-assertions.js";

const selectors = {
  markers: '[data-test="pit-marker"]',
  dialog: '[data-test="pit-dialog"]',
  title: '[data-test="pit-title"]',
  close: '[data-test="modal-close"]',
  resultCount: '[data-test="filter-results"]',
  statusFilter: '[data-test="filter-status"] [data-test="filter-select"]',
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("displays all pits when the demo loads", async ({ page }) => {
  await expect(page.locator(selectors.markers)).toHaveCount(
    DATASET_ASSERTIONS.pitCount,
  );
  await expect(page.locator(selectors.resultCount)).toHaveText(
    `${DATASET_ASSERTIONS.pitCount} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
});

test("initializes filters from the URL", async ({ page }) => {
  await page.goto("/?status=healthy&name=Kanchan&type=Small+Tree");

  await expect(page.locator(selectors.statusFilter)).toHaveValue("healthy");
  await expect(
    page.locator('[data-test="filter-species"] [data-test="filter-select"]'),
  ).toHaveValue("Kanchan");
  await expect(
    page.locator('[data-test="filter-type"] [data-test="filter-select"]'),
  ).toHaveValue("Small Tree");

  await expect
    .poll(async () => {
      const markerCount = await page.locator(selectors.markers).count();
      const resultCount = await page
        .locator(selectors.resultCount)
        .textContent();

      return (
        resultCount === `${markerCount} of ${DATASET_ASSERTIONS.pitCount} pits`
      );
    })
    .toBe(true);
});

test("limits autocomplete suggestions to pits visible under initial URL filters", async ({
  page,
}) => {
  await page.goto("/?name=Teak");

  const searchInput = page.locator('[data-test="search-input"]');
  const suggestions = page.locator(
    '[data-test="search-listbox"] [role="option"]',
  );
  const searchStatus = page.locator('[data-test="search-status"]');

  await searchInput.fill("Teak");
  await expect(suggestions).toHaveCount(4);

  await searchInput.fill("Kanchan");
  await expect(suggestions).toHaveCount(0);
  await expect(searchStatus).toHaveText("No matching pits.");
});

test("updates the result count and map markers from the initial URL filters", async ({
  page,
}) => {
  await page.goto("/?name=Teak");

  await expect(
    page.locator('[data-test="filter-species"] [data-test="filter-select"]'),
  ).toHaveValue("Teak");
  await expect(page.locator(selectors.resultCount)).toHaveText(
    `4 of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator(selectors.markers)).toHaveCount(4);
});

test("ignores invalid filter values in the URL", async ({ page }) => {
  await page.goto("/?status=unknown&name=not-a-plant");

  await expect(page.locator(selectors.statusFilter)).toHaveValue("");
  await expect(
    page.locator('[data-test="filter-species"] [data-test="filter-select"]'),
  ).toHaveValue("");
  await expect(page.locator(selectors.resultCount)).toHaveText(
    `${DATASET_ASSERTIONS.pitCount} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
});

test("opens a pit modal identified by the URL", async ({ page }) => {
  await page.goto("/?pitId=AVENUE-1");

  await expect(page.locator(selectors.dialog)).toBeVisible();
  await expect(page.locator(selectors.title)).toContainText("Kanchan");
});

test("does not open a pit modal hidden by the initial filters", async ({
  page,
}) => {
  await page.goto("/?status=weak&pitId=AVENUE-1");

  await expect(page.locator(selectors.dialog)).toBeHidden();
  await expect(page.locator(selectors.markers)).toHaveCount(
    DATASET_ASSERTIONS.statusCounts.weak,
  );
  await expect(page.locator(selectors.statusFilter)).toHaveValue("weak");
});

test("ignores an unknown pit ID in the URL", async ({ page }) => {
  await page.goto("/?pitId=not-a-real-pit");

  await expect(page.locator(selectors.dialog)).toBeHidden();
  await expect(page.locator(selectors.markers)).toHaveCount(
    DATASET_ASSERTIONS.pitCount,
  );
});

test("filters pits and updates the result count and map markers", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();
  await page.locator(selectors.statusFilter).selectOption("weak");

  await expect(page.locator(selectors.resultCount)).toHaveText(
    `${DATASET_ASSERTIONS.statusCounts.weak} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator(selectors.markers)).toHaveCount(
    DATASET_ASSERTIONS.statusCounts.weak,
  );
  await expect(page.locator(selectors.statusFilter)).toHaveValue("weak");
  await expect(page).toHaveURL(/status=weak/);
  await expect(page.locator('[data-test="active-filter-count"]')).toHaveText(
    "1",
  );
  await expect(page.locator('[data-test="clear-filters"]')).toBeVisible();
});

test("updates dependent filter options when a filter is selected", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();

  const speciesFilter = page.locator(
    '[data-test="filter-species"] [data-test="filter-select"]',
  );

  await page.locator(selectors.statusFilter).selectOption("weak");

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

test("clears active filters and restores all pits", async ({ page }) => {
  await page.locator('[data-test="filters-toggle"]').click();
  await page.locator(selectors.statusFilter).selectOption("weak");
  await page.locator('[data-test="clear-filters"]').click();

  await expect(page.locator(selectors.statusFilter)).toHaveValue("");
  await expect(page.locator(selectors.resultCount)).toHaveText(
    `${DATASET_ASSERTIONS.pitCount} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
  await expect(page.locator(selectors.markers)).toHaveCount(
    DATASET_ASSERTIONS.pitCount,
  );
  await expect(page.locator('[data-test="clear-filters"]')).toBeHidden();
});

test("navigates to filtered results through a pit purpose link", async ({
  page,
}) => {
  await page.locator(selectors.markers).first().click();
  await expect(page.locator(selectors.dialog)).toBeVisible();

  const purposeLink = page.locator('[data-test="pit-purpose-link"]').first();
  const purpose = (await purposeLink.textContent()).trim();
  await purposeLink.click();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("purpose"))
    .toBe(purpose);
  await expect(
    page.locator('[data-test="filter-purpose"] [data-test="filter-select"]'),
  ).toHaveValue(purpose);
  await expect(page.locator(selectors.dialog)).toBeHidden();
});

test("displays accessible pit markers", async ({ page }) => {
  const markers = page.locator(selectors.markers);
  const accessibleMarkers = page.getByRole("button", { name: /^Open pit / });

  await expect(markers).toHaveCount(DATASET_ASSERTIONS.pitCount);
  await expect(accessibleMarkers).toHaveCount(DATASET_ASSERTIONS.pitCount);
  await expect(markers.first()).toHaveAttribute("aria-label", /^Open pit .+/);
});

test("zooms in and out using the map controls", async ({ page }) => {
  const marker = page.locator(selectors.markers).first();
  const initialBounds = await marker.boundingBox();

  await page.locator('[data-test="zoom-in"]').click();
  const zoomedInBounds = await marker.boundingBox();
  expect(zoomedInBounds.width).toBeGreaterThan(initialBounds.width);

  await page.locator('[data-test="zoom-out"]').click();
  const zoomedOutBounds = await marker.boundingBox();
  expect(zoomedOutBounds.width).toBeCloseTo(initialBounds.width, 1);
});

test("resets the map zoom", async ({ page }) => {
  const marker = page.locator(selectors.markers).first();
  const initialBounds = await marker.boundingBox();

  await page.locator('[data-test="zoom-in"]').click();
  await page.locator('[data-test="zoom-in"]').click();
  await page.locator('[data-test="zoom-reset"]').click();

  const resetBounds = await marker.boundingBox();
  expect(resetBounds.x).toBeCloseTo(initialBounds.x, 1);
  expect(resetBounds.y).toBeCloseTo(initialBounds.y, 1);
  expect(resetBounds.width).toBeCloseTo(initialBounds.width, 1);
  expect(resetBounds.height).toBeCloseTo(initialBounds.height, 1);
});

test("opens the pit modal when a marker is selected", async ({ page }) => {
  await page.locator(selectors.markers).first().click();

  await expect(page.locator(selectors.dialog)).toBeVisible();
  await expect(page.locator(selectors.title)).toContainText("Kanchan");
});

test("opens the pit modal when a marker is activated with the keyboard", async ({
  page,
}) => {
  const marker = page.locator(selectors.markers).first();

  await marker.focus();
  await page.keyboard.press("Enter");

  await expect(page.locator(selectors.dialog)).toBeVisible();
});

test("navigates between visible pits by clicking", async ({ page }) => {
  await page.locator(selectors.markers).first().click();

  const title = page.locator(selectors.title);
  await expect(title).toContainText("Kanchan");

  await page.locator('[data-test="next-pit"]').click();
  await expect(title).toContainText("Tabebuia rosea");

  await page.locator('[data-test="previous-pit"]').click();
  await expect(title).toContainText("Kanchan");
});

test("navigates between visible pits using the arrow keys", async ({
  page,
}) => {
  await page.locator(selectors.markers).first().click();

  const title = page.locator(selectors.title);
  await expect(title).toContainText("Kanchan");

  await page.keyboard.press("ArrowRight");
  await expect(title).toContainText("Tabebuia rosea");

  await page.keyboard.press("ArrowLeft");
  await expect(title).toContainText("Kanchan");
});

test("navigates between photographs by clicking", async ({ page }) => {
  await page.goto("/?pitId=AVENUE-4");

  const photoCount = page.locator('[data-test="photo-count"]');
  await expect(photoCount).toHaveText("Photo 2 of 2");

  await page.locator('[data-test="previous-photo"]').click();
  await expect(photoCount).toHaveText("Photo 1 of 2");

  await page.locator('[data-test="next-photo"]').click();
  await expect(photoCount).toHaveText("Photo 2 of 2");
});

test("navigates between photographs using Shift + Arrow keys", async ({
  page,
}) => {
  await page.goto("/?pitId=AVENUE-4");

  const photoCount = page.locator('[data-test="photo-count"]');
  await expect(photoCount).toHaveText("Photo 2 of 2");

  await page.keyboard.press("Shift+ArrowLeft");
  await expect(photoCount).toHaveText("Photo 1 of 2");

  await page.keyboard.press("Shift+ArrowRight");
  await expect(photoCount).toHaveText("Photo 2 of 2");
});

test("displays a message when a pit has no photographs", async ({ page }) => {
  await page.goto("/?pitId=R4-2");

  await expect(page.locator(selectors.dialog)).toBeVisible();
  await expect(page.locator('[data-test="no-photo-message"]')).toBeVisible();
  await expect(page.locator('[data-test="no-photo-message"]')).toHaveText(
    "No photographs are linked to this pit yet.",
  );
});

test("loads photographs in the browser and displays their metadata", async ({
  page,
}) => {
  await page.route("https://ik.imagekit.io/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"></svg>',
    }),
  );

  await page.goto("/?pitId=AVENUE-4");

  const image = page.locator('[data-test="pit-photo"]');
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("alt", /Photograph of/);
  await expect(image).toHaveJSProperty("complete", true);
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBeGreaterThan(0);

  await expect(page.locator('[data-test="photo-date"]')).toBeVisible();
  await expect(page.locator('[data-test="photo-date"]')).not.toHaveText("");
  await expect(page.locator('[data-test="photo-age"]')).toBeVisible();
  await expect(page.locator('[data-test="photo-age"]')).not.toHaveText("");
  await expect(page.locator('[data-test="photo-count"]')).toHaveText(
    "Photo 2 of 2",
  );
});

test("closes the pit modal with Escape and restores focus", async ({
  page,
}) => {
  const marker = page.locator(selectors.markers).first();

  await marker.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(selectors.dialog)).toBeVisible();

  await page.keyboard.press("Escape");

  await expect(page.locator(selectors.dialog)).toBeHidden();
  await expect(marker).toBeFocused();
});

test("closes the pit modal using the close button", async ({ page }) => {
  await page.locator(selectors.markers).first().click();
  await expect(page.locator(selectors.dialog)).toBeVisible();

  await page.locator(selectors.close).click();

  await expect(page.locator(selectors.dialog)).toBeHidden();
  await expect(page).not.toHaveURL(/pitId=/);
});

test("closes the pit modal when navigating back in browser history", async ({
  page,
}) => {
  const marker = page.locator(selectors.markers).first();
  await marker.click();

  await expect(page).toHaveURL(/pitId=AVENUE-1/);
  await expect(page.locator(selectors.dialog)).toBeVisible();

  await page.goBack();

  await expect(page.locator(selectors.dialog)).toBeHidden();
  await expect(page).not.toHaveURL(/pitId=/);
  await expect(marker).toBeFocused();
});

test("exposes pit markers as named buttons in the accessibility tree", async ({
  page,
}) => {
  const marker = page.locator(selectors.markers).first();

  await expect(marker).toHaveAttribute("role", "button");
  await expect(marker).toHaveAttribute("aria-label", /^Open pit .+/);
  await expect(
    page.getByRole("button", { name: /^Open pit / }).first(),
  ).toBeVisible();
});

test("exposes the pit modal as a named modal dialog", async ({ page }) => {
  await page.locator(selectors.markers).first().click();

  const dialog = page.getByRole("dialog");
  const title = (await page.locator(selectors.title).textContent()).trim();

  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName(title);
  await expect(page.locator(selectors.dialog)).toHaveAttribute(
    "aria-modal",
    "true",
  );
});

test("keeps photograph navigation labels synchronized with the displayed photograph", async ({
  page,
}) => {
  await page.goto("/?pitId=AVENUE-4");

  const image = page.locator('[data-test="pit-photo"]');
  const photoCount = page.locator('[data-test="photo-count"]');

  await expect(photoCount).toHaveText("Photo 2 of 2");
  await expect(image).toHaveAttribute("alt", /image 2 of 2/i);

  await page.locator('[data-test="previous-photo"]').click();

  await expect(photoCount).toHaveText("Photo 1 of 2");
  await expect(image).toHaveAttribute("alt", /image 1 of 2/i);
});

test("keeps the result count synchronized with the visible map markers", async ({
  page,
}) => {
  await page.locator('[data-test="filters-toggle"]').click();
  await page.locator(selectors.statusFilter).selectOption("weak");

  await expect(page.locator(selectors.markers)).toHaveCount(
    DATASET_ASSERTIONS.statusCounts.weak,
  );
  await expect(page.locator(selectors.resultCount)).toHaveText(
    `${DATASET_ASSERTIONS.statusCounts.weak} of ${DATASET_ASSERTIONS.pitCount} pits`,
  );
});

test("displays the library attribution on the map", async ({ page }) => {
  await expect(page.locator('[data-test="library-attribution"]')).toBeVisible();
  await expect(
    page.locator('[data-test="library-attribution-link"]'),
  ).toHaveAttribute(
    "href",
    "https://github.com/mom-jochhona/plantation-explorer",
  );
  await expect(page.locator('[data-test="library-attribution"]')).toContainText(
    "Powered by",
  );
});

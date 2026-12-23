import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("opens pit details, makes the background inert and focuses Close", async ({
  page,
}) => {
  const pitMarker = page.locator(
    '[data-test="pit-marker"][data-test-id="AVENUE-1"]',
  );
  await pitMarker.focus();
  await page.keyboard.press("Enter");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();
  await expect(page.locator('[data-test="pit-title"]')).toContainText(
    "Kanchan",
  );
  await expect(page.locator('[data-test="modal-close"]')).toBeFocused();
  await expect(page.locator('[data-test="pit-modal"]')).toHaveAttribute(
    "aria-hidden",
    "false",
  );
  await expect(page.locator('[data-test="app-body"]')).toHaveJSProperty(
    "inert",
    false,
  );
  await expect(page.locator('[data-test="map-component"]')).toHaveJSProperty(
    "inert",
    true,
  );
});

test("traps keyboard focus inside the open dialog", async ({ page }) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]')
    .click();

  const closeButton = page.locator('[data-test="modal-close"]');
  await expect(closeButton).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(page.locator('[data-test="next-pit"]')).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(closeButton).toBeFocused();
});

test("Escape closes the dialog and restores focus to its marker", async ({
  page,
}) => {
  const pitMarker = page.locator(
    '[data-test="pit-marker"][data-test-id="AVENUE-1"]',
  );
  await pitMarker.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();

  await page.keyboard.press("Escape");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeHidden();
  await expect(pitMarker).toBeFocused();
});

test("navigates between visible pits using the dialog controls", async ({
  page,
}) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]')
    .click();

  const title = page.locator('[data-test="pit-title"]');
  await expect(title).toContainText("Kanchan");

  await page.locator('[data-test="next-pit"]').click();
  await expect(title).toContainText("Tabebuia rosea");
  await expect(page.locator('[data-test="previous-pit"]')).toBeEnabled();

  await page.locator('[data-test="previous-pit"]').click();
  await expect(title).toContainText("Kanchan");
});

test("arrow keys navigate between pits", async ({ page }) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]')
    .click();

  const title = page.locator('[data-test="pit-title"]');
  await expect(title).toContainText("Kanchan");

  await page.keyboard.press("ArrowRight");
  await expect(title).toContainText("Tabebuia rosea");

  await page.keyboard.press("ArrowLeft");
  await expect(title).toContainText("Kanchan");
});

test("Shift+Arrow keys navigate photographs", async ({ page }) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-4"]')
    .click();

  const photoCount = page.locator('[data-test="photo-count"]');
  await expect(photoCount).toHaveText("Photo 2 of 2");

  await page.keyboard.press("Shift+ArrowLeft");

  await expect(photoCount).toHaveText("Photo 1 of 2");
});

test("shows the no-photographs message for an empty pit", async ({ page }) => {
  await page.locator('[data-test="pit-marker"][data-test-id="R4-2"]').click();

  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();
  await expect(page.locator('[data-test="no-photo-message"]')).toBeVisible();
  await expect(page.locator('[data-test="no-photo-message"]')).toHaveText(
    "No photographs are linked to this pit yet.",
  );
});

test("loads and navigates photographs in the browser", async ({ page }) => {
  await page.route("https://ik.imagekit.io/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"></svg>',
    }),
  );

  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-4"]')
    .click();

  const image = page.locator('[data-test="pit-photo"]');
  const photoCount = page.locator('[data-test="photo-count"]');

  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("alt", /Photograph of/);
  await expect(photoCount).toHaveText("Photo 2 of 2");

  await page.locator('[data-test="previous-photo"]').click();
  await expect(photoCount).toHaveText("Photo 1 of 2");

  await page.locator('[data-test="next-photo"]').click();
  await expect(photoCount).toHaveText("Photo 2 of 2");
});

test("closes through browser history and restores focus after popstate", async ({
  page,
}) => {
  const pitMarker = page.locator(
    '[data-test="pit-marker"][data-test-id="AVENUE-1"]',
  );
  await pitMarker.focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/pitId=AVENUE-1/);
  await page.locator('[data-test="modal-close"]').click();

  await expect(page.locator('[data-test="pit-dialog"]')).toBeHidden();
  await expect(page).not.toHaveURL(/pitId=/);
  await expect(pitMarker).toBeFocused();
});

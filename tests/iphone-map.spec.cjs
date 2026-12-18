const { test, expect } = require('@playwright/test');

test('iPhone map renders tiles and the main controls respond', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#map.leaflet-container')).toBeVisible();
  await expect(page.locator('.bottom-nav')).toBeVisible();

  // A real tile image must load; an initialized but empty Leaflet canvas is not enough.
  await page.waitForFunction(
    () => [...document.querySelectorAll('#map img.leaflet-tile')].some(img => img.complete && img.naturalWidth > 0),
    null,
    { timeout: 30000 }
  );

  await page.getByRole('button', { name: 'Map tools' }).click();
  await expect(page.locator('.panel')).toHaveClass(/tools-open/);

  await page.locator('#sat').click();
  await expect(page.locator('#message')).toContainText('Street basemap');
  await page.locator('#bath').click();
  await expect(page.locator('#message')).toContainText('DNR bathymetry overlay hidden');
  await page.locator('#measure').click();
  await expect(page.locator('#message')).toContainText('Tap map points to measure');

  await page.getByRole('button', { name: 'Lake finder' }).click();
  await expect(page.locator('#sheet')).toHaveClass(/open/);
  await expect(page.locator('#sheetContent')).toContainText('Minnesota lake directory');

  await page.getByRole('button', { name: 'Saved spots' }).click();
  await expect(page.locator('#sheetContent')).toContainText('My saved spots');

  await page.getByRole('button', { name: 'Fishing journal' }).click();
  await expect(page.locator('#sheetContent')).toContainText('Fishing journal');

  expect(pageErrors, 'uncaught browser JavaScript errors').toEqual([]);
  await page.screenshot({ path: 'playwright-report/iphone-map.png', fullPage: true });
});

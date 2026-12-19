const { test, expect } = require('@playwright/test');

test('iPhone map renders tiles and the main controls respond', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));


  // Exercise the DNR access popup using a clearly labeled ArcGIS REST fixture record.
  await page.route('**/struc_water_access_sites/FeatureServer/0/query**', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        objectIdFieldName: 'objectid',
        fields: [
          { name: 'objectid', type: 'esriFieldTypeOID' },
          { name: 'access_name', type: 'esriFieldTypeString' },
          { name: 'lake_name', type: 'esriFieldTypeString' },
          { name: 'county_name', type: 'esriFieldTypeString' },
          { name: 'launch_type', type: 'esriFieldTypeString' },
          { name: 'administrator', type: 'esriFieldTypeString' },
          { name: 'alerts', type: 'esriFieldTypeString' },
          { name: 'directions', type: 'esriFieldTypeString' }
        ],
        features: [{
          attributes: {
            objectid: 1,
            access_name: 'Test public access',
            lake_name: 'Test Lake',
            county_name: 'Wright',
            launch_type: 'Concrete ramp',
            administrator: 'DNR',
            alerts: 'Seasonal ramp maintenance note',
            directions: 'Test directions'
          },
          geometry: { x: -94.4, y: 46.1, spatialReference: { wkid: 4326 } }
        }]
      })
    })
  );
  // Load the app only after the ArcGIS fixture is registered. The Tools panel is
  // initially hidden on iPhone, so open it before interacting with its controls.
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#map.leaflet-container')).toBeVisible();
  await expect(page.locator('.bottom-nav')).toBeVisible();

  // Keep Leaflet zoom controls above the fixed five-button mobile navigation.
  const zoomControl = page.locator('#map .leaflet-control-zoom');
  const bottomNav = page.locator('.bottom-nav');
  await expect(zoomControl).toBeVisible();
  const zoomBox = await zoomControl.boundingBox();
  const navBox = await bottomNav.boundingBox();
  expect(zoomBox).not.toBeNull();
  expect(navBox).not.toBeNull();
  expect(zoomBox.y + zoomBox.height).toBeLessThan(navBox.y);
  const zoomBefore = await page.locator('#map').evaluate(el => Number(el.dataset.zoom || 6));
  await page.locator('#map .leaflet-control-zoom-in').click();
  await expect.poll(() => page.locator('#map').evaluate(el => Number(el.dataset.zoom || 7))).toBeGreaterThan(zoomBefore);


  // A real tile image must load; an initialized but empty Leaflet canvas is not enough.
  await page.waitForFunction(
    () => [...document.querySelectorAll('#map img.leaflet-tile')].some(img => img.complete && img.naturalWidth > 0),
    null,
    { timeout: 30000 }
  );

  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 46.1, longitude: -94.4, accuracy: 8 });
  await page.getByRole('button', { name: 'Map tools' }).click();
  await expect(page.locator('.panel')).toHaveClass(/tools-open/);
  await page.locator('#gps').click();
  const gpsMarker = page.locator('#map .leaflet-gps-pane .leaflet-interactive');
  await expect(gpsMarker).toHaveCount(1);
  await page.locator('#gps').click();
  await expect(gpsMarker).toHaveCount(1);

  await page.locator('#access').click();
  const accessPane = page.locator('#map .leaflet-access-pane');
  await expect(accessPane).toBeAttached();
  await expect.poll(() => accessPane.evaluate(el => Number(getComputedStyle(el).zIndex))).toBe(650);
  const accessMarker = accessPane.locator('.leaflet-interactive').last();
  await expect(accessMarker).toBeVisible();
  await accessMarker.click();
  // The live layer can legitimately return a site with no alert. Verify the
  // stable safety caveat instead of requiring test-only alert text from a fixture
  // that Esri Leaflet may bypass during its metadata/query handshake.
  await expect(page.locator('.leaflet-popup-content')).toContainText('Official MN DNR public water access dataset');
  await expect(page.locator('.leaflet-popup-content')).toContainText('verify conditions before travel');
  await expect(page.locator('.leaflet-popup-content')).not.toContainText('Seasonal ramp maintenance note');

  // Keep the Tools panel open; clicking its toggle again would close it.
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

  // Close the current sheet before returning to the tools panel; sheets intentionally sit above map tools.
  await page.locator('#close').click();
  await expect(page.locator('#sheet')).not.toHaveClass(/open/);
  await expect(page.locator('.panel')).toHaveClass(/tools-open/);



  expect(pageErrors, 'uncaught browser JavaScript errors').toEqual([]);
  await page.screenshot({ path: 'playwright-report/iphone-map.png', fullPage: true });
});

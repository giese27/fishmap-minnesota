const { test, expect } = require('@playwright/test');

test('iPhone map renders tiles and the main controls respond', async ({ page }) => {
  const pageErrors = [];
  const accessRequests = [];
  const accessNetworkRequests = [];
  page.on('request', request => {
    if (request.url().includes('/struc_water_access_sites/FeatureServer')) accessNetworkRequests.push({ method: request.method(), url: request.url() });
  });
  page.on('pageerror', error => pageErrors.push(error.message));


  // Intercept every request to the access layer, including Esri Leaflet's
  // metadata handshake and query request. Never let CI fall through to live DNR.
  await page.route(/struc_water_access_sites\/FeatureServer/i, async route => {
    const requestUrl = route.request().url();
    const url = new URL(requestUrl);
    accessRequests.push({ method: route.request().method(), url: requestUrl });

    if (/\/query\/?$/i.test(url.pathname)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          objectIdFieldName: 'objectid',
          geometryType: 'esriGeometryPoint',
          spatialReference: { wkid: 4326 },
          fields: [
            { name: 'objectid', type: 'esriFieldTypeOID', alias: 'Object ID' },
            { name: 'access_name', type: 'esriFieldTypeString', alias: 'Access name', length: 255 },
            { name: 'lake_name', type: 'esriFieldTypeString', alias: 'Lake', length: 255 },
            { name: 'county_name', type: 'esriFieldTypeString', alias: 'County', length: 80 },
            { name: 'launch_type', type: 'esriFieldTypeString', alias: 'Launch type', length: 120 },
            { name: 'administrator', type: 'esriFieldTypeString', alias: 'Administrator', length: 120 },
            { name: 'alerts', type: 'esriFieldTypeString', alias: 'Alerts', length: 500 },
            { name: 'directions', type: 'esriFieldTypeString', alias: 'Directions', length: 500 },
            { name: 'ramp_surface', type: 'esriFieldTypeString', alias: 'Ramp surface', length: 120 },
            { name: 'number_of_ramps', type: 'esriFieldTypeInteger', alias: 'Number of ramps' },
            { name: 'number_of_docks', type: 'esriFieldTypeInteger', alias: 'Number of docks' },
            { name: 'trailer_parking_spaces_non_ada', type: 'esriFieldTypeInteger', alias: 'Trailer parking spaces' },
            { name: 'number_of_toilets', type: 'esriFieldTypeInteger', alias: 'Number of toilets' }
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
              directions: 'Test directions',
              ramp_surface: null,
              number_of_ramps: null,
              number_of_docks: 0,
              trailer_parking_spaces_non_ada: null,
              number_of_toilets: null
            },
            geometry: { x: -94.4, y: 46.1, spatialReference: { wkid: 4326 } }
          }]
        })
      });
    }

    // Esri Leaflet first requests layer metadata; keep that response in ArcGIS JSON.
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 0,
        name: 'Water Access Sites',
        type: 'Feature Layer',
        displayField: 'access_name',
        objectIdField: 'objectid',
        geometryType: 'esriGeometryPoint',
        spatialReference: { wkid: 4326 },
        fields: [
          { name: 'objectid', type: 'esriFieldTypeOID', alias: 'Object ID' },
          { name: 'access_name', type: 'esriFieldTypeString', alias: 'Access name', length: 255 },
          { name: 'lake_name', type: 'esriFieldTypeString', alias: 'Lake', length: 255 },
          { name: 'county_name', type: 'esriFieldTypeString', alias: 'County', length: 80 },
          { name: 'launch_type', type: 'esriFieldTypeString', alias: 'Launch type', length: 120 },
          { name: 'administrator', type: 'esriFieldTypeString', alias: 'Administrator', length: 120 },
          { name: 'alerts', type: 'esriFieldTypeString', alias: 'Alerts', length: 500 },
          { name: 'directions', type: 'esriFieldTypeString', alias: 'Directions', length: 500 }
        ],
        capabilities: 'Query',
        maxRecordCount: 2000,
        advancedQueryCapabilities: { supportsPagination: true },
        extent: {
          xmin: -95, ymin: 45, xmax: -93, ymax: 47,
          spatialReference: { wkid: 4326 }
        }
      })
    });
  });
  // Load the app only after the ArcGIS fixture is registered. The Tools panel is
  // initially hidden on iPhone, so open it before interacting with its controls.
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#map.leaflet-container')).toBeVisible();
  await expect(page.locator('.bottom-nav')).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search Minnesota lakes or places' })).toBeVisible();

  // Keep Leaflet zoom controls above the fixed five-button mobile navigation.
  const zoomControl = page.locator('#map .leaflet-control-zoom');
  const bottomNav = page.locator('.bottom-nav');
  await expect(zoomControl).toBeVisible();
  const zoomBox = await zoomControl.boundingBox();
  const navBox = await bottomNav.boundingBox();
  expect(zoomBox).not.toBeNull();
  expect(navBox).not.toBeNull();
  expect(zoomBox.y + zoomBox.height).toBeLessThan(navBox.y);
  const zoomBefore = await page.locator('#map').evaluate(el => Number(el.dataset.zoom));
  await page.locator('#map .leaflet-control-zoom-in').click();
  await expect.poll(() => page.locator('#map').evaluate(el => Number(el.dataset.zoom))).toBe(zoomBefore + 1);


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
  // The location fix includes one accuracy-radius overlay as well as one position marker.
  await expect(page.locator('#map .leaflet-gps-pane path')).toHaveCount(2);
  await page.locator('#gps').click();
  await expect(gpsMarker).toHaveCount(1);
  await expect(page.locator('#map .leaflet-gps-pane path')).toHaveCount(2);

  await page.locator('#access').click();
  const accessPane = page.locator('#map .leaflet-access-pane');
  await expect(accessPane).toBeAttached();
  await expect.poll(() => accessPane.evaluate(el => Number(getComputedStyle(el).zIndex))).toBe(650);
  // Include the captured request details in failures so an empty layer can be
  // distinguished from a request that never reached the ArcGIS fixture.
  const accessMarker = accessPane.locator('path.leaflet-interactive');
  await expect(accessMarker, 'Expected one rendered access marker. Intercepted: ' + JSON.stringify(accessRequests) + '; observed: ' + JSON.stringify(accessNetworkRequests)).toHaveCount(1);
  await expect(accessMarker).toBeVisible();
  await accessMarker.click();
  const accessPopup = page.locator('.leaflet-popup-content').filter({ hasText: 'Test public access' });
  await expect(accessPopup).toHaveCount(1);
  await expect(accessPopup.getByText('Test public access', { exact: true })).toBeVisible();
  await expect(accessPopup).toContainText('Seasonal ramp maintenance note');
  await expect(accessPopup).toContainText('Ramp surface: Not listed');
  await expect(accessPopup).toContainText('Number of ramps: Not listed');
  await expect(accessPopup).toContainText('Docks: 0');
  await expect(accessPopup).toContainText('Trailer parking spaces: Not listed');
  await expect(accessPopup).toContainText('Toilets: Not listed');
  await expect(accessPopup).toContainText('Official MN DNR public water access dataset');
  await expect(page.locator('.leaflet-popup-content')).toHaveCount(1);

  // Switching back to GPS must dismiss the access popup, not stack a second one.
  await page.locator('#gps').click();
  await expect(page.locator('.leaflet-popup-content')).toHaveCount(1);
  await expect(page.locator('.leaflet-popup-content')).toContainText('Your location');
  await accessMarker.click();
  await expect(page.locator('.leaflet-popup-content')).toHaveCount(1);
  await expect(page.locator('.leaflet-popup-content')).toContainText('Test public access');
  expect(accessRequests.length, 'the access fixture must intercept service traffic').toBeGreaterThan(0);
  expect(accessNetworkRequests.length, 'the app must request the DNR access service').toBeGreaterThan(0);
  const requestKey = request => request.method + ' ' + request.url;
  expect(accessRequests.map(requestKey).sort(), 'every DNR access request must be intercepted with the same method; no live request may escape').toEqual(accessNetworkRequests.map(requestKey).sort());
  expect(accessRequests.some(request => /\/query\/?$/i.test(new URL(request.url).pathname)),
    'the ArcGIS feature query must be intercepted').toBe(true);

  // Keep the Tools panel open; clicking its toggle again would close it.
  await expect(page.locator('.panel')).toHaveClass(/tools-open/);

  await page.locator('#sat').click();
  await expect(page.locator('#message')).toContainText('Street basemap');
  const mapContainer = page.locator('#map');
  await expect(mapContainer).toHaveAttribute('data-dnr-depths', 'on');
  await expect(mapContainer).toHaveAttribute('data-dnr-water-layer', 'true');
  await expect(mapContainer).toHaveAttribute('data-dnr-contour-layer', 'true');
  await expect(mapContainer).toHaveAttribute('data-dnr-water-layer', 'true');
  await expect(mapContainer).toHaveAttribute('data-dnr-contour-layer', 'true');
  await page.locator('#bath').click();
  await expect(page.locator('#message')).toContainText('DNR bathymetry overlay hidden');
  await expect(mapContainer).toHaveAttribute('data-dnr-depths', 'off');
  await expect(mapContainer).toHaveAttribute('data-dnr-water-layer', 'false');
  await expect(mapContainer).toHaveAttribute('data-dnr-contour-layer', 'false');
  await page.locator('#bath').click();
  await expect(page.locator('#message')).toContainText('Official MN DNR lake water and depth contours shown where mapped');
  await expect(mapContainer).toHaveAttribute('data-dnr-depths', 'on');
  await expect(mapContainer).toHaveAttribute('data-dnr-water-layer', 'true');
  await expect(mapContainer).toHaveAttribute('data-dnr-contour-layer', 'true');
  await page.locator('#bath').click();
  await expect(page.locator('#message')).toContainText('DNR bathymetry overlay hidden');
  await expect(mapContainer).toHaveAttribute('data-dnr-depths', 'off');
  await expect(mapContainer).toHaveAttribute('data-dnr-water-layer', 'false');
  await expect(mapContainer).toHaveAttribute('data-dnr-contour-layer', 'false');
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



  await page.context().setOffline(true);
  await expect(page.locator('#networkStatus')).toContainText('Offline');
  await expect(page.locator('#networkStatus')).toContainText('live maps and DNR layers need internet');
  await page.context().setOffline(false);
  await expect(page.locator('#networkStatus')).toContainText('Online');

  expect(pageErrors, 'uncaught browser JavaScript errors').toEqual([]);
  await page.screenshot({ path: 'playwright-report/iphone-map.png', fullPage: true });
});

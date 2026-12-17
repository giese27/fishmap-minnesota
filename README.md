# FishMap Minnesota

Free, mobile-first Minnesota fishing map.

## First release
- Statewide street and satellite basemaps.
- Official Minnesota DNR lake bathymetry where mapped.
- Lake search for lakes in the DNR bathymetry service.
- GPS, saved fishing waypoints, journal, and distance measuring.
- iPhone Add to Home Screen support.

## Data and limitations
- Bathymetry: Minnesota DNR statewide Lake Bathymetry ArcGIS MapServer: https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_dnr/water_lake_bathymetry/MapServer
- DNR LakeFinder: https://www.dnr.state.mn.us/lakefind/index.html
- Bathymetry is not available for every lake; no contours are invented.
- Basemaps: OpenStreetMap and Esri World Imagery.
- Waypoints and journal are stored in browser localStorage on this device, not committed to this repository or cloud-synced. Clearing browser data may erase them.
- Internet is required for map tiles and DNR layers. Offline caching is limited to the app shell.

## Publish with GitHub Pages
Repository Settings > Pages > Deploy from a branch > choose main and root folder > Save.
Expected URL after deployment: https://giese27.github.io/fishmap-minnesota/

## Install on iPhone
Open the published URL in Safari > Share > Add to Home Screen.

## Attribution
Minnesota Department of Natural Resources; OpenStreetMap contributors; Esri World Imagery.

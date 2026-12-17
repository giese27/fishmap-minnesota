# FishMap Minnesota

Free, mobile-first Minnesota fishing map.

## First release
- Statewide street and satellite basemaps.
- Official Minnesota DNR lake bathymetry where mapped.
- Toggleable public water access points from the Minnesota DNR statewide Water Access Sites feature service, with launch details where provided.
- Lake search for lakes in the DNR bathymetry service, with a DOW-ID-specific link to that lake's official LakeFinder page.
- A statewide LakeFinder directory link for survey reports, maps, stocking, water quality and related records.
- GPS, saved fishing waypoints, journal, and distance measuring.
- iPhone Add to Home Screen support.

## Data and limitations
- Bathymetry: Minnesota DNR statewide Lake Bathymetry ArcGIS MapServer: https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_dnr/water_lake_bathymetry/MapServer
- Public water accesses: Minnesota DNR Water Access Sites FeatureServer: https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_dnr/struc_water_access_sites/FeatureServer/0. Dataset is a work in progress; errors may exist, and access conditions should be verified before travel.
- DNR LakeFinder: https://www.dnr.state.mn.us/lakefind/index.html
- DNR LakeFinder search-by-ID API documentation (eight-digit DOW ID): https://services.dnr.state.mn.us/api/lakefinder/by_id/v1/usage.html
- DNR Fisheries Lake Survey program and survey database notes: https://www.dnr.state.mn.us/lakefind/surveys.html
- LakeFinder help explains that survey reports appear under Lake Reports when available: https://www.dnr.state.mn.us/lakefind/help.html
- Bathymetry is not available for every lake; no contours are invented.
- Basemaps: OpenStreetMap and Esri World Imagery.
- Waypoints and journal are stored in browser localStorage on this device, not committed to this repository or cloud-synced. Clearing browser data may erase them.
- Internet is required for map tiles and DNR layers. Offline caching is limited to the app shell; the app shell refreshes when a newer version is deployed.
- The in-map lake search currently searches the DNR bathymetry dataset, not every Minnesota waterbody. The Lake directory link opens the broader official LakeFinder directory (more than 4,500 lakes and rivers). A survey link is offered for matched lakes by DOW ID; the link itself does not guarantee a survey report exists. DNR says not every water has been surveyed and some records may be missing or delayed.
- Public access sites are shown only from the official DNR layer; the dataset is not a guarantee of current ramp or facility conditions.

## Publish with GitHub Pages
Repository Settings > Pages > Deploy from a branch > choose main and root folder > Save.
Expected URL after deployment: https://giese27.github.io/fishmap-minnesota/

## Install on iPhone
Open the published URL in Safari > Share > Add to Home Screen.

## Attribution
Minnesota Department of Natural Resources; OpenStreetMap contributors; Esri World Imagery.

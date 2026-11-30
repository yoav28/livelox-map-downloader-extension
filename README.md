# Livelox Map Downloader

A Chrome extension for saving maps and course data from a Livelox class page.

## Features

- **Download map** saves the class map as a PNG.
- **Download map + GeoJSON** saves the PNG and a GeoJSON point for the map center.
- **Download course SVG** downloads the course as an SVG file.
- **Open in Google Maps** opens the map center in Google Maps.

The active tab must be a Livelox class page. GeoJSON export and Google Maps require location data for the map.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Select **Load unpacked** and choose this repository's folder (the folder containing `manifest.json`).
5. Open a Livelox class page and select the extension from Chrome's toolbar. Pin it from the extensions menu for quicker access.

No build step is required.

## Use

Open the extension while viewing a Livelox class page, then choose an action. Chrome saves downloaded files to its configured download location. The popup displays progress and errors.

If an action reports that it only works on Livelox class pages, check that the active tab is a class page and try again. If a location action reports missing location data, that class does not provide a usable map center.

## Project files

- `manifest.json` — Chrome extension configuration and permissions
- `public/` — popup interface, styles, and icons
- `src/` — popup actions and background request handling

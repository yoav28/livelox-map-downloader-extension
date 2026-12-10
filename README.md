# Livelox Map Downloader

The map and course download functionality has been removed at the request of Livelox.

Livelox's User Agreement prohibits scraping or systematically extracting data from its services outside authenticated and authorized API access, and the maps displayed on Livelox are generally copyrighted by event organizers or other rights holders.

## Status

The extension no longer requests, parses, or downloads any Livelox data. Installing it and opening the popup only shows a notice.

## Install in Chrome

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Select **Load unpacked** and choose this repository's folder (the folder containing `manifest.json`).
4. Open a page and select the extension from Chrome's toolbar.

## Project files

- `manifest.json` — Chrome extension configuration
- `public/` — popup notice and icons
- `src/` — popup script

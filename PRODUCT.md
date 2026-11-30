# Product

## Platform

web

## Users

Orienteers using a Livelox class page who want to save its map or locate it.

## Product Purpose

The Livelox Map Downloader browser extension downloads the map image and course SVG from the active Livelox class page, can include the map center as GeoJSON, and can open that center in Google Maps.

Success means users can quickly choose the right map action and understand its result or any error.

## Positioning

The extension exposes Livelox map downloads and location actions directly from the active class page.

## Operating Context

Users open the extension popup while viewing a Livelox class page in Chrome.

## Capabilities and Constraints

- Download the class map as a PNG.
- Download the map as a PNG and its center as a GeoJSON point.
- Download the course as an SVG file.
- Open the map center in Google Maps.
- The active page must be a Livelox class page with map location data for location actions.
- The popup is a compact browser extension surface.

## Brand Commitments

Preserve the Livelox Map Downloader name and existing extension icon. The supplied Livelox screenshot is the visual reference for graphite surfaces, white text, and red-orange action emphasis.

## Evidence on Hand

The current implementation and icon assets are in `src/popup.js`, `public/index.html`, `public/style.css`, and `public/assets/`.

## Product Principles

- Put map downloads first.
- Make the difference between map-only and georeferenced downloads clear.
- Keep action feedback visible and understandable.

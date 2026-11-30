---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: ["public/style.css"]
---

Surface: Chrome extension popup. Mode: Operate.

Audience: Orienteers using a Livelox class page. Task: download its map, export the course as SVG, optionally include the map center as GeoJSON, or open the center in Google Maps. Content: the product name, four actions, concise helper text, and live status/error feedback. Constraint: compact popup dimensions; preserve all existing actions and the extension name/icon.

## Direction contract

THESIS: A precise signal makes the useful map action immediately clear. Keep the conventional popup arrangement legible and direct; refuse a generic stack of equal green buttons.

OWN-WORLD: Graphite owns the shell, white carries the copy, and Livelox red-orange marks the primary action, following the supplied screenshot. Standard buttons remain recognizable. The split orange-and-white control flag is a small identity mark, never a control shape.

STORY: The orienteer sees the Livelox map task, chooses map-only, map-plus-center data, or the course SVG, then understands the action result in the same popup.

FIRST VIEWPORT: At 420px wide, a compact header places the small split-square mark beside “Livelox.” A full-width red-orange “Download map” button leads. “Download map + GeoJSON” follows with “Includes the map center point,” then “Download course SVG.” A thin divider separates “Open in Google Maps.” One live status line stays visible beneath the actions. No fabricated class, coordinates, map preview, or active-page claim.

FORM: Control Flag Signal, candidate 3 of the ordered grounded list; selected by the user. SEED REFERENCE: seed:6e17bd30ecca95df.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
name: Livelox Map Downloader
description: A compact, graphite Chrome popup for clear map and course actions.
colors:
  primary: "#a63f31"
  neutral-bg: "#333537"
  surface-raised: "#3b3d3f"
  text-primary: "#f4f3f1"
  text-muted: "#c6c8c6"
  border-muted: "#56595a"
  control-outline: "#999e9c"
typography:
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "30px"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.3
  helper:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  status:
    fontFamily: "ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.1em"
rounded:
  control: "6px"
  status-dot: "50%"
spacing:
  control-inset: "12px"
  control-height: "48px"
  row-gap: "10px"
  shell-inset: "22px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "{spacing.control-height}"
    width: "100%"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "{spacing.control-height}"
    width: "100%"
---

# Design System: Livelox Map Downloader

## Overview

**Creative North Star: “Control Flag Signal”**

The popup is a compact, precise instrument for orienteers working from a Livelox class page. Graphite frames the task, white keeps labels clear, and a restrained red-orange accent points to the primary map download. The small orange-and-white split mark carries the Livelox identity beside the name; it is an identity mark rather than a control shape.

The conventional vertical popup layout keeps four actions easy to scan: download the map as PNG, download the map with its center as GeoJSON, download the course as SVG, or open the map center in Google Maps. A live status area remains visible below the actions to explain readiness and results.

**Key Characteristics:**
- Compact, direct Chrome popup hierarchy.
- Graphite surfaces and white copy with one red-orange action accent.
- Familiar buttons, thin dividers, and persistent status feedback.

## Colors

The palette stays close to the supplied Livelox reference: quiet graphite and neutral text let the red-orange map action lead.

### Primary
- **Livelox Signal**: The red-orange primary action surface marks “Download map.” Its hover state lightens the same accent.

### Neutral
- **Graphite Shell**: The popup background behind the header and actions.
- **Raised Graphite**: The subtly lighter status footer surface.
- **Soft White**: Main text, button labels, and the identity wordmark.
- **Muted Silver**: Supporting helper text and the status label.
- **Divider Graphite**: Thin separators between header, location action, and status area.
- **Field Gray**: Outlines secondary actions and the status dot; it also participates in their hover fill.

**The Single Signal Rule.** Keep red-orange reserved for the leading map download action and its state treatment; secondary actions remain transparent and outlined.

## Typography

**Display Font:** System sans-serif (`-apple-system`, BlinkMacSystemFont, “Segoe UI”, sans-serif)  
**Body Font:** System sans-serif (`-apple-system`, BlinkMacSystemFont, “Segoe UI”, sans-serif)  
**Label/Mono Font:** UI monospace (`ui-monospace`, monospace)

**Character:** Compact system typography keeps the small popup familiar and readable. A large, tightly tracked heading establishes the task, while the uppercase monospace status label gives feedback a distinct utility voice.

### Hierarchy
- **Title** (weight 650, 30px, line-height 1.08, letter-spacing -0.035em): “Map downloader” is the main task heading.
- **Body** (weight 600, 15px, line-height 1.3): Action labels are sturdy and scannable.
- **Helper** (weight 400, 13px, line-height 1.5): Clarifies that the GeoJSON action includes the map center point.
- **Status** (weight 600, 11px, line-height 1.5, letter-spacing 0.1em, uppercase): Small section label above the live status copy.

## Layout

The popup is fixed at 420px wide, with a scrollable main region capped at 560px high. The brand row and content use 22px horizontal insets. A small identity mark and “Livelox” sit above the section heading. The primary map download leads, followed by map plus GeoJSON and its centered helper line, then course SVG. A thin divider sets off the Google Maps location action. The footer has its own top divider and raised graphite surface; its status text reserves 2.8 lines of height so feedback does not collapse the footer.

Controls are full width and at least 48px tall, with 10px gaps between secondary actions. The location action is a quieter, left-aligned row with an external-link mark aligned to its far edge. The 420px popup remains the spatial model; content can scroll vertically if it exceeds the 560px main-region cap.

## Elevation & Depth

The interface is flat and uses tonal separation instead of shadows. The status footer is slightly lighter than the shell, while thin neutral dividers establish section boundaries. Action hierarchy comes from accent fill, outline, spacing, and alignment.

## Shapes

Controls use a restrained 6px corner radius. Secondary actions have a thin Field Gray outline; the primary action keeps a transparent border over its filled background. Dividers are one-pixel horizontal rules. The split-square mark remains a small, crisp brand symbol and does not become a button silhouette.

## Components

### Buttons

Buttons feel direct and recognizable, with simple line icons and centered labels for downloads.

- **Shape:** Gently rounded corners (6px); full-width download buttons are at least 48px tall with 10px 12px padding.
- **Primary:** Livelox Signal fill with Soft White icon and label; used for “Download map.”
- **Secondary:** Transparent fill, Field Gray outline, and Soft White text; used for “Download map + GeoJSON” and “Download course SVG.”
- **Hover / Focus:** The primary fill lightens on hover. Secondary and location actions receive a subtle graphite-gray hover fill. Keyboard focus uses a 2px Soft White outline offset by 3px. Pressing a button shifts it down 1px; reduced-motion preference removes transitions and that shift.
- **Disabled:** Disabled buttons retain their layout and lower opacity to 0.55.

### Signature Components

- **Brand row:** The existing 18px orange-and-white split icon sits 9px from the bold “Livelox” wordmark, in a 17px vertical padding band with a bottom divider.
- **Location action:** “Open in Google Maps” is a transparent, left-aligned button below a top divider. A location icon leads, and an external-link icon sits at the far edge.
- **Live status:** A slightly raised footer uses a small uppercase monospace “Status” label with a 7px neutral dot. The 14px status message sits beneath it, with space reserved for multiple lines.

## Do's and Don'ts

### Do:
- **Do** preserve all four actions and their order: map PNG, map plus GeoJSON, course SVG, and Google Maps.
- **Do** keep the map-only action visually primary and explain the center-point data in helper text for the GeoJSON action.
- **Do** keep live feedback visible beneath the action group.
- **Do** use the split mark as a brand detail beside the product name.

### Don't:
- **Don't** add class names, coordinates, map previews, or claims about the active page that the popup does not know.
- **Don't** make the secondary actions compete with the red-orange primary action.
- **Don't** turn the split-square identity mark into a control shape.

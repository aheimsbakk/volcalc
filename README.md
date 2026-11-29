# Volumetric Flow Calculator

One offline page that converts between three coupled fused-filament-fabrication
quantities: volumetric flow, print speed, and filament feed rate.

## What it does

- Solves volumetric flow from layer height, extrusion width, and print speed.
- Solves print speed from a target volumetric flow and the bead geometry.
- Keeps print speed and target flow synced, so flipping modes keeps the
  numbers you just read.
- Shows the filament feed rate for the active flow in both modes.
- Says in the page intro that slicers often call volumetric flow
  "Max volumetric speed".
- Validates every entry as you type and names the field that needs a fix.
- Works offline on phone and desktop browsers, keyboard first.

## Quick start

Serve the `src` directory and open the printed address:

```sh
python3 -m http.server -d src 8000
```

Open `http://localhost:8000/`. Opening `src/index.html` directly from the file
system does not work, because the browser needs a real HTTP response for the
JavaScript modules.

## Using the page

1. Pick what to solve: **Volumetric flow** or **Print speed**. The big number
   at the top is the solved value; the smaller number is the filament feed
   rate.
2. Enter the values you know. Defaults: nozzle 0.40 mm, width 0.44 mm, layer
   height 0.20 mm, print speed 50 mm/s, target flow 4.40 mm³/s, filament
   diameter 1.75 mm.
3. Change the nozzle diameter to re-derive the extrusion width (1.10 × nozzle).
   A width you typed yourself survives mode switches; only a nozzle change
   replaces it.
4. Fix any field marked in red. The message names the field and what to type.
   While a field is invalid, both readouts show an em dash (—).

Each solved value is also stored in the field the other mode edits. That is
why switching modes is seamless: the number the other mode starts from always
matches what you just saw.

### Relations

| Quantity                  | Relation                                           |
| ------------------------- | -------------------------------------------------- |
| Volumetric flow (mm³/s)   | layer height × extrusion width × print speed       |
| Print speed (mm/s)        | volumetric flow ÷ (layer height × extrusion width) |
| Filament feed rate (mm/s) | volumetric flow ÷ (π × (filament diameter ÷ 2)²)   |

## Privacy

Nothing leaves the page. No accounts, no cookies, no browser storage, no
network requests after load. Reloading resets the defaults.

## Supported browsers

Current Chromium, Firefox, and Safari on phone and desktop. The layout adapts
from 320 px wide upwards.

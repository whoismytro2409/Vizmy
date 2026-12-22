# Vizmy / Візьми — identity 3.0

**Idea:** two curved ribbons pass across one another at the foot of a V. The ribbons represent the two sides of a sharing agreement: receiving and returning, not buying and discarding. Their rounded terminals are deliberate, resembling two hands passing an item. The forest gap at the crossover preserves the two silhouettes at icon scale.

The wordmark is original lowercase outlined artwork (no embedded or fetched font). The rounded monoline letters and final dot express a friendly, modern, local service. Use the outlined wordmark on light surfaces; for dark surfaces use the square mark with lowercase text in the interface's light foreground.

## Core palette

| Purpose | Hex |
|---|---|
| Forest — brand, icon, wordmark | `#173A2D` |
| Lime — controlled action accent | `#BFE86C` |
| Warm paper / second ribbon | `#F8F7F3` |
| Main copy on light surfaces | `#17221C` |

Keep lime primarily for selected actions and identity. Forest text on lime is preferred to white text on lime. Do not add gradients or shadows inside the mark.

## Assets

- `brand-mark.svg`: standalone rounded forest mark, transparent corners. Best for navigation and small symbols.
- `brand-wordmark.svg`: vector horizontal lockup, designed for light backgrounds; text converted to paths.
- `favicon.svg`: vector square mark for tabs.
- `favicon.ico`: raster fallback with 16, 32 and 48 px sizes.
- `icon-192.png` and `icon-512.png`: full-bleed forest PWA icons; artwork lies inside the central 80% maskable safe circle. Keep the existing app identity and path.

Minimum recommended square mark size: 24 CSS px, horizontal lockup: 150 CSS px wide. Do not distort proportions. All icon/wordmark geometry is drawn locally for this prototype; no external image, type or brand assets are included. This is a concept identity, not a legal trademark clearance.

## Verification

Raster and vector versions checked in a rendered contact sheet, at 26, 48, 64, 96 and 128 px. App icons use a solid forest background to support iOS rounded icon and Android masks. The transparent-corner standalone mark is kept separate from maskable PWA assets.

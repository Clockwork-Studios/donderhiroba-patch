# Image-button localisation

`image-buttons.js` creates 30 responsive, same-intrinsic-size SVG images in
memory. It matches only known Japanese PNG assets under DonderHiroba's
`/image/sp/640/` directory on donderhiroba.jp. Every translation is English,
with a genre-specific colour palette, on/off styling, outlined display type,
or gradient as appropriate. Icon-only and blank-background PNGs are untouched.

Usage: include this file immediately before the main userscript IIFE (or as
a userscript `@require`), then call `donderImageButtons.start(document)` once.
The function scans the DOM and returns the MutationObserver for optional
disconnection. It applies CSS `content: url(...)` to the existing images;
the site's links, click targets, sizing attributes and original image paths
stay intact. Changing a button's src changes its English replacement too.
Original inline content/alt are restored if the site switches to an unknown
image. No external image requests are introduced.

Original observed assets: all 16 genre-tab states (280 × 52), nine score
headings (various widths × 40), Top button (86 × 30), three menu ribbons
(640 × 48) and the national rank tile (264 × 88). The replacement images
are newly drawn vectors at those exact dimensions; they aren't pixel edits
or translations of icon-only artwork.

Run `node tests/image-buttons.test.cjs` to verify the asset registry and
source-state changes. Browser rendering needs a separate visual check on
the live score and menu pages; the test verifies SVG geometry and observer
logic rather than actual browser rasterisation.

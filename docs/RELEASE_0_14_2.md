# War Maps v0.14.2 — Industrial Traces, Fire Map and Explore

## Additions

- **Industrial Traces:** native Nullschool earth embeds for PM1, PM2.5, PM10, carbon monoxide and CO₂. The supplied 12 December 2026 view is retained, with reference/latest time choices and direct source links.
- **Fire Map:** the native satellite fire detection annotation, with NASA FIRMS provenance and the provider's own controls and times.
- **Explore:** all primary destinations live in the Explore menu on desktop and mobile, keeping the header compact. Escape and outside clicks dismiss the menu.

Native Nullschool rendering, scales, attribution and source menus remain visible. PM uses CAMS/Copernicus/ECMWF, chemistry uses NASA GEOS-5, wind uses NCEP GFS, and detections use NASA FIRMS. Model times may snap to available source times. These views do not establish industrial responsibility, emissions totals or fire causes.

## Fixes since v0.14.1

- Restored visible Conflict Sides permalink sharing above the graphic.
- Restored native satellite Play/Pause, time slider and Latest controls above the globe.
- Redacted a third-party Google API key from both AAA fuel page captures, preserving table contents and original capture hashes. Added a source-capture credential check and CI. GitHub alert 1 is resolved with the third-party limitation documented; issuer revocation is unverified and historical commits are retained.

## Rebuild and boundaries

`python3 -m src.generate_environment_pages` refreshes the environmental pages from the shared reader template. `python3 -m src.ui_release_shell` refreshes the presentation shell without refreshing observations. The full atlas generator also includes the environmental assets. Source and generated reader files are included in this release.

Existing conflict data, calculations, native NewsBoob controls and print editions are preserved. No caption monitoring or automatic War Room map switching is included.

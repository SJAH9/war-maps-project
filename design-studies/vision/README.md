# War Maps — local Vision design edition

Author request, 13 December 2026: prepare a local version using the design language of https://www.apple.com/apple-vision-pro/ . This explicitly scoped visual experiment is separate from the existing War Maps design baseline.

Open `/atlaros/native/war-maps/vision-study/` in the running local Atlaros reader. Build with `python3 -m src.generate_vision_study`. Source lives here; generated files live in `outputs/vision-study/`.

The reference informed the system-font typography, large editorial visual sections, generous spacing, light/dark transitions, translucent compact navigation, rounded actions and reduced-motion-aware scroll reveals. No Apple logos, product imagery, proprietary fonts, copy or scripts are included.

Explore now contains all 30 destinations, including every top-level native atlas reader plus the War Rooms chooser. The build scans the native HTML inventory and generates routes.json so secondary records and reference pages receive coverage too. Tool routes use existing `outputs/web/` and `outputs/war-room/` by reference. The original shared reader shell skips child frames; the study checks and adapts only that host-admission seam at runtime so the original guide/configuration/Setup handlers execute in the viewer. Its source is referenced, not changed. The shared reader.css presentation now covers documentation, publications, data guides, tables, nation records, native controls, inspectors, configuration/Setup panels, the 3D browser and the colour comparison study. Internal native links stay within this edition, preserving queries and anchors; native data exports, downloads and external attribution links keep their original destinations. An isolated in-frame stylesheet adjusts only presentation; native data colors, geometry, sources, IDs and handlers remain untouched. War Room opens a fourteen-facet IVM menu. Classic restores the released NewsBoob console. Ambient starts with three live screens and a world map, with five streams on the table and three auto maps above it when the Media Remote is open. Video quality follows the HLS source. The opening maps use the highest event counts among named conflicts during the latest 90 days covered by the local atlas. Saved project preview images are illustrative, with their existing records and dates; they are not new observations or live maps. Environmental entry panels are typography, not simulated environmental data.

The design edition references the native atlas and has a separate private preview. Build both rooms with `python3 -m src.generate_war_room` before generating this edition. Native views still require their existing CDN and provider availability. The local edition has its own URL and can be reviewed without changing the original atlas.

## Site-wide continuation · 13 December 2026

The author requested coverage of the entire website. The extension uses the native pages themselves rather than copied reader/data trees. Reader palettes change the surrounding paper, surface and typography; semantic data and legend colour variables are retained. Documentation receives an editorial reading width, large system headings, readable body text, publication cards and horizontally scrollable tables. Configure/Setup use the original live nodes and handlers with a shared rounded panel style. Explore has the complete four-group inventory on the landing page and inside native readers. The Overview return control follows the actual native footer height on mobile.

The existing fourteen-facet War Rooms chooser, its assignments and geometry remain unchanged. A frame-load adapter adds only typography and fascia styling to local room documents; it does not change room transforms, remote docking, source decoders, live-feed ownership, caption/Auto state, calculations or scores. Native NewsBoob player documents retain their branded presentation. Cross-origin Nullschool visualizations retain their own appearance and controls.

Evidence and before-edit backups are recorded in Atlaros under vision-sitewide-2026-12-13. The builder backs up changed outputs, validates input/destination bytes, and records hashes for every native HTML page. This continuation is local only; it does not commit, push or publish the study.

## Conflict displays · 13 December 2026

Conflict Network now has a larger uninterrupted native graph stage, a two-tab Inspector / War Register rail and a Focus network toggle. Original conflict selection, Fit and 3D Browser buttons are moved beside the display, retaining their original handlers. Tabs change visibility only; node/edge generation, topology/layout calculations, legend colours, timeline playback and inspector content still come from the native network.js / network-model.js and data.js pipeline (Plotly 3.1.0, 3d-force-graph 1.78.4, Graphology 0.26.0 / library 0.8.0). Selecting a graph mark restores the Inspector tab. The opening view invokes the original native Fit control once after its resized canvas is ready; early pointer interaction cancels that initial fit.

Conflict Sides now places native Years, Zoom, Current-year spiral, SVG download and Share controls alongside the graphic. The accessible table and source notes remain below in an expandable evidence section. Fit uniformly scales the existing SVG presentation to available screen space; selecting 2×/4×/8× restores native zoom sizing. No SVG coordinates, dot counts, side ordering, casualty colours, label positions or source data are rewritten. The native conflict-sides.js and conflict-sides-data.js producer/renderer contracts are unchanged. Browser verification compares native SVG geometry and accessible counts with the same view before this display adapter.

Source adapters: display-refinements.js and display-refinements.css, loaded only for the network and sides routes. The generator includes the assets and fingerprints the native display/model/data inputs. No changes to the original atlas, public release, War Rooms, media feeds or caption Auto implementation are included.

## Explore destinations · individual continuation

The author requested further work on the Explore destinations. destination-refinements.js / .css now provide individual layouts rather than relying only on the shared reader skin:

- World map: a framed native map, adjacent results panel, Reset and Focus display actions.
- Relationships: the original entity finder in an Add entities disclosure, persistent selected chips, native Fit graph / View data and focus actions. The canvas stays blank until entities are explicitly added or the existing guided starter is selected.
- Human cost and Living conditions: native scene and inspector cards, Reset, focus, and the original Human cost year playback beside the visual.
- Fuel prices and Hormuz: native geographic stage/readout panels with unchanged region/filter/source controls. No vessel refresh is triggered by the adapter.
- Satellite distance: globe/readout framing and the original playback/time controls kept visible, with native centering/reset actions.
- Industrial Traces and Fire Map: a consolidated native selector surface and uncropped provider frame. Units, attribution, sources and native map controls remain with Nullschool.
- NewsMedia: an editorial introduction, framed original NewsBoob player and source-boundary card. No additional player or stream is created.
- Nation records: native Date / All time / Raw data tabs, record panels and original downloads.
- Evidence guide, Sources, Methods, print editions, Coverage, About, data guides and colour legend: section navigation built from original headings, reading layouts, source tables and publication cards. Support and offline/install have separate readable surfaces.
- 3D Browser and circle-colour study: scoped HUD/cards; native graphs, palettes and geometry remain unchanged.
- War Rooms: retains the current native Vision IVM chooser, assignments and Classic/Ambient implementations; this pass does not change its geometry or media/Auto pipeline.

Generated Explore links now use this edition's own URL, including ordinary browser new-tab navigation. Native 3D Browser popups are routed through the edition while retaining their original parameters and window lifecycle. Blank data-export windows, downloads and external source/provider links are not redirected. Runtime adapters move existing controls with their handlers and use native resize events. No data or calculated score is generated by the design layer.

All 30 destinations are exercised in the running Atlaros reader. Native entity addition, focus/detail toggles, satellite controls, article section links and desktop/mobile layouts are checked. Evidence and source backups: Atlaros development/vision-explore-destinations-2026-12-13. No commit, push or public deployment is included.

# Hormuz ship damage

The Hormuz reader presents dated damage and loss records for the Persian Gulf, Strait of Hormuz and Gulf of Oman. The historical public data are anonymous in the interface. Live vessel selection, AIS tracks and crossing totals have been retired from this view.

## Evidence and coverage

The 20 December 2026 audit reconciles the IMO highlighted incidents register with UKMTO, JMIC, Indian Navy IFC-IOR and navigational warnings. The IMO source through 17 December had 170 visible rows, 165 explicitly documented damage records and three explicit sinking outcomes. Additional independent reports establish 176 dated ship damage records, seven confirmed sinkings and 28 seafarer fatalities as documented minima. The same vessel can appear on distinct damage dates. The current week includes eight documented damage records through 17 December. Sinking outcomes use the originating incident date.

UKMTO independently reported 173 damage reports, 210 maritime events and 131 combined injuries and fatalities through 16 December. From 17 August, it reported six total losses and 39 vessels requiring assistance. These aggregate categories overlap and differ from the reconciled records. One disabled and later repaired vessel is separately documented. Further cargo-loss totals and weapon-specific absence remain unquantified; unknown values are omitted from the dashboard and explained under Sources and coverage. Unconfirmed missile and mine reports and an additional unconfirmed sinking can be included or hidden by the reader. Mine claims use statement dates. No strike-density overlay is produced without adequate verified impact coordinates.

Sources and dated reconciliations are stored in `data/curated/hormuz_damage_daily.json` and `data/curated/hormuz_tanker_incidents.json`. The January–December figures are reported minima. Day gaps indicate missing damage records, not certified absence or safety. The 90-day pattern derives from recorded all-cause damage. The reader opens with three headline figures, a weekly calendar and selectable monthly calendars on small screens; additional tables and evidence are expandable.

## US administration position

The [White House, 28 August](https://www.whitehouse.gov/releases/2026/08/president-trump-was-right-america-controls-the-strait-of-hormuz/) described the strait as open. [CENTCOM's 13 July notice](https://www.centcom.mil/MEDIA/PUBLIC-RELEASES/Article/4542098/us-forces-to-resume-naval-blockade-against-iran/) defines the blockade for traffic entering or leaving Iranian ports and coastal areas. US State Department remarks on 9 December reaffirmed this position. [JMIC update 124, 20 December](https://www.ukmto.org/-/media/ukmto/products/jmic_advisory_update_124_final_20-dec-2026.pdf#page=1) independently reports restricted traffic and severe threat, twelve officially confirmed strikes since 1 December and no newly confirmed attacks in its latest 72-hour reporting period. The status card attributes each perspective and dates the underlying sources. This is a dated review, not real-time transit guidance.

## Reference terrain

The native Three.js map retains its Natural Earth 1:10m coastline and continuous geographic window including Hormuz, Oman, Yemen and Bab el-Mandeb (40–61° E, 10–30° N). Mapzen Terrain Tiles on AWS supplies signed regional elevation and seabed values on a 0.05° grid; vertical exaggeration is 20× and the translucent sea-level surface exposes seabed relief. The terrain is a reference, not a navigation chart. Orbit, reset, pan and zoom use native controls; reduced-motion preferences are respected. Classic and Ambient War Rooms adapt the same source. No live vessel locations are displayed.

Attribution: Mapzen Terrain Tiles; SRTM and GMTED2010 courtesy of the U.S. Geological Survey; ETOPO1 courtesy of NOAA. [Provider credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

## Build

Run `python3 -m src.generate_hormuz_incidents` to render the curated snapshot into the source reader. The full atlas builder `python3 -m src.generate_web_atlas` generates public output and the Vision presentation. `python3 -m src.generate_hormuz_terrain` regenerates signed elevations only when explicitly updating terrain sources. The 20 December revision preserves the existing terrain bytes.


## Civilian infrastructure and ship ownership

The December 20 extension uses `data/curated/hormuz_land_ownership.json` for selected dated reports in Iran, Oman and the UAE coastal approaches. Each report records the affected infrastructure category, general area, weapon evidence, confidence and source. The calendar marks documented land impacts and interception debris separately from maritime damage. Unresolved reports, including unknown weapon or impact status, follow the existing evidence filter. These are incident records rather than exhaustive site or attack totals.

Ship ownership is presented anonymously in two independently sourced distributions. The corporate-owner sample uses reported ownership links, including joint ownership, with sources for each. IFC-IOR monthly registered-owner distributions use the published October incident counts and November rounded percentages. Registration domicile, flags and ultimate ownership can differ. These distributions are not estimates of economic loss or comprehensive ownership attribution for all 176 dated damage records.

## 25 December audit

The [24 December IMO register](https://www.imo.org/en/mediacentre/hottopics/pages/middle-east-highlighted-incidents.aspx) lists 183 confirmed incidents, 178 explicit damage entries and 30 confirmed seafarer fatalities. Reconciliation removes one previously counted supplemental tanker now in the IMO table and adds the separately damaged tug on 24 December, giving 189 dated damage records, seven confirmed sinkings and 31 confirmed crew fatalities. Two missing crew remain unconfirmed fatalities. The 24 December mine claim remains unverified. Earlier UKMTO aggregates and JMIC threat statement retain their original dates. Land and ownership cohorts remain unchanged.

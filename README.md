# The War Maps Project

An independent, open-source atlas for following questions about organized conflict beyond a single report. Explore recorded deaths, places, participation and wider conditions with named sources and their limits in view. The project began as the principal investigator’s own tool for inquiry and is shared for others to use; it asks for no allegiance, account or subscription. Readers form their own conclusions.

Published research, provisional event records, broadcaster accounts and project inferences carry different evidentiary weight. War Maps keeps those distinctions visible rather than treating every source as peer reviewed or every display as a complete explanation. Learning where lives ended can be a form of remembrance; recorded totals alone cannot determine responsibility or current aid needs.

Download or clone this repository to serve the included outputs locally with `python3 -m http.server 8765 --bind 127.0.0.1`, then open `http://127.0.0.1:8765/outputs/web/`. External streams, map tiles and libraries still require a connection unless separately available. See the [installation and offline guide](outputs/web/install.html) and [purpose and privacy boundaries](outputs/web/about.html).

The approved Vision design is now the public homepage and presentation across all atlas destinations. Explore retains the native maps, records, sharing, playback, data downloads and source attribution. Setup defaults to **Auto** (Day 07:00–19:00 by browser time; Night otherwise); explicit choices remain saved in the browser. Configure uses a small cog and the starting action reads **Load Defaults**.

The presentation templates live in `design-studies/vision/`; `python3 -m src.deploy_vision_design` updates `outputs/vision/` and the direct readers without rebuilding data. The normal web generator reapplies this presentation after generation. War Rooms offers the original NewsBoob console and an Ambient room with selectable channels, a five-feed media table and three world maps. The Ambient maps use recorded atlas event points and highlight the full country boundary when a country is in focus. Broadcaster captions supply regional context. The [War Rooms selector](https://sjah9.github.io/war-maps-project/outputs/war-rooms/) can be installed as its own web app. Dated data snapshots and print editions retain their existing public versions.


## Industrial Traces, Fire Map and Explore · v0.14.2

**Explore** now holds primary navigation at every screen size. **Industrial Traces**
embeds native Nullschool PM1, PM2.5, PM10, carbon monoxide and CO₂ maps; **Fire Map**
embeds the native satellite fire detections. Source menus, attribution, scales
and model times remain with the provider, with reference/latest views and direct
links. These are contextual maps, not project-generated emission estimates.

This release also retains the restored Conflict Sides Share and satellite playback
controls, and redacts third-party credentials from archived AAA fuel pages with a
new CI prevention check. See [release notes](docs/RELEASE_0_14_2.md) for provenance,
rebuild instructions and the credential revocation limitation.


## Visual-first UI release · 0.14.0

The public atlas now opens its maps and visuals above the fold in a persistent
header/footer bezel. Every primary tool has a short starting guide, a
**Skip configuration** action and native controls in an accessible floating
**Configure** panel. Existing renderers, source boundaries and calculations
remain native. The saved Relationships entity builder is now included: add
nations, organizations or sourced groups explicitly, or start with the guided
Russia/Ukraine/US/NATO example. Conflict Sides starts selected conflicts in a
single recent year; **All years** remains an explicit option and deep links
retain their requested period.

The smaller homepage carousel, fluid content viewport and mobile Explore menu
keep the visual prominent. **Setup** on the persistent bottom navigation offers
Night, Day and Auto themes, the casualty countdown visibility setting, and
project support. New browsers default to Night. Auto follows the local browser
clock (Day 07:00–19:00); preferences persist locally. **Fullscreen** expands the
outer reader with its navigation and controls. War Room retains its native
three-screen enclosure, perspective, remote docking and individual NewsBoob
controls, with Setup & help and persistent fullscreen access added to its fascia.

Source: `web/ui-shell.js`, `web/ui-shell.css` and `src/ui_release_shell.py`.
The app-shell generator installs the presentation layer after page generation;
`python3 -m src.ui_release_shell` refreshes only this layer without rebuilding
data. The installable offline shell includes the new assets. The corrected
v0.13.2 print books retain their original data and hashes. See
[UI release notes](docs/RELEASE_0_14_0_UI.md).

The War Maps Project is an open, reproducible interface to publicly available evidence about organized armed conflict from 1946 to the present source boundary. It is designed for people trying to understand a conflict they have encountered in the news or in their own lives. Observations, claims, and source accounts remain attached to source, actor, time, place, coding method, unresolved questions, and their enclosing causal structure instead of being collapsed into a single authorized narrative or suppressed because they conflict.

War Maps does not collect conflict observations, conduct surveillance, advise combatants, or argue for any party. It combines records maintained by named public and institutional sources so relationships hidden by isolated datasets and daily reporting can be inspected in context. Its purpose is to make records and relationships available for independent examination, with the human cost and source limitations in view.

The atlas begins with every state-based armed conflict in the UCDP/PRIO Armed Conflict Dataset 26.1 (1946-2025), adds the latest available current-event layer from the UCDP Candidate Events Dataset through September 2026, and nests those conflict-years inside the state conditions observed in V-Dem. The official candidate files were refreshed on 18 November 2026. The first current focal centre is the Iran-Israel-United States conflict recorded by UCDP as conflict `16905` in its candidate data.

The top-level **NewsMedia** section embeds the maintained standalone [NewsBoob](https://github.com/SJAH9/newsboob) player for comparing live international coverage. It is a contextual surface, not a data-ingestion path: broadcaster output is not promoted into a War Maps observation, and the project does not rank or endorse channels.

## First public release

### Additional humanitarian context and offline refresh

The print-only `War Networks` Letter report is rebuilt with
`python -m src.generate_war_networks` and included in the full print generator.
It writes `outputs/print/war-networks.pdf` and a companion graph/audit JSON.
All loaded 2026 focal events remain, irrespective of disclosed motives.
Chronology-derived response-compatible links are labelled inferences; source
statements, including future explicit denials, annotate rather than gate events.
Cross-region comparisons use declared graph measures and a civilian-node
sensitivity check. Health-attack graphs retain injury and death measures separately.

The oPt Health Cluster / WHO Unified Health Dashboard is now ingested from its
public aggregate queries, not screenshot estimates. Refresh explicitly with
`python -m src.import_health_dashboard --refresh`; rebuild without network access
with `python -m src.import_health_dashboard`. The frozen response is
`data/raw/opt-health-dashboard.json`. `python -m src.generate_web_atlas` rebuilds
the separate Human cost context and publishes `outputs/web/opt-health-dashboard.json`.
It includes the Gaza/West Bank fatality and injury series, Gaza demographic
tables (including proportions, not counts, in `GAd_by_Years`), and health-attack
records. No personal/contact tables are requested. Public access does not imply
an unrestricted reuse license; publisher terms and attribution still apply.

The current capture has 1,136 casualty-date rows, 3,188 demographic rows, four
period-share rows and 2,137 health-attack records. The 15 November 2026 figures are
74,702 Gaza fatalities and 176,105 injuries; West Bank 1,220 fatalities and
13,473 injuries. Its original provenance remains attached to the replacement record.
Gaza and West Bank totals remain outside UCDP; health-attack losses overlap them.
Never sum cumulative daily rows, infer combatant status from age/sex, combine
injuries with deaths, or treat zero/missing values as interchangeable.

The first public release establishes the reproducible observed field, the interactive world and nation explorers, configurable print volumes, and the ternary enclosure grammar. The project horizon is broader: **to produce navigable nested causal models of every organized conflict for which suitable peer-reviewed datasets are available**. The project identifies every data source, discloses its methods and transformations, and preserves the boundaries of each observation.

The current release is therefore an operational foundation, not a claim that every conflict already has a complete causal model. Each conflict begins at its available source boundary and can deepen through recursively addressed decisions, actors, conditions, claims, economic relations, alternatives, and consequences without erasing uncertainty or source context. See [First Public Release](docs/FIRST_PUBLIC_RELEASE.md).

## Open the deployed atlas

- [War Room — map table and three live-news screens](https://sjah9.github.io/war-maps-project/outputs/war-room/)
- [War Maps guided start](https://sjah9.github.io/war-maps-project/)
- [Conflict network](https://sjah9.github.io/war-maps-project/outputs/web/network.html)
- [Interactive conflict map](https://sjah9.github.io/war-maps-project/outputs/web/map.html)
- [Relationship Browser](https://sjah9.github.io/war-maps-project/outputs/web/graph.html)
- [Conflict and living conditions](https://sjah9.github.io/war-maps-project/outputs/web/life-death.html)
- [Fuel Prices](https://sjah9.github.io/war-maps-project/outputs/web/gas-map.html)
- [Recorded Civilian Deaths](https://sjah9.github.io/war-maps-project/outputs/web/civilian-casualties.html)
- [NewsMedia](https://sjah9.github.io/war-maps-project/outputs/web/newsmedia.html)
- [Project information and methods](https://sjah9.github.io/war-maps-project/outputs/web/information.html)
- [About the War Maps Project](https://sjah9.github.io/war-maps-project/outputs/web/about.html)

## About and project governance

War Maps originates in the causal framework developed in *Causality and Attraction, Volume I* and *Nested Causal Modelling*. It applies nested causal modelling to the documented structure surrounding armed conflict and is intended to develop into navigable nested causal models of every organized conflict for which peer-reviewed or institutionally maintained data are available.

The atlas makes sources, transformations, coverage, units, dates, evidentiary boundaries, and methods explicit so a reader can inspect what a map supports, what it does not support, and which question remains open. War Maps joins conflict, governance, population-health, fuel-price, and civilian-casualty observations without hiding the differences between those measurements. It does not infer legal responsibility, legitimacy, intent, or moral equivalence from graph position, map location, or casualty count.

## Public-understanding interface

The atlas opens with questions rather than visualization types: where and when an event was recorded, who appears in a conflict, how parties are connected, what casualty records show, and what wider living conditions surround the record. Each analytical page begins with a plain-language reading guide and places its source, method, and coverage links beside the visualization.

Four statuses remain distinct throughout the interface:

- **Source record** — a value or relationship present in a named upstream dataset.
- **Project transformation** — a disclosed join, total, unit conversion, layout, or visual scale produced by War Maps.
- **Inference** — an explicitly labelled analytical interpretation that does not become a sourced fact or legal conclusion.
- **Unknown or missing** — a gap that remains a gap; the project does not silently interpolate absent years, infer motives, or treat no record as no event.

Interactive graphics retain a text inspector, register, list, table, or downloadable data path wherever the representation allows it. Semantic color is paired with labels, position, or shape; keyboard focus is visible; controls reflow for narrow screens; and reduced-motion preferences are honored by the shared interface layer. War Maps adds no advertising, reader analytics, user accounts or tracking cookies. Browser storage retains interface preferences, saved views and offline resources. Hosting services, broadcasters, external libraries and map providers receive requests when their resources are loaded and have their own policies; streams may contain advertising. A local copy does not automatically eliminate those external connections.

The complete interface rules and publication checklist are documented in [Public-understanding interface](docs/PUBLIC_UNDERSTANDING_DESIGN.md).

The latest source-by-source audit is [Data refresh · 18 November 2026](docs/DATA_REFRESH_2026-11-18.md). It records updated, unchanged, and retained sources separately. UCDP candidate events, fuel observations, exchange rates, the oPt Health Dashboard, the ICEYE orbit snapshot, and the World Bank population response were refreshed.

The atlas is written, directed, and engineered by the principal investigator with the assistance of AI and data-science tools. Decisions about scope, interpretation, publication, and corrections remain with the Principal Investigator.

- [Causality and Attraction research record](https://doi.org/10.5281/zenodo.19468550)
- [Nested Causal Modelling on Amazon](https://www.amazon.com/dp/B0H8K4C3S6)
- [Nested Causal Modelling on ElevenReader](https://elevenreader.io/audiobooks/nested-causal-modelling-audiobook/8Mj5lsaUYs3WwjKAn1Xu)
- [The principal investigator](https://sidhubbard.com/)
- [Research and interventions](https://sidhubbard.com/#interventions)
- [LinkedIn](https://www.linkedin.com/in/sid-hubbard/)

War Maps software and original project documentation are published under the MIT License. Upstream datasets retain their own licenses and citation requirements. Books and other authored publications linked above are not relicensed by the repository license.

Suggested citation:

> War Maps Project. (2026). *War Maps: An Atlas of Organized Armed Conflict* [Data set, software, and interactive atlas]. https://github.com/SJAH9/war-maps-project

## Ternary enclosure

The ternary enclosure function is not a three-valued classification system. It records:

```text
E = [ E(outer enclosure) | D(specified departure) | E(inner enclosure) ]
```

The first and third positions are always enclosure functions. The departure has a stable address, repeatable measurements, and join keys. Outer recursion reaches source conditions; inner recursion reaches consequences and the information consumer. The resulting record is a recursively specified causal path rather than a detached correlation. A state statement, academic dataset, user-prompted projection, or propaganda artifact therefore remains at its proper address with its source and method visible.

Revision 1 also maps the war behind the public war. Plausible alternative histories, alleged backchannels, informal and celebrity diplomacy, and unresolved stories remain navigable projection branches. They are not collapsed into the observed chronology, but neither are they excluded for being volatile or incomplete. See `docs/REV1_SPEC.md`.

## Nation exploration

Every mapped nation opens a nation-centred record with three views. **Date** combines a zoomed map with a year timeline and the UCDP/V-Dem observations occupying that nation-year. **All time** centres the nation on a globe and maps governments coded on the same side in slate/olive and opposing state governments in oxblood/clay, with saturation driven by the number of coded conflict-years. **Raw data** exposes the joined conflict-year, country-year, and candidate-event rows and provides a JSON download.

The world map accepts a movable 1, 10, 25, 50, or all-time window. Its government-type selector uses V-Dem's `v2x_regime` vocabulary: Closed Autocracy, Electoral Autocracy, Electoral Democracy, and Liberal Democracy. "Totalitarian dictatorship" is not substituted for an official V-Dem category.

The World map offers an optional **Satellite paths** control. Its paired view compares ICEYE-X36 and COSMOS 2612 at one shared UTC reference instant, while the constellation view retains all 58 catalogued ICEYE objects in the frozen 2026-12-22 CelesTrak snapshot. These are propagated estimates from archived public elements, not live telemetry. Orbit records remain separate from conflict relationships; constellation access does not establish individual satellite tasking. The toolbar links to CelesTrak, and [the source notes](docs/SOURCES.md#public-satellite-geometry) explain the snapshot and relationship boundaries.

## Conflict network exploration

The **Conflict Network** starts from any conflict in the shared Select War register. It connects the selected conflict to source-coded Side A and Side B, recorded actors and state participants, locations, and UCDP conflict-year or candidate-event observations joined to each location. It floats above a muted map of the selected conflict locale. Its 3D scene uses persistent semantic-node labels and slowly rotates on first draw, pauses on interaction, and resumes after eight idle seconds. Nodes can be dragged to fixed positions, searched, emphasized by class, clicked to populate the left-side inspector, and compared with nodes situated similarly in other conflicts. **Find similar nodes** searches the complete loaded corpus by node type, relative degree position, degree centrality, and proportional mix of connected node types, with filters for all time, historical conflicts, or conflicts current at the source boundary. Each ranked match discloses why it was returned; similarity does not assert equivalence or causation. Background drag rotates the network, node drag repositions a node, and scroll zooms without panning the graph away from its center. Browsers that cannot paint the WebGL scene reliably receive a projected SVG 3D view with the same labels, idle rotation, drag, zoom, selection, and filtering behavior. A two-dimensional renderer remains the final compatibility path.

The **Relationship Browser** uses the Conflict Network's node-centered interface to follow sourced relationships among nations, conflicts, and selected organizations. Its default layer joins nations directly to conflicts in whose conflict-year records they appear; organization filters add sourced membership edges. A separate comparison mode retains historic nation co-participation. The World Economic Forum remains a typed non-state membership source; its company and stakeholder relationships are not converted into state membership. Selecting any node centers it while retaining two degrees of nearby context, and the Connection Register provides a text route through the same evidence. Layout names describe what each arrangement emphasizes—balance, connection groups, hubs, degree, bridges, influence, or time—and the selected layout remains applied until the user changes it. Layouts rearrange sourced edges and never fabricate relationships.

The **3D Network Browser** extends that connection-following method across the complete loaded archive. It starts from the conflict passed by the Network view, or the current default conflict, and indexes nations, conflicts, candidate observations, named human references, organizations and conflict actors, and recorded places. Clicking a node moves it to the center and adds at most ten previously unrevealed direct connections; clicking the central node again adds the next ten. Existing nodes remain visible through the third degree from the new center, while fourth- and fifth-degree remnants retire as exploration moves. Candidate observations also connect to organizations through the organizations' observed member states; that path does not infer organizational coordination. Persistent labels and the color key identify node types, while the Connections register supplies a text route through the same graph. Node size follows normalized betweenness and degree, and nodes with high degree share or betweenness exert stronger attraction on connected nodes. The browser slowly rotates after six seconds without interaction. Equilibrium, shell, Barabási, Erdős–Rényi, Watts–Strogatz, radial, lattice, opposing-field, bridge, hierarchy, and temporal landscapes rearrange only the observed edges.

The Conflict Network, Relationship Browser, and 3D Relationship Browser share one [network visualization language](docs/NETWORK_VISUALIZATION_LANGUAGE.md). Each control deck presents seven primary command chunks, preserves the same verbs for the same operations, and moves secondary tools behind an Actions disclosure instead of giving every control equal visual weight.

Release 0.10.0 is documented in [RELEASE_0_10_0.md](docs/RELEASE_0_10_0.md). It adds game-theoretic topology proxies for conflict networks, source-dated Gas and Civilian Casualties maps, and an expanded data-source guide.

The **Living Conditions** view floats Natural Earth country geometry above a thin golden isotropic-vector-matrix lattice beneath a starry near-dawn sky. The sky is a solid pre-dawn field without a gradient or finite dome; sharp spatial stars establish depth while the IVM lattice alone generates the horizon. Independently toggled stacks at each state show UCDP candidate-observation counts, World Bank / UN total population, IHME GBD 2023 age-standardized all-cause mortality, period total fertility, and World Bank / UN crude birth rate. Conflict is encoded from black to red, population in gold, mortality in navy blue, total fertility in deep violet, and crude birth rate from deep olive to neon green. Candidate casualty estimates are not summed because records can overlap. Each metric remains independently normalized because the values do not share a unit. The 1960-2025 measure-year control preserves missing observations outside each source's temporal boundary.

Four large metric rows rise beyond the north edge of the map. On its first draw, the rail eases through a 90-degree rotation toward the map and finishes as an upright stack on the same vertical axis as the data columns. Color-matched metric names appear alone at left, dotted leaders cross the field, and numeric values appear alone at right. Disabling a metric removes its row and slides every row above it down to close the gap; re-enabling a metric always adds its row to the top. The values are exact global population, visible candidate-observation counts, and displayed-country means for mortality and fertility; the method page supplies their units and aggregation context. Orbit controls allow a 180-degree front-facing horizontal arc and a broad 150–900-unit zoom range while preserving a readable oblique orientation.

A foreground playback dock fixes the active source year to the lower-right viewport edge. Its play/pause control advances the shared 1960–2025 measure year, while an adjacent `0.25×`–`4×` rate slider controls cadence. First play begins at 1960; pause/resume and manual scrubbing continue from the selected year. Both paths use the same state update, keeping the date, map stacks, metric rail, ranking, and inspector synchronized.

The conflict network applies Barabási's network-science vocabulary to the observed evidence graph without asserting that it is a generated Barabási-Albert network. For every conflict and date window, it computes degree, normalized degree centrality, normalized betweenness, connected components, density, and degree distribution. Node size responds sublinearly to degree. The Hubs, Betweenness, and Bottlenecks measures below the network are interactive: selecting one highlights qualifying nodes and opens a ranked, navigable explanation in the inspector. These topology measures describe encoded UCDP relationships and do not independently establish command, motive, influence, or causation.

The network opens at the conflict's earliest recorded date. A closed conflict ends at its generated episode end date; a conflict active at the loaded source boundary extends to the present while separately disclosing the latest observed source date. The visible date controls can narrow that automatically established temporal enclosure.

The conflict view's [posture and strategic model](docs/NETWORK_POSTURE_MODEL.md) begins with composite sovereign nodes, exposes an optional regime split, colors candidate casualty observations with a disclosed territorial offense/defense inference, and provides a source-date-only War Register with cumulative playback. Observation-backed countries enter only when the selected interval reaches their records. Its selectable 360-degree equilibrium, coalition, prisoner’s-dilemma, interested-third-party, pirates-allocation, and temporal topologies rearrange the evidence graph as disclosed analytical proxies; they do not solve utilities or establish a Nash equilibrium. The structural zero-sum proxy and potential-equilibrium bridges likewise describe encoded topology, not payoff estimates or legal findings.

## Information and population-health layers

The web atlas includes dedicated pages for [project background](web/about.html), [map formulation](web/method.html), [conflict data](web/data-conflict.html), [governance data](web/data-governance.html), [population-health data](web/data-health.html), [Gas and Civilian Casualties map sources](web/data-maps.html), [coverage limits](web/coverage.html), [citations](web/sources.html), and the shared [color legend](web/color-legend.html).

The Civilian Casualties map sums UCDP GED <code>deaths_civilians</code> inside an inclusive user-selected year range. It opens on the latest ten calendar years (currently 2017–2026), keeping the initial view recent while exposing a full decade. Independent controls add IHME GBD 2023 all-cause mortality and long-run period life expectancy at birth (Riley 2005; HMD; UN WPP 2024; OWID processing). Life-expectancy observations extend from 1543 through 2023 where a country series supports them. Every health column uses the latest actual observation inside the selected interval and is never extrapolated. The three measures stand beside one another on independent height scales; small or crowded territories use half opacity. Separate Gaza context towers remain outside the UCDP total and retain their incompatible measurement boundaries.

The Gas Map exposes gasoline and diesel as independent layers. Either fuel may be shown alone, or both may be enabled to draw paired columns at each source observation. Every displayed price is converted to USD per U.S. gallon on a fixed global linear $0–$10 height scale: $5 is exactly half the height of $10 in every view, while observations above $10 meet the ceiling and retain their exact inspectable value. A fixed global cubic footprint emphasis makes smaller price differences visible without recalculating a local range: low-price towers are narrow and high-price towers broad. The inspector also retains the indicative USD-per-litre conversion. Warm columns identify gasoline, blue columns identify diesel, and crowded pairs use half opacity. The October refresh adds striped magenta tax caps for source-matched EU price pairs and calculated Australian excise plus GST. The inspector shows the complete before-tax/tax split, including amounts above the height ceiling. Unknown tax amounts remain explicitly unquantified, never zero. Each location retains its own observation date; New Zealand is flagged as last-verified because its current official feed could not be retrieved. See [fuel methodology and refresh audit](docs/GAS_MAP.md).

The main world explorer can place IHME all-cause mortality or fertility beneath conflict events for any observed health year from 1980 through 2023. V-Dem regime categories and category transitions can be inspected on the same field. The related-data panel reports descriptive regime-group means and adjacent-year observations around transitions; it does not present these associations as causal estimates. No health data are invented before 1980 or carried beyond 2023.

## Build

Python 3.10 or newer builds the data and web atlas. Print generation additionally uses `fpdf2`.

```bash
python3 -m src.build_atlas
python3 -m src.generate_life_death_metrics \
  --mortality /path/to/IHME-GBD_2023_all_cause.zip \
  --fertility /path/to/IHME-GBD_2023_fertility.zip
python3 -m src.generate_crude_birth_rate
python3 -m src.generate_population
python3 -m src.generate_life_expectancy
python3 -m src.generate_web_atlas
python3 -m src.generate_print_atlas --conflict ucdp-candidate-16905 --size standard
python3 -m src.generate_print_war_map --map falklands-1982
python3 -m src.generate_print_war_map --map iran-2026-current
python3 -m unittest discover -s tests
```

Open `outputs/web/index.html` directly, or serve the repository root:

```bash
python3 -m http.server 8765
```

## Data boundaries

- UCDP/PRIO 26.1 supplies the canonical 1946-2025 state-based conflict-year spine.
- UCDP Candidate Events supplies 16,633 unique provisional observations through September 2026. All 540 candidate conflict clusters are navigable; overlapping monthly rows replace their earlier cumulative form by stable event ID. Candidate coding is explicitly not treated as final.
- A conflict-year row is not a complete event chronology. It establishes annual participation, incompatibility, type, and intensity under UCDP definitions.
- Uppsala and V-Dem are the project data field. The project does not create a generic intake layer for outside datasets.
- Natural Earth and CelesTrak supply cartographic reference geometry only. ICEYE's operator statement supplies the separately enclosed constellation relationship; the ICEYE-X36 / COSMOS 2612 comparison is not treated as conflict-event data, live telemetry, or evidence of current intent.
- User prompts select the volatile question. NCM then projects from outer conditions inward to expose initiation, motive, decision makers, war economies, trade relations, equipment, claims, and other causal flows at the depth the nesting reaches.
- A projection is not cut off merely because the first dataset row does not contain the answer. The atlas keeps asking the next correctly nested question and documents the resulting causal path.

## Print volumes

Print volumes configure themselves to the available depth:

- `brief`: a small field map, chronology, parties, and open frontier;
- `standard`: adds the war-economy field, recursive causal flow, and prompted projection branches; and
- `archive`: retains the full available chronology and recursive evidence record.

The format does not enforce both-sideism, one-sideism, or no-sideism. It follows the enclosed causal structure, even when the resulting depth and findings are asymmetric.

The separate print-first War Map prototype treats the map as a recurring information structure populated by a selected conflict and focal interval. The completed print atlas is intended to map every conflict represented in the project's loaded datasets. Its first specification, `falklands-1982`, begins before the San Carlos landings and stops before the formal surrender, keeping the unresolved operational field visible. The resulting landscape A4 PDF includes the interval rule, operational map, reported deaths, a five-measure Life and Death comparison, nation fields, postwar demographic context, dated observations, the conflict network, degree distribution, normalized betweenness, and source disclosures. The focal movement is a sourced retrospective selection open to revision, not a claim that one event alone caused the outcome.

The `iran-2026-current` proof adapts that format to an unresolved conflict. It maps all 459 UCDP candidate observations from 28 February through 23 September 2026 without claiming a retrospective turning point. Its print network retains the website topology and separates terrestrial and maritime locales. Locale-node area follows observation count, observation nodes have equal area, and the proportionality page prints observation share only. No conflict or location casualty total is derived from candidate rows because their record class is unavailable and period aggregates can overlap incidents. Israeli and United States actions are not assigned separate event colors because the loaded UCDP rows encode a combined Side B rather than an observation-level acting-party field.

A separately sourced context layer records selected U.S. overseas-base and access relationships from CRS Report R48123. In the print Life and Death isometric field, this appears only as an ordinal stack: its height compares relationship classes and does not represent installation count, troop strength, operational capacity, or strike attribution. A white outlined stack and outer network ring mark a conflict locale with a documented former U.S. installation or military footprint but no current site identified in that dated inventory; the current proof applies these marks to Iran. Persistent sites, other identified sites, former-only footprint, and locations not classified from the selected table remain distinct. Qatar's Al Udeid Air Base is disclosed as regional context but is not added to the conflict network because Qatar is not one of conflict `16905`'s loaded event locales.

## Attribution and license

Project code and original documentation are MIT licensed. UCDP data is CC BY 4.0 and must retain its own attribution; every other upstream dataset retains its stated license and citation requirements. Books and linked authored publications are not relicensed by this repository. See `docs/SOURCES.md` and `data/SOURCES.json`.

The project is written, directed, and engineered by the principal investigator, with AI and data-science tools used in research and engineering. Decisions about scope, interpretation, publication, and corrections remain with the Principal Investigator. The project takes the side of accurately enclosed evidence and human life; it does not participate in prosecution of war for any belligerent.

## Print-only conflict networks and War Ephemeris

Run `python3 -m src.generate_network_print` to build ten 18 x 24 inch
network-science posters ranked by summed reported mortality, two complete
event-network posters (2026 and all available years), a one-dot-per-death
2024-2026 mortality poster series at a shared dot scale, a Letter atlas of full recorded networks active in
2026, and the attributed War Ephemeris with an embedded recovery capsule.
See [print methods and recovery instructions](docs/PRINT_NETWORKS.md).

## Selected 2026 print collection

The release selection is explicit in `data/curated/print-release-selection.json`.
The Ephemeris and unselected network studies are **not published** in this collection.
`outputs/release/war_posters.pdf` contains the large-format edition;
`outputs/release/warmaps.pdf` contains the same posters scaled to US Letter,
with website About and Sources front matter, clickable links and QR codes.

After installing `requirements.txt` and restoring the data described above:

```sh
python -m src.generate_death_circle
python -m src.generate_web_atlas
python -m src.generate_publications
python -m unittest discover -s tests
```

The publication generator packages only the selected inputs, preserving the
artist-edited PDF as a hashed source. It does not restore manually removed
release candidates. Source-poster regeneration commands remain documented in
`docs/PRINT_NETWORKS.md`; the manifest records each selected input and checksum.
The web generator includes the shared compass branding and installable app shell.
Offline access covers core reading pages and recently cached small resources,
not the full atlas or print downloads. See the site's Install page.

See `docs/RELEASE_0_12_0.txt` and `docs/ROADMAP_2027.txt` for the print release and
next-year network-science, cybersecurity and data-source plans.

## Conflict Sides and satellite distance (0.13.0)

The homepage carousel opens four views: conflict map, conflict network, Conflict Sides, and the satellite-distance globe. Conflict Sides uses scalable SVG with 2001-onward downloads; the new bookmarked Letter atlas is rebuilt with `python -m src.generate_print_atlas --conflict-sides`.

`python -m src.generate_web_atlas` also rebuilds the frozen satellite-model input and homepage carousel. The satellite globe displays a 30-day backward SGP4 model ending at the saved reference timestamp, not observed month-long telemetry or real-time/future positions. See [release details](docs/RELEASE_0_13_0.md).

## Conflict Sides decade books (0.13.1)

The print atlas is available in three bookmarked US Letter volumes:

- [2020-2026: 522 pages](outputs/print/war-maps-conflict-sides-2020s.pdf)
- [2010-2019: 513 pages](outputs/print/war-maps-conflict-sides-2010s.pdf)
- [2001-2009: 268 pages](outputs/print/war-maps-conflict-sides-2000s.pdf)

Each book includes a period overview and annual conflict pages. The selected
conflicts are active in the loaded 2026 data and have at least 1,000 deaths in
2007-2026. Zero-death years and wholly civilian-only conflicts are omitted;
the latter are reserved for a separate civilian deaths book. Mixed conflicts
retain their civilian counts. Annual pages never overlap across decades.

Run `python -m src.generate_conflict_sides_decades` for the three books, or
`python -m src.generate_print_atlas --conflict-sides` for the combined atlas
and decade books. Each PDF has a JSON page index with counts and sources.
See [release notes](docs/RELEASE_0_13_1.md).

The 3D browser now completes the Vision panel styling and starts in native orbit mode, with a Pause/Start control and reduced-motion support. Geographic 3D maps also open in orbit without advancing their data timelines. Ambient has independent fullscreen/exit controls for each of its three news screens and its map; each retains its original live surface.

# War Maps 0.14.0 — the visual comes first

Maps, networks and graphics now occupy the first content viewport. A persistent
header/footer bezel keeps navigation, fullscreen and setup available while
content scrolls. The smaller homepage carousel presents an entry to the tools
without taking over the page.

Each primary tool has a concise starting guide, working native defaults, a
Skip configuration action and a floating Configure panel where appropriate.
Native control nodes retain their IDs, handlers and state; data producers,
map calculations and scientific renderers are preserved. Relationships includes
the saved entity-builder implementation and its regression checks. Its guided
starter adds Ukraine, Russia, the US and NATO through the native add controls;
it does not create synthetic ties or automatically add unrequested neighbours.
Conflict Sides opens a selected conflict directly in the requested or latest
available year, avoiding an unnecessary All-years render first. The complete
All-years option, explicit permalinks and vector downloads remain available.

Setup offers Night, Day and browser-local Auto (07:00–19:00 Day), persistent
casualty-countdown visibility, and Support the project. Night is the default
for a new browser. Fullscreen expands the outer document. Mobile navigation
and responsive viewports keep first visuals near the top. Reduced motion,
keyboard focus, native modal Escape and retained source explanations are
included. War Room keeps its native enclosure, perspective and remote/player
contracts; Setup & help and fullscreen controls sit on its existing fascia.

No casualty data or observations are refreshed by this UI release. The v0.13.2
corrected print books and previous releases remain available. The accompanying
NewsBoob multiscreen bundle is the previously tested independent static export
for hosted or standalone integration; publishing this release does not modify
the separate NewsBoob repository.

Build presentation only: `python3 -m src.ui_release_shell`.
Rebuild War Room adapters: `python3 -m src.generate_war_room`.
Full atlas generation continues to use the existing native data pipeline and
now copies the shared reader assets and Relationships dependencies explicitly.

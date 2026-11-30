# War Maps 0.13.2 — corrected Russia labels in the print books

The three Conflict Sides decade books and the combined atlas have been
reissued with present-day Russia labelled **Russia**, replacing the source
continuity label “Russia (Soviet Union)” in modern conflict headings, side
labels and PDF bookmarks. Pre-1992 historical source labels remain intact in
the data model. Source-coded identities and original input records are unchanged.

| Book | Years | Pages |
| --- | --- | ---: |
| The 2020s | 2020–2026 | 522 |
| The 2010s | 2010–2019 | 513 |
| The 2000s | 2001–2009 | 268 |
| Combined atlas | 2001–2026 | 1,299 |

This is a naming correction, not a data refresh or design revision. The
published selection, annual casualty totals, source hashes, page counts,
bookmarks and dot-layout calculations are retained. The three books still
partition the combined atlas's annual pages without duplicating deaths.
The former release remains available for provenance.

Reproduce this correction from the checked generated snapshot:

```sh
python3 -m src.generate_conflict_sides --year 2026 --snapshot outputs/web/conflict-sides-data.js
```

The snapshot input is explicit and validated; the command does not fetch data
or modify the website dataset. Full raw-data rebuilds continue to use the
usual generator command and require the documented GED/candidate inputs.
The release manifests record the output SHA-256 hashes and the frozen
input hash. The print-only correction does not publish unrelated work.

## Poster compilation books

The same correction is included in the 29-page **War Maps** mini-poster book
and the 29-page **War Posters** large-format book. Their shared Russia–Ukraine
network poster (2014–2026) is corrected too. For these frozen editions, eight
obsolete qualifiers are removed from literal text operands in the original
poster stream. Every vector drawing operator, coordinate, network metric and
font resource is preserved, with unchanged PDF bookmarks and page counts.
The original 2026 collection cover remains as the edition's historical cover;
MANIFEST.json records this corrected reissue separately from that original
collection version. Unaffected posters and excluded experiments are unchanged.

All six book PDFs and the corrected network poster are attached to this
release, together with page indexes and SHA-256 manifests. Previous release
assets remain available for provenance.

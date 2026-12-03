# Independent PDF QA — 2026-12-03

Reviewer: platform_research. Source/assets inspected read-only; only this report and the non-regenerating acceptance script were authored by the reviewer. No production requests, payments or source/asset edits were performed. PDF skill read and applied; bundled Python pypdf and pypdfium2 used for strict extraction and rendering.

## Release decision

**PASS for PDF structural, semantic-export and visual-layout checks on the exact artifact hashes below.** No outstanding PDF defect found. This finding does not activate or approve checkout, attest human-only origin, certify all specialist content, or replace the separate editorial/rights/publication gates.

## Visual scope and procedure

- All **36** localized public sample pages (EN/RU/ES/DE × Western/Tarot/Vedic × 3) individually inspected at **893 × 1263 pixels** (1.5× PDF scale), not just contact sheets.
- Unchanged legacy `client/public/samples/vedic-reading-sample.pdf`: independently rendered and all **3** pages inspected at the same scale. English metadata/disclaimer/fictional identity are appropriate; no rewrite needed.
- New Birth Chart Foundations guides: EN/ES/DE × 4 pages = **12** pages, each independently rendered from the PDFs and inspected at 893 × 1263. Worksheet, references, rights line and disclaimer reviewed in each locale.
- Total: **51 full pages** visually reviewed (39 legacy/sample + 12 new guide). Final product-specific Tarot footer changed after the first full-page pass; all **12** affected footer regions were freshly rendered at 2× and inspected again. Metadata-only final guide rebuild was pixel-compared against all 12 inspected page renders: identical.

No clipped body text, overlapping blocks, missing glyphs, broken symbols, unreadable chart labels or footer/body collision found. RU/DE disclaimers wrap to two lines safely. All eight worksheet rows have usable space. Sample page numbers intentionally retain source-report numbering because these are selected pages, not complete reports.

## Corrected findings and artifact checks

- **EC03 pass:** fictional label and complete scientific/professional limitation present on every Western/Tarot sample page. Initial Tarot footer named astrology only; corrected to Tarot in each locale and verified in final rendered PDFs. Vedic pages retain their pre-existing full disclaimer.
- **EC04 pass:** Tarot covers identify a fictional three-card example without a named birth-data persona. No invented birth facts; identity/footer layout is clear in all four locales.
- **EC05 pass:** distinct Sun exercise present in all four public Tarot third pages, alongside synthesis. It asks for a concrete explanation/feedback exercise rather than repeating the introductory progress paragraph.
- **EC08 pass:** Title and Subject localized for all 12 sample PDFs, including the Western/Vedic/Tarot kind label. No raw English kind identifier left in non-English titles.
- **Numerical integrity pass (12/12):** extracted numeric-token sequences page by page match HEAD for all localized sample PDFs, covering chart degrees, house labels, birth facts and Vedic period dates. This confirms these fixes did not alter supplied numerical facts; it is not an independent calculator certification.
- **New guide strict parse pass:** initial malformed bare `/Lang de` prevented pypdf from resolving Root. Corrected to a PDF string. Final files strictly parse, each has four pages and correct catalog `/Lang` en/es/de, localized Title/Subject and source edition date 2026-12-03 in metadata.
- **New guide content-export pass:** all source page titles, intros, section headings/paragraphs, prompts, worksheet labels, disclaimers, rights text and final references appear in the intended PDF pages. Existing localized Western mini-reading URLs remain distinct from the reusable guide.

## Reproducible verification

Run `python3 scripts/verify-shop-pdfs.py` with pypdf installed. This script performs no generation, network access, production request or file mutation. Latest run: **15 PDFs / 48 pages pass**. It checks strict parsing, page counts, guide catalog language and localized metadata, complete source-to-PDF content, per-page limitations, Tarot identity/final Sun exercise and supplied chart degree facts. The unchanged legacy three-page sample is covered by the separate visual inspection, not that script.

Detailed extraction, final SHA/metadata and numeric comparison evidence retained in `work/pdf-qa/` for the release. Deterministic guide date metadata uses the declared edition date, not a fictional earlier authoring date. Root separately checked the installed font's embedding permission; guide font is embedded/subset. A regeneration with another font/environment requires layout review again. No external illustrations were introduced by these guides.

## Exact reviewed artifact hashes

| File | Pages | SHA-256 |
|---|---:|---|
| `reading-core/public/samples/de/tarot.pdf` | 3 | `aa09bb2b304c9dbdedc80efc2bfa4beae16ca1ace33fcc933d14e6e4ac879c64` |
| `reading-core/public/samples/de/vedic.pdf` | 3 | `6b65ee8ce205ba284223aa21427f30a6df54c1f5b89c87f40cc68ef4d02b57c8` |
| `reading-core/public/samples/de/western.pdf` | 3 | `483dbad9b46c3ff0ebc2407c09a26576aab90e0a10c79107b3ee8e4a6ee1a10b` |
| `reading-core/public/samples/en/tarot.pdf` | 3 | `68a1a942c4e9246ef433314f3b4266a41754b386ef090b094c06542d3df55951` |
| `reading-core/public/samples/en/vedic.pdf` | 3 | `6a65ca1219fb6133c97cc930b0a817fddb0247baf0d1f342a082e8453f3c66d8` |
| `reading-core/public/samples/en/western.pdf` | 3 | `a066ec4505ac58aadbeb5e9e9eb538c7dcba9a7788a0cf97547bac5a8d0ab4fd` |
| `reading-core/public/samples/es/tarot.pdf` | 3 | `8b64e8ae43c1424dfc3f62f621417f0f94eae425d67511489de6c9f6fe95b271` |
| `reading-core/public/samples/es/vedic.pdf` | 3 | `908794bc62968602de510c33ed6bcf69fd434b14ae3f6890e77924d59781e016` |
| `reading-core/public/samples/es/western.pdf` | 3 | `256ab2e12e8b2ba2216a494977284f73da3122c5738591bafec5e3e16183dfa7` |
| `reading-core/public/samples/ru/tarot.pdf` | 3 | `4bb8343f7ed7bff21ed3041acb047b704c80c77af120eb75212b3f43c0229098` |
| `reading-core/public/samples/ru/vedic.pdf` | 3 | `f117fd5b9b89bd2c59edbe2906c91d7b2a682a6688c670a1720d4bff6158303c` |
| `reading-core/public/samples/ru/western.pdf` | 3 | `56dd1980947a1e5ed6df1ee28ca47e308dd8b5b5e9aae9025f7be1cb0dabecdb` |
| `reading-core/public/shop/birth-chart-foundations-de.pdf` | 4 | `b5f30f2dbda1d1848d25338d8a9f37c6e8ae06bb1d7d5478d738bdb72d4dd277` |
| `reading-core/public/shop/birth-chart-foundations-en.pdf` | 4 | `423b44340334123cac7944420a52b40bb1391c35fb43dfca4fbe7277fe7065ce` |
| `reading-core/public/shop/birth-chart-foundations-es.pdf` | 4 | `8f12d29e5db5595766483f967609a336589e78fd91ce114b1518561f9f8b6f29` |
| `client/public/samples/vedic-reading-sample.pdf` (unchanged legacy) | 3 | `75a88e92c5bb4b6f3b3a22ac5655f2571b12cab95f884168baf79f48197a41c8` |

Any content, layout or binary change invalidates this exact-artifact review for affected files.

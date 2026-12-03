# Content inventory and review coverage

Date: 2026-12-03. Snapshot: repository main base `1fa065dcbcc4c8f0410affe7c999a7bf576d2f88` plus the new disabled shop branch. This is a bounded **repository** inventory, not a crawl of every live URL or a record of every material ever produced. Hashes and exact per-file status are in [CONTENT-INVENTORY.json](CONTENT-INVENTORY.json). No private customer files, live databases, credentials or customer birth details were opened.

## New shop scope

All 12 proposals have EN/ES/DE catalog and outline copy: 5 Western, 6 Vedic, 1 undated journal. This is 36 localized outline editions, not 36 finished books. Source files `shared/digital-shop.ts` and `server/digital-shop.ts`, their CSS and new project documentation are reviewed separately in [EDITORIAL-QA.md](EDITORIAL-QA.md). All book, ebook, workbook, calendar, cover, diagram, worksheet, preview, marketing/listing, Pin, email and metadata outputs must get their own version/language/artifact gate before publication. No completed new PDF, cover, Pin or external listing exists in this change.

## Existing personalized product families

`shared/reading-products.ts` defines six product types below. EN/RU/ES/DE are existing site/report locales. Their presence does not prove every generated file or recipient output has passed review.

| Product | Evidence reviewed | Remaining review |
| --- | --- | --- |
| `vedic_basic` | public Vedic sample, source methods and assembly | full generated reports; expert/source and artifact-level checks |
| `vedic_plus` | static content/numerology source inventoried; same sample family | full extended output, D9/numerology examples and completeness |
| `portrait` | public Western sample; interpretation/template assembly | complete personalized portrait and all placements/aspects |
| `daily` | template/one-page renderer source | all date/time/locale-dependent outputs and reading-size layout |
| `monthly` | template grouping/period source | complete example months, actual event relevance and locale rendering |
| `tarot` | all localized public sample texts; template composition | complete deck/positions and generated spreads; source/rights verification |

## Actual review performed

- Read public homepage/offer/FAQ/form copy in `reading-core/locales/site-copy.mjs` for all four existing locales; found unsupported-in-evidence specialist claims.
- Read all three public guide texts and common notices in `shared/reading-guides.ts` in all four locales; found an outdated crypto-only notice compared with the current payment audit.
- Extracted and read **all 39 pages of 13 public PDFs**: 12 localized Vedic/Western/Tarot samples plus the legacy English Vedic sample. Rendered contact sheets for the 12 localized samples and inspected overall layout; no full-resolution typography, independent chart calculation or artifact-rights certification is claimed.
- Programmatically scanned all **2,780 exported strings across 24 module-locale records** from SITE, KNOWLEDGE, EDITORIAL, TAROT_BANK, VEDIC_EDITORIAL and TRADITIONS. Exact-duplicate and scaffolding checks were paired with manual review of relevant source portions and sample output. Spanish `todo` matches from a broad TODO pattern were inspected as false positives. A scan is not semantic/factual review of every possible composition.
- Read narrative assembly, curated fallback, rendering and prompt boundaries. Found semantic repetition in actual Tarot samples and limited variation/unsupported differentiation concerns in templates. See [EXISTING-CONTENT-AUDIT.md](EXISTING-CONTENT-AUDIT.md).

## File inventory

Each row below exists in this checkout. `reviewed-with-findings` means concerns were recorded; it does not mean release approval. A hash inventories bytes, not ownership or quality. Images, previous marketing and legacy React translations remain separately pending where the exact scope says so.

| Path | Review status |
| --- | --- |
| `client/public/backgrounds/hero-celestial-temple-mobile.jpg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/hero-celestial-temple.jpg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/mandala-orbit.svg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/nakshatra-wheel.svg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/pdf-cosmic-tree-300dpi.jpg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/pdf-meru-cover-300dpi.jpg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/sacred-grid.svg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/section-lotus-mandala.jpg` | inventoried; rights and detailed visual/content review pending |
| `client/public/backgrounds/star-field.svg` | inventoried; rights and detailed visual/content review pending |
| `client/public/samples/reading-page-1.webp` | pending derivative-image comparison |
| `client/public/samples/reading-page-2.webp` | pending derivative-image comparison |
| `client/public/samples/reading-page-3.webp` | pending derivative-image comparison |
| `client/public/samples/vedic-reading-sample.pdf` | reviewed-with-findings |
| `client/src/components/ReportSample.tsx` | inventoried; rights and detailed visual/content review pending |
| `docs/promotion/ARTICLE-UNKNOWN-BIRTH-TIME.md` | pending legacy-marketing review |
| `docs/promotion/CONTENT-KIT.md` | pending legacy-marketing review |
| `docs/promotion/CRYPTO-AUDIENCE-2026-10-24.md` | pending legacy-marketing review |
| `docs/promotion/EXECUTION-2026-10-24.md` | pending legacy-marketing review |
| `docs/promotion/LANGUAGE-FORUMS-2026-10-24.md` | pending legacy-marketing review |
| `docs/promotion/LAUNCH-POSTS-DE-ES.md` | pending legacy-marketing review |
| `docs/promotion/PAYMENTS-GERMANY-2026-10-24.md` | pending legacy-marketing review |
| `docs/promotion/PLAN-2026-10-23.md` | pending legacy-marketing review |
| `docs/promotion/WORK-LOG.md` | pending legacy-marketing review |
| `reading-core/assets/pdf/tarot-01.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-02.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-03.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-04.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-05.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-06.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-07.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-08.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-09.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/tarot-10.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-01.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-02.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-03.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-04.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-05.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-06.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-07.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-08.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-09.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/vedic-10.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-01.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-02.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-03.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-04.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-05.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-06.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-07.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-08.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-09.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/pdf/western-10.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/tarot-ritual.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/vedic-main.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/vedic-temple.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/assets/western-atlas.jpg` | inventoried; rights and detailed visual/content review pending |
| `reading-core/engine/interpretation-v3.mjs` | reviewed-with-findings |
| `reading-core/engine/pdf.mjs` | reviewed-with-findings |
| `reading-core/engine/tarot.mjs` | inventoried; rights and detailed visual/content review pending |
| `reading-core/engine/vedic-adapter.ts` | reviewed-with-findings |
| `reading-core/free-preview-copy.mjs` | inventoried; rights and detailed visual/content review pending |
| `reading-core/locales/editorial.mjs` | sampled semantic review; full scripted text scan |
| `reading-core/locales/knowledge.mjs` | sampled semantic review; full scripted text scan |
| `reading-core/locales/language.mjs` | sampled semantic review; full scripted text scan |
| `reading-core/locales/site-copy.mjs` | reviewed-with-findings |
| `reading-core/locales/tarot-bank.mjs` | sampled semantic review; full scripted text scan |
| `reading-core/locales/traditions.mjs` | sampled semantic review; full scripted text scan |
| `reading-core/locales/vedic-editorial.mjs` | sampled semantic review; full scripted text scan |
| `reading-core/public/samples/de/tarot-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/tarot-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/tarot-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/tarot.pdf` | reviewed-with-findings |
| `reading-core/public/samples/de/vedic-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/vedic-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/vedic-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/vedic.pdf` | reviewed-with-findings |
| `reading-core/public/samples/de/western-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/western-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/western-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/de/western.pdf` | reviewed-with-findings |
| `reading-core/public/samples/en/tarot-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/tarot-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/tarot-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/tarot.pdf` | reviewed-with-findings |
| `reading-core/public/samples/en/vedic-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/vedic-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/vedic-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/vedic.pdf` | reviewed-with-findings |
| `reading-core/public/samples/en/western-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/western-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/western-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/en/western.pdf` | reviewed-with-findings |
| `reading-core/public/samples/es/tarot-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/tarot-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/tarot-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/tarot.pdf` | reviewed-with-findings |
| `reading-core/public/samples/es/vedic-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/vedic-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/vedic-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/vedic.pdf` | reviewed-with-findings |
| `reading-core/public/samples/es/western-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/western-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/western-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/es/western.pdf` | reviewed-with-findings |
| `reading-core/public/samples/ru/tarot-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/tarot-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/tarot-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/tarot.pdf` | reviewed-with-findings |
| `reading-core/public/samples/ru/vedic-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/vedic-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/vedic-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/vedic.pdf` | reviewed-with-findings |
| `reading-core/public/samples/ru/western-1.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/western-2.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/western-3.webp` | pending derivative-image comparison |
| `reading-core/public/samples/ru/western.pdf` | reviewed-with-findings |
| `server/free-preview-page.ts` | inventoried; rights and detailed visual/content review pending |
| `server/full-report-content.ts` | inventoried; rights and detailed visual/content review pending |
| `server/order-mail-copy.ts` | inventoried; rights and detailed visual/content review pending |
| `server/report-design.ts` | inventoried; rights and detailed visual/content review pending |
| `server/report-narrative-curated.ts` | reviewed-with-findings |
| `server/report-narrative.ts` | reviewed-with-findings |
| `server/report-renderer.ts` | inventoried; rights and detailed visual/content review pending |
| `shared/i18n.ts` | inventoried; rights and detailed visual/content review pending |
| `shared/numerology-reflection.ts` | inventoried; rights and detailed visual/content review pending |
| `shared/reading-guides.ts` | reviewed-with-findings |
| `shared/reading-products.ts` | inventoried; rights and detailed visual/content review pending |
| `shared/vedic-labels.ts` | inventoried; rights and detailed visual/content review pending |

## Exclusions and next gate

Private personalized PDFs, deleted/untracked assets, remote marketplace listings, private CMS/email state, historical materials outside these repository paths and future outputs are not represented. The existing four-language website has not been granted a blanket approval. Old promotional documents were inventoried without assuming that any described account, listing or campaign still exists. Do not copy their historical claims into new marketing.

Complete specialist/source review, rights and provenance, locale review, reading-size visual/accessibility checks and final publication approval per immutable artifact. Add newly discovered material to the inventory before reuse. Existing read-only findings need a separate correction and validation task; this shop branch does not alter production assets.

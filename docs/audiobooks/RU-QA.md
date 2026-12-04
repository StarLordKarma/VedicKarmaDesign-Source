# Russian Birth Chart Foundations: implementation QA

Date: 4 December 2026. Worktree: audiobook shop extension. Status: implementation checks PASS; independent editorial/release approval pending. No claim of native-speaker review is made.

## Scope

Added a complete Russian locale to `reading-core/content/birth-chart-foundations.json`: title, subtitle, badge, all four pages, ten sections, eight worksheet fields, reflection prompts, references, rights notice and educational limits. The translation preserves tropical versus sidereal distinctions, Lahiri and whole-sign conventions, date-dependent ayanamsha, Rahu/Ketu as nodes, uncertainty about birth time, and the fictional Mercury example. It distinguishes the reusable guide from the personalized website mini reading.

The guide generator now builds EN, ES, DE and RU. Russian references use `?lang=ru`. This does not independently certify the production availability of every linked localized page; site routing is checked by the implementation coordinator.

## Actual checks

- Ran the existing guide generator with the bundled Python runtime. It completed without the built-in page overflow failure.
- Strictly parsed the Russian PDF with pypdf: four pages, catalog `/Lang` = `ru`, Russian title and subject metadata, edition creation/modification date 3 December 2026.
- Compared every expected page title, introduction, section heading and body, prompt, worksheet field, repeated disclaimer and rights line against extracted text after whitespace normalization. References are present on page four. No replacement-character glyphs occur in extracted text.
- Rendered **each of the four pages** using pypdfium2 at 1.5× (893 × 1263 pixels) and visually reviewed all four individual images through the image viewer. Cyrillic characters render; headings, paragraphs, worksheet rules, references and footer are legible, with no clipping, overlaps or collisions. Page four retains usable writing lines and a clear separation above the footer.
- Compared all pre-existing source objects, including edition fields and EN/ES/DE locales, against a before snapshot: identical values. The added locale was appended without rewriting the existing locale objects.
- Regenerated EN/ES/DE PDFs retain their exact prior SHA-256 values listed below.
- The generated manifest contains four languages and remains `pending-review`; no self-approval or publication was performed.

Local verification evidence: `work/ru-guide-qa/verify.py`, per-page extracted text, before-source snapshot and four rendered page images. The verifier is a local QA aid, not a new CI dependency.

## Exact artifact identities

| Locale | SHA-256 | Bytes | Pages |
|---|---|---:|---:|
| EN, unchanged | `423b44340334123cac7944420a52b40bb1391c35fb43dfca4fbe7277fe7065ce` | 41648 | 4 |
| ES, unchanged | `8f12d29e5db5595766483f967609a336589e78fd91ce114b1518561f9f8b6f29` | 42699 | 4 |
| DE, unchanged | `b5f30f2dbda1d1848d25338d8a9f37c6e8ae06bb1d7d5478d738bdb72d4dd277` | 42215 | 4 |
| RU, new | `d97b7e6072281d2ca665f8fdd9d48952ec3e290a678ed9c78c1adf6a6b02bb65` | 53152 | 4 |

## Remaining gate

Independent editorial and PDF review must approve the exact Russian bytes before release. The loader must accept `ru` and continue to validate the manifest, exact file identity and hash. No payments, account registration or external publication form part of this change.

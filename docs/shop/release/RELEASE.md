# Public shop release — 2026-12-03

The owner explicitly authorized sandbox refinement, correction of the audit findings and deployment after successful checks. This supersedes the earlier MVP-only no-deployment instruction for this concrete release. No authorization to activate new paid-book checkout, external marketplace accounts or live test transactions is inferred.

## Public scope

Public `/shop` EN/ES/DE matches the existing ivory/navy/brass design, with separate educational material and personalized readings. It publishes **Birth Chart Foundations 1.0**, a four-page original introduction and worksheet, in three languages. It is not a calculated personal chart. The existing Western free mini reading remains a separate service. Personalized Western/Vedic offers link to the real existing homepage sections, retaining language.

The 12 proposed paid/free book products remain drafts and are absent from public pages, sitemap and downloads. Their optional editorial view is now `/shop/preview` with exact opt-in `DIGITAL_SHOP_PREVIEW_ENABLED=true`; production leaves it off. No external listings, prices, paid-book orders, account registration, payment-provider changes or customer emails were added. The new download routes serve only fixed approved files, validating manifest, filename, PDF signature, length and SHA-256. A changed/missing/unapproved file fails closed.

## Content corrections

EC01 removed unsupported specialist claims from displayed and alternate copy in all four existing locales. EC02 replaced crypto-only notices with conditional checkout-method information. EC03 added product-specific scientific/professional limitations to downloaded Western/Tarot examples. EC04 corrected Tarot fictional identity wording without birth-data implications. EC05 replaced the repeated Sun meaning with a distinct communication exercise. EC06 added chart-dependent sign/nakshatra context to the bounded curated fallback and verified the current-versus-legacy narrative paths. EC07 describes four monthly planning windows accurately. EC08 localized sample title/subject including tradition names. Numerical chart data and source sample selections were preserved.

Independent evidence: `EDITORIAL-QA.md`, `PDF-QA.md`, and reproducible content/PDF checks. All 39 existing sample pages plus 12 guide pages were reviewed visually. This is not a blanket certification of all historical marketing, every possible personalized report or astrology's predictive validity.

## Rights and source

Guide prose, worksheet and vector layout are original project material; no external decorative images, quotations or customer charts are used. The publishing name is Karma Life Design, with no fabricated human author or specialist credential. Arial was embedded as a document subset; its OS/2 fsType is 8 (editable embedding permitted). Installed font licensing is separate from repository code; no standalone font is redistributed. Method reference: Swiss Ephemeris official documentation and implemented site conventions, not evidence of predictive validity. Exact guide hashes and review scope are recorded in the manifest and PDF QA.

The builder uses a deterministic edition-date timestamp (2026-12-03 UTC). Regeneration defaults to `pending-review`; new hashes require artifact review before approval. Rebuilding with another font can change output bytes and must not silently inherit approval. Existing illustration rights are not newly certified by these text corrections.

Corresponding source must publish automatically for the exact merged commit through the existing AGPL mirror workflow. Verify the public mirror and actual live assets before declaring release complete.

## Verification and rollback

Local: 757 tests passed / 27 conditional skipped; TypeScript and production build passed. Standalone PDF acceptance verifies 15 PDFs / 48 pages; the unchanged legacy three-page PDF is separately reviewed. The new browser suite passed all 7 scenarios covering three languages, exact downloaded bytes, mobile width and fail-closed paths. The first attempt lacked the pinned Chromium binary; installing it and rerunning resolved the environment failure. The local visual fixture uses real renderers with fixed synthetic display prices and no DB/mail/payment connections; full GitHub sandbox integration is a separate required gate.

Before merge require all four GitHub checks on the final head: verify, container, database integration, sandbox E2E. No test gate is waived. After merge/CD, verify health/readiness, all language routes, navigation, canonical/hreflang, approved download hashes, corrected sample hashes, absent draft routes and corresponding source. Do not send live payments or customer mail for acceptance.

Disable public shop via `DIGITAL_SHOP_ENABLED=false` if operational configuration access is available; keep editorial preview off. A code rollback can revert this release through the same tested main/CD path, without changing payment keys, stored orders or database schema. No database migration is introduced by this release.

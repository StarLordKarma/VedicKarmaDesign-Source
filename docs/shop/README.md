# Astrology shop and editorial workflow

The current release publishes an EN/ES/DE library/storefront with one finished free educational guide and links to the site's existing personalized Western/Vedic readings. See [release scope and authorization](release/RELEASE.md), [editorial acceptance](release/EDITORIAL-QA.md), [PDF acceptance](release/PDF-QA.md), and STATE.json. Final GitHub/live verification is retained in the delivery report.

The older MVP handoff/research describes how this work began; its draft-only/no-deployment status is historical and is superseded only for the reviewed release above. The 12 proposed book products still have no paid release approval.

Public `/shop` is enabled unless `DIGITAL_SHOP_ENABLED=false`. `/shop/preview` requires exact `DIGITAL_SHOP_PREVIEW_ENABLED=true` and remains disabled on production. Approved free-guide downloads require matching fixed paths and hashes in `reading-core/public/shop/manifest.json`; no paid-book checkout exists. The 2026-12-04 extension restores RU shop parity; all new work must cover RU/EN/ES/DE under [the language contract](LANGUAGE-POLICY.md). Its release acceptance is separate from the earlier three-language release.

For isolated local visual review, with installed project dependencies: `pnpm exec tsx scripts/preview-digital-shop.ts`. It binds localhost and loads no DB/payment/mail service. The standalone preview serves approved guide downloads; homepage and free-reading links require the full application.

PDF generation: run `scripts/build-shop-guide.py` in a Python environment with ReportLab and a Unicode font. It creates pending-review files; do not approve them without source and rendered-page QA. Run `scripts/verify-shop-pdfs.py` with pypdf for read-only acceptance. Public report samples use the existing build-public-samples and render-public-samples scripts; numbers and source selection must stay unchanged when editing metadata/text.

All later books, translations, covers, calendars, marketing and platform placements follow the quality, rights, method and distribution contracts in the adjacent documents. No detector score certifies authorship or replaces source evidence. Keep private contracts, customer data and raw conversations outside the automatically public source mirror.

The active audiobook/PayPal extension remains in a separate review branch. PayPal is a disabled informational placeholder; it creates no order and has no recipient. Audio source candidates and proposed prices are in `docs/audiobooks/RESEARCH-RIGHTS-PRICES.md`, legal/consent drafts in `docs/audiobooks/LEGAL-AND-CONSENT.md`. No audio product has passed commercial release gates.

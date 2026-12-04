# Four-language shop extension release

4 December 2026. Branch `codex/audiobook-shop-2026-12-04`. Owner authorized publication after checks; no new real payment integration is authorized by this release.

## Public changes

- RU joins EN/ES/DE storefront navigation, actual translated content, canonical/hreflang and sitemap. Russian Birth Chart Foundations has four complete pages; existing three PDF editions are byte-identical. Approved fixed filenames/hashes remain mandatory.
- Existing reading-order dialog displays a disabled PayPal setup notice in each language. It has no recipient, URL, SDK or submit name. Unknown injected methods are rejected before client fetch; server enum rejects PayPal before creating orders or invoices. Existing supported methods and amounts are unchanged.
- No audiobook is offered for sale. Typed catalog, localized renderer and filters are preparation only. Empty production inventory and hard-coded closed checkout keep audio pages/previews unavailable and navigation hidden. No master-download endpoint exists.
- Full purchase/consumer-law wording is a four-language draft in LEGAL-AND-CONSENT.md. Existing live legal pages are unchanged. No hidden blanket no-refund/liability waiver or apparent acceptance record was added.
- Four-language parity is the standing contract in docs/shop/LANGUAGE-POLICY.md. A recurring storefront review is ACTIVE every other Friday at 10:00 Europe/Moscow; actual demand evidence and existing approved items only.

## Actual acceptance

TypeScript and build pass. Full unit suite: 781 passed, 27 conditional cases skipped. Browser: 13/13 passed against an isolated server using the actual shop renderer and synthetic homepage display prices, with no DB, mail or payment service; four desktop downloads, four mobile checks, private/draft boundaries and four PayPal-unavailable dialog cases. These checks do not certify new audio checkout, which does not exist.

PDF acceptance: 16 PDFs /52 pages strictly parsed, complete text and localized metadata verified. Four new RU pages independently visually inspected; EN/ES/DE guide hashes unchanged. Exact RU SHA-256 `d97b7e6072281d2ca665f8fdd9d48952ec3e290a678ed9c78c1adf6a6b02bb65`. Editorial and security independent 28-case review passes are recorded in QA.md and SECURITY-QA.md.

Live verification and corresponding-source status will be recorded after normal CI/deployment. Original dirty project checkout remains untouched; no secrets, raw chat, customer data or audio binaries enter this branch. Research links/prices are evidence and proposals, not live SKUs: suggested USD2.99,2.99,4.49,3.99; no audio prices are published.

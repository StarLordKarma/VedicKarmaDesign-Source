# Independent compliance/security review — 2026-12-03

Reviewed shared/digital-shop.ts, server/digital-shop.ts, server/digital-shop.test.ts, registration order in server/_core/index.ts, existing search-indexing/security/request-boundary middleware, and public-safe platform research. Reviewer did not author shop code and did not change it.

## Result

No actionable security or payment-compliance defect found in the current **disabled-by-default editorial preview**. This finding does not approve any product content, payment provider, actual merchant, payout route, live checkout, file delivery or deployment.

## Evidence

- /shop guard is mounted before shop routes and SPA fallback; only literal DIGITAL_SHOP_PREVIEW_ENABLED=true enables it. Unknown paths and unsupported writes return 404, including guessed file routes.
- Preview sends no-store and noindex/nofollow headers. HTML also declares noindex. No public home navigation or sitemap entry was added by the shop change.
- Products remain drafts. No price, provider listing, download URL, order endpoint, file entitlement or checkout adapter exists in this release. Editing editorial gates alone cannot enable sales: shopCheckoutAvailable returns false and purchasableShopProducts returns an empty list.
- Both Western tropical and Vedic sidereal/Lahiri lines are identified; reflective journal is separate. Existing free reading is accurately labeled Western tropical and is not presented as a ready-made PDF.
- HTML editorial strings are escaped; slugs are encoded. Language inputs reject arrays, ambiguous and hostile values. CSP disallows scripts, forms, framing and external resources. No payment/customer data is collected by this preview.
- Public platform report contains generic provider/country/recipient requirements and published rules; personal financial arrangements, bank names, identifiers and private transcript were removed.

## Validation

node_modules/.bin/vitest run server/digital-shop.test.ts: **13 passed**. Initial restricted run could not bind localhost (EPERM); rerun with the approved local-server permission passed. pnpm exec initially attempted dependency synchronization through pnpm 11 and failed against the pre-existing linked node_modules; direct installed Vitest avoided this unrelated package-manager path. No dependency or lockfile change was made.

git diff --check: passed for tracked changes at review time. Server source was also inspected for route order and security headers; no production test request or payment was made.

## Limits and next release conditions

Enabling the preview exposes draft outlines to anyone who can reach the server; noindex is search control, not authentication. Keep the flag off on public production and use an isolated local/review environment. The current handoff explicitly describes this boundary, so it is not a defect in the requested preview.

GateReview strings are a planning model, not auditable authorization. Future live sales must use version/locale/file SHA-256/price/currency/provider-specific approval records, approved seller/recipient evidence, verified callback signatures and idempotent fulfillment, private revocable files and refund handling. Do not extend the current predicate into an order authorization rule.

Provider rules are date-sensitive. Lava moderation/AI disclosure, Hipolink actual CIS fees, PayPal commercial-account conditions, Hotmart country/name matching, KDP disclosure/exclusivity and TPT educational/AI restrictions must be rechecked for the concrete listing before publication. No platform has been marked commercially ready by this review.

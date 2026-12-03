# Shop integration QA — 2026-12-03

## Result and scope

PASS for the disabled-by-default catalog/outline preview in EN/ES/DE. This is not acceptance of final books, live checkout, file delivery, seller eligibility, public deployment or legacy-content corrections. Catalog: 12 drafts (Western 5, Vedic 6, undated journal 1); 36 localized product detail pages. The existing RU/EN/ES/DE website and free-reading flow remain unchanged.

## Automated checks

- Node 22.23.5; project-pinned installed toolchain. TypeScript `tsc --noEmit`: PASS after DE integration.
- Focused shop HTTP/release tests: 14 passed. Exact opt-in; disabled routes/assets 404; EN/ES/DE and language switching; hostile/ambiguous language rejection; unknown routes/writes/file guesses blocked; escaping; CSP/noindex/no-store; all locales have independent pending gates; checkout unconditionally absent. Tested all 36 product/locale combinations.
- Complete final Vitest run: **724 passed, 27 conditional skipped**, 105 files passed / 5 skipped, exit 0. Command: `node node_modules/vitest/vitest.mjs run --maxWorkers=2 --testTimeout=20000`. External credential/DB-dependent conditional checks were not represented as live-service proof.
- Production build (Vite plus three esbuild targets): PASS. No dependency or lockfile change.
- `git diff --check`: PASS. Original dirty project checkout was not modified by shop implementation.

First unrestricted suite with the normal 5-second timeout had 722 passes and one timeout in the pre-existing EN localized-form rendering test. That suite passed all 18 tests immediately in isolation. The complete rerun with a 20-second test timeout then passed all 724; no application/test-runner configuration was changed to suppress a failure. The first restricted full attempt could not open localhost test servers and was stopped; HTTP tests ran with explicit local-server permission. A fallback pnpm wrapper attempted dependency synchronization; it failed without changing the lockfile/dependencies. Subsequent checks used the installed pinned tools directly.

Local dependencies and the existing 1.55 GB settlement SQLite artifact were linked from prior project sandboxes for verification. Both are ignored/uncommitted; they are not distributable additions. Normal clean setup remains the project's frozen-lockfile install and verified settlement-directory installer. Raw logs are retained with the private task deliverables, not source-mirrored.

## Browser checks

Real browser on shop-only localhost server: ES catalog displays all 12 drafts with separate Western/Vedic/journal sections; Vedic Houses detail has explicit sidereal Lahiri and planned whole-sign convention; EN switch preserves the same product. DE catalog and Western Houses detail show German title/body/outline/method/disclaimer/format and preserve the product on language links. An ES bundle-format leak was found and corrected to “Colección PDF”; German uses “PDF-Sammlung”. No forms, payment buttons, public downloads, external listings or AI-origin claims are introduced in shop pages.

Responsive ES preview at 390 CSS pixels: document width 390, all 12 cards present, no horizontal overflow. Temporary browser viewport override was cleared. Screenshot inspection confirmed readable desktop hierarchy and language navigation. Automated tests cover language detail permutations; every full manuscript does not exist and therefore has not been visually certified.

The standalone local preview script binds only to 127.0.0.1 and registers only shop routes. Home/free-reading links intentionally require the full application; no DB, payment worker, mail service or production credential is loaded by the fixture.

## Production and policy checks

Read-only production endpoints `/health`, `/ready`, `/api/payment-options`, `/api/reading-catalog`, EN/ES home and free-reading pages returned 200. Public config advertises direct payments available. Card markup also exists; no successful live card/crypto transaction, refund or book fulfillment is asserted. Actual Western and Vedic tabs and free Western tropical mini reading were observed in the live browser. Historical current-source match is documented in the previous localization release; a new runtime commit identifier was not exposed by the health response.

Official platform research is dated and source-linked. No accounts registered, support requests sent, Pins/listings posted, provider activated, release merged or application deployed. Connected Gmail narrow search for platform AI-permission correspondence returned no matching emails; this does not disprove agreements held elsewhere. Operator-reported exceptions remain unverified and do not clear platform gates. Public AI labels were not added; false human-origin statements were not added.

## Independent reviews and unresolved work

Independent editorial/localization review and compliance/security review are in adjacent documents. Quality policy applies to all products, translations, images, marketing, metadata and existing samples, with inventory/evidence distinguishing reviewed text from unreviewed private/dynamic outputs. Existing-content audit findings remain a separate correction queue, not silently certified by passing shop tests.

Release blockers: finished and reviewed artifacts, rights and authorship records, appropriate specialist/language review, channel-specific approval and mandatory disclosure/verified exception, seller/payout acceptance, versioned static-order model, signed/replay-safe events, private file entitlement, refund/revocation/recovery tests and owner publication approval. Noindex is not access control; leave preview flag absent/false on public production.

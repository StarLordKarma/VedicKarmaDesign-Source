# Independent security review: bounded shop extension

Date: 4 December 2026. Scope: the working-tree versions identified below in `codex/audiobook-shop-2026-12-04`, based on `e95fbbfd49f01f44afa2e6339e4e4d1dc901daf1`.

## Decision

**PASS for the currently closed audio surface, unavailable PayPal placeholder and four-language public-guide boundary. No actionable security defect found within this scope.** This does not approve an audiobook sale, PayPal account, payment integration, private delivery implementation or recording licence. The reviewer made no source changes, payment requests, registrations or external messages; this report is the only review deliverable.

## Audio isolation

Reviewed `shared/audio-catalog.ts`, `server/digital-shop-audio.ts`, associated tests, registration ordering and static mounts.

- The actual catalog is empty. Checkout availability returns a literal `false`; an environment variable or alleged success-return query cannot open audio sales. Consequently production audio navigation is absent, and both catalog and excerpt routes return 404 with no-store/noindex. Synthetic renderer fixtures never enter the catalog.
- Release metadata requires distinct literary-work and recording-rights evidence, human narration, quality, consent, payment, fulfillment and publication decisions. Pending, rejected and missing gates do not pass. These declarations are necessary state checks; they do not prove legal rights or operational payment capability.
- Asset names are restricted to flat MP3 filenames and cannot contain `..`, path separators or query-controlled paths. Samples and full masters are distinct and have separate hashes and expected sizes. Excerpts are capped at 12 MiB, hash-checked and checked for an MP3 signature. Masters are hash-checked in bounded chunks with a 512 MiB cap; full bytes are never sent through a route.
- The prospective private directories are outside `reading-core/public`. No audio directory or recording assets currently exist in this checkout. Only `reading-core/public/samples` is mounted under `/readings/samples`; the entire reading-core tree, shop directory and private audio roots are not public static mounts.
- Rendered title, narrator, descriptions and credit text are HTML-escaped. The hidden audio renderer has a restrictive CSP with same-origin media, no scripts, no framing and no external payment link.

## Unavailable PayPal option

Reviewed payment copy/markup, the changed submit handler, existing booking validation and placeholder regression tests.

- All four languages explicitly describe PayPal as unavailable. The disabled, unselected radio has no form name and no recipient, URL, script, iframe or provider action. It cannot appear in normal submitted form data.
- A tampered unsupported method is rejected by the browser handler before a checkout request; it does not silently become crypto. The server independently rejects `paymentMethod: "paypal"` through the existing enum before order/invoice creation. Tests spy on these calls and confirm neither happens.
- No new PayPal credentials, recipient identifiers or payment-provider secrets appear in the reviewed extension. No new audio order, checkout, webhook, entitlement or master-download endpoint exists.

## Public guides, including Russian

- HTTP locale parsing accepts only one string in EN/RU/ES/DE; unsupported, duplicate and injected query values are rejected. User-selected filenames and paths cannot change the fixed guide filename.
- The loader requires the fixed guide ID, approved manifest state, bounded version, exact locale-specific filename, SHA-256 shape, matching PDF hash, PDF header and bounded byte size. Missing translations, corrupt files, pending manifests and path-shaped filenames fail closed. There is no English fallback for a missing Russian edition.
- The observed manifest was approved by the coordinator after independent editorial review; this reviewer did not change it. All four entries match actual bytes and sizes. RU is 53,152 bytes, four pages, SHA-256 `d97b7e6072281d2ca665f8fdd9d48952ec3e290a678ed9c78c1adf6a6b02bb65`. Existing EN/ES/DE hashes are unchanged; full identities are in `RU-QA.md`.
- The `/shop` catch-all follows the explicit routes and precedes SPA fallback. Unknown product paths, raw manifests, private files and writes cannot fall through as a successful legacy shop page. The only shop asset route is the fixed CSS file.
- Guide downloads return application/pdf, an exact attachment name, locale, no-store, noindex and nosniff. Public educational copy distinguishes a reusable learning guide from the existing personal website mini reading.

## Executed verification

Independently ran:

`node_modules/vitest/vitest.mjs run server/payments/paypal-placeholder.test.ts server/digital-shop-audio.test.ts server/digital-shop-public.test.ts`

**3 files, 28 tests PASS.** The initial restricted run could not bind a temporary localhost listener (`EPERM`), so HTTP cases did not execute then. The identical selection was rerun with approved local-listener permission; all 28 assertions passed. No test or assertion was changed.

The selection covers injected PayPal submission, no order/invoice creation, client tampering, four-language disabled markup, empty audio catalog, all metadata gate states, path-shaped sample filenames, digest mismatch, master verification, escaped markup, hidden drafts, language/category filtering, guessed excerpt IDs, fake payment-status queries, approved and missing translated PDFs, invalid locales, pending/corrupt/misnamed manifest entries, blocked unknown shop assets and disabled shop behavior. Actual manifest entries and four local PDF hashes/sizes were additionally checked independently.

## Mandatory review before any future audio release

The currently unreachable successful excerpt HTTP branch is not exercised by these closed-catalog tests; verify real valid/invalid ranges (206/416), bounded reads, headers and browser playback when adding a testable released route. No authorized paid download flow exists yet, so entitlement creation from authenticated provider webhooks, idempotency, amount/currency/order binding, refund/revocation, territorial eligibility and buyer consent must be implemented and independently tested before changing the hard-coded checkout closure. Rights territory strings are metadata, not a geographic sales restriction implementation.

Keep private full recordings out of the public AGPL/source mirror and client build output; define storage/access rules and source-ignore protection before ingesting them. A rights-reviewed recording is not automatically a private or licensed paid asset. This branch contains none. These future requirements are outside approval of the current closed infrastructure.

## Reviewed identities

| File | SHA-256 |
|---|---|
| `shared/audio-catalog.ts` | `428ad6036804a4db5f5ea433922b165030644dd24a9c119201973b91677a995e` |
| `server/digital-shop-audio.ts` | `9dc37bbe915b904e5370c92e5ae1ab1edf6c48fc9cfb11c682e5a0db370625f5` |
| `server/digital-shop-public.ts` | `8595412ce762c7d1e75818f473f7691e7017bdfe8f8c86d7e32a0edbc22ab6a3` |
| `server/digital-shop.ts` | `1946109819e4c312ccfa55e0b7b312537dca546acc1a5fb92d38e51f97f249c8` |
| `reading-core/payments/markup.mjs` | `6c8e06b55b56cb8711a6ecf295302bed8b9b01c0d18b5212c8a9e16367f72d72` |
| `reading-core/payments/copy.mjs` | `5979b995303e305ee5eb4a846913fc4380c0c2f41d8f85a22f052762ba1599c3` |
| `reading-core/app.mjs` | `37bb07d44fc5f2f4e5474347ce033f31a9a210e24aa78282001189333799ea01` |

Source or asset changes after these identities require a proportionate recheck. Full-suite/build/browser/production gates remain coordinator-owned.

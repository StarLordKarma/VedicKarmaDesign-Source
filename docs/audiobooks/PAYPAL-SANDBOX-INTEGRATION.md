# PayPal sandbox and private audio delivery: integration contract

Audit date: 4 December 2026. This is a design and gap assessment of the current application, not an implemented payment integration or an approval to trade. No recipient address, credential, account screenshot, private configuration value or customer data belongs in this document or the public source mirror.

## Present state and immediate blockers

PayPal remains an unavailable option. `shared/booking.ts` does not accept a PayPal method; the client and RPC boundary tests enforce this. `server/payments/provider.ts` has four supported crypto providers and a synchronous `verifyWebhook(rawBody, signature): boolean` interface. A sandbox-only protocol client has now been implemented and fixture-tested in `server/payments/paypal-sandbox-client.ts`; it is not imported by the application runtime. There is still no registered Orders v2 session flow, verified PayPal webhook listener, PayPal capture ledger or PayPal refund workflow. Adding an email address cannot supply these capabilities. PayPal's REST authentication requires an application client ID and client secret exchanged for an OAuth token. [Official authentication reference](https://developer.paypal.com/api/rest/authentication/).

Audio is independently blocked: `AUDIO_PRODUCTS` is empty, every real recording still needs its rights/content gates, `audioCheckoutAvailable()` is hard-coded false, and no audio order, entitlement or paid-file download service exists. The closed audio routes are intentional. Existing tests approve only this closed state, not payment activation.

The operator must resolve the actual merchant account's country, ownership, commercial eligibility and permitted recipient relationship. A technically configured sandbox is not evidence that a particular live account or third-party receiving arrangement is permitted. The supplied private contact address is an operator hint, not proof of account ownership, API authority or a merchant identity. Leave live credentials unset and live checkout disabled until the separate account/compliance review is complete.

## Proposed configuration contract

These are **proposed new server keys**, not existing functional switches. Do not add them to a client bundle or assume that setting them enables a provider. The current runtime still rejects PayPal.

| Key | Purpose and validation |
|---|---|
| `PAYPAL_MODE` | `disabled` by default; `sandbox` only in an isolated test deployment. `live` remains unavailable until a separate reviewed release. No arbitrary API-base URL. |
| `PAYPAL_CHECKOUT_ENABLED` | Explicit opt-in after implementation and sandbox acceptance; default false. It must not bypass merchant, implementation or release gates. |
| `PAYPAL_SANDBOX_CLIENT_ID` | Client ID for the approved sandbox REST application. Bind it to that application's sandbox merchant, not a customer's account. |
| `PAYPAL_SANDBOX_CLIENT_SECRET` | Private server credential in the deployment's secret store. Never a `VITE_` variable, public JSON, Git file, error response or log value. |
| `PAYPAL_SANDBOX_WEBHOOK_ID` | ID returned when the actual sandbox application subscribes its listener. It must match that application and environment. |
| `PAYPAL_SANDBOX_MERCHANT_ID` | Expected recipient account identifier. Compare with verified PayPal order/capture data; do not infer it from an email string. |
| `PAYPAL_LIVE_CLIENT_ID`, `PAYPAL_LIVE_CLIENT_SECRET`, `PAYPAL_LIVE_WEBHOOK_ID`, `PAYPAL_LIVE_MERCHANT_ID` | Separate live configuration, absent during sandbox work. Never use sandbox data to satisfy a live check or vice versa. |
| `PAYPAL_RECIPIENT_EMAIL` | Optional private administrative cross-check only. It is not a credential and cannot alone make checkout ready. Never echo it in public readiness output or the public mirror. |
| `AUDIOBOOK_CHECKOUT_ENABLED` | Proposed future explicit opt-in after rights, recordings, purchase terms, payments and private delivery pass. The current hard-coded audio closure is not replaced merely by this key. |

Reuse existing `PUBLIC_BASE_URL` as a trusted deployment origin, existing database configuration, S3 settings and standard server-side AWS credential chain, and existing Resend sender/credentials. Do not read `Host` or client return URLs as authority. An isolated sandbox needs a real HTTPS staging origin selected by its operator; this audit invents no staging domain.

Fixed API roots are `https://api-m.sandbox.paypal.com` for sandbox and `https://api-m.paypal.com` for live. Tokens, webhook IDs, merchant identities and stored payment records must carry the selected environment. [Official API request reference](https://developer.paypal.com/api/rest/requests/).

A useful readiness view would report missing **key names** and independent gate states, not return secrets or claim that nonempty strings equal merchant approval. No inert readiness module was added by this audit.

## Sandbox order and capture contract

The first implementation should use a single SKU, one purchase unit and `intent: CAPTURE`. Keep the audio purchase API separate from birth-chart booking validation. The create-order route accepts SKU, UI locale and consent evidence; the server loads the released SKU and fixes the amount, currency, recording language, asset version and expected merchant. It never trusts a submitted price, description, file path, capture ID or recipient.

Proposed new routes, **not currently present**:

| Route | Contract |
|---|---|
| `POST /api/audio/orders` | Validate a released, territory-eligible SKU, current price, customer terms/privacy evidence and explicitly selected delivery consent where applicable. Persist an immutable order snapshot before a remote create call. Return a local access token and an approved PayPal approval URL after the provider-order binding is stored. |
| `POST /api/paypal/orders/:localOrderId/capture` | Require the local order's private token/session and CSRF/origin protection. Load its bound PayPal order ID from the database, then capture through the server. A browser approval result is only a request to attempt capture. |
| `POST /api/paypal/webhook` | Authenticate a sandbox event against the subscribed application; independently bind it to a persisted order, capture, merchant, amount and currency before any state change. |
| `GET /audio/orders/:token` | Read-only localized status/receipt page. No `paid=true`, `token` supplied by PayPal or success redirect can grant access. |
| `GET /api/audio/download/:token` | Validate an active purchased entitlement and exact asset version; issue a short-lived private download URL. Never take a storage key from a query parameter. |

Use the documented Orders v2 create and capture endpoints, choosing the appropriate digital-goods/no-shipping fields supported by the merchant's integration. Re-check the actual endpoint schema during implementation; do not transplant third-party marketplace fee or on-behalf-of-merchant fields into a single-merchant integration. [Create order](https://developer.paypal.com/api/orders/v2/orders-create), [capture order](https://developer.paypal.com/api/orders/v2/orders-capture).

Before entitlement creation, retrieve/verify the final provider record and require the bound order ID, expected merchant ID, one expected purchase unit, matching immutable local reference, exact **gross** amount and currency, a completed capture and a unique capture ID. Compare USD as integer cents parsed from decimal strings, never approximate floating-point values; the seller's net receipt after fees is not the customer's purchase price. `APPROVED`, a successful redirect or `PENDING` is not a completed capture.

Generate and persist separate stable UUID request IDs for remote create and capture operations. Retries reuse their original IDs. A local mutex/transaction is still required: PayPal idempotency retention is finite, and simultaneous requests can have different responses. Timeouts go to reconciliation against the stored remote order, not an automatic new charge. [Official idempotency reference](https://developer.paypal.com/api/rest/reference/idempotency/).

## Authenticated webhook and reconciliation contract

Preserve the original body before the global JSON parser. `server/request-boundaries.ts` currently consumes ordinary JSON before registered provider routes, so a PayPal listener needs an explicit bounded raw-body path or a narrowly scoped raw-body capture hook. Do not apply the current NOWPayments `stableStringify` method to PayPal signatures.

Subscribe the actual sandbox application's HTTPS listener and retain its webhook ID. Use either properly implemented cryptographic verification of the signed original body or PayPal's signature-verification API with OAuth and the exact event. Bind verification to the configured environment and webhook ID. No forged or simulator event may grant a production entitlement. In particular, PayPal documents that postback verification is not supported for mock simulator events; an end-to-end gate needs actual sandbox-app events. The listener must handle provider retries and persist accepted events durably before acknowledging success. [Official webhook integration reference](https://developer.paypal.com/api/rest/webhooks/rest/).

If certificate verification is chosen, enforce official certificate URL hosts/paths, reject redirects and private addresses, bound downloads/cache lifetime and verify the actual certificate/signature; do not copy an unrestricted header-controlled `fetch(cert_url)` into the server. If remote signature verification is unavailable, return a retryable failure and create no entitlement. A short replay-time cutoff must not accidentally reject legitimate delayed deliveries; persistent event/capture uniqueness and state-transition checks remain essential.

Subscribe capture completion, pending/denied, refund/reversal and relevant dispute lifecycle events. Reconcile them against stored payment identities and independently fetched provider state. Unknown or reordered events cannot resurrect revoked access. Do not reuse the existing card-specific 20%/manual-USDC refund text for PayPal purchases. The exact refund behavior and RU/EN/ES/DE offer terms require their own review. [Official event names](https://developer.paypal.com/api/rest/webhooks/event-names/).

## Minimal new durable model

The following are proposed entities, **not migrations already applied**. Keep the financial event trail durable and append-only where possible; use immutable price/asset/terms snapshots rather than referring only to today's mutable catalog.

| Entity | Minimum fields and uniqueness |
|---|---|
| `audio_orders` | Random local ID/reference; hashed private order-access token and expiry; SKU and edition; recording language/UI locale; master/sample manifest digests; integer price/currency; customer email when needed; territory decision and evidence version; privacy/terms versions and timestamps; distinct affirmative delivery/withdrawal consent evidence where legally applicable; state; creation/expiry timestamps. The pre-payment token permits status/capture requests only; downloading additionally requires a granted entitlement. A client cannot submit a paid state. |
| `paypal_checkout_sessions` | Subject type and local order ID; sandbox/live environment; expected merchant; unique provider order ID scoped to environment/merchant; create/capture request IDs; approval URL from the verified provider response; last reconciliation state. One active session per order for the MVP. |
| `paypal_captures` | Unique environment/merchant/capture ID; provider order/local order binding; verified gross amount/currency; capture status; reconciliation timestamps. A capture cannot pay two orders. |
| `paypal_webhook_events` | Unique environment/webhook/event ID; event type and payload digest; verified/processed timestamps; bound order/capture and processing outcome. A repeated event with changed content requires rejection/review. Store only necessary protected event data with a retention policy; do not log buyer details. |
| `audio_entitlements` | Unique order/SKU/edition grant; random token hash or authenticated buyer binding; storage manifest/key reference; granted/expiry/revocation state and timestamps. No guessable SKU-only access. |
| `audio_delivery_outbox` | Unique order/purpose/edition key; localized immutable email payload reference; claim/retry/accepted/delivered metadata; provider message ID. The grant remains usable if an email retry is needed. |

For a verified completion: start a transaction, lock the local order, enforce event/capture uniqueness and the immutable binding, write the verified capture/payment state, create exactly one entitlement, enqueue exactly one delivery outbox item and commit. Then acknowledge the webhook and let a worker send the email. Capture reconciliation and webhook delivery must share this same domain transition so concurrent confirmation cannot issue duplicate grants or emails.

One durable outbox row is not by itself a guarantee of exactly one external email. Reuse a stable provider idempotency key for every attempt, as the existing `server/order-mail-flow.ts` already does. Preserve accepted provider message IDs; reconcile ambiguous send outcomes before retrying outside the provider's idempotency window. An unresolved send result must not create another entitlement or regenerate a different file grant.

A refund, reversal or dispute requiring suspension takes the same order lock, records the provider evidence and revokes/suspends the entitlement before any new download URL is issued. An already issued S3 URL can remain usable until its short expiry, and an already downloaded file cannot be recalled; do not promise otherwise. Handle late real captures as a visible reconciliation/review case rather than silently discarding received funds or granting mismatched orders.

## What can be reused, and what cannot

| Existing file/component | Reuse decision |
|---|---|
| `server/storage.ts` | Reuse the private S3 client/standard credential chain, key normalization and `storageGetSignedUrl` primitive (currently 300-second expiry). Its generic download name supports MP3. Issue a URL only after a new audio entitlement check. Full recordings stay in a private bucket/prefix with no public ACL. |
| `server/_core/storageProxy.ts` | Keep its owner-only behavior for non-receipt assets. Do not place masters under the special `price-breakdowns/` receipt exception or open the proxy to SKU guesses. |
| `server/client-status.ts`, `server/client-report-download.ts` | Reuse the pattern: random 32-byte tokens, hash-only persistence, expiry/revocation checks, no-store/no-referrer, throttled access and short-lived signed URLs. Their concrete queries require a booking/report job/PDF and must not be used directly for audio. |
| `server/client-delivery.ts` | Reuse the existing Resend account and sender configuration and its HTML-escaping pattern. Do not call the natal-PDF attachment function: it assumes PDF, retrieves the full file into memory and has a 12 MiB limit. Audio email should contain the local protected access link, not an MP3 attachment or long-lived S3 URL. |
| `server/order-mail-flow.ts` | Reuse the transactional outbox/claim/retry/idempotency design. Its actual implementation is tied to personalized-reading orders and delayed report delivery; do not inject audio into its randomized reading timetable or PDF workflow. |
| `server/fulfillment-claims.ts` | Reuse the row-lock and refund-serialization pattern. `withPaidBookingLock` is specifically tied to `booking_requests` and manual RiskPay rules; new audio orders need their own lock/authorization path. |
| `server/payment-notification.ts` | Do not call it for audio: every confirmed result enqueues a personalized report job and uses crypto-oriented notification text. New audio capture processing must dispatch to the audio entitlement transition. |
| `server/payments/provider.ts`, `server/payments/index.ts` | Do not add a PayPal ID and call integration finished. The existing sync signature interface cannot itself perform OAuth postback verification; verified PayPal events need a dedicated asynchronous listener/domain service. Keep existing crypto rails stable. |
| `shared/booking.ts`, `shared/reading-products.ts` | Keep reading validation and six existing product meanings intact. Audio purchases do not require fictional birth dates or a dummy Tarot product. |
| `server/request-boundaries.ts`, `server/_core/security.ts`, `server/_core/index.ts` | Add only scoped raw-body parsing and exact authenticated webhook registration/exemption after the listener exists. Preserve size limits, cross-site-write guard and existing callback behavior. |
| `server/observability.ts` | Extend path redaction for new private audio/order tokens and safe PayPal operational fields. Never log access tokens, raw webhook bodies, account emails, credentials or signed download URLs. |
| `drizzle/schema.ts`, migration journal | New order/payment/event/entitlement/outbox entities are required; current reading jobs and chain-specific ledgers do not constitute an audio sales ledger. Add migrations only with transaction/concurrency tests and rollback/operational review. |
| `shared/audio-catalog.ts`, `server/digital-shop-audio.ts` | Retain rights/audio/translation gates and fixed sample/master validation. No released complete master exists; acquisition of a research chapter in ignored work files does not establish a sale-ready asset. Move purchased delivery to the protected asset manifest/S3 design; do not expose the local master directory. Successful preview range/playback tests are required before public activation. |

## Next safe implementation slice while account review is pending

The contract is coherent enough to prepare an executable, testable sandbox integration without accepting live payments. The next implementation should be a separate reviewed branch, not an inert readiness switch and not a change to the public PayPal control.

1. **Bounded client completed:** `server/payments/paypal-sandbox-client.ts` executes OAuth, create/get/capture orders and asynchronous signature-verification requests through an injected transport. It has only the fixed official sandbox origin, no live mode and no environment reads. It validates immutable references, exact USD amounts, merchant/order/capture identities and status distinctions, preserves raw webhook JSON, bounds network/body reads and emits sanitized error codes. Its 74 fixture tests and full TypeScript check pass. No external PayPal request was made. It reports provider facts, not a local paid state or entitlement; top-level order `COMPLETED` with a `PENDING` or `REFUNDED` capture remains explicitly distinguishable. Request-ID binding/cache is process-local assistance, not a replacement for durable idempotency. Actual sandbox-app acceptance remains pending authorized account/application configuration.
2. Implement an asynchronous verified-event/reconciliation service in `server/payments/paypal-events.ts`. It accepts preserved raw bytes and required headers, verifies the application/environment, independently retrieves the bound provider state and produces a narrowly typed verified-capture or verified-revocation result. Prove that malformed signatures, unknown orders, pending captures and merchant/amount mismatches produce no paid transition. The existing generic sync `verifyWebhook` interface stays untouched in this first slice.
3. Implement `server/audio-orders.ts` and `server/audio-entitlements.ts` with the durable entities above and real MySQL transaction/concurrency integration tests. Only this domain service may apply the verified financial result and create/revoke an entitlement. The repository must expose a single locked transition reused by direct capture reconciliation and webhooks, rather than two separately implemented fulfillment paths.
4. Add `server/audio-delivery.ts` for an idempotent localized link email and protected download authorization using the existing S3/Resend primitives. Prove access before payment is denied, the pre-payment order token alone does not grant a file, and refund/revocation prevents new signed URLs. Keep audio files and private token values outside source artifacts.
5. Only after those pieces pass, wire `server/audio-routes.ts` and the bounded PayPal webhook registration into an isolated sandbox server. Run real subscribed-app events once the legitimate operator supplies sandbox application access through private configuration. Keep public checkout and the released catalog closed until the existing rights, localization and merchant gates also pass.

The first slice's completion claim is “provider protocol and verified financial transition tested with fixtures/database,” not “PayPal connected,” “merchant approved” or “audiobooks on sale.” Missing account status blocks account-specific API acceptance and live activation; it does not prevent this isolated implementation work. Actual territory enforcement and consumer-term decisions remain prerequisites for a purchasable SKU.

## Required acceptance matrix before activation

1. Pure unit and fixture HTTP tests: configured environment separation; absent credentials; email-only configuration; mismatched merchant/order/amount/currency/SKU/asset edition; approved vs captured; pending/failed captures; malformed or forged signatures; mocked verification outage; oversized bodies; secret and token redaction. No external API required for these cases.
2. Database integration: duplicated and concurrent completion/capture events; crash after paid state but before outbox execution; retry after capture timeout; changed duplicate event; cross-order capture reuse; concurrent refund/download; outbox retry without duplicate grants; revoked/expired/wrong-order token; price/asset changes after snapshot. Observe one durable capture, entitlement and delivery intent.
3. Audio HTTP/browser checks: actual licensed human-recorded excerpt, valid and invalid ranges (206/416), native playback and keyboard use, master remains inaccessible publicly, no full file in the client build or source mirror, duration/language/attribution accurate.
4. Actual sandbox app: configured sandbox merchant and separate sandbox buyer; real sandbox OAuth/create/approve/capture; actual subscribed-app webhook verification and retry; completed capture creates one grant; fake success URL creates none; refund/reversal blocks new signed URLs. Mock webhook simulator success alone is insufficient.
5. RU/EN/ES/DE: truthful product and recording-language labels, current price, privacy/offer/refund disclosures, distinct required unchecked consent, confirmation/status/delivery email and download error states. No PayPal-specific right is replaced by the current card/crypto consent.
6. Only after these gates: merchant/compliance approval and licensed recordings/territories, private live credentials, isolated live preflight and explicitly authorized minimal live acceptance. Keep the unrelated existing rails and public free guide available throughout.

The original audit changed no runtime behavior. The subsequent bounded sandbox client and its tests are isolated source files only: no route, UI option, provider enum, environment setting, migration, payment, webhook subscription, account message or deployment was activated. The existing disabled PayPal option and closed paid catalog remain in force.


## Current priority: general shop orders through existing verified rails

The later user instruction prioritizes the site’s existing crypto rails, and existing card-through-crypto methods only where their actual availability is established. PayPal remains secondary pending account authority. Paid PDF guides, ebooks, journals, calendars, bundles and audiobooks must share one shop order/entitlement model rather than separate audio-only commerce tables. The proposed audio-specific table/route names above describe the original PayPal audit; **do not create a second audio ledger alongside the general shop implementation**.

The coordinated general model uses `shop_orders`, `shop_payments`, `shop_wallet_bindings`, `shop_entitlements`, `shop_delivery_outbox` and `shop_webhook_events`, and extends the existing global `verified_payment_claims` ownership to exactly one reading booking or shop order. The order fixes format, SKU/edition, UI/content languages, integer price/currency, complete file or bundle-member manifest and terms evidence. Existing free approved guides remain free and the present free funnel is unchanged.

The active Direct provider cannot simply accept an `audio-` or `shop-` reference: it parses `booking-`, signs a numeric `bookingId` and its routes/bindings load the reading booking. RiskPay’s current owner-reviewed flow also binds a reading customer, birth details and specific PDF. A fake reading/Tarot booking is not a valid general checkout. Reuse the cryptographic and chain-verification primitives through a business-neutral transfer intent; maintain separate signed shop purpose/audience, shop payment identity, wallet binding and fulfillment dispatcher. Existing reading JWTs and behavior must remain compatible.

Payment confirmation must atomically acquire the **same global chain-transaction claim namespace** used by reading payments before changing a shop payment or granting files. Backfill historical verified reading identities before enabling shop confirmations; stop on conflicting historical ownership. The claim key is the existing canonical lowercased `chainId:transactionHash`, not a new shop-only prefix that would permit cross-reading replay. Keep exact payer/network/token/recipient/amount/intent/deadline verification and route finality, underpayment and late receipts to their correct pending/review states.

For the card-through-crypto path, preserve real assigned-wallet settlement verification and explicit owner acceptance where required. A provider callback or card authorization alone is insufficient; the current net crypto receipt must not be reinterpreted as proof of the advertised fiat gross amount. Method availability and any owner-review step must be surfaced truthfully. Content/payment/file gates remain closed until the complete real assets and rights are approved.

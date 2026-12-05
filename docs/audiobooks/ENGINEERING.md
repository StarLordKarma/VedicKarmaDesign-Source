# General digital shop engineering — 5 December 2026

The implementation below supersedes the earlier statement that no order/download endpoint exists. The original audiobook release catalog and the new general paid catalog remain empty; `SHOP_CHECKOUT_ENABLED` must equal `true` before shop order pages/APIs are available. No file, product or payment has been released by this work.

## General order and delivery contract

`shared/shop-contract.ts` covers audio, PDF, ebook, journal, calendar and bundle editions. A released product requires approved content, rights, translations, actual files, legal terms, payments and publication; seller identity, complete four-language conditions, a reviewed consent profile and a bounded download window are mandatory. The free approved guide remains free. Product definitions are server-owned; no HTTP request can supply its price, seller, recipient or files. Private asset keys are frozen SHA-256-addressed paths, never customer input.

`server/shop-orders.ts` freezes the edition, USD cents, buyer, file manifest, seller/conditions, consent profile and exact localized declarations accepted at purchase. The HMAC order capability is separate from the HMAC download capability. Direct crypto uses a new UUID-based shop JWT namespace and actual existing transfer verification with nonce and payer binding. Its proof cannot be represented as a natal booking. Global payment claims remain shared with existing readings. Claim, paid state, entitlement and delivery outbox are one database transaction. Refund/revocation retains the claim and disables future download grants; already issued private-storage URLs expire under the existing short storage limit.

## Card through crypto: explicit owner review

`server/shop-riskpay.ts` adapts the existing hosted provider using a private frozen binding persisted before the first wallet request. A durable provisioning state prevents blind wallet re-creation after ambiguous failure. A callback is authenticated to order/payment UUIDs and the private callback secret, then chain receipts are independently checked. It moves only to `received_review`; it never marks a purchase paid. Net USDC received is not proof of the customer's fiat gross debit. Card, Apple Pay and Google Pay choices are provider preferences and remain subject to actual hosted-provider availability.

Authenticated configured owner administrators use `GET /api/shop/owner/reviews` and `POST /api/shop/owner/orders/:id/accept`. Acceptance requires the typed order UUID, current review hash, an explicit checked acknowledgment and a review note; it re-verifies the receipt before the atomic paid/grant transaction. The owner sees the frozen quoted USD amount and actual incoming and merchant USDC separately. Receipt log claims use the exact legacy RiskPay namespace `0x89:transaction:logIndex`. No transaction-level alias is added: the direct rail verifies a distinct USDT nonce transaction, and unrelated USDC outputs can share a provider transaction.

Private customer routes are `/shop/buy/:sku`, `/shop/pay/:orderToken` and `/shop/order/:orderToken`; all use external scripts/styles and no-store/noindex. The email link reopens the order capability page. Only an active paid entitlement can issue a short-lived private S3 download URL. Public responses never include callback secrets, IPN tokens, private object keys or provider error bodies. PayPal remains excluded from the runtime method enum and storefront capabilities.

## Callback recovery and operational access revocation

An authenticated card callback reserves exactly one normalized candidate under the order lock before RPC verification. Conflicting candidates are rejected without replacing the first. Network failure leaves this candidate durable; the existing bounded reconciliation worker retries no more than 12 automatic checks, at least 60 seconds apart, without sending funds or creating another hosted wallet. Successful receipt verification still only enters owner review.

The configured authenticated owner can locate either a crypto or card order with `GET /api/shop/owner/orders/:id`. Its current review hash binds the order state, payment snapshot and grant state. `POST .../:id/recheck` requires the typed UUID, current hash, explicit acknowledgment and a reason; it resets only the existing candidate's verification budget and records the actor/reason. It does not repair ambiguous initial provisioning by creating another wallet. `POST .../:id/revoke` has the same safeguards and atomically revokes future file access and pending delivery, recording that no money has been returned. It never submits a financial refund, erases a payment claim or promises deletion of previously downloaded copies. Already issued storage URLs may remain usable until their short expiry.

## Verification boundaries

Offline protocol fixtures establish code behavior, not provider production acceptance. Root-owned real MySQL tests exercise the actual service and global ledger transactions. Before paid publication, complete actual assets, rights, four-language terms, owner/provider acceptance, refund operations, production callback/RPC readiness, private-storage verification and delivery reconciliation review. Production catalog and feature gates stay closed while these checks are incomplete.

---

# Audiobook and PayPal engineering handoff — 4 December 2026

## Release boundaries

PayPal is a disabled setup placeholder, not a payment provider. Its radio has no form name and is outside the active payment-method group. It has no recipient, merchant identifier, checkout URL, SDK, invoice action, callback or paid-state transition. It appears in the existing personalized-reading dialog in RU, EN, ES and DE, including when card rails are unavailable. Existing supported crypto and card methods retain their selection and consent behavior. The frontend rejects unknown active payment selections before making a booking request, and the unchanged server booking schema rejects `paymentMethod: "paypal"` before any booking or invoice creation.

The audiobook release catalog is deliberately empty. No literary work or recording is invented to fill a card. `audioCheckoutAvailable()` is hard-coded false, so no environment variable, return URL or claimed payment status can activate audio sales. `/shop/audiobooks` and preview URLs return 404, and public shop navigation omits audio until a real release is possible. There is no audiobook order endpoint or master-download endpoint.

## Catalog contract

`shared/audio-catalog.ts` defines one recording language per SKU, translated descriptions in all four languages, the original title, author, human narrator, duration, categories, fixed sample/master MP3 filenames and SHA-256 digests. Both the literary work and the exact recording need separate HTTPS evidence, a license, attribution and explicitly approved sales territories. A public-domain statement for a text does not automatically clear its translation or a narrator's recording.

Every content, human-narration, audio-quality, metadata, consent, payment, private-delivery and publication gate must be approved. A release must have an actual stored USD price of 200–500 cents, not a guessed display price or a query parameter. No production SKU or price has been created. Recording-language filters never imply that a recording has been translated or dubbed.

Production release selection also requires a verified sample and private master. Samples are capped at 12 MiB, must be MP3, must match their declared size and SHA-256, and must be smaller than the full master. Private masters are hashed in bounded chunks (512 MiB maximum); successful verification is cached against file identity, size, modification time and the expected digest. Before activating any future checkout, assess startup verification and cache performance with the real library. The current closed catalog reads no recording files.

Store short reviewable excerpts under `reading-core/audio/samples/` and full recordings under `reading-core/audio/masters/` only after rights and audio review. Neither directory is mounted as static storage. The only prospective public audio route is `/shop/audiobooks/preview/:id`, which uses a released catalog entry and serves only its verified sample; valid single byte ranges support native playback. Full masters need a separately reviewed, authenticated delivery design after verified payment.

## Interface and localization

The HTML5 renderer has native controls, no autoplay, `preload="none"`, an accessible excerpt label, GET filters for “Night listening” and “On the move,” and recording languages RU/EN/ES/DE. Titles and descriptions are escaped. A visible localized footer states interpretive limits, preserves mandatory consumer rights and links privacy and existing-reading refund terms. No inactive checkout includes a prechecked waiver or pretends to sell an audiobook. The renderer is tested with isolated fixtures; those fixtures are not a public catalog or licensed product inventory.

The public shop now has genuine RU/EN/ES/DE interface copy, reciprocal canonical alternatives and localized navigation. The older editorial draft catalog remains EN/ES/DE and is still disabled by default; it does not claim released products. A Russian guide file becomes downloadable only when its actual file and manifest digest pass the same release checks as the other editions. If an edition is missing, it is never silently replaced with another language.

All future public UI, legal notices, product descriptions and customer materials must be prepared and reviewed in RU, EN, ES and DE. Keep recording language and interface language separate; a translated description does not create an audio edition. The release coordinator owns the project language-policy and state documents.

## Verification

Tests cover disabled PayPal selection and form submission, injected PayPal RPC rejection before database/provider calls, unknown client-method rejection before fetch, all release gates, price boundaries, hidden drafts, escaped audio metadata, all four interface languages, rights and file checks, no unapproved public audio routes, localized shop alternatives and truthful missing-PDF behavior. Local focused verification passed: 80 tests across seven shop, audio, PayPal, payment-policy, SEO and deep-link suites; full TypeScript check passed. The release coordinator records full-suite, browser and deployment results after merging parallel rights, legal and Russian-PDF work.

## Work still required before audio sales

Complete the independent rights and human-recording research, acquire actual eligible files, inspect audio quality, approve jurisdiction and attribution evidence, finalize truthful RU/EN/ES/DE offer and consumer terms, implement and review a supported seller-owned payment channel, validate authenticated callbacks and duplicate handling, and implement private master delivery and refund handling. Only then may a reviewed code change enable audio checkout and add a real released SKU. A PayPal setup label is not evidence that these requirements have been met.

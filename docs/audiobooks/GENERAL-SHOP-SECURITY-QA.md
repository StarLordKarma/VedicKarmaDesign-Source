# Independent general-shop security QA

Date: **5 December 2026**. Scope: generic paid-product contracts, direct-crypto protocol, shop order/route/delivery services, private capabilities and migration 0041. Production paid inventory remains empty. This review does not certify card/Apple Pay/Google Pay integration, live settlement, merchant approval or rights in an unreleased product.

## Decision

**PASS for the reviewed, closed-production-inventory implementation and specified local tests. No unresolved actionable defect found in this bounded review.** This is not a blanket legal/security certificate or approval to offer an unfinished product. Real provider availability and live acceptance remain unverified.

## Executed independent tests

`server/shop-security.test.ts`: **28 tests PASS**, using the bundled Node runtime and an approved temporary localhost listener. No real payment, blockchain RPC, email-provider request or file-provider request was performed.

- Actual existing chain verifier with a completely offline JSON-RPC transport: exact paid evidence accepted; pending remains unconfirmed; underpayment, late payment, wrong payer, removed event and inconsistent block rejected. The verification boolean itself is not stubbed for these cases.
- Real ephemeral Ethereum wallet signature, challenge/order/payment/invoice binding and wrong-wallet/cross-order replay failures. Distinct reading/shop JWT issuer/audience/purpose are mutually rejected even when signing keys are shared.
- Canonical chain-transaction claim namespace is retained; no shop-specific namespace bypass. Bad IDs and unsupported networks fail before RPC.
- Production paid catalog remains empty. All mandatory release gates, asset digest-path/MIME/extension rules, USD integer pricing, localized offer fields and legal conditions are checked. Forged paid state, recipient, path, dummy Tarot/booking data and unsupported payment methods are rejected.
- Inherited checkout shutdown, price mismatch, stale edition/consent and early-delivery profile checks fail before database/payment preparation. Public catalog does not expose private asset keys. Independent order/download HMAC capabilities and immutable snapshot identity fields are covered.
- Actual HTTP routes return stable errors without a fixture buyer email, secret or private URL from an internal exception. Private routes retain no-store/no-referrer/nosniff headers. Injected paid/path fields do not reach confirmation; rejected download responses do not redirect; no public revoke or arbitrary-product-write API exists. Order/download tokens are redacted from operational paths.

The HTTP revoked-download case injects a rejected service response; it proves route handling, **not database revocation**. The separately executed actual-service MySQL tests below cover database revocation and grants. Anonymous owner lookup, acceptance, access revocation and receipt recheck are all tested through actual local HTTP routes and rejected before any corresponding service operation.

## Source review findings

Reviewed actual generic shop order, direct protocol, HTTP and delivery code. No dummy reading order, natal-report enqueue or report-mail pipeline is used for shop fulfillment. The service freezes buyer-selected offer/asset/price/terms fields and binds the direct intent to a real UUID shop order and payment. Settlement takes order/payment locks, inserts the global proof without changing an existing owner, verifies the subject, and creates entitlement/outbox records transactionally. Pending/invalid proofs grant nothing; late verified funds go to manual review. Revocation keeps the payment claim and blocks new signed downloads.

The download service accepts a private grant capability plus a fixed asset ID, checks paid order/payment state, active unexpired grant and matching frozen asset manifest, then signs the stored key. There is no client-supplied storage-key authority. Source hash metadata and the release gate still require actual stored-asset integrity review before publishing a real SKU; a metadata flag alone does not inspect uploaded bytes.

Earlier implementation findings were reported and corrected before the reviewed test run: missing bounded `downloadHours`, inherited `CHECKOUT_ENABLED` shutdown, and the delivery email's protected page URL. The current email uses `/shop/order/{orderToken}`; the grant token remains separate and is used only for protected file access.

## Delivery finding and correction

**P2 reported and corrected in the reviewed source:** retries previously had only an attempt count and could exceed the provider's idempotency lifetime. The updated delivery code commits a durable first-attempt/send claim before the external call, preserves that timestamp, uses an attempt-bound recovery lease, rechecks paid/grant state under the order lock, and holds attempts at or beyond 23 hours. A crash therefore retains evidence of the send rather than resetting it to an unsent-looking row. Recovery uses the same key; ambiguous acceptance is not permission to generate a new key. Refund/revocation serializes through the same order lock.

Resend explicitly retains idempotency keys for 24 hours. [Official Resend announcement](https://resend.com/changelog/idempotency-keys). Checked 5 December 2026. This reviewer independently executed the actual-service MySQL suite, including its three delivery cases: concurrent sends, old-window hold and stale durable-claim recovery. No real email was sent. Existing signed file URLs may remain valid until expiry, and downloaded files cannot be recalled.

## Card and owner-review extension

The service represents crypto plus the existing owner-reviewed card/Apple Pay/Google Pay preferences, with PayPal still unavailable. These method codes do not establish that each wallet option is offered by the hosted gateway. A separate affirmative card-via-crypto declaration is checked before provisioning. Public callback authentication, stored-gateway integrity, receipt facts and owner approval are distinct from a paid grant.

Independent review found the configured-owner SDK/admin identity gate appropriate; anonymous review/acceptance HTTP requests are rejected before service operations in the added tests. Owner acceptance binds a typed shop UUID, review digest, explicit acknowledgment and note, then re-verifies the receipt. Net native USDC receipt is deliberately not certified as the customer's fiat gross debit. The final reviewed settlement code preserves the first acceptance record when the payment is already paid; concurrent duplicate acceptance does not rewrite its actor, note or timestamp. Existing top-level access/recheck audit records survive envelope updates. This is covered by the independently executed MySQL suite.

The exact existing RiskPay claim stays `0x89:transactionHash:logIndex`. No whole-transaction alias is inserted: it would overblock legitimate distinct provider outputs in a batch. Direct Polygon uses a different trusted token contract and an exact nonce-annotated transfer transaction; under those current validator/token assumptions the underlying payment domains are distinct. Revisit this decision if new direct asset or multicall paths are introduced.

The reviewer authored `server/shop-riskpay.ts` and its **19 passing offline protocol tests**, so those are author validation, not self-certification. The engineering agent independently reviewed the adapter and ran those tests, approving the bounded protocol scope at source SHA-256 `06beeb3355d893c43e8a58279175abd7a92a0b8920cafc12f6362c5e3f89b432` and test SHA-256 `726a1ef0b3d6d36f134c236f8248f3611f622ba8034ce2966277361b05542027`. No actual provider transaction or merchant availability was certified. Combined independent-security plus authored-adapter execution: **47 tests PASS**.

## Durable callbacks and nonfinancial owner actions

The callback authenticates and stores exactly one normalized candidate under the order/payment locks **before** fallible receipt RPC verification. Conflicting candidate data is rejected. A durable attempt record limits automatic verification to 12 attempts spaced by at least 60 seconds; failure keeps the candidate rather than marking it paid or losing it. A later worker/explicit owner recheck uses the stored checkout/candidate and never provisions another wallet. Verification completion re-locks the records and rejects changed checkout/candidate or revoked/refunded state before writing receipt facts.

Owner order lookup, recheck and access revocation require the configured authenticated owner at the route boundary. Recheck validates a current review digest and typed order UUID and records a bounded audit entry before resetting receipt-check counters; it cannot invent or replace a candidate, grant files or initiate another payment. Revocation validates the reviewed paid order/grant under the same lock used by fulfillment, revokes access and cancels outstanding delivery, preserves the payment claim and records `moneyReturned: false`. It does not assert that a refund was transferred.

The delivery confirmation contains the purchase-time seller, contact, order/edition/content language, frozen conditions and recorded declarations in text and HTML, with terms/privacy versions and access deadline. Its price label is **order total**, not a claim that the customer's exact fiat debit was independently verified. An owner-approved net USDC receipt remains explicitly distinct from fiat gross verification.

## Migration and database evidence

Independent static review found migration 0041's binary temporary primary-key preflight and owner-aware UNION correctly reject conflicting historical ownership before permanent target-table changes. Canonical lowercase backfill includes existing chain/log proof forms. The explicit `IS NULL`/`IS NOT NULL` XOR retains the global unique payment index. Installed Drizzle code executes migration statements through one acquired transaction connection, preserving the temporary table's connection scope. MySQL DDL still implicitly commits; the whole migration is not rollback-atomic.

The coordinator separately ran all 41 migrations, four schema/backfill/constraint/race cases and eight legacy cases (12 combined) on disposable local MySQL 8. This reviewer read the migration and schema-test sources; those selections were not independently rerun here.

**Independently executed** `server/shop-orders.mysql.integration.test.ts` against the coordinator-provided disposable localhost test database: **13 cases PASS**. Together with security/protocol suites: **3 files, 60 tests PASS**. After extending the owner HTTP-denial case for the new routes, reran `server/shop-security.test.ts`: **28 tests PASS**.

The actual-service suite covers concurrent create, 50 duplicate confirmations, global claim rejection in both reading/shop directions, price snapshot mutation, refund access revocation with proof retention, delivery concurrency/window/recovery, owner-approved card grants without acceptance-audit rewriting, an already-used RiskPay log, durable callback recovery through an RPC outage without wallet re-creation, and nonfinancial audited owner revocation. Real JWT/wallet signatures and the real RiskPay adapter are used with offline provider/RPC transports. Direct confirmation's financial proof callback is a fixture in these database cases; separate independent protocol tests exercise the actual shared transfer verifier. No actual provider transaction or email was performed.

## Release limits

All six product formats and existing card preferences are representable, but this is not approval of any product or proof of a real card charge. The durable callback/revocation extension and acceptance-audit correction are included in this bounded final source review. Keep paid inventory and production checkout closed until the complete content, seller, asset, payment, delivery and publication gates pass. Full-suite, browser, deployment and real-provider acceptance remain coordinator-owned. Source identities below capture this review; later semantic changes require a proportionate recheck. Formatting-only changes do not imply a new behavioral approval.

## Final reviewed source identities

These identify the formatted source at the independent final run; the security test received the additional owner-route assertions afterwards and passed its own rerun.

| File | SHA-256 |
|---|---|
| `server/shop-orders.ts` | `2e65c16cb21fde2f059d5fa09612c5dd46008a01401fedeff1580b5fc7fbb0f3` |
| `server/shop-routes.ts` | `e1ea6e5f1ed7602e5c320ff724181b945ddf52f9f91a4b42c11519c3e0378298` |
| `server/shop-delivery.ts` | `2e3cac8bb71d93a2b6e87dec7ab16f2a494f5599a02e69ef527ee8eeeacff675` |
| `server/shop-direct.ts` | `1a58887aaeb3268bd65807f5c07dac36ce7452ff507028ea1eb12c42a0cb4a34` |
| `server/shop-riskpay.ts` | `18e70b752c3e0bfd7414be84539ae0afe7fbc2c109dee0c8240bd3ede94e3636` |
| `server/shop-riskpay.protocol.test.ts` | `5f4ec58a994a315866c4350108bcf6d6d45e45fe34f3efed80087ae107b530e3` |
| `server/shop-security.test.ts` | `38fe54bd110741098b8cbc395c0b19157f5323a50500b223ae65a10414eaa24d` |
| `shared/shop-contract.ts` | `fedeadbff12444c754ba618ce8c74fdcfeed49ff5a1923fbf273c4ea6ce455bf` |
| `drizzle/0041_shop_checkout_core.sql` | `1ba70968ac0c5a6ce49d264cd17acfa6f16e7e1181950f89aacb0a5e7ecdba83` |

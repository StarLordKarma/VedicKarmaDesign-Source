# Shared digital-goods checkout

Status: 5 December 2026. Prepared on `codex/digital-goods-checkout-2026-12-05`, based on published main `a74ec0a66cbebeaaa7fbbe7a04850799468129a4`. This document describes implemented, locally tested infrastructure. It does not declare any unfinished item sellable or any new live payment accepted.

## Scope and actual payment methods

The same order, immutable file manifest and entitlement service covers PDF guides, ebooks, workbooks/journals, calendars, bundles and audiobooks. It uses the site's currently advertised direct cryptocurrency path and its existing owner-reviewed RiskPay card-to-crypto path. Card, Apple Pay and Google Pay choices are preferences; the hosted provider decides device/region availability. No new wallet, recipient or provider credentials were installed. Public read-only checks showed `direct:true`, `available:true` and the existing four method choices; no actual card debit or settlement was performed.

`SHOP_CHECKOUT_ENABLED` defaults off and `SHOP_PAID_PRODUCTS` is empty. Eligible products require exact files, content/rights/translation/legal/payment/publication approval, a fixed USD price, four-language metadata, a complete reviewed seller/terms snapshot and the actual content language. Free published study guides retain their existing free download route. Twelve proposed book products remain drafts; their RU copy and private preview now join EN/ES/DE.

PayPal has a separately tested sandbox protocol client, not a registered checkout rail. Its unavailable notice remains disabled. The owner supplied a recipient privately and will confirm account type; no account password or app credential was requested in chat, read or stored in source.

## Order and fulfillment boundaries

Shop orders are separate from personalized-reading bookings. No dummy natal/Tarot booking, report queue or delayed reading-delivery workflow is used. Purchase-time snapshots freeze product/edition, buyer/UI/content languages, amount/currency, all bundle file hashes/keys, seller conditions and affirmative declarations. Order-status and download capabilities are separate. A success redirect or submitted `paid` value grants nothing.

Direct payments reuse the existing USDT transaction verification and network conventions with a separate signed shop purpose/audience and UUID subjects. Wallet ownership is signed first; spending is a separate explicit action. RiskPay callbacks authenticate an order-specific capability, persist candidates before RPC checks and provide receipt facts only. Verified net USDC is not proof of the customer's gross fiat debit. Files wait for an authenticated configured owner's explicit, snapshot-bound acceptance. Duplicate acceptance preserves the first decision's actor, note and time.

Migration0041 expands the existing globally unique payment-claim table with exactly one reading-or-shop subject and six shop tables. Historical conflicts stop preflight rather than choosing an owner. RiskPay preserves the existing canonical transaction/log claim; direct USDT retains its transaction claim. Different verified USDC batch outputs are not conflated. The current proof domains use different token contracts; new asset/multicall rails require a fresh review. MySQL DDL is not atomic: take a backup, inspect migration outcome and keep the expanded schema on application rollback. Older reading writers remain compatible. Never shrink nullable ownership after shop claims exist.

A verified completion locks the order and creates one durable claim, entitlement and delivery intent. Refund/access-revocation states block new signed downloads, cancel pending delivery and retain the payment claim. Protected owner lookup, receipt recheck and access revocation are audited; recheck does not approve files, and access revocation does not return money or erase downloaded copies. Already issued short-lived storage URLs can remain usable until expiry.

Delivery reuses private storage and the existing transactional mail provider. Full media files are not emailed or mounted publicly. Confirmation emails include purchase-time seller/conditions/declarations inline and as plain text, with the protected order link. A durable send claim precedes the provider call; retries reuse the same payload/key within a conservative23-hour window, including crash recovery. Beyond that window, failed/ambiguous delivery requires reconciliation. Provider acceptance is not a claim that a message reached the inbox.

## Evidence and limits

- TypeScript and build pass. Final full local unit run:965 passed,44 conditional cases skipped. Concurrent build/unrestricted or four-worker runs intermittently timed out in unchanged legacy UI cases. The final two-worker run, with no simultaneous build, passed without changing assertions or test timeouts; CI uses the same worker bound.
- Real disposable MySQL8:25 cases pass across the existing reading pipeline/control room, historical migration/backfill/conflict/XOR/global-claim concurrency and13 actual shop-service scenarios. Provider/chain/mail transports are isolated fixtures; no real charge, transfer or email occurred.
- Chromium with actual Express/service/MySQL/JWT/wallet signatures:13 isolated cases passed across desktop/mobile RU/EN/ES/DE, exact download bytes, card-to-crypto hold, protected owner acceptance and anonymous-owner rejection. Fixtures cannot run against production or a remote/non-test database and are never imported by the application.
- Independent security and editorial reviews are in `../audiobooks/GENERAL-SHOP-SECURITY-QA.md`, `../audiobooks/GENERAL-SHOP-LEDGER-REVIEW.md` and the adjacent activation/research briefs. Distinguish the reviewer's actual runs from coordinator evidence and author tests.
- The published four-language free library passed39 read-only live checks and has matching public corresponding source. Checkout commit590dcba passed all four branchCI jobs in run47511000848. Subsequent backup corrections need their own CI. Deployment is held for verified backup/restore and migration-before-app ordering: see DEPLOYMENT-GATE.md. Locally passing fixtures do not establish live provider eligibility.

Remaining activation gates: actual completed paid files and territory rights, audio listening review/full masters where relevant, real seller identity and complete approved conditions, provider-specific merchant/content compatibility and controlled payment acceptance. The user has requested activation through existing rails; unavailable evidence is not substituted with approved flags. No new prices or listings are live. Proposed audio prices2.99–4.49USD remain research proposals.

## Separate gate for new shop card orders

`SHOP_CARD_ENABLED` defaults off and must be exactly `true` before new shop card, Apple Pay or Google Pay orders are offered or accepted by the create API. The provider must also be available under its existing checks. Direct shop crypto and existing personalized-reading payment rails are unchanged. This gate does not certify a provider minimum, fee, seller eligibility or acceptance of the USD 3.99 PDF offer; those require a separate actual-route review. Hiding a browser choice alone is insufficient, so creation is also rejected server-side.

Turning this flag off does not disable the status page, hosted checkout link, authenticated callback verification, owner review, existing entitlement downloads or delivery of an already-created card order. The flag is intentionally outside the RiskPay adapter's availability check. The broader existing checkout/service gates retain their previous behavior.

Tests may explicitly inject a trusted server-side RiskPay adapter to exercise offline protocol/fulfillment fixtures with the creation flag off. This dependency is not read from an HTTP request, catalog field or customer input. Production service construction uses its default adapter and the explicit environment flag. No paid offer or runtime flag is enabled by this preparation change.

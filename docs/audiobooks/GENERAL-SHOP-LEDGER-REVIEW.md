# General shop: pre-implementation payment-ledger review

Date: 4 December 2026. Scope: proposed extension of `verified_payment_claims` from personalized-reading bookings to genuine shop orders. Read-only architecture assessment; no migration or new service has been approved as implemented by this document.

## Design decision

**The proposed additive design is sound, subject to the checks below:** retain the existing globally unique `paymentId`, make `bookingId` nullable, add a nullable UUID `shopOrderId`, and enforce exactly one non-null subject in the database. Do not create a separate claims table or shop-specific prefix for the same real payment proof: either would allow reuse across reading and shop orders.

Existing readers in `server/db.ts` and `server/payments/card-sandbox-checkout.ts` compare a claimed `bookingId` strictly with the expected numeric booking ID. A shop-owned claim with `bookingId = NULL` therefore fails those ownership checks. Existing booking inserts omit the proposed shop field and remain valid when its default is NULL. The manual receipt path uses an ordinary unique insert; a duplicate rolls back instead of changing ownership. Preserve these behaviors.

## Migration and backward compatibility

- Use an explicit XOR constraint such as `(bookingId IS NOT NULL AND shopOrderId IS NULL) OR (bookingId IS NULL AND shopOrderId IS NOT NULL)`. Avoid nullable comparisons that can yield SQL UNKNOWN and pass a CHECK unexpectedly. Verify enforcement on the actual MySQL version; do not assume that a parsed constraint is enforced.
- Preserve the existing unique index on `paymentId`, existing rows, timestamps and booking index. Retain the prior canonical proof format. Existing direct claims are lowercased chain/transaction identifiers; RiskPay records chain/transaction/log identifiers, and synthetic fixtures have their own established namespace. Do not invent a new namespace merely because the subject is a shop order.
- Deploy the expanded schema before code writes shop claims. Old code remains compatible with the expanded table. For rollback, disable shop writes and roll back application code while retaining the expanded schema and all ownership records. Restoring NOT NULL booking IDs or dropping the new column after shop claims exist is destructive and needs a separate data plan.
- The historical direct-payment backfill in migration 0037 preserves old chain payments. Verify that legacy claims and historical booking collision checks remain effective. No migration may silently rewrite a claim owner or discard a duplicate proof to make deployment pass.

## Service contract required

Use a real shop order UUID, immutable SKU/edition/price/currency/asset snapshot and separate signed subject binding. The existing direct intent requires a numeric booking ID, and the reading payment notification enqueues a personalized report; neither can be reused by inventing a Tarot booking or inserting dummy birth data.

Verification must bind the actual rail, recipient, gross amount, asset, reference/intent and final provider/chain state. Under one transaction, lock the shop order, insert the globally unique proof (or a no-op on duplicate), reread its owner, require `shopOrderId` to match **and** `bookingId` to be NULL, then update paid state and create exactly one entitlement/delivery intent. An upsert must never update subject ownership. Keep claims after expiry, cancellation and refunds so funds cannot later pay a second order. Apply consistent lock ordering and bounded deadlock retries without regenerating the payment identity.

Refund/reversal and fulfillment must serialize on the same shop order. Protect every private asset URL by the entitlement and immutable asset identity. A browser success return or supplied transaction hash alone cannot mark an order paid.

## Capability claims

Existing public configuration endpoints and method labels establish advertised availability, not evidence that a specific card/wallet transaction has settled or that every provider can process a generic shop SKU. The coordinator observed direct checkout advertised as available with USD/EUR/GBP and crypto/card/Apple Pay/Google Pay method codes; this reviewer did not execute a production charge. Preserve the current rails and distinguish configuration, isolated fixtures, actual settlement verification and commercial readiness. PayPal remains a separate unavailable option.

## Required acceptance tests

1. Apply migration to a populated pre-change schema. Old booking insert/update/read paths continue to work; legacy data/indexes survive.
2. Database rejects both-null and both-non-null subject rows. Exactly one booking or shop subject is accepted.
3. Reading-first then shop reuse, and shop-first then reading reuse, fail for the second subject without granting anything.
4. Concurrent cross-subject attempts produce one immutable owner. Same-subject retry remains idempotent and produces one paid transition, entitlement and delivery intent.
5. Amount/currency/recipient/intent/SKU/version mismatch, pending state, forged proof and browser success flags do not create a grant.
6. Refund versus fulfillment/download races preserve a serialized outcome; revoked orders issue no new download URLs and proofs remain claimed.
7. Old application code against the expanded schema rejects a shop-owned proof and still completes an unrelated valid booking.

These are release criteria, not executed results. The concrete migration, service, live-provider compatibility and database concurrency behavior require another review once implemented.

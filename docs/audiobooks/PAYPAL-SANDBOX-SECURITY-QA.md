# Isolated PayPal sandbox client: independent security QA

Date: 4 December 2026. Scope: `server/payments/paypal-sandbox-client.ts` and its offline protocol tests. Decision: **PASS for this unregistered, sandbox-only protocol module; no actionable security defect found in the reviewed scope.** This is not a PayPal integration release or evidence of an actual successful sandbox transaction.

## Reviewed boundaries

- No application registration, provider-registry addition, public route, database migration, environment-variable read, live-mode option or caller-controlled API origin. A source-reference search found no production import of this module.
- OAuth, order create/read/capture and signature-verification requests use the single fixed HTTPS sandbox API origin. Provider order IDs cannot introduce URL paths. Approval URLs are restricted to sandbox checkout hosts, the expected checkout path and one matching order token; live/arbitrary URLs fail validation. Redirect following is disabled and explicit redirected responses rejected.
- Credentials and access tokens remain in the client closure; constructor values are captured so later mutation cannot change the merchant. Public results do not include raw provider bodies, payer email, credentials or tokens. Typed errors contain stable codes without a raw provider error or secret-bearing cause. Token requests are shared/cached and expire early; an authentication rejection clears the cache.
- Requests have bounded time, streamed response size and declared-size checks; JSON content type and valid UTF-8/object shape are required. Webhook bodies have a separate 64 KiB cap. This guards the isolated protocol boundary; application request limits remain a future integration requirement.
- Immutable snapshots bind reference, merchant and exact integer USD cents. Returned orders must match one purchase unit, reference/custom IDs, expected merchant, amount and currency. Read/capture operations bind the exact provider order ID. Capture fields are checked separately, including amount, optional merchant/related-order bindings, single capture and final/completed consistency.
- A top-level completed order is not treated as an entitlement. The module deliberately preserves a pending or refunded capture as such and returns no `paid`/fulfillment grant. A future domain service must require a verified completed capture and all durable order checks before granting access.
- Caller-supplied UUID request IDs are sent unchanged and bound to operation/order snapshot within the client. Same-ID retries are stable; changed or cross-operation reuse is rejected. There is no automatic charge retry. The in-memory map is bounded; it is **not durable idempotency** across processes/restarts. The proposed durable ledger/locking work remains necessary.
- Webhook verification rejects ambiguous duplicate headers, malformed signature fields and non-sandbox certificate URLs before OAuth. It does not fetch certificate URLs; it calls only PayPal's fixed sandbox verification endpoint, carrying the original event JSON. Its output establishes only the provider's signature-verification fact and event identity/type. It does not validate commercial event eligibility, deduplicate a payment or grant access. `signatureVerified: false` is explicitly returned for a provider failure, never promoted to success.

## Actual executed verification

Independently ran the offline command using the bundled Node runtime:

`node node_modules/vitest/vitest.mjs run server/payments/paypal-sandbox-client.test.ts`

**1 file; 74 tests PASS.** Reviewed every test: valid protocol operations use an injected transport returning fixture `Response` objects; no real PayPal credential or request was used. Fixtures are clearly synthetic, including reserved `.test` addresses. Tests cover exact cents, malformed money/config/IDs, mutation isolation, stable idempotency, concurrent token requests/expiry, approval versus capture facts, order/payee/reference/amount/currency mismatch, partial/extra captures, unsafe approval links, sanitized errors, timeouts/stalled streams, redirect/JSON/media/size failures, webhook success/failure, malformed headers/certificate origins, duplicate headers/body limits and unknown verification results.

The review inspected source and tests read-only; only this report was added. The engineer/coordinator owns type-check/full-suite/build acceptance. Do not describe these 74 mocked protocol tests as actual PayPal sandbox approval, merchant verification or a successful real transaction.

## Exact reviewed identities

| File | SHA-256 |
|---|---|
| `server/payments/paypal-sandbox-client.ts` | `cb292f5190fbbf4a54ea326bb975f71f3ce3f24faffdafcf18c398098b706f86` |
| `server/payments/paypal-sandbox-client.test.ts` | `f48665ab22c3ad5382c5965411f3ab5e8621ec62f71d52f9c92d62f28fde208f` |

Before any runtime wiring, separately review authenticated request/session ownership, durable create/capture bindings and idempotency, raw webhook registration/signature checks, event uniqueness/reconciliation, merchant approval, customer terms/consent, private entitlement delivery and refunds/revocation. Preserve the existing unavailable PayPal option and closed audio catalog until those independent gates pass.

# Payment architecture and live-status audit

Checked 2026-12-03 against main `1fa065dcbcc4c8f0410affe7c999a7bf576d2f88`. Read-only public checks and code inspection; no secrets, real checkout, money transfers or customer emails.

## Evidence levels

Public `/health` and `/ready` returned 200, with `ok:true` and `database:true`. `/api/payment-options` returned `direct:true`, `available:true`, currencies USD/EUR/GBP. This confirms advertised direct checkout availability, not a successful paid transaction. `/api/reading-catalog` returned six personalized products (USD cents): `vedic_basic:999`, `vedic_plus:1499`, `portrait:999`, `daily:199`, `monthly:499`, `tarot:499`, private PDF/email delivery, EN/RU/ES/DE.

EN/ES homepage and free-reading pages returned 200. Browser inspection confirmed both Western and Vedic tabs, Western tropical free-mini-reading labels and localized EN/ES controls. Paid personalized readings and a reusable educational PDF catalog are different order models.

Card method markup exists on production for card/Apple Pay/Google Pay alongside crypto. A button or its wording cannot establish provider approval, card acceptance in a buyer's country, a successful charge, net settlement, refund or file delivery. An earlier blanket “RiskPay sandbox only” assumption is therefore obsolete; exact runtime mode and end-to-end live acceptance remain unproven in this audit.

## Implementation inspected

- `server/direct-payment-routes.ts`, `shared/payment-networks.ts`, `docs/DIRECT-USDT-CHECKOUT.md`: direct USDT routes, EVM/TRON bindings and chain verification; five network/token variants, expirations and unique transaction claims. Direct and intermediary integrations must not be conflated.
- `server/payments/riskpay-manual-policy.ts`: separate manual mode requires independent deployment, explicit live flag, owner review, valid HTTPS base/RPC and merchant wallet. Receipt verification checks Polygon chain, native USDC, finalized canonical receipts, order address, merchant destination, amount and unique claim.
- `server/payments/riskpay-manual.ts` and routes: callback is a candidate, not payment acceptance; owner accepts actual received amount, then separately approves exact PDF version/hash/recipient. USDC receipt is not evidence that the full quoted fiat amount was charged. Automatic card live acceptance remains a different unsupported path.
- `.env.production.example` has direct provider and RiskPay live disabled by default. Templates are documentation, not actual runtime values; no production environment or credentials were read.
- `docs/RISKPAY-LIVE-ACCEPTANCE-2026-11-03.md` describes earlier automatic-flow blockers. `docs/RISKPAY-MANUAL-OWNER-2026-11-04.md` records later owner-reviewed behavior. Read together rather than treating an older note as current deployment truth.

## Static-shop decision

No connection is made from the new static catalog to booking.submit, direct-payment, card sandbox, RiskPay, external platform checkout or report-generation jobs. No merchant URL, payout wallet, price or downloadable file is added. Checkout availability for the new shop is unconditionally false, even if editorial gate values are changed. This protects the working personalized-reading flow while the new model is reviewed.

The eventual static-product payment contract needs immutable SKU/version/locale/file hash, server-owned price/currency, verified provider merchant/order/event identity, replay and concurrency protection, private file entitlement, refund/revocation, expiry and recovery after partial failure. Preserve original webhook bytes where required by provider signatures; verify before trusting parsed data. Never deliver on browser redirect or screenshot of a transfer. Do not copy the existing 20% personalized-reading voluntary-refund deduction into a new marketplace offer without legal/provider review.

## Open live gates

Merchant eligibility, permitted content and payout recipient must be approved for the actual operator and channel. Identity, residency, tax status and bank ownership are distinct facts. Bank ownership alone is not residency. Third-party collection requires express provider/platform approval for the true arrangement; shared credentials and fictitious identity data are prohibited.

No live proof was collected for actual card charge, crypto settlement tied to an order, external-platform payout, refund, private book download or email delivery. Testing such steps requires a concrete separately approved test with amount, provider, recipient and recovery plan. Store product and payment gates as blocked until evidence exists. No support outreach is performed here.
